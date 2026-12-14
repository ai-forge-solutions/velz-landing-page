import * as ReactRuntime from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useForm, ValidationError } from "@formspree/react";
import { track } from "./analytics";
import { PUBLIC_TOOL_METADATA } from "./tool-metadata";
import { ResourcePage, ResourcesIndexPage } from "./components/Resources";
import { RESOURCES_LINK, parseResourcePath } from "./resource-routes";
import { AuroraBackground } from "@/components/ui/aurora-background";
import velzSymbolSvg from "../assets/velz-symbol.svg?raw";
import miguelHeadshot from "../assets/miguel-headshot.webp";

const pasIntro = [
  "¿Te has fijado en que el panorama se ha vuelto extremadamente competitivo? Eso trae consigo muchos inconvenientes hoy en día. Los CPMs suben cada vez más. Los algoritmos de las redes sociales y las tendencias cambian de un mes para otro.",
  "Para colmo, la privacidad y la pérdida de señales hacen cada vez más difícil medir. Y no es trivial. Las plataformas no tienen en cuenta el resto de tu inversión ni ven lo que pasa en tu negocio. Se apuntan todas tus ventas. ¡Qué listas! ¿Cómo pueden las agencias o las plataformas medir su propia eficacia? ¿Te imaginas que en el colegio los niños se corrigiesen ellos mismos los exámenes? ¿Qué nota crees que se iban a poner? No tiene sentido.",
];

const services = [
  {
    key: "mmm",
    name: "MMM",
    kicker: "Marketing Mix Modeling",
    lead: "¿Quieres entender…",
    items: [
      "El impacto que han tenido tus medios (offline y online)",
      "El impacto de los medios de branding en tu caja",
      "El impacto de la competencia sobre tu negocio",
      "El impacto del precio de tu producto en tus ventas",
    ],
    more: [
      "Hacer un presupuesto con escenarios respaldados por evidencia matemática.",
      "Dónde escalar más porque todavía queda eficiencia desaprovechada.",
      "¿Qué momentos del año son los más interesantes?",
    ],
    closing: "Este es tu sitio.",
    note: "Mínimo 1M€ gastado al año.",
  },
  {
    key: "momentum",
    name: "Momentum",
    kicker: "Para el día a día.",
    items: [
      "Distingue entre tus ventas y las que te traen los canales.",
      "El antiscam de las plataformas.",
      "Optimiza por medio/campaña/anuncio para maximizar tu KPI.",
      "Se conecta directamente a tus canales y se actualiza de manera diaria.",
      "Capacidad de optimización automática.",
    ],
  },
];

const DS_NAMESPACE = "VeldDesignSystem_c12abb";
const CTA_LINK = "#cta";
const CONTACT_EMAIL = "miguel@velz.io";
const EMAIL_LINK = `mailto:${CONTACT_EMAIL}`;
const LEGAL_LINK = "/aviso-legal";
const PRIVACY_LINK = "/privacidad";
const GUIDES_LINK = "/guias";
const FORMSPREE_FORM_ID = import.meta.env.VITE_FORMSPREE_FORM_ID;
const revealViewport = { once: true, amount: 0.2 };
const HOME_LINK = "/";

const DEFAULT_META_TITLE = "Marketing Mix Modeling y medición de medios | velz";
const DEFAULT_META_DESCRIPTION =
  "Mide el impacto de tus medios online y offline, separa tus ventas de las que traen los canales y decide dónde invertir con escenarios de presupuesto.";

const legalSections = [
  {
    title: "Titular del sitio",
    paragraphs: [
      "Titular: Miguel Carmona Rodríguez, responsable de la marca Velz.",
      "NIF: 48118500Q.",
      "Domicilio: A Coruña, España.",
      "Email de contacto: miguel@velz.io.",
    ],
  },
  {
    title: "Objeto",
    paragraphs: [
      "La finalidad de este sitio es informar sobre los servicios de medición y análisis de marketing ofrecidos por Velz.",
      "El acceso al sitio atribuye la condición de usuario e implica la aceptación de este aviso legal y del resto de textos legales publicados aquí.",
    ],
  },
  {
    title: "Propiedad intelectual",
    paragraphs: [
      "Los contenidos de este sitio, incluyendo textos, diseño, símbolo de marca, estructura visual y materiales gráficos, están protegidos por la normativa de propiedad intelectual e industrial.",
      "No se permite su reproducción, distribución, transformación o comunicación pública sin autorización previa y por escrito del titular, salvo los usos permitidos por ley.",
    ],
  },
  {
    title: "Uso del sitio",
    paragraphs: [
      "El usuario se compromete a utilizar este sitio de forma lícita y a no realizar actuaciones que puedan dañar, sobrecargar o inutilizar la web o interferir con su funcionamiento normal.",
      "Velz podrá modificar, suspender o actualizar los contenidos del sitio en cualquier momento y sin previo aviso.",
    ],
  },
  {
    title: "Responsabilidad",
    paragraphs: [
      "Velz no garantiza la disponibilidad permanente del sitio ni la ausencia absoluta de errores, aunque aplicará medidas razonables para mantenerlo actualizado y operativo.",
      "La información publicada tiene carácter informativo y no constituye por sí sola asesoramiento jurídico, fiscal o financiero individualizado.",
    ],
  },
  {
    title: "Enlaces externos",
    paragraphs: [
      "Este sitio puede incluir enlaces a páginas de terceros. Velz no se responsabiliza de sus contenidos, políticas o prácticas una vez el usuario abandona esta web.",
    ],
  },
  {
    title: "Ley aplicable",
    paragraphs: [
      "Este aviso legal se interpreta conforme a la legislación española. Para cualquier controversia, las partes se someterán a los juzgados y tribunales que resulten competentes conforme a la normativa aplicable.",
    ],
  },
];

const privacySections = [
  {
    title: "Responsable del tratamiento",
    paragraphs: [
      "Responsable: Miguel Carmona, como titular de Velz.",
      "Contacto: miguel@velz.io.",
    ],
  },
  {
    title: "Qué datos se recogen",
    paragraphs: [
      "A través del formulario de contacto de esta web se recogen únicamente los datos que el usuario facilita de forma directa: nombre, email, web de la empresa y, opcionalmente, un mensaje.",
      "Al pedir un recurso descargable se recoge el nombre, el email, el recurso solicitado, la fuente de la visita (parámetros UTM y página de origen) y, si marcas la casilla, tu consentimiento para recibir la newsletter, con la fecha y el texto aceptado.",
      "No se solicitan categorías especiales de datos personales.",
    ],
  },
  {
    title: "Finalidad",
    paragraphs: [
      "Los datos del formulario de contacto se utilizan exclusivamente para revisar la solicitud, agendar una llamada y responder por email al usuario interesado.",
      "El email de un recurso descargable se usa para enviarte el enlace de descarga. Solo si marcas la casilla correspondiente se usa también para enviarte la newsletter de Velz, de la que puedes darte de baja en cualquier momento desde el enlace de cada envío.",
      "No se enviarán comunicaciones comerciales a quien no lo haya consentido expresamente.",
    ],
  },
  {
    title: "Base jurídica",
    paragraphs: [
      "La base jurídica del tratamiento es la aplicación de medidas precontractuales a petición del interesado y, en su caso, el consentimiento implícito al enviar voluntariamente el formulario de contacto.",
      "El envío de un recurso se basa en tu propia solicitud. La newsletter se basa en tu consentimiento expreso, que puedes retirar en cualquier momento sin que afecte a la licitud de lo anterior.",
    ],
  },
  {
    title: "Conservación",
    paragraphs: [
      "Los datos se conservarán durante el tiempo necesario para atender la solicitud y hacer seguimiento de la conversación iniciada por el usuario.",
      "Si no existe relación posterior, se eliminarán o anonimizarán en un plazo razonable de gestión interna.",
      "Los suscriptores de la newsletter se conservan mientras no se den de baja. El registro del consentimiento se guarda como prueba durante el tiempo en que puedan exigirse responsabilidades.",
    ],
  },
  {
    title: "Encargados y terceros",
    paragraphs: [
      "El formulario puede apoyarse en proveedores técnicos necesarios para su funcionamiento, como servicios de hosting o procesamiento del formulario.",
      "Para los recursos y la newsletter se usan Supabase (base de datos y almacenamiento de archivos, alojados en la UE), Resend (envío del email con el recurso y gestión de la newsletter), que actúan como encargados del tratamiento.",
      "No se cederán datos a terceros para finalidades comerciales propias, salvo obligación legal.",
    ],
  },
  {
    title: "Derechos del usuario",
    paragraphs: [
      "El usuario puede solicitar el acceso, rectificación, supresión, oposición, limitación del tratamiento o portabilidad de sus datos escribiendo a miguel@velz.io.",
      "Si considera que el tratamiento no es correcto, también puede presentar una reclamación ante la Agencia Española de Protección de Datos.",
    ],
  },
  {
    title: "Cookies y analítica",
    paragraphs: [
      "Esta web usa Google Analytics 4 (Google Ireland Limited) para medir de forma agregada qué páginas y guías se visitan, desde qué fuentes se llega y si se usa el formulario de contacto. Solo se activa si lo aceptas en el aviso de cookies; si lo rechazas o no eliges, no se carga.",
      "Si aceptas, Google Analytics instala las cookies _ga y _ga_<ID>, que distinguen visitas de forma seudónima y caducan a los 13 meses. Los enlaces privados de diagnóstico se envían sin su identificador. Google puede tratar estos datos fuera del Espacio Económico Europeo con las garantías previstas en sus condiciones de tratamiento de datos.",
      "Tu elección se guarda en el almacenamiento local del navegador para no volver a preguntarte. Puedes cambiarla en cualquier momento desde el enlace «Cookies» del pie de página.",
    ],
  },
];

