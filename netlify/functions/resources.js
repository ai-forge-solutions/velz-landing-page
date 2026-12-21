// Content resources (YouTube lead magnets) served at /recursos and /recursos/:slug.
//
//   GET  /api/recursos          -> published resources (catalog)
//   GET  /api/recursos/:slug    -> one published resource (public metadata only)
//   POST /api/recursos/:slug    -> store the request, email the download link (Resend)
//                                  and, only with explicit consent, add to the newsletter (Resend contacts)
//
// The delivery email is transactional and always sent. Newsletter signup is a separate,
// opt-in step; its consent text and version are stored as RGPD evidence.

import { RESOURCE_PROMPTS } from "../lib/resource-prompts.js";

const RESOURCE_FIELDS =
  "id,slug,title,summary,description,format_label,cover_image_url,youtube_video_id,sort_order,created_at";
const STORAGE_BUCKET = "resources";
const LINK_TTL_SECONDS = 7 * 24 * 60 * 60;
const MAX_REQUESTS_PER_EMAIL_PER_HOUR = 5;
const CONSENT_VERSION = "2026-12-14";
const CONSENT_TEXT =
  "Quiero recibir la newsletter de velz con nuevos recursos y análisis. Puedo darme de baja en cualquier momento.";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];

function json(statusCode, body, extraHeaders = {}) {
  return {
    statusCode,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  };
}

function supabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("missing_supabase_env");
  return { url, key };
}

