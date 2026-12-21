// Faceted glass gems for /recursos. Each gem is drawn twice: a smoky "glass" layer that is always visible and a
// green "lit" layer on top whose opacity rises on hover (CSS in styles.css, `.gem`). Pure SVG, no images.

// Facet tones from darkest (0) to brightest (5).
const GLASS = ["#0e1110", "#1a1f1d", "#2a312e", "#46504c", "#7d8a85", "#dfe7e3"];
const LIT = ["#010805", "#031a0d", "#073219", "#0d5a30", "#1f9a5a", "#9ff0c4"];

// Each gem: facets as [points, tone], glints as bright edge lines, floor = x of the glow under it.
const GEMS = {
  octahedron: {
    facets: [
      ["120,20 34,116 134,128", 4],
      ["120,20 134,128 210,108", 2],
      ["34,116 126,222 134,128", 3],
      ["134,128 126,222 210,108", 1],
      ["120,20 34,116 104,104", 5, 0.12],
      ["104,104 126,222 210,108", 0, 0.35],
    ],
    inner: ["120,20 104,104", "34,116 104,104", "210,108 104,104", "126,222 104,104"],
    glints: ["120,20 34,116", "120,20 134,128", "34,116 134,128"],
    floor: 126,
  },
  cube: {
    facets: [
      ["120,34 204,76 120,118 36,76", 4],
      ["36,76 120,118 120,212 36,170", 2],
      ["120,118 204,76 204,170 120,212", 3],
      ["120,48 186,80 120,112 54,80", 5, 0.18],
      ["48,90 112,122 112,196 48,164", 1, 0.5],
      ["128,122 192,90 192,164 128,196", 2, 0.5],
    ],
    inner: ["36,170 120,128 204,170", "120,128 120,34"],
    glints: ["36,76 120,34 204,76", "120,118 120,212", "36,76 120,118 204,76"],
    floor: 120,
  },
  crystal: {
    facets: [
      ["52,150 70,96 84,150", 2],
      ["70,96 110,110 84,150", 3],
      ["70,96 112,62 110,110", 4],
      ["112,62 160,58 110,110", 5, 0.85],
      ["160,58 150,100 110,110", 3],
      ["160,58 196,92 150,100", 4],
      ["196,92 206,140 150,100", 2],
      ["150,100 206,140 170,150", 3],
      ["206,140 180,186 170,150", 1],
      ["180,186 124,204 170,150", 2],
      ["170,150 124,204 118,160", 1],
      ["110,110 150,100 170,150", 4],
      ["110,110 170,150 118,160", 3],
      ["84,150 110,110 118,160", 2],
      ["124,204 74,192 118,160", 1],
      ["74,192 84,150 118,160", 2],
      ["74,192 52,150 84,150", 1],
    ],
    inner: [],
    glints: ["70,96 112,62 160,58 196,92", "112,62 110,110", "160,58 150,100"],
    floor: 128,
  },
  shard: {
    facets: [
      ["38,198 112,86 138,116", 4],
      ["38,198 138,116 154,150", 2],
      ["138,116 112,86 210,30", 3],
      ["138,116 210,30 154,150", 1],
      ["112,86 210,30 146,72", 5, 0.25],
    ],
    inner: ["38,198 146,72", "146,72 154,150"],
    glints: ["38,198 112,86 210,30", "38,198 138,116 210,30"],
    floor: 124,
  },
};

export const GEM_NAMES = [...Object.keys(GEMS), "ring"];