const LEAD_MAGNET_STATUSES = {
  loading: "loading",
  ready: "ready",
  degraded: "degraded",
  notReady: "not_ready",
  manualReviewRequired: "manual_review_required",
  invalid: "invalid_token",
  expired: "expired_token",
  error: "error",
};

const INVENTORY_TOOL_COPY = {
  stockout_leak_score: {
    slug: "stockout-leak-score",
    title: "Dónde tu catálogo visible está filtrando demanda por falta de disponibilidad.",
    intro:
      "Miramos disponibilidad pública, variantes y patrones de stockout ya persistidos. No estimamos unidades internas ni ventas perdidas.",
    chartTitle: "Stockouts por producto observado",
    productTitle: "Productos con señal de stockout",
    metricLabels: {
      product_count: "Productos",
      variant_count: "Variantes",
      fully_out_of_stock_count: "Productos 100% agotados",
      partial_stockout_count: "Stockouts parciales",
      functional_stockout_count: "Stockouts funcionales",
      variant_stockout_pct: "% variantes agotadas",
      sample_size: "Muestra",
    },
  },
  discount_depth_analyzer: {
    slug: "discount-depth-analyzer",
    title: "Cuánto stock rebajado sigue visible en tu catálogo.",
    intro:
      "Separamos descuentos superficiales, medios y profundos usando precios públicos ya persistidos. No inferimos margen, cashflow ni velocidad real de venta.",
    chartTitle: "Profundidad de descuento",
    productTitle: "Productos rebajados que siguen disponibles",
    metricLabels: {
      catalog_product_count: "Productos",
      discounted_product_count: "Productos rebajados",
      discounted_products_pct: "% catálogo rebajado",
      average_discount_pct: "Descuento medio",
      min_discount_pct: "Descuento mínimo",
      max_discount_pct: "Descuento máximo",
      deep_discount_product_count: "Descuento profundo",
      discounted_and_available_count: "Rebajados disponibles",
    },
  },
};

function parseLeadMagnetPath(pathname) {
  const match = pathname.match(/^\/tools\/([^/]+)\/([^/]+)\/?$/);

  if (!match) {
    return null;
  }

  return {
    toolSlug: decodeURIComponent(match[1]),
    token: decodeURIComponent(match[2]),
  };
}

function parseToolHomePath(pathname) {
  const match = pathname.match(/^\/tools\/([^/]+)\/?$/);

  if (!match) {
    return null;
  }

  const toolSlug = decodeURIComponent(match[1]);
  const knownTool = Object.values(INVENTORY_TOOL_COPY).some((tool) => tool.slug === toolSlug);

  return knownTool ? { toolSlug } : null;
}

const symbolMarkup = velzSymbolSvg
  .replace('role="img"', "")
  .replace('aria-label="velz symbol"', 'aria-hidden="true" focusable="false"');

function BrandSymbol({ className, width = 72 }) {
  return (
    <span
      className={className}
      style={{ width }}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: symbolMarkup }}
    />
  );
}

function isStaticDocument() {
  return typeof window === "undefined" || Boolean(
    typeof document !== "undefined" && document.getElementById("root")?.hasAttribute?.("data-prerendered"),
  );
}

function Reveal({ children, className }) {
  const reduceMotion = useReducedMotion();
  const disableMotion =
    reduceMotion || (typeof navigator !== "undefined" && navigator.userAgent === "ReactSnap") || isStaticDocument();

  if (disableMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0.56, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={revealViewport}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function getPageConfig(pathname) {
  // Direct static-document requests must hydrate the same legal tree as SSR.
  pathname = pathname.replace(/^\/(privacidad|aviso-legal)\.html$/, "/$1");
  // Static tool documents are public homes, not private diagnostic tokens.
  pathname = pathname.replace(/^\/tools\/(stockout-leak-score|discount-depth-analyzer)\/index\.html$/, "/tools/$1");
  const leadMagnetRoute = parseLeadMagnetPath(pathname);
  const toolHomeRoute = parseToolHomePath(pathname);

  if (leadMagnetRoute) {
    return {
      key: "lead-magnet",
      title: "velz — Diagnóstico operativo",
      description: "Diagnóstico operativo privado de Velz para ecommerce.",
      canonical: `https://velz.io/tools/${encodeURIComponent(leadMagnetRoute.toolSlug)}/${encodeURIComponent(
        leadMagnetRoute.token,
      )}`,
      leadMagnetRoute,
    };
  }

  if (toolHomeRoute) {
    const metadata = PUBLIC_TOOL_METADATA[toolHomeRoute.toolSlug];
    return {
      key: "tool-home",
      title: metadata.title,
      description: metadata.description,
      canonical: `https://velz.io/tools/${encodeURIComponent(toolHomeRoute.toolSlug)}`,
      toolHomeRoute,
    };
  }

  const resourceRoute = parseResourcePath(pathname);
  if (resourceRoute) {
    const path = resourceRoute.slug ? `${RESOURCES_LINK}/${resourceRoute.slug}` : RESOURCES_LINK;
    return {
      key: resourceRoute.slug ? "resource" : "resources",
      title: "velz — Recursos",
      description: "Plantillas y guías de los vídeos de velz sobre medición de marketing y ecommerce.",
      canonical: `https://velz.io${path}`,
      resourceRoute,
    };
  }

  if (pathname === LEGAL_LINK) {
    return {
      key: "legal",
      title: "velz — Aviso legal",
      description: "Aviso legal de Velz y condiciones de uso del sitio web.",
      canonical: `https://velz.io${LEGAL_LINK}`,
    };
  }

  if (pathname === PRIVACY_LINK) {
    return {
      key: "privacy",
      title: "velz — Privacidad",
      description: "Política de privacidad de Velz para solicitudes enviadas desde la web.",
      canonical: `https://velz.io${PRIVACY_LINK}`,
    };
  }

  return {
    key: "landing",
    title: DEFAULT_META_TITLE,
    description: DEFAULT_META_DESCRIPTION,
    canonical: "https://velz.io/",
  };
}

// Transparent header at the top of the page; gains a light backdrop once content scrolls under it.
function useNavScrolled() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return scrolled;
}

function SiteShell({ children }) {
  const navScrolled = useNavScrolled();

  return (
    <>
      <nav className={navScrolled ? "is-scrolled" : undefined}>
        <a href={HOME_LINK} className="wm nav-home">
          velz
        </a>
        <a href={HOME_LINK} className="nav-a">
          Volver al inicio →
        </a>
      </nav>

      {children}

      <footer>
        <a href={HOME_LINK} className="wm footer-wm">
          velz
        </a>
        <div className="fr">
          <a href={EMAIL_LINK} className="fe">
            {CONTACT_EMAIL}
          </a>
          <a href={RESOURCES_LINK} className="fl">
            Recursos
          </a>
          <a href={GUIDES_LINK} className="fl">
            Guías
          </a>
          <a href={LEGAL_LINK} className="fl">
            Aviso legal
          </a>
          <a href={PRIVACY_LINK} className="fl">
            Privacidad
          </a>
          <a href={PRIVACY_LINK} className="fl" data-cookie-settings>
            Cookies
          </a>
        </div>
      </footer>
    </>
  );
}

function LegalLayout({ eyebrow, title, intro, sections }) {
  return (
    <SiteShell>
      <main className="legal-page">
        <section className="legal-hero">
          <div className="wrap legal-wrap">
            <span className="ey">{eyebrow}</span>
            <h1 className="legal-title">{title}</h1>
            <p className="legal-intro">{intro}</p>
          </div>
        </section>

        <section className="legal-body">
          <div className="wrap legal-wrap legal-stack">
            {sections.map((section) => (
              <article className="legal-section" key={section.title}>
                <h2 className="legal-section-title">{section.title}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p className="legal-copy" key={paragraph}>
                    {paragraph}
                  </p>
                ))}
              </article>
            ))}
          </div>
        </section>
      </main>
    </SiteShell>
  );
}

