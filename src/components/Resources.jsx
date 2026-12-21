import { useEffect, useState } from "react";
import { track } from "../analytics";
import { Gem, gemForSlug } from "./Gem";

import { RESOURCES_LINK } from "../resource-routes";

// Must match CONSENT_TEXT in netlify/functions/resources.js (stored as RGPD evidence).
const CONSENT_LABEL =
  "Quiero recibir la newsletter de velz con nuevos recursos y análisis. Puedo darme de baja en cualquier momento.";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];

function useApi(url) {
  const [state, setState] = useState({ status: "loading", data: null });

  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { headers: { accept: "application/json" }, signal: controller.signal })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        setState({ status: response.ok ? "ready" : response.status === 404 ? "not_found" : "error", data });
      })
      .catch((error) => {
        if (error.name !== "AbortError") setState({ status: "error", data: null });
      });
    return () => controller.abort();
  }, [url]);

  return state;
}

function Paragraphs({ text }) {
  if (!text) return null;
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => (
      <p className="legal-copy" key={paragraph}>
        {paragraph}
      </p>
    ));
}

function Hero({ eyebrow, title, intro, gem = null }) {
  return (
    <section className={`legal-hero resources-hero${gem ? " has-gem" : ""}`}>
      <div className="wrap resources-hero-inner">
        <div className="legal-wrap">
          <span className="ey">{eyebrow}</span>
          <h1 className="legal-title">{title}</h1>
          {intro ? <p className="legal-intro">{intro}</p> : null}
        </div>
        {gem}
      </div>
    </section>
  );
}

function StatusMessage({ children }) {
  return (
    <section className="legal-body">
      <div className="wrap legal-wrap">
        <p className="legal-copy">{children}</p>
      </div>
    </section>
  );
}

export function ResourcesIndexPage() {
  const { status, data } = useApi("/api/recursos");
  const resources = data?.resources || [];

  return (
    <main className="legal-page resources-page">
      <Hero
        eyebrow="Recursos"
        title="Plantillas y guías de los vídeos."
        intro="El material que uso en los vídeos de YouTube, listo para descargar. Deja tu email y te llega al momento."
      />
      {status === "loading" ? <StatusMessage>Cargando recursos…</StatusMessage> : null}
      {status === "error" ? <StatusMessage>No se han podido cargar los recursos. Recarga la página.</StatusMessage> : null}
      {status === "ready" && resources.length === 0 ? (
        <StatusMessage>Todavía no hay recursos publicados.</StatusMessage>
      ) : null}
      {resources.length > 0 ? (
        <section className="legal-body">
          <div className="wrap resource-grid">
            {resources.map((resource) => (
              <a className="resource-card" href={`${RESOURCES_LINK}/${resource.slug}`} key={resource.id}>
                <Gem name={gemForSlug(resource.slug)} />
                <h2 className="resource-card-title">{resource.title}</h2>
              </a>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}

function ResourceForm({ resource, onUnlock }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [company, setCompany] = useState("");
  const [state, setState] = useState({ status: "idle", message: "" });

  async function onSubmit(event) {
    event.preventDefault();
    setState({ status: "submitting", message: "" });

    const params = new URLSearchParams(window.location.search);
    const body = {
      name,
      email,
      marketing_consent: consent,
      company,
      referrer: document.referrer || null,
      ...Object.fromEntries(UTM_KEYS.map((key) => [key, params.get(key)])),
    };

    try {
      const response = await fetch(`/api/recursos/${encodeURIComponent(resource.slug)}`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setState({ status: "error", message: payload.message || "Algo ha fallado. Inténtalo de nuevo." });
        return;
      }
      track("generate_lead", {
        form_id: "resource-form",
        resource_slug: resource.slug,
        newsletter_opt_in: consent,
        utm_content: params.get("utm_content") || undefined,
      });
      setState({ status: "success", message: "" });
      onUnlock?.();
    } catch {
      setState({ status: "error", message: "No hay conexión. Inténtalo de nuevo." });
    }
  }

  if (state.status === "success") {
    return (
      <div className="resource-form resource-form-done" role="status">
        <span className="resource-unlocked">Desbloqueado</span>
        <h2 className="resource-form-title">Revisa tu email{name.trim() ? `, ${name.trim()}` : ""}.</h2>
        <p className="resource-form-copy">
          Te he enviado el enlace de descarga a <strong>{email}</strong>. Si no lo ves en un par de minutos, mira en
          promociones o spam.
        </p>
      </div>
    );
  }

  return (
    <form className="resource-form" onSubmit={onSubmit} noValidate={false}>
      <h2 className="resource-form-title">Recíbelo en tu email.</h2>
      <label className="lead-field">
        Nombre
        <input
          type="text"
          name="name"
          autoComplete="given-name"
          required
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Tu nombre"
        />
      </label>
      <label className="lead-field">
        Email
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="tu@empresa.com"
        />
      </label>
      {/* Honeypot: hidden from people, filled by bots. */}
      <label className="resource-hp" aria-hidden="true">
        Empresa
        <input
          type="text"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          value={company}
          onChange={(event) => setCompany(event.target.value)}
        />
      </label>
      <label className="resource-consent">
        <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
        <span>{CONSENT_LABEL}</span>
      </label>
      <button type="submit" className="lead-submit" disabled={state.status === "submitting"}>
        {state.status === "submitting" ? "Enviando…" : "Enviarme el recurso"}
      </button>
      <p className="lead-gdpr">
        Usaré tu nombre y tu email para enviarte este recurso y, solo si marcas la casilla, la newsletter. Consulta la{" "}
        <a href="/privacidad">política de privacidad</a>.
      </p>
      {state.status === "error" ? (
        <p className="lead-status error" role="alert">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

export function ResourcePage({ slug }) {
  const { status, data } = useApi(`/api/recursos/${encodeURIComponent(slug)}`);
  const resource = data?.resource;
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    if (resource) document.title = `velz — ${resource.title}`;
  }, [resource]);

  if (status === "loading") {
    return (
      <main className="legal-page resources-page">
        <Hero eyebrow="Recurso" title="Cargando…" />
      </main>
    );
  }

  if (!resource) {
    return (
      <main className="legal-page resources-page">
        <Hero
          eyebrow="Recurso"
          title={status === "not_found" ? "Este recurso no existe." : "No se ha podido cargar."}
          intro={status === "not_found" ? "Puede que el enlace esté mal o que el recurso ya no esté disponible." : "Recarga la página en unos segundos."}
        />
        <StatusMessage>
          <a href={RESOURCES_LINK}>Ver todos los recursos →</a>
        </StatusMessage>
      </main>
    );
  }

  return (
    <main className="legal-page resources-page">
      <Hero
        eyebrow={resource.format_label}
        title={resource.title}
        intro={resource.summary}
        gem={<Gem name={gemForSlug(resource.slug)} unlocked={unlocked} className="gem-hero" />}
      />
      <section className="legal-body">
        <div className="wrap resource-layout">
          <div className="resource-description">
            {resource.cover_image_url ? (
              <img className="resource-cover" src={resource.cover_image_url} alt="" />
            ) : null}
            <Paragraphs text={resource.description} />
            {resource.youtube_video_id ? (
              <p className="legal-copy">
                <a
                  href={`https://www.youtube.com/watch?v=${encodeURIComponent(resource.youtube_video_id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ver el vídeo en YouTube →
                </a>
              </p>
            ) : null}
          </div>
          <ResourceForm resource={resource} onUnlock={() => setUnlocked(true)} />
        </div>
      </section>
    </main>
  );
}