// Per-tone gradients: each facet fades from its tone to two steps darker, in one of two directions, like light
// falling through thick glass. A soft core glow sits behind the semi-transparent facets.
function Tones({ palette, id, core }) {
  return (
    <defs>
      {palette.map((color, tone) =>
        ["a", "b"].map((dir) => (
          <linearGradient
            key={`${tone}${dir}`}
            id={`${id}-${tone}${dir}`}
            x1={dir === "a" ? "0" : "1"}
            y1="0"
            x2={dir === "a" ? "1" : "0"}
            y2="1"
          >
            <stop offset="0%" stopColor={color} />
            <stop offset="55%" stopColor={palette[Math.max(tone - 1, 0)]} />
            <stop offset="100%" stopColor={palette[Math.max(tone - 2, 0)]} />
          </linearGradient>
        )),
      )}
      <radialGradient id={`${id}-core`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={core} stopOpacity="0.75" />
        <stop offset="60%" stopColor={core} stopOpacity="0.18" />
        <stop offset="100%" stopColor={core} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

function Facets({ gem, palette, edge, id }) {
  return (
    <g strokeLinejoin="round">
      <ellipse cx={gem.floor} cy="122" rx="64" ry="70" fill={`url(#${id}-core)`} />
      {gem.facets.map(([points, tone, opacity = 0.86], index) => (
        <polygon
          key={points}
          points={points}
          fill={`url(#${id}-${tone}${index % 2 ? "b" : "a"})`}
          fillOpacity={opacity}
          stroke={edge}
          strokeOpacity="0.55"
          strokeWidth="0.9"
        />
      ))}
      {gem.inner.map((points) => (
        <polyline key={points} points={points} fill="none" stroke={edge} strokeOpacity="0.3" strokeWidth="0.8" />
      ))}
      {gem.glints.map((points) => (
        <polyline key={points} points={points} fill="none" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </g>
  );
}

// A twisted glass band, drawn as stacked ellipses: back half dark, front half bright, with a thin specular line.
function Ring({ palette, edge, id }) {
  return (
    <g transform="rotate(-24 120 120)" fill="none" strokeLinecap="round">
      <clipPath id={`${id}-back`}>
        <rect x="0" y="0" width="240" height="118" />
      </clipPath>
      <clipPath id={`${id}-front`}>
        <rect x="0" y="118" width="240" height="122" />
      </clipPath>
      <g clipPath={`url(#${id}-back)`}>
        <ellipse cx="120" cy="118" rx="88" ry="62" stroke={`url(#${id}-2b)`} strokeOpacity="0.9" strokeWidth="20" />
        <ellipse cx="120" cy="118" rx="98" ry="70" stroke={edge} strokeOpacity="0.3" strokeWidth="0.8" />
        <ellipse cx="120" cy="118" rx="78" ry="54" stroke={edge} strokeOpacity="0.3" strokeWidth="0.8" />
      </g>
      <g clipPath={`url(#${id}-front)`}>
        <ellipse cx="120" cy="118" rx="88" ry="62" stroke={`url(#${id}-4a)`} strokeOpacity="0.9" strokeWidth="22" />
        <ellipse cx="120" cy="118" rx="84" ry="58" stroke={palette[4]} strokeOpacity="0.8" strokeWidth="5" />
        <ellipse cx="120" cy="118" rx="99" ry="71" stroke={edge} strokeOpacity="0.45" strokeWidth="0.8" />
        <ellipse cx="120" cy="118" rx="77" ry="53" stroke={edge} strokeOpacity="0.45" strokeWidth="0.8" />
      </g>
      {/* The twist: the band crosses over itself on the left. */}
      <path d="M36 104 C 44 150, 70 168, 92 176" stroke={palette[4]} strokeWidth="9" />
      <path d="M38 96 C 40 128, 58 156, 84 172" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.2" />
      <path d="M150 178 C 186 172, 206 150, 208 124" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.4" />
      <path d="M70 66 C 96 54, 140 52, 170 62" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1" />
    </g>
  );
}

function Layer({ name, palette, edge, id, core }) {
  return (
    <>
      <Tones palette={palette} id={id} core={core} />
      {name === "ring" ? (
        <Ring palette={palette} edge={edge} id={id} />
      ) : (
        <Facets gem={GEMS[name]} palette={palette} edge={edge} id={id} />
      )}
    </>
  );
}

// Picks a gem for a resource: a fixed one for known slugs, otherwise a stable pick from the slug.
const BY_SLUG = {
  "skill-aeo-claude": "octahedron",
  "web-cinematografica-scroll": "cube",
};

export function gemForSlug(slug = "") {
  if (BY_SLUG[slug]) return BY_SLUG[slug];
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return GEM_NAMES[hash % GEM_NAMES.length];
}

export function Gem({ name = "octahedron", unlocked = false, className = "" }) {
  const id = `gem-${name}`;
  const floorX = name === "ring" ? 120 : GEMS[name].floor;
  return (
    <div className={`gem gem-${name}${unlocked ? " is-unlocked" : ""} ${className}`.trim()} aria-hidden="true">
      <svg className="gem-svg" viewBox="0 0 240 260" role="presentation" focusable="false">
        <defs>
          <radialGradient id={`${id}-floor`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2fb36b" stopOpacity="0.9" />
            <stop offset="45%" stopColor="#1a8f54" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#1a8f54" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse className="gem-floor" cx={floorX} cy="238" rx="78" ry="9" fill={`url(#${id}-floor)`} />
        <g className="gem-body">
          <g className="gem-glass">
            <Layer name={name} palette={GLASS} edge="#e8efec" core="#8a9a94" id={`${id}-g`} />
          </g>
          <g className="gem-lit">
            <Layer name={name} palette={LIT} edge="#79d3a3" core="#2fb36b" id={`${id}-l`} />
          </g>
        </g>
      </svg>
    </div>
  );
}