function getStatusCopy(status) {
  if (status === LEAD_MAGNET_STATUSES.ready) {
    return {
      label: "Ready",
      title: "Tu diagnóstico está listo.",
      body: "Estos bloques están respaldados por fuentes disponibles y limitaciones explícitas.",
    };
  }

  if (status === LEAD_MAGNET_STATUSES.degraded) {
    return {
      label: "Degraded",
      title: "Tu diagnóstico está parcialmente listo.",
      body: "Mostramos solo las señales soportadas y ocultamos cualquier claim que necesite una fuente pendiente.",
    };
  }

  if (status === LEAD_MAGNET_STATUSES.manualReviewRequired) {
    return {
      label: "Manual review",
      title: "Este diagnóstico necesita revisión antes de publicarse.",
      body: "Hay ambigüedades que no deben convertirse en claims automáticos sin revisión humana.",
    };
  }

  if (status === LEAD_MAGNET_STATUSES.invalid) {
    return {
      label: "Token inválido",
      title: "Este enlace no es válido.",
      body: "Comprueba que has abierto el enlace completo o responde al email desde el que recibiste el diagnóstico.",
    };
  }

  if (status === LEAD_MAGNET_STATUSES.expired) {
    return {
      label: "Token expirado",
      title: "Este diagnóstico ha caducado.",
      body: "El snapshot público ya no debería enseñarse sin refrescar datos y contexto.",
    };
  }

  if (status === LEAD_MAGNET_STATUSES.error) {
    return {
      label: "Error",
      title: "No he podido cargar este diagnóstico.",
      body: "Prueba de nuevo en unos minutos o responde al email desde el que recibiste el enlace.",
    };
  }

  return {
    label: "Not ready",
    title: "Tu diagnóstico aún se está preparando.",
    body: "El enlace es válido, pero todavía no hay un payload público seguro para enseñar.",
  };
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function toPercent(value) {
  return typeof value === "number" ? `${value.toFixed(value % 1 === 0 ? 0 : 1)}%` : value;
}

function formatLeadMetric(value) {
  if (value === null || value === undefined) {
    return "—";
  }

  if (typeof value === "number") {
    return Number.isInteger(value) ? value.toLocaleString("es-ES") : value.toLocaleString("es-ES", { maximumFractionDigits: 1 });
  }

  return String(value).replaceAll("_", " ");
}

function claimLevel(claimSafety) {
  return claimSafety?.level || claimSafety || "hard_fact";
}

function normalizeInventoryPayload(payload) {
  if (payload?.version !== "inventory_lead_magnet_payload_v1") {
    return payload;
  }

  const toolCopy = INVENTORY_TOOL_COPY[payload.tool_key] || INVENTORY_TOOL_COPY.stockout_leak_score;
  const summaryMetrics = payload.summary_metrics || {};
  const metricBlocks = Object.entries(summaryMetrics)
    .filter(([, value]) => !Array.isArray(value) && value !== null && value !== undefined)
    .slice(0, 4)
    .map(([key, value]) => ({
      title: toolCopy.metricLabels?.[key] || key.replaceAll("_", " "),
      body: key.endsWith("_pct") ? toPercent(value) : formatLeadMetric(value),
      claim_safety: "hard_fact",
    }));
  const sectionBlocks = asArray(payload.sections).flatMap((section) =>
    asArray(section.cards)
      .filter((card) => card.public !== false)
      .map((card) => ({
        title: card.title,
        body: card.body,
        claim_safety: claimLevel(card.claim_safety),
      })),
  );
  const discountBuckets = asArray(payload.discount_depth?.buckets).map((bucket) => ({
    label: bucket.label,
    value: bucket.product_count,
    subvalue: `${bucket.available_product_count || 0} disponibles`,
  }));
  const stockoutRows = asArray(payload.stockout?.product_cards).map((product) => ({
    label: product.title,
    value:
      asArray(product.variant_availability).filter((variant) => variant.available === false).length ||
      (product.partial_stockout ? 1 : 0),
    subvalue: product.availability_status?.replaceAll("_", " "),
  }));
  const productRows =
    payload.tool_key === "discount_depth_analyzer"
      ? asArray(payload.discount_depth?.deep_discount_products).map((product) => ({
          title: product.title,
          meta: `${toPercent(product.discount_pct)} descuento · ${product.available ? "disponible" : "sin disponibilidad pública"}`,
          href: product.url,
          claim_safety: claimLevel(product.claim_safety),
        }))
      : asArray(payload.stockout?.product_cards).map((product) => ({
          title: product.title,
          meta: `${product.availability_status?.replaceAll("_", " ")} · patrón ${product.pattern_scope?.replaceAll("_", " ")}`,
          href: product.url,
          claim_safety: claimLevel(product.claim_safety),
        }));

  return {
    ...payload,
    tool_slug: toolCopy.slug,
    headline: toolCopy.title,
    intro: toolCopy.intro,
    summary_blocks: [...metricBlocks, ...sectionBlocks].slice(0, 6),
    evidence: asArray(payload.evidence_items).map((item) => ({
      label: item.title,
      value: item.body,
      claim_safety: claimLevel(item.claim_safety),
    })),
    limitations: asArray(payload.public_limitations).map((limitation) => limitation.message || limitation),
    render_chart: {
      title: toolCopy.chartTitle,
      rows: payload.tool_key === "discount_depth_analyzer" ? discountBuckets : stockoutRows,
    },
    render_products: {
      title: toolCopy.productTitle,
      rows: productRows,
    },
    cta: {
      label: "Responder a Velz →",
      href: `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Diagnóstico Velz ${payload.brand?.domain || ""}`)}`,
    },
  };
}

function getLeadMagnetStatus(payload, fallbackStatus) {
  if (payload?.status && Object.values(LEAD_MAGNET_STATUSES).includes(payload.status)) {
    return payload.status;
  }

  return fallbackStatus;
}

function ProductPhoto({ product, className = "report-product-photo" }) {
  const src = product?.image_url || product?.image || product?.featured_image || product?.featured_image_url;

  if (src) {
    return <img className={className} src={src} alt={product?.title || "Foto del producto"} loading="lazy" />;
  }

  return (
    <div className={`${className} report-product-photo-placeholder`} aria-label="Foto del producto no disponible">
      <span>foto del<br />producto</span>
    </div>
  );
}

function ReportShell({ children, toolLabel = "Nuevo análisis" }) {
  return (
    <main className="report-page">
      <button className="report-print" type="button" onClick={() => window.print()}>
        Print
      </button>
      <header className="lead-nav" aria-label="Velz report header">
        <a href={HOME_LINK} className="lead-logo" aria-label="Velz home">
          <span className="lead-logo-plus" aria-hidden="true">+</span>
          <span>velz</span>
        </a>
        <p className="lead-nav-right">{toolLabel}</p>
      </header>
      {children}
    </main>
  );
}

function SectionEyebrow({ children, tone }) {
  return <div className={`report-eyebrow ${tone ? `report-eyebrow-${tone}` : ""}`}>{children}</div>;
}

function normalizeToolLabel(toolKey) {
  return (toolKey || "diagnóstico").replaceAll("_", " ").toUpperCase();
}

function getPrimaryProduct(payload) {
  const discountProduct = asArray(payload.discount_depth?.deep_discount_products)[0];
  const stockoutProduct = asArray(payload.stockout?.product_cards)[0];
  const evidenceProduct = asArray(payload.evidence_items).find((item) => item.image_url || item.title);
  return discountProduct || stockoutProduct || evidenceProduct || {};
}

function metricValue(metrics, key, fallback = 0) {
  const value = metrics?.[key];
  return typeof value === "number" ? value : fallback;
}

function SeverityBadge({ children, tone = "warning" }) {
  return <span className={`report-severity report-severity-${tone}`}>{children}</span>;
}

function InsightMetricCard({ eyebrow, value, children, tone = "neutral" }) {
  return (
    <article className={`report-insight-card report-insight-${tone}`}>
      <span>{eyebrow}</span>
      <strong>{value}</strong>
      <p>{children}</p>
    </article>
  );
}

function formatCohortLabel(label = "") {
  return label
    .replace("<30 days", "<30 días")
    .replace("1-3 months", "1–3 meses")
    .replace("3-6 months", "3–6 meses")
    .replace("6-12 months", "6–12 meses")
    .replace(">12 months", ">12 meses")
    .replace(" months", " meses");
}

function ReportFooter({ limitations = [], variantCoverage = 40 }) {
  return (
    <footer className="report-footer">
      <SectionEyebrow>Hipótesis</SectionEyebrow>
      <p className="report-hypothesis">
        "Esto apunta a una oportunidad operativa visible en tu catálogo público. No es una predicción de ventas: es una señal para priorizar qué mirar primero."
      </p>

      {limitations.length > 0 ? (
        <>
          <SectionEyebrow>Qué no vemos</SectionEyebrow>
          <ul className="report-limitations">
            {limitations.slice(0, 4).map((limitation) => (
              <li key={limitation}>{limitation}</li>
            ))}
          </ul>
        </>
      ) : null}

      <SectionEyebrow>Cuánto vemos de la foto completa <span className="report-info">i</span></SectionEyebrow>
      <div className="report-coverage" aria-label={`Cobertura aproximada ${variantCoverage}%`}>
        <span style={{ width: `${Math.max(Math.min(variantCoverage, 100), 4)}%` }} />
        <strong>{variantCoverage}%</strong>
      </div>

      <div className="report-made-by">
        <div>
          <BrandSymbol className="report-made-symbol" width={44} />
          <strong>Hecho por Velz. Miramos tiendas online y contamos lo que vemos.</strong>
        </div>
        <p>Datos de catálogo público. No tocamos nada privado tuyo.</p>
        <p>
          ¿Quieres cruzar esto con tus ventas y tu caja de verdad? <a href={EMAIL_LINK}>{CONTACT_EMAIL}</a>
        </p>
      </div>
    </footer>
  );
}

function DiscountDepthReport({ payload, apiState, route }) {
  const metrics = payload.summary_metrics || {};
  const detail = payload.discount_depth || {};
  const product = getPrimaryProduct(payload);
  const buckets = asArray(detail.buckets);
  const cohorts = asArray(detail.age_cohorts);
  const products = asArray(detail.deep_discount_products);
  const maxDiscount = metricValue(metrics, "max_discount_pct", product.discount_pct || 0);
  const discountedPct = metricValue(metrics, "discounted_products_pct", 0);
  const deepCount = metricValue(metrics, "deep_discount_product_count", products.length);
  const availableCount = metricValue(metrics, "discounted_and_available_count", detail.discounted_available_product_count || 0);
  const oldPrice = product.compare_at_price ? `${formatLeadMetric(product.compare_at_price)}€` : "";
  const price = product.price ? `${formatLeadMetric(product.price)}€` : "";
  const primaryAge = product.product_age_months || product.age_months || 14;

  return (
    <ReportShell toolLabel="Nuevo análisis">
      <div className="report-wrap">
        <header className="report-tool-hero">
          <SectionEyebrow>{normalizeToolLabel(payload.tool_key)}</SectionEyebrow>
          <h1>¿Cuánto stock rebajado lleva meses sin moverse?</h1>
          <p>
            Miramos el catálogo público de {payload.brand?.domain || payload.brand?.name || "tu tienda"} y separamos el descuento que funciona del que no.
            Sin registrarte, sin tocar nada privado.
          </p>
        </header>

        <section className="report-card report-product-hero report-product-hero-v2">
          <ProductPhoto product={product} />
          <div className="report-product-copy">
            <div className="report-title-line">
              <h1>{product.title || "Producto con descuento profundo"}</h1>
              <span className="report-pill report-pill-muted">disponible</span>
            </div>
            <p className="report-muted">Listado hace {primaryAge} meses · entre los productos más longevos aún disponibles.</p>
            <div className="report-hero-metric-row">
              <span className="report-hero-discount">{toPercent(product.discount_pct || maxDiscount)} off</span>
              <p>Señal de stock que no rota sin cambiar el contenido del diagnóstico.</p>
            </div>
            <p className="report-price-line"><span>{oldPrice}</span> <strong>{price}</strong></p>
          </div>
        </section>

        <SectionEyebrow>Qué tipo de problema tienes</SectionEyebrow>
        <section className="report-card report-problem-card report-problem-card-gold">
          <div>
            <SectionEyebrow tone="gold">Problema de catálogo</SectionEyebrow>
            <h2>Parte del catálogo no está validando demanda.</h2>
            <p>Del catálogo con más de 6 meses, una parte sigue con descuento — el problema no es solo el precio, es que el producto no encontró demanda.</p>
          </div>
          <div className="report-health">
            <span>Inventory Health</span>
            <strong>{Math.max(0, Math.round(100 - discountedPct))}</strong><em>/100</em>
          </div>
        </section>

        <SectionEyebrow>Qué está pasando en tu catálogo</SectionEyebrow>
        <div className="report-two-col report-analysis-grid">
          <section className="report-card report-depth-card">
            <h3>Descuento por profundidad</h3>
            <div className="report-stacked-bar">
              {buckets.map((bucket) => {
                const total = buckets.reduce((sum, item) => sum + (item.product_count || 0), 0) || 1;
                const pct = ((bucket.product_count || 0) / total) * 100;
                return <span key={bucket.key} className={`bucket-${bucket.key}`} style={{ width: `${pct}%` }} />;
              })}
            </div>
            <div className="report-bucket-legend">
              {buckets.map((bucket) => (
                <span key={bucket.key} className={`bucket-label bucket-${bucket.key}`}>{bucket.label.replace(/[()]/g, "")} · {bucket.product_count || 0}</span>
              ))}
            </div>
            <div className="report-mini-meter">
              <span>&gt;6 meses en catálogo</span>
              <strong>{Math.min(100, Math.max(0, Math.round(availableCount / Math.max(metricValue(metrics, "catalog_product_count", availableCount || 1), 1) * 100)))}%</strong>
              <div><i style={{ width: `${Math.min(100, Math.max(8, availableCount / Math.max(metricValue(metrics, "catalog_product_count", availableCount || 1), 1) * 100))}%` }} /></div>
            </div>
          </section>

          <section className="report-card report-narrative-card report-insight-grid">
            <InsightMetricCard eyebrow="Catálogo rebajado" value={toPercent(discountedPct)} tone="neutral">
              Tiene precio por debajo de su ancla pública.
            </InsightMetricCard>
            <InsightMetricCard eyebrow="Problema real" value={deepCount} tone="critical">
              Productos están en descuento profundo.
            </InsightMetricCard>
            <InsightMetricCard eyebrow="Warning" value={availableCount} tone="warning">
              Productos rebajados todavía se pueden comprar.
            </InsightMetricCard>
          </section>
        </div>

        <div className="report-black-callout"><span>!</span><p>Descuento profundo + disponible: revisa si es liquidación táctica o stock que no rota.</p></div>

        {cohorts.length > 0 ? (
          <>
            <SectionEyebrow>Por antigüedad · % disponible y descuento medio</SectionEyebrow>
            <section className="report-card report-monthly-chart" aria-label="Descuento medio por antigüedad">
              <div className="report-gradient-scale"><span>0%</span><span>medio</span><span>profundo</span></div>
              <div className="report-bars-vertical">
                {cohorts.slice(0, 10).map((cohort) => {
                  const total = cohort.product_count || 1;
                  const discounted = cohort.discounted_product_count || 0;
                  const deep = cohort.deep_discount_product_count || 0;
                  const pct = Math.round((discounted / total) * 100);
                  const height = Math.min(100, Math.max(8, pct));
                  const hot = deep >= 7 || pct >= 80;
                  return (
                    <article className="report-vbar-item" key={cohort.key}>
                      <strong>{pct}%</strong>
                      <span className={hot ? "hot" : ""} style={{ height: `${height}%` }} />
                      <em>{formatCohortLabel(cohort.label)}</em>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        ) : null}

        {products.length > 0 ? (
          <>
            <SectionEyebrow>Productos a eliminar · por dónde empezar</SectionEyebrow>
            <section className="report-card report-product-list">
              {products.slice(0, 8).map((item, index) => (
                <article className="report-product-row" key={`${item.product_id || item.title}-${index}`}>
                  <div className="report-row-identity">
                    <span className={`report-rank ${index < 3 ? "critical" : ""}`}>{index + 1}</span>
                    <ProductPhoto product={item} className="report-row-photo" />
                    <div className="report-row-main">
                      <h3>{item.title}</h3>
                      <p>mismo lote · {item.product_age_cohort?.replaceAll("_", " ") || "antigüedad desconocida"}</p>
                      <SeverityBadge tone={index < 3 ? "critical" : "warning"}>{index < 3 ? "Crítico" : "Alto"}</SeverityBadge>
                    </div>
                  </div>
                  <div className="report-row-metrics"><span>{toPercent(item.discount_pct)}</span><em>Disponible</em>{item.compare_at_price ? <small>{formatLeadMetric(item.compare_at_price)}€ ancla</small> : null}</div>
                </article>
              ))}
            </section>
          </>
        ) : null}

        <div className="report-black-callout report-conclusion"><SectionEyebrow>Conclusión</SectionEyebrow><p>Tu catálogo parece depender de descuentos para mover productos que no están rotando.</p></div>
        <ReportFooter limitations={payload.limitations} variantCoverage={40} />
      </div>
    </ReportShell>
  );
}

function stockoutOptionLabel(variant, index) {
  const optionName = variant?.option_name && variant.option_name !== "unknown" ? String(variant.option_name).trim() : "Opción";
  const optionValue = variant?.option_value || variant?.normalized_option || variant?.normalized_size;

  if (!optionValue || optionValue === "unknown") {
    return `${optionName} ${index + 1}`;
  }

  return `${optionName} ${optionValue}`;
}

function getStockoutColumns(products, primaryProduct) {
  const sourceProducts = [primaryProduct, ...products].filter(Boolean);
  const labels = [];

  for (const item of sourceProducts) {
    for (const [index, variant] of asArray(item.variant_availability).entries()) {
      const label = stockoutOptionLabel(variant, index);
      if (!labels.includes(label)) {
        labels.push(label);
      }
    }
  }

  return labels.slice(0, 11).length > 0 ? labels.slice(0, 11) : ["Variante 1", "Variante 2"];
}

function productUnavailableLabels(product) {
  return new Set(
    asArray(product?.variant_availability)
      .map((variant, index) => ({ label: stockoutOptionLabel(variant, index), available: variant.available }))
      .filter((variant) => variant.available === false)
      .map((variant) => variant.label),
  );
}

function stockoutProductCategory(product) {
  return product?.product_type || product?.category || product?.type || "Sin categoría en el payload";
}

function getStockoutCategoryGroups(stockout) {
  const providedGroups = asArray(stockout?.category_groups)
    .map((group) => ({
      ...group,
      category: group.category || group.product_type || group.type || "Otros productos",
      products: asArray(group.products),
    }))
    .filter((group) => group.products.length > 0);

  if (providedGroups.length > 0) {
    return combineSmallStockoutGroups(providedGroups);
  }

  const grouped = new Map();
  for (const product of asArray(stockout?.product_cards)) {
    const category = stockoutProductCategory(product);
    const current = grouped.get(category) || {
      category,
      product_count: 0,
      affected_product_count: 0,
      fully_out_of_stock_count: 0,
      products: [],
    };
    current.product_count += 1;
    current.affected_product_count += 1;
    if (product.fully_out_of_stock) current.fully_out_of_stock_count += 1;
    current.products.push(product);
    grouped.set(category, current);
  }

  return combineSmallStockoutGroups(Array.from(grouped.values()));
}

function combineSmallStockoutGroups(groups) {
  const largeGroups = groups.filter((group) => Number(group.product_count || group.products?.length || 0) >= 6);
  const smallGroups = groups.filter((group) => Number(group.product_count || group.products?.length || 0) < 6);

  if (smallGroups.length === 0) {
    return largeGroups;
  }

  return [
    ...largeGroups,
    {
      category: "Otros productos",
      product_count: smallGroups.reduce((sum, group) => sum + Number(group.product_count || group.products?.length || 0), 0),
      affected_product_count: smallGroups.reduce((sum, group) => sum + Number(group.affected_product_count || group.products?.length || 0), 0),
      fully_out_of_stock_count: smallGroups.reduce((sum, group) => sum + Number(group.fully_out_of_stock_count || 0), 0),
      products: smallGroups.flatMap((group) => asArray(group.products)),
      combined_from: smallGroups.map((group) => group.category).filter(Boolean),
    },
  ];
}

function stockoutProductUnavailableCount(product) {
  const explicit = Number(product?.oos_variants);
  if (Number.isFinite(explicit)) return explicit;
  return productUnavailableLabels(product).size;
}

function stockoutStatusLabel(product) {
  if (product?.fully_out_of_stock) return "agotado total";
  if (product?.functional_stockout) return "agotado funcional";
  if (product?.partial_stockout) return "stockout parcial";
  return "sin señal";
}

function StockoutCategoryBlock({ group, index }) {
  const [expanded, setExpanded] = useState(false);
  const products = asArray(group.products);
  const optionLabels = getStockoutColumns(products, products[0]);
  const visibleProducts = expanded ? products : products.slice(0, 10);
  const affectedCount = group.affected_product_count || products.filter((item) => item.fully_out_of_stock || item.partial_stockout || item.functional_stockout).length;
  const productCount = group.product_count || products.length || affectedCount;
  const systemicCategory = productCount >= 6 && affectedCount >= 3 && Math.round((affectedCount / Math.max(productCount, 1)) * 100) >= 50;
  const fullyOut = group.fully_out_of_stock_count || products.filter((product) => product.fully_out_of_stock).length;
  const remaining = Math.max(0, products.length - visibleProducts.length);
  const gridTemplate = `minmax(210px, 1.45fr) repeat(${optionLabels.length}, minmax(42px, 1fr))`;

  return (
    <article className="report-stockout-type-block">
      <header className="report-stockout-type-head">
        <div>
          <h3>{group.category}</h3>
          {systemicCategory ? <span className="report-pill report-pill-red">sistémico</span> : null}
        </div>
        <p><strong>{affectedCount}</strong> señales en esta línea</p>
      </header>

      <div className="report-category-denominator">
        <span>{productCount} producto{productCount === 1 ? "" : "s"} revisado{productCount === 1 ? "" : "s"} en esta línea</span>
        <em>{fullyOut} agotado{fullyOut === 1 ? "" : "s"} total{fullyOut === 1 ? "" : "es"}</em>
      </div>

      <div className="report-size-summary report-size-summary-dynamic" style={{ gridTemplateColumns: gridTemplate }}>
        <span>Fugas claras por variante</span>
        {optionLabels.map((label) => {
          const unavailableCount = products.filter((item) => productUnavailableLabels(item).has(label)).length;
          const pct = productCount ? Math.round((unavailableCount / productCount) * 100) : 0;
          return (
            <strong
              key={label}
              className={pct > 0 ? "hot" : ""}
              title={`${label}: no disponible en ${unavailableCount} de ${productCount} productos de ${group.category}`}
            >
              {pct}%
            </strong>
          );
        })}
      </div>

      <div className="report-matrix-grid report-matrix-grid-dynamic" style={{ gridTemplateColumns: gridTemplate }}>
        <span />
        {optionLabels.map((label) => <b key={label}>{label}</b>)}
        {visibleProducts.map((item, rowIndex) => {
          const unavailableSet = productUnavailableLabels(item);
          return (
            <ReactRuntime.Fragment key={item.product_id || item.title || `${index}-${rowIndex}`}>
              <em title={item.title}>{item.title || `Producto ${rowIndex + 1}`}</em>
              {optionLabels.map((label) => (
                <i
                  key={`${rowIndex}-${label}`}
                  className={unavailableSet.has(label) ? "out" : ""}
                  title={`${item.title || "Producto"} · ${label}: ${unavailableSet.has(label) ? "agotada/no disponible" : "disponible"}`}
                />
              ))}
            </ReactRuntime.Fragment>
          );
        })}
      </div>

      <div className="report-stockout-products-row">
        {visibleProducts.slice(0, 12).map((product) => (
          <a href={product.url} key={product.product_id || product.title} target="_blank" rel="noreferrer" title={product.title}>
            {product.title}
          </a>
        ))}
      </div>

      {remaining > 0 && !expanded ? (
        <div className="report-stockout-expand-row">
          <span>…y el mismo patrón en otros {remaining} modelos.</span>
          <button type="button" onClick={() => setExpanded(true)}>Ver los {products.length} modelos</button>
        </div>
      ) : null}
      {expanded ? (
        <button className="report-stockout-collapse" type="button" onClick={() => setExpanded(false)}>Ocultar</button>
      ) : null}
    </article>
  );
}

function StockoutLeakReport({ payload }) {
  const metrics = payload.summary_metrics || {};
  const stockout = payload.stockout || {};
  const products = asArray(stockout.product_cards);
  const groups = getStockoutCategoryGroups(stockout);
  const product = getPrimaryProduct(payload);
  const optionLabels = getStockoutColumns(products, product);
  const primaryUnavailableSet = productUnavailableLabels(product);
  const catalogProductCount = metricValue(metrics, "product_count", stockout.all_product_count || products.length);
  const variantCount = metricValue(metrics, "variant_count", metrics.sample_size || 0);
  const fullyOutCount = metricValue(metrics, "fully_out_of_stock_count", products.filter((item) => item.fully_out_of_stock).length);
  const affectedCount = stockout.affected_product_count || products.length;
  const statusText = stockoutStatusLabel(product);

  return (
    <ReportShell toolLabel="Nuevo análisis">
      <div className="report-wrap report-stockout-wrap">
        <SectionEyebrow>{normalizeToolLabel(payload.tool_key)} · {payload.brand?.domain || payload.brand?.name || "catálogo"}</SectionEyebrow>

        <section className="report-card report-stockout-hero report-stockout-hero-v2 report-stockout-draft-hero">
          <div className="report-stockout-title-row">
            <ProductPhoto product={product} />
            <div>
              <h1>{fullyOutCount > 0 ? `Tienes ${formatLeadMetric(fullyOutCount)} productos 100% agotados en el catálogo observado.` : "Tienes disponibilidad incompleta en el catálogo observado."}</h1>
              <p className="report-muted">
                Hemos revisado {formatLeadMetric(catalogProductCount)} productos del catálogo público y hemos encontrado {formatLeadMetric(fullyOutCount)} sin ninguna variante disponible.
              </p>
            </div>
            <span className="report-pill report-pill-gold">warning</span>
          </div>
          <div className="report-size-row report-option-row">
            {optionLabels.map((label) => {
              const unavailable = primaryUnavailableSet.has(label);
              return <span key={label} className={unavailable ? "size-unavailable size-hot" : ""}>{label}</span>;
            })}
          </div>
          <div className="report-stockout-legend"><span className="legend-out" /> agotada/no disponible <span /> disponible</div>
        </section>

        <SectionEyebrow>Los tres ejes</SectionEyebrow>
        <div className="report-two-col report-kpi-row report-insight-grid report-stockout-metrics-grid">
          <InsightMetricCard eyebrow="Catálogo analizado" value={formatLeadMetric(catalogProductCount)} tone="neutral">
            Productos revisados en la tienda.
          </InsightMetricCard>
          <InsightMetricCard eyebrow="Variantes observadas" value={formatLeadMetric(variantCount)} tone="neutral">
            Formatos/opciones visibles en el catálogo.
          </InsightMetricCard>
          <InsightMetricCard eyebrow="Productos 100% agotados" value={formatLeadMetric(fullyOutCount)} tone="critical">
            Productos sin ninguna variante disponible.
          </InsightMetricCard>
        </div>

        <SectionEyebrow>Dónde está tu problema, por categoría de producto</SectionEyebrow>
        <section className="report-card report-stockout-matrix report-stockout-by-category">
          <h2>
            {affectedCount} productos con señal dentro de {formatLeadMetric(catalogProductCount)} productos analizados.
          </h2>
          <p className="report-muted report-stockout-denominator-note">
            Primero miramos el tamaño de la foto completa; después señalamos dónde se concentra el problema para que sepas por dónde empezar.
          </p>

          {groups.length > 0 ? groups.map((group, index) => (
            <StockoutCategoryBlock group={group} index={index} key={`${group.category}-${index}`} />
          )) : (
            <p className="report-muted">No hay categorías con señal pública suficiente para pintar la matriz.</p>
          )}

          <div className="report-matrix-legend"><span className="out" /> agotada/no disponible <span /> disponible</div>
        </section>

        <SectionEyebrow>El caso más claro de tu catálogo</SectionEyebrow>
        <section className="report-card report-product-hero report-stockout-product-proof">
          <ProductPhoto product={product} />
          <div className="report-product-copy">
            <div className="report-title-line">
              <h1>{product.title || "Producto con señal de stockout"}</h1>
              <span className="report-pill report-pill-red">{statusText}</span>
            </div>
            <p className="report-muted">
              {stockoutProductCategory(product)} · {stockoutProductUnavailableCount(product)} de {product.total_variants || asArray(product.variant_availability).length || 1} variantes no disponibles.
            </p>
          </div>
        </section>

        <ReportFooter limitations={payload.limitations} variantCoverage={Math.min(100, Math.max(4, Math.round((variantCount / Math.max(variantCount, 1)) * 40)))} />
      </div>
    </ReportShell>
  );
}

function toolCopyFromSlug(toolSlug) {
  return Object.entries(INVENTORY_TOOL_COPY).find(([, config]) => config.slug === toolSlug) || ["stockout_leak_score", INVENTORY_TOOL_COPY.stockout_leak_score];
}

function ToolHomePage({ route }) {
  const [toolKey, toolCopy] = useMemo(() => toolCopyFromSlug(route.toolSlug), [route.toolSlug]);
  const [query, setQuery] = useState("");
  const [state, setState] = useState({ status: LEAD_MAGNET_STATUSES.loading, results: [] });

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setState((current) => ({ ...current, status: LEAD_MAGNET_STATUSES.loading }));
      try {
        const response = await fetch(
          `/api/lead-magnets/search?tool=${encodeURIComponent(route.toolSlug)}&q=${encodeURIComponent(query)}`,
          { headers: { Accept: "application/json" }, signal: controller.signal },
        );
        const payload = await response.json();
        if (!cancelled) {
          setState({
            status: response.ok ? LEAD_MAGNET_STATUSES.ready : LEAD_MAGNET_STATUSES.error,
            results: Array.isArray(payload.results) ? payload.results : [],
            source: payload.source,
            warning: payload.warning,
          });
        }
      } catch (error) {
        if (!cancelled && error.name !== "AbortError") {
          setState({ status: LEAD_MAGNET_STATUSES.error, results: [] });
        }
      }
    }, query ? 180 : 0);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [query, route.toolSlug]);

  return (
    <ReportShell toolLabel="Tools">
      <div className="report-wrap tool-home-wrap">
        <header className="report-tool-hero tool-home-hero">
          <SectionEyebrow>{normalizeToolLabel(toolKey)}</SectionEyebrow>
          <h1>{toolCopy.title}</h1>
          <p>Busca por URL. Solo aparecen marcas con Shopify Signals ya analizado y suficiente dato para poblar esta tool.</p>
        </header>

        <section className="report-card tool-search-card">
          <label className="tool-search-label" htmlFor="tool-search-input">URL de la marca</label>
          <input
            id="tool-search-input"
            className="tool-search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="empieza a escribir: northdeco.com, occre.com..."
            autoComplete="off"
          />

          <div className="tool-search-meta">
            <span>{state.status === LEAD_MAGNET_STATUSES.loading ? "Buscando..." : `${state.results.length} URLs disponibles`}</span>
            {state.source ? <span>{state.source === "live_supabase_shopify_signals" ? "live Supabase" : "fallback export"}</span> : null}
          </div>

          <div className="tool-result-list">
            {state.results.map((result) => (
              <a className="tool-result-row" href={result.lead_magnet_url} key={`${result.tool_key}-${result.brand_id}`}>
                <strong>{result.domain || result.url}</strong>
                <span>{result.url}</span>
              </a>
            ))}
            {state.status !== LEAD_MAGNET_STATUSES.loading && state.results.length === 0 ? (
              <p className="tool-empty-state">No hay URLs pobladas para esa búsqueda todavía. Ejecuta Shopify Signals para esa marca y vuelve a buscarla.</p>
            ) : null}
          </div>
        </section>
      </div>
    </ReportShell>
  );
}

function LeadMagnetPage({ route }) {
  const [apiState, setApiState] = useState({ status: LEAD_MAGNET_STATUSES.loading });
  const trackedViewRef = ReactRuntime.useRef(false);

  useEffect(() => {
    let cancelled = false;
    trackedViewRef.current = false;

    const loadLeadMagnet = async () => {
      setApiState({ status: LEAD_MAGNET_STATUSES.loading });

      try {
        const response = await fetch(`/api/lead-magnets/${encodeURIComponent(route.token)}`, {
          headers: { Accept: "application/json" },
        });
        const payload = normalizeInventoryPayload(await response.json());

        if (!cancelled) {
          const failedStatus = payload.error === "expired_token" ? LEAD_MAGNET_STATUSES.expired : LEAD_MAGNET_STATUSES.invalid;
          setApiState({
            status: response.ok ? getLeadMagnetStatus(payload, LEAD_MAGNET_STATUSES.notReady) : failedStatus,
            payload,
          });
        }
      } catch {
        if (!cancelled) {
          setApiState({ status: LEAD_MAGNET_STATUSES.error });
        }
      }
    };

    loadLeadMagnet();

    return () => {
      cancelled = true;
    };
  }, [route.token]);

  const postLeadMagnetEvent = async (eventType) => {
    try {
      await fetch(`/api/lead-magnets/${encodeURIComponent(route.token)}/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          event_type: eventType,
          tool_slug: route.toolSlug,
          path: typeof window !== "undefined" ? window.location.pathname : undefined,
        }),
      });
    } catch {
      // Tracking is best-effort and must never break the public page.
    }
  };

  useEffect(() => {
    if (trackedViewRef.current || apiState.status === LEAD_MAGNET_STATUSES.loading) {
      return;
    }

    trackedViewRef.current = true;
    postLeadMagnetEvent("viewed");
  }, [apiState.status]);

  const payload = apiState.payload || {};
  const statusCopy = getStatusCopy(apiState.status);

  if (apiState.status === LEAD_MAGNET_STATUSES.loading || !payload.version) {
    return (
      <ReportShell toolLabel="Nuevo análisis">
        <div className="report-wrap report-state-card">
          <SectionEyebrow>{route.toolSlug}</SectionEyebrow>
          <section className="report-card">
            <h1>Cargando diagnóstico...</h1>
            <p>Estoy comprobando el estado del entregable sin lanzar ETLs ni enriquecimientos síncronos.</p>
          </section>
        </div>
      </ReportShell>
    );
  }

  if (![LEAD_MAGNET_STATUSES.ready, LEAD_MAGNET_STATUSES.degraded, LEAD_MAGNET_STATUSES.notReady].includes(apiState.status)) {
    return (
      <ReportShell toolLabel="Nuevo análisis">
        <div className="report-wrap report-state-card">
          <SectionEyebrow>{statusCopy.label}</SectionEyebrow>
          <section className="report-card">
            <h1>{statusCopy.title}</h1>
            <p>{statusCopy.body}</p>
          </section>
        </div>
      </ReportShell>
    );
  }

  if (payload.tool_key === "discount_depth_analyzer") {
    return <DiscountDepthReport payload={payload} apiState={apiState} route={route} />;
  }

  return <StockoutLeakReport payload={payload} apiState={apiState} route={route} />;
}