async function supabase(path, { method = "GET", body, prefer } = {}) {
  const { url, key } = supabaseConfig();
  const response = await fetch(`${url}${path}`, {
    method,
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      accept: "application/json",
      ...(body ? { "content-type": "application/json" } : {}),
      ...(prefer ? { prefer } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`supabase_${response.status}_${text.slice(0, 160)}`);
  }
  return text ? JSON.parse(text) : null;
}

async function loadResource(slug, { withTarget = false } = {}) {
  const fields = withTarget ? `${RESOURCE_FIELDS},file_path,external_url` : RESOURCE_FIELDS;
  const rows = await supabase(
    `/rest/v1/content_resources?select=${fields}&slug=eq.${encodeURIComponent(slug)}&published=eq.true&limit=1`,
  );
  return rows?.[0] || null;
}

async function downloadUrlFor(resource) {
  if (resource.external_url) return resource.external_url;

  const { url } = supabaseConfig();
  const objectPath = resource.file_path.split("/").map(encodeURIComponent).join("/");
  const signed = await supabase(`/storage/v1/object/sign/${STORAGE_BUCKET}/${objectPath}`, {
    method: "POST",
    body: { expiresIn: LINK_TTL_SECONDS },
  });
  if (!signed?.signedURL) throw new Error("storage_sign_failed");
  return `${url}/storage/v1${signed.signedURL}`;
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const SANS = "font-family:Helvetica,Arial,sans-serif;";

// Email clients ignore white-space: pre in places, so line breaks are <br>. [CORCHETES] are what the reader fills in.
function promptHtml(prompt) {
  return escapeHtml(prompt)
    .replace(/\[[^\]]+\]/g, (field) => `<strong style="color:#14723f;">${field}</strong>`)
    .replaceAll("\n", "<br>");
}

function promptsSection(slug) {
  const pack = RESOURCE_PROMPTS[slug];
  if (!pack) return { html: "", text: "" };

  const steps = pack.prompts
    .map(
      ({ title, where, note, prompt }, index) => `
<tr><td style="padding:28px 32px 0;${SANS}font-size:15px;line-height:1.6;color:#2e2e2e;">
<strong style="color:#0f0f0f;">${index + 1}. ${escapeHtml(title)}</strong><br>
${where ? `<span style="font-size:13px;color:#6b6b6b;">Dónde: ${escapeHtml(where)}</span><br>` : ""}
${escapeHtml(note)}</td></tr>${prompt ? `
<tr><td style="padding:12px 32px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:16px;background:#f7f7f5;border:1px solid #e6e6e4;border-radius:6px;font-family:Menlo,Consolas,monospace;font-size:13px;line-height:1.6;color:#0f0f0f;">${promptHtml(prompt)}</td></tr></table>
</td></tr>` : ""}`,
    )
    .join("");
  const html = `
<tr><td style="padding:8px 32px 0;"><div style="border-top:1px solid #e6e6e4;font-size:0;line-height:0;">&nbsp;</div></td></tr>
<tr><td style="padding:16px 32px 0;font-family:Georgia,serif;font-size:21px;line-height:1.3;color:#0f0f0f;">Los prompts, para tu negocio</td></tr>
<tr><td style="padding:10px 32px 0;${SANS}font-size:15px;line-height:1.6;color:#2e2e2e;">${escapeHtml(pack.intro)}</td></tr>${steps}
<tr><td style="font-size:0;line-height:0;height:32px;">&nbsp;</td></tr>`;

  const text = [
    `LOS PROMPTS, PARA TU NEGOCIO\n${pack.intro}`,
    ...pack.prompts.map(({ title, where, note, prompt }, index) =>
      [`${index + 1}. ${title}`, where && `Dónde: ${where}`, note, prompt && `\n${prompt}`].filter(Boolean).join("\n"),
    ),
  ].join("\n\n---\n\n");
  return { html, text: `${text}\n\n---\n\n` };
}

function deliveryEmail(resource, downloadUrl, name) {
  const greeting = name ? `Hola, ${name}. ` : "";
  const title = escapeHtml(resource.title);
  const link = escapeHtml(downloadUrl);
  const prompts = promptsSection(resource.slug);
  const expires = !resource.external_url;
  const expiry = expires && !prompts.html ? "El enlace caduca en 7 días. " : "";
  const lead = prompts.html
    ? `Aquí tienes el recurso que pediste y, debajo, los prompts para copiar.${expires ? " El enlace de descarga caduca en 7 días; los prompts se quedan en este correo." : ""}`
    : "Aquí tienes el recurso que pediste.";
  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#f7f7f5;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f5;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e6e6e4;border-radius:10px;">
<tr><td style="padding:32px 32px 8px;font-family:Georgia,serif;font-size:15px;color:#0f0f0f;letter-spacing:-0.01em;">velz</td></tr>
<tr><td style="padding:8px 32px 0;font-family:Georgia,serif;font-size:26px;line-height:1.2;color:#0f0f0f;">${title}</td></tr>
<tr><td style="padding:16px 32px 0;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#2e2e2e;">${escapeHtml(greeting)}${lead}</td></tr>
<tr><td style="padding:24px 32px;">
<a href="${link}" style="display:inline-block;background:#1a8f54;color:#ffffff;font-family:Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;text-decoration:none;padding:12px 20px;border-radius:6px;">Descargar recurso</a>
</td></tr>${prompts.html}
<tr><td style="padding:0 32px 32px;font-family:Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#6b6b6b;">${expiry}Si tienes dudas, responde a este correo.<br>Miguel · velz.io</td></tr>
</table>
</td></tr></table>
</body></html>`;
  const text = `${resource.title}\n\n${greeting}${lead}\n\nDescargar: ${downloadUrl}\n\n${prompts.text}${expiry}Si tienes dudas, responde a este correo.\nMiguel · velz.io`;
  return { html, text };
}

async function sendDeliveryEmail(to, resource, downloadUrl, name) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("missing_resend_env");

  const { html, text } = deliveryEmail(resource, downloadUrl, name);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.RESOURCES_FROM_EMAIL || "velz <recursos@velz.io>",
      to: [to],
      reply_to: process.env.RESOURCES_REPLY_TO || "miguel@velz.io",
      subject: `Tu recurso: ${resource.title}`,
      html,
      text,
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`resend_${response.status}_${JSON.stringify(body).slice(0, 160)}`);
  return body.id || null;
}

// Newsletter contacts live in Resend (Audience). Broadcasts carry Resend's own unsubscribe link.
async function subscribeToNewsletter(email, name) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("missing_resend_env");

  const headers = { authorization: `Bearer ${apiKey}`, "content-type": "application/json" };
  const segmentId = process.env.RESEND_NEWSLETTER_SEGMENT_ID;
  const response = await fetch("https://api.resend.com/contacts", {
    method: "POST",
    headers,
    body: JSON.stringify({
      email,
      ...(name ? { first_name: name } : {}),
      unsubscribed: false,
      ...(segmentId ? { segments: [{ id: segmentId }] } : {}),
    }),
  });
  if (response.ok) return;

  const body = await response.text();
  // Existing contact (e.g. a second resource, or someone re-subscribing): re-enable it.
  if (response.status === 409 || /already/i.test(body)) {
    const update = await fetch(`https://api.resend.com/contacts/${encodeURIComponent(email)}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ unsubscribed: false }),
    });
    if (update.ok) return;
    throw new Error(`resend_contact_update_${update.status}_${(await update.text()).slice(0, 160)}`);
  }
  throw new Error(`resend_contact_${response.status}_${body.slice(0, 160)}`);
}

