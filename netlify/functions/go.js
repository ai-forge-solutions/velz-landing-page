// Stable links for YouTube descriptions: velz.io/llamada and velz.io/ir/:slug.
//
// The destination lives in Supabase (public.short_links), so it can be changed at any
// time without a deploy and every old video keeps working. Always 302, never 301:
// browsers cache 301s, which would pin old visitors to an old destination.
// Query parameters (utm_*) are forwarded to the destination. Each visit is logged in
// public.short_link_clicks without IPs or user agents.

const FALLBACK_URL = "https://velz.io/";
// If the call link cannot be resolved, send people to the contact form instead.
const FALLBACKS = { llamada: "https://velz.io/#cta" };
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];

function supabaseConfig() {
  const url = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key } : null;
}

function getSlug(event) {
  const raw =
    event.queryStringParameters?.slug ||
    event.path?.match(/^\/ir\/([^/?#]+)/)?.[1] ||
    event.path?.match(/^\/(llamada)\/?$/)?.[1] ||
    "";
  const slug = decodeURIComponent(raw).trim().toLowerCase();
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ? slug : null;
}

function forwardedParams(event) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(event.queryStringParameters || {})) {
    if (key !== "slug" && typeof value === "string" && value) params.set(key, value.slice(0, 200));
  }
  return params;
}

function withParams(target, params) {
  const url = new URL(target);
  for (const [key, value] of params) {
    if (!url.searchParams.has(key)) url.searchParams.set(key, value);
  }
  return url.toString();
}

function referrerHost(event) {
  const referrer = event.headers?.referer || event.headers?.referrer;
  try {
    return referrer ? new URL(referrer).hostname.slice(0, 120) : null;
  } catch {
    return null;
  }
}

async function lookup(config, slug) {
  const response = await fetch(
    `${config.url}/rest/v1/short_links?select=target_url&slug=eq.${encodeURIComponent(slug)}&active=eq.true&limit=1`,
    { headers: { apikey: config.key, authorization: `Bearer ${config.key}`, accept: "application/json" } },
  );
  if (!response.ok) throw new Error(`supabase_${response.status}`);
  const rows = await response.json();
  return rows[0]?.target_url || null;
}

async function logClick(config, row) {
  const response = await fetch(`${config.url}/rest/v1/short_link_clicks`, {
    method: "POST",
    headers: {
      apikey: config.key,
      authorization: `Bearer ${config.key}`,
      "content-type": "application/json",
      prefer: "return=minimal",
    },
    body: JSON.stringify(row),
  });
  if (!response.ok) throw new Error(`supabase_${response.status}`);
}

function redirect(location) {
  return {
    statusCode: 302,
    headers: { location, "cache-control": "no-store", "x-robots-tag": "noindex" },
    body: "",
  };
}

export async function handler(event) {
  const slug = getSlug(event);
  const params = forwardedParams(event);
  const config = supabaseConfig();
  if (!slug || !config) return redirect(FALLBACK_URL);

  let target = null;
  try {
    target = await lookup(config, slug);
  } catch (error) {
    console.error("short_link_lookup_failed", slug, error.message);
  }

  await logClick(config, {
    slug,
    found: Boolean(target),
    referrer_host: referrerHost(event),
    ...Object.fromEntries(UTM_KEYS.map((key) => [key, params.get(key) || null])),
  }).catch((error) => console.error("short_link_log_failed", slug, error.message));

  // Unknown or disabled links never break: they land on the contact form or the home page.
  return redirect(target ? withParams(target, params) : FALLBACKS[slug] || FALLBACK_URL);
}