export default function App({ initialPathname } = {}) {
  const [dsReady, setDsReady] = useState(false);
  const navScrolled = useNavScrolled();
  const [formState, handleFormspreeSubmit] = useForm(FORMSPREE_FORM_ID);
  const reduceMotion = useReducedMotion();
  const disableMotion =
    reduceMotion || (typeof navigator !== "undefined" && navigator.userAgent === "ReactSnap");
  const skipEntranceMotion = disableMotion || isStaticDocument();
  const pathname = initialPathname ?? (typeof window === "undefined" ? HOME_LINK : window.location.pathname);
  const page = getPageConfig(pathname);

  useEffect(() => {
    if (formState.succeeded) {
      track("generate_lead", { form_id: "lead-form", cta_location: "cta" });
    }
  }, [formState.succeeded]);

  useEffect(() => {
    // Native fragment navigation can finish before React commits the CTA.
    if (pathname === HOME_LINK && window.location.hash === CTA_LINK) {
      document.getElementById("cta")?.scrollIntoView({ behavior: "instant", block: "start" });
    }
  }, [pathname]);

  useEffect(() => {
    let mounted = true;

    const loadBundle = async () => {
      if (typeof window === "undefined") {
        return;
      }

      if (!window.React) {
        window.React = ReactRuntime;
      }

      try {
        await import("../_ds_bundle.js");
      } catch {
        // Keep fallback rendering if the optional bundle fails to load.
      }

      if (mounted) {
        setDsReady(true);
      }
    };

    loadBundle();

    return () => {
      mounted = false;
    };
  }, []);

  const ds = useMemo(() => {
    if (typeof window === "undefined") {
      return {};
    }

    return window[DS_NAMESPACE] || {};
  }, [dsReady]);

  const DsLogo = ds.Logo;

  const cardTransition = (index) => ({
    duration: 0.45,
    delay: index * 0.08,
    ease: [0.22, 1, 0.36, 1],
  });

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    document.title = page.title;

    const descriptionTag = document.querySelector('meta[name="description"]');
    if (descriptionTag) {
      descriptionTag.setAttribute("content", page.description);
    }

    const ogTitleTag = document.querySelector('meta[property="og:title"]');
    if (ogTitleTag) {
      ogTitleTag.setAttribute("content", page.title);
    }

    const ogDescriptionTag = document.querySelector('meta[property="og:description"]');
    if (ogDescriptionTag) {
      ogDescriptionTag.setAttribute("content", page.description);
    }

    const ogUrlTag = document.querySelector('meta[property="og:url"]');
    if (ogUrlTag) {
      ogUrlTag.setAttribute("content", page.canonical);
    }

    const twitterTitleTag = document.querySelector('meta[name="twitter:title"]');
    if (twitterTitleTag) {
      twitterTitleTag.setAttribute("content", page.title);
    }

    const twitterDescriptionTag = document.querySelector('meta[name="twitter:description"]');
    if (twitterDescriptionTag) {
      twitterDescriptionTag.setAttribute("content", page.description);
    }

    const canonicalTag = document.querySelector('link[rel="canonical"]');
    if (canonicalTag) {
      canonicalTag.setAttribute("href", page.canonical);
    }

    // Diagnostics stay private; tool homes also stay noindex until indexable content is ready.
    let robotsTag = document.querySelector('meta[name="robots"]');
    if (page.key === "lead-magnet" || page.key === "tool-home") {
      if (!robotsTag) {
        robotsTag = document.createElement("meta");
        robotsTag.setAttribute("name", "robots");
        document.head.appendChild(robotsTag);
      }
      robotsTag.setAttribute("content", page.key === "lead-magnet" ? "noindex, nofollow" : "noindex, follow");
    } else if (robotsTag) {
      robotsTag.remove();
    }
  }, [page.canonical, page.description, page.key, page.title]);

  if (page.key === "legal") {
    return (
      <LegalLayout
        eyebrow="Aviso legal"
        title="Condiciones de uso y titularidad del sitio"
        intro="Este texto regula el acceso y uso de velz.io y resume el marco básico de titularidad, uso permitido y responsabilidad de la web."
        sections={legalSections}
      />
    );
  }

  if (page.key === "privacy") {
    return (
      <LegalLayout
        eyebrow="Privacidad"
        title="Cómo trato los datos que me envías"
        intro="Aquí se explica qué datos recoge esta web, para qué se usan y qué derechos tienes sobre ellos cuando te pones en contacto con Velz."
        sections={privacySections}
      />
    );
  }

  if (page.key === "resources") {
    return (
      <SiteShell>
        <ResourcesIndexPage />
      </SiteShell>
    );
  }

  if (page.key === "resource") {
    return (
      <SiteShell>
        <ResourcePage slug={page.resourceRoute.slug} />
      </SiteShell>
    );
  }

  if (page.key === "tool-home") {
    return <ToolHomePage route={page.toolHomeRoute} />;
  }

  if (page.key === "lead-magnet") {
    return <LeadMagnetPage route={page.leadMagnetRoute} />;
  }

  return (
    <>
      <nav className={navScrolled ? "is-scrolled" : undefined}>
        <span className="nav-brand">
          <BrandSymbol className="nav-sym" width={30} />
          <span className="wm">velz</span>
        </span>
        <a href={CTA_LINK} className="nav-a">
          Agenda una llamada →
        </a>
      </nav>

      <div>
        <AuroraBackground className="h-auto" id="hero">
          <motion.div
            className="relative z-10 hero-shell"
            initial={skipEntranceMotion ? false : { opacity: 0, y: 18 }}
            animate={skipEntranceMotion ? {} : { opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <h1 className="hero-title">
              Convierte tus datos en respuestas claras y prácticas para escalar tu negocio con confianza
            </h1>
            <p className="hero-sub">
              Aumenta tus presupuestos y optimiza tus campañas de marketing de nuestra mano en días, no meses, gracias a nuestra
              infraestructura AI‑native.
            </p>
            <motion.a
              href={CTA_LINK}
             
              className="btn"
              whileHover={disableMotion ? {} : { y: -1.5, scale: 1.01 }}
              whileTap={disableMotion ? {} : { scale: 0.99 }}
              transition={{ duration: 0.18 }}
            >
              Agenda una llamada
            </motion.a>
          </motion.div>
        </AuroraBackground>
      </div>

      <section className="sec paper" id="medir">
        <Reveal className="wrap">
          <figure className="kelvin">
            <blockquote className="big-q">“Lo que no se mide no se puede mejorar”</blockquote>
            <figcaption className="q-close">— Lord Kelvin</figcaption>
          </figure>
        </Reveal>
      </section>

      <section className="sec" id="problema">
        <Reveal className="wrap prose">
          {pasIntro.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}

          <p className="prose-lead">Lo que no se mide no se puede mejorar... pero tampoco se puede respaldar.</p>
          <p>
            Puedes tener éxito. Tu campaña puede haber ido muy bien, o no. Pero... ¿cómo lo demuestras? ¿Cómo
            argumentas la importancia de hacer publicidad de branding? ¿O cómo rebates los recortes en presupuestos
            cuando intuyes que eso puede ser un error?
          </p>

          <div className="prose-turn">
            <p>
              Todo eso cambia cuando comprendes el verdadero impacto de tus medios. No solo tienes éxito, lo
              demuestras. Tus presupuestos no se presentan, se aprueban. Descubres oportunidades invisibles que
              consiguen obtener el máximo retorno por tu dinero. Así se gana el respaldo del resto de departamentos.
              Así es como podemos ser competitivos en nuestro sector.
            </p>
          </div>

          <p className="prose-close">
            Puede ser con nosotros, o con otros, pero es crucial medir. Si te interesa,{" "}
            <a href={CTA_LINK}>
              agenda una llamada aquí
            </a>
            .
          </p>
        </Reveal>
      </section>

      <section className="sec paper" id="servicios">
        <Reveal className="wrap">
          <p className="svc-intro">
            Si estás planteándote hacerlo con nosotros, a continuación tienes los dos servicios base que ofrecemos.
          </p>
        </Reveal>
        <Reveal className="grid-wrap">
          <div className="svc-grid">
            {services.map((service, index) => (
              <motion.article
                className={`svc svc-${service.key}`}
                key={service.key}
                initial={skipEntranceMotion ? false : { opacity: 0.6, y: 16 }}
                animate={skipEntranceMotion ? {} : { opacity: 1, y: 0 }}
                whileInView={skipEntranceMotion ? {} : { opacity: 1, y: 0 }}
                viewport={revealViewport}
                transition={cardTransition(index)}
              >
                <header className="svc-head">
                  <span className="svc-num">0{index + 1}</span>
                  <h3 className="svc-name">{service.name}</h3>
                  <p className="svc-kicker">{service.kicker}</p>
                </header>
                <div className="svc-body">
                  {service.lead ? <p className="svc-lead">{service.lead}</p> : null}
                  <ul className="svc-list">
                    {service.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  {service.more ? (
                    <ul className="svc-list svc-list-more">
                      {service.more.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                {service.closing || service.note ? (
                  <div className="svc-foot">
                    {service.closing ? <p className="svc-closing">{service.closing}</p> : null}
                    {service.note ? <span className="svc-note">{service.note}</span> : null}
                  </div>
                ) : null}
              </motion.article>
            ))}
          </div>
          <div className="svc-cta">
            <a href={CTA_LINK} className="btn">
              Agenda una llamada
            </a>
          </div>
        </Reveal>
      </section>

      <section className="sec" id="nosotros">
        <Reveal className="about">
          <span className="ey">Sobre nosotros</span>
          <div className="about-grid">
            <div className="about-photo">
              <img
                src={miguelHeadshot}
                alt="Miguel Carmona"
                width="440"
                height="440"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="carta">
              <p>
                No era un gran estudiante, hablaba mucho con mis compañeros y me costaba estar sentado 6 horas en
                esos fríos pupitres verdes. Aun así... arrasaba en mates. Así que eso fue lo que estudié. Después de
                varios años de trabajo en una agencia de medios me di cuenta de que la empresa es muy distinta al
                instituto. Ser social. Ser (pro)activo. Ser enérgico. Ser colaborador. Es positivo. Muy positivo.
                Estoy seguro de que existe algún estudio estadístico que confirma la mejora en el rendimiento de los
                equipos cuando existe esta camaradería. No lo he visto, pero estoy seguro. Hay estudios de
                absolutamente todo. ¿Por qué no de esto?
              </p>
              <p>
                Cierto día, después de presentar un análisis para cierta empresa de telefonía cuyo logo es rojo, me
                detuve. Paré en el arcén a mirar el mapa que tenía preparado, inocentemente, para mi vida. Las paradas
                que quería hacer y que, por supuesto, estaban siendo olvidadas en un oscuro altillo de un desván a la
                penumbra con alguna repugnante araña ocasional como única compañía. Ese día las rescaté. Les quité las
                telarañas y observé que había una de esas paradas que estaba solamente a un desvío. Un desvío que, si
                no cogía pronto, me habría saltado la salida. No lo dudé durante mucho tiempo. Porque no decidir es
                una decisión en sí misma.
              </p>
              <p>Así que dejé mi vida y me fui a vivir al extranjero.</p>
              <p className="carta-beats">
                <span>Pasé por dos etapas.</span>
                <span>Dos experiencias.</span>
                <span>Dos países.</span>
                <span>Australia e Indonesia.</span>
              </p>
              <p>Ambas igual de enriquecedoras.</p>
              <p>
                Especialmente, cuando me encontraba en la exótica Indonesia, entre coco y coco, entablé amistades con
                fundadores de grandes empresas que me inspiraron enormemente. A mejorar. A crecer. A atreverte a dar
                pasos que pueden tener cierto riesgo, pero donde detrás se esconde un gran beneficio.
              </p>
              <p className="carta-close">
                Y ese es mi trabajo, que sepas dónde merece la pena dar el próximo paso.
              </p>
              <div className="firma">
                <div>
                  <p className="fnm">Miguel Carmona</p>
                  <p className="frl">Fundador, Velz</p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section id="cta">
        <Reveal className="cta-shell">
          <p className="cta-copy">
            Dado que queremos dar un trato especializado, solo aceptamos un máximo de 6 clientes por trimestre,
            dependiendo del tamaño de la cuenta. Si estás interesado, solo tienes que rellenar el siguiente
            formulario. Si hay algún punto que te preocupa en particular, te invito a que nos lo compartas en el
            mensaje.
          </p>
          <form id="lead-form" className="lead-form" action={`https://formspree.io/f/${FORMSPREE_FORM_ID}`} method="POST" onSubmit={handleFormspreeSubmit}>
            <label className="lead-field">
              Nombre
              <input type="text" name="name" autoComplete="name" required />
              <ValidationError className="lead-error" field="name" errors={formState.errors} />
            </label>
            <label className="lead-field">
              Email (corporativo)
              <input type="email" name="email" autoComplete="email" required />
              <ValidationError className="lead-error" field="email" errors={formState.errors} />
            </label>
            <label className="lead-field">
              Web de tu empresa
              <input type="url" name="website" placeholder="https://tu-empresa.com" required />
              <ValidationError className="lead-error" field="website" errors={formState.errors} />
            </label>
            <label className="lead-field">
              Mensaje (opcional)
              <textarea name="message" rows={4} />
              <ValidationError className="lead-error" field="message" errors={formState.errors} />
            </label>
            <button type="submit" className="lead-submit" disabled={formState.submitting}>
              {formState.submitting ? "Enviando..." : "Agenda una llamada"}
            </button>
            <p className="lead-gdpr">
              Solo usaré estos datos para responderte y agendar la llamada. Sin listas, sin spam. Consulta la{" "}
              <a href={PRIVACY_LINK}>política de privacidad</a>.
            </p>
            <ValidationError className="lead-error" errors={formState.errors} />
            {formState.succeeded ? (
              <p className="lead-status success">Solicitud enviada. Te escribiré por email para agendar la llamada.</p>
            ) : null}
          </form>
        </Reveal>
      </section>

      <footer>
        {DsLogo ? (
          <DsLogo size={24} color="var(--ink-400)" className="footer-logo" />
        ) : (
          <span className="wm footer-wm">velz</span>
        )}
        <div className="fr">
          <a href={EMAIL_LINK} className="fe">
            {CONTACT_EMAIL}
          </a>
          <a href={RESOURCES_LINK} className="fl">
            Recursos
          </a>
          <a href={GUIDES_LINK} className="fl">
            Guías
          </a>
          <a href={LEGAL_LINK} className="fl">
            Aviso legal
          </a>
          <a href={PRIVACY_LINK} className="fl">
            Privacidad
          </a>
          <a href={PRIVACY_LINK} className="fl" data-cookie-settings>
            Cookies
          </a>
        </div>
      </footer>
    </>
  );
}