function cleanText(value, max = 200) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

async function handleRequest(slug, rawBody) {
  let input;
  try {
    input = JSON.parse(rawBody || "{}");
  } catch {
    return json(400, { error: "invalid_json" });
  }

  // Honeypot: real visitors never see or fill this field. Pretend success to bots.
  if (cleanText(input.company)) return json(200, { ok: true });

  const name = cleanText(input.name, 80);
  if (!name) {
    return json(422, { error: "invalid_name", message: "Escribe tu nombre." });
  }

  const email = cleanText(input.email, 254)?.toLowerCase();
  if (!email || !EMAIL_PATTERN.test(email)) {
    return json(422, { error: "invalid_email", message: "Revisa el email: no parece válido." });
  }

  const resource = await loadResource(slug, { withTarget: true });
  if (!resource) return json(404, { error: "not_found" });

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const recent = await supabase(
    `/rest/v1/content_resource_requests?select=id&email=eq.${encodeURIComponent(email)}&created_at=gte.${encodeURIComponent(since)}&limit=${MAX_REQUESTS_PER_EMAIL_PER_HOUR}`,
  );
  if ((recent?.length || 0) >= MAX_REQUESTS_PER_EMAIL_PER_HOUR) {
    return json(429, {
      error: "rate_limited",
      message: "Has pedido varios recursos seguidos. Prueba de nuevo en un rato.",
    });
  }

  const marketingConsent = input.marketing_consent === true;
  const utm = Object.fromEntries(UTM_KEYS.map((key) => [key, cleanText(input[key], 120)]));
  const [request] = await supabase("/rest/v1/content_resource_requests", {
    method: "POST",
    prefer: "return=representation",
    body: {
      resource_id: resource.id,
      name,
      email,
      marketing_consent: marketingConsent,
      consent_text: marketingConsent ? CONSENT_TEXT : null,
      consent_version: marketingConsent ? CONSENT_VERSION : null,
      referrer: cleanText(input.referrer, 300),
      ...utm,
    },
  });

  const update = {};
  try {
    update.delivery_provider_id = await sendDeliveryEmail(email, resource, await downloadUrlFor(resource), name);
    update.delivery_status = "sent";
  } catch (error) {
    update.delivery_status = "failed";
    update.delivery_error = String(error.message || error).slice(0, 500);
  }

  if (marketingConsent) {
    try {
      await subscribeToNewsletter(email, name);
      update.newsletter_status = "subscribed";
    } catch (error) {
      update.newsletter_status = "failed";
      update.newsletter_error = String(error.message || error).slice(0, 500);
    }
  }

  await supabase(`/rest/v1/content_resource_requests?id=eq.${request.id}`, {
    method: "PATCH",
    body: update,
  }).catch((error) => console.error("resource_request_update_failed", error.message));

  if (update.delivery_status !== "sent") {
    console.error("resource_delivery_failed", slug, update.delivery_error);
    return json(502, {
      error: "delivery_failed",
      message: "No hemos podido enviarte el email ahora mismo. Inténtalo de nuevo en unos minutos.",
    });
  }

  return json(200, { ok: true, newsletter: update.newsletter_status || "not_requested" });
}

// Netlify does not always forward the redirect's ?slug=:slug, so fall back to the original path.
function getSlug(event) {
  const fromQuery = cleanText(event.queryStringParameters?.slug, 120);
  if (fromQuery) return fromQuery;
  const match = event.path?.match(/\/api\/recursos\/([^/?#]+)/);
  return match ? cleanText(decodeURIComponent(match[1]), 120) : null;
}

export async function handler(event) {
  const slug = getSlug(event);

  try {
    if (event.httpMethod === "GET" && !slug) {
      const resources = await supabase(
        `/rest/v1/content_resources?select=${RESOURCE_FIELDS}&published=eq.true&order=sort_order.asc,created_at.desc`,
      );
      return json(200, { resources }, { "cache-control": "public, max-age=60" });
    }

    if (event.httpMethod === "GET") {
      const resource = await loadResource(slug);
      if (!resource) return json(404, { error: "not_found" });
      return json(200, { resource }, { "cache-control": "public, max-age=60" });
    }

    if (event.httpMethod === "POST" && slug) {
      return await handleRequest(slug, event.body);
    }

    return json(405, { error: "method_not_allowed" });
  } catch (error) {
    console.error("resources_function_error", error.message);
    return json(500, { error: "server_error", message: "Algo ha fallado. Inténtalo de nuevo en unos minutos." });
  }
}

