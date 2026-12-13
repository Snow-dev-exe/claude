// Dessin de l'icône Kairos (SVG), décliné pour chaque plateforme.
// Repère : toile 1024 × 1024, emblème centré en (512, 512).

const C = 512;

const defs = `
<defs>
  <radialGradient id="bg" cx="50%" cy="46%" r="74%">
    <stop offset="0" stop-color="#8a3419"/>
    <stop offset="0.42" stop-color="#4b1710"/>
    <stop offset="1" stop-color="#1a0806"/>
  </radialGradient>
  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="#ffd58a" stop-opacity="0.95"/>
    <stop offset="0.32" stop-color="#ff9d48" stop-opacity="0.55"/>
    <stop offset="0.7" stop-color="#ff6a2c" stop-opacity="0.12"/>
    <stop offset="1" stop-color="#ff6a2c" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="gold" x1="0.12" y1="0.05" x2="0.88" y2="0.95">
    <stop offset="0" stop-color="#fff6d6"/>
    <stop offset="0.22" stop-color="#ffd47c"/>
    <stop offset="0.5" stop-color="#eba53d"/>
    <stop offset="0.74" stop-color="#c47a24"/>
    <stop offset="1" stop-color="#ffd890"/>
  </linearGradient>
  <linearGradient id="goldCross" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fffbe8"/>
    <stop offset="0.35" stop-color="#ffe0a0"/>
    <stop offset="0.7" stop-color="#f3b452"/>
    <stop offset="1" stop-color="#d88a2c"/>
  </linearGradient>
  <linearGradient id="sheen" x1="0" y1="0" x2="0.7" y2="1">
    <stop offset="0" stop-color="#ffffff" stop-opacity="0.75"/>
    <stop offset="0.35" stop-color="#ffffff" stop-opacity="0"/>
    <stop offset="0.75" stop-color="#000000" stop-opacity="0"/>
    <stop offset="1" stop-color="#5a1c06" stop-opacity="0.35"/>
  </linearGradient>
  <radialGradient id="star" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="#ffffff"/>
    <stop offset="0.4" stop-color="#fff0c8"/>
    <stop offset="1" stop-color="#ffd27a" stop-opacity="0"/>
  </radialGradient>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
    <feGaussianBlur stdDeviation="22"/>
  </filter>
  <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
    <feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#1a0500" flood-opacity="0.55"/>
  </filter>
</defs>`;

function rays(count = 24, r = 470) {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const w = i % 2 ? 0.018 : 0.034;
    const x1 = C + Math.cos(a - w) * r;
    const y1 = C + Math.sin(a - w) * r;
    const x2 = C + Math.cos(a + w) * r;
    const y2 = C + Math.sin(a + w) * r;
    d += `M${C} ${C}L${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}Z`;
  }
  return `<path d="${d}" fill="url(#glow)" opacity="0.5"/>`;
}

function ticks() {
  let out = '';
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + (i / 12) * Math.PI * 2;
    const x = C + Math.cos(a) * 252;
    const y = C + Math.sin(a) * 252;
    const deg = (a * 180) / Math.PI + 90;
    out +=
      i === 0
        ? `<path d="M${x} ${y - 17}L${x + 10} ${y}L${x} ${y + 17}L${x - 10} ${y}Z" fill="#fff1c9"/>`
        : `<rect x="${x - 4.5}" y="${y - 11}" width="9" height="22" rx="4.5" fill="#ffd98f" transform="rotate(${deg.toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  return out;
}

const STAR_PATH = (cx, cy, r) =>
  `M${cx} ${cy - r}C${cx + r * 0.12} ${cy - r * 0.12} ${cx + r * 0.12} ${cy - r * 0.12} ${cx + r} ${cy}` +
  `C${cx + r * 0.12} ${cy + r * 0.12} ${cx + r * 0.12} ${cy + r * 0.12} ${cx} ${cy + r}` +
  `C${cx - r * 0.12} ${cy + r * 0.12} ${cx - r * 0.12} ${cy + r * 0.12} ${cx - r} ${cy}` +
  `C${cx - r * 0.12} ${cy - r * 0.12} ${cx - r * 0.12} ${cy - r * 0.12} ${cx} ${cy - r}Z`;

/** L'emblème seul (halo-cadran + croix + éclat), sans fond. */
export function emblem({ detail = true } = {}) {
  const sx = C + Math.cos((-50 * Math.PI) / 180) * 292;
  const sy = C + Math.sin((-50 * Math.PI) / 180) * 292;
  return `
  <circle cx="${C}" cy="${C}" r="330" fill="url(#glow)"/>
  ${detail ? rays() : ''}
  <g filter="url(#shadow)">
    <circle cx="${C}" cy="${C}" r="292" fill="none" stroke="url(#gold)" stroke-width="46"/>
    <circle cx="${C}" cy="${C}" r="292" fill="none" stroke="url(#sheen)" stroke-width="46"/>
    <circle cx="${C}" cy="${C}" r="316" fill="none" stroke="#fff3cf" stroke-opacity="0.5" stroke-width="2.5"/>
    <circle cx="${C}" cy="${C}" r="268" fill="none" stroke="#7a3a0c" stroke-opacity="0.35" stroke-width="2"/>
    ${detail ? `<circle cx="${C}" cy="${C}" r="230" fill="none" stroke="url(#gold)" stroke-width="7"/>${ticks()}` : ''}
  </g>
  <g>
    <rect x="${C - 36}" y="${C - 190}" width="72" height="384" rx="18" fill="#ff8a3a" filter="url(#soft)" opacity="0.9"/>
    <rect x="${C - 140}" y="${C - 118}" width="280" height="72" rx="18" fill="#ff8a3a" filter="url(#soft)" opacity="0.9"/>
    <g filter="url(#shadow)">
      <rect x="${C - 33}" y="${C - 186}" width="66" height="376" rx="17" fill="url(#goldCross)"/>
      <rect x="${C - 136}" y="${C - 115}" width="272" height="66" rx="17" fill="url(#goldCross)"/>
    </g>
    <rect x="${C - 33}" y="${C - 186}" width="66" height="376" rx="17" fill="url(#sheen)" opacity="0.6"/>
    <rect x="${C - 136}" y="${C - 115}" width="272" height="66" rx="17" fill="url(#sheen)" opacity="0.6"/>
  </g>
  <circle cx="${sx}" cy="${sy}" r="46" fill="url(#star)"/>
  <path d="${STAR_PATH(sx, sy, 40)}" fill="#ffffff"/>`;
}

const wrap = (inner, size = 1024, extraDefs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">${defs}${extraDefs}${inner}</svg>`;

/** Icône pleine (iOS, Android ancien format, PWA « maskable »). */
export const fullIcon = () => wrap(`<rect width="1024" height="1024" fill="url(#bg)"/>${emblem()}`);

/** Icône arrondie avec marge (ordinateur, PWA « any »). */
export const roundedIcon = () =>
  wrap(`
  <g transform="translate(62 62) scale(0.879)">
    <rect width="1024" height="1024" rx="230" fill="#000" opacity="0.35" transform="translate(0 18)" filter="url(#soft)"/>
    <rect width="1024" height="1024" rx="230" fill="url(#bg)"/>
    <rect x="3" y="3" width="1018" height="1018" rx="228" fill="none" stroke="#ffcf8a" stroke-opacity="0.18" stroke-width="4"/>
    ${emblem()}
  </g>`);

/** Android icône adaptative : premier plan (dans la zone sûre de 66/108). */
export const adaptiveForeground = () => wrap(`<g transform="translate(512 512) scale(0.78) translate(-512 -512)">${emblem()}</g>`);
/** Android icône adaptative : arrière-plan. */
export const adaptiveBackground = () => wrap(`<rect width="1024" height="1024" fill="url(#bg)"/>`);

/** Icône ronde (Android « round »). */
export const roundIcon = () =>
  wrap(`<clipPath id="r"><circle cx="512" cy="512" r="512"/></clipPath><g clip-path="url(#r)"><rect width="1024" height="1024" fill="url(#bg)"/><g transform="translate(512 512) scale(0.86) translate(-512 -512)">${emblem()}</g></g>`);

/**
 * Silhouette d'une seule couleur : barre de notifications Android, badge web,
 * icône « thème » Android 13+ (scale réduit pour la zone sûre) et barre des menus macOS (noir).
 */
export const monoIcon = (color = '#fff', scale = 1) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <g transform="translate(512 512) scale(${scale}) translate(-512 -512)">
      <circle cx="512" cy="512" r="380" fill="none" stroke="${color}" stroke-width="96"/>
      <rect x="466" y="250" width="92" height="520" rx="22" fill="${color}"/>
      <rect x="330" y="350" width="364" height="92" rx="22" fill="${color}"/>
    </g>
  </svg>`;

/** Écran de démarrage : emblème sur fond chaud. */
export const splash = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">${defs.replace('cy="46%" r="74%"', 'cy="50%" r="60%"')}
    <rect width="2732" height="2732" fill="url(#bg)"/>
    <g transform="translate(1366 1366) scale(0.62) translate(-512 -512)">${emblem()}</g>
  </svg>`;

/** Icône de la barre système (Windows/Linux) : emblème simplifié lisible en 16 px. */
export const trayIcon = () => wrap(`<g transform="translate(512 512) scale(1.45) translate(-512 -512)">${emblem({ detail: false })}</g>`);

/** Emblème seul sur fond transparent (utilisé dans l'interface). */
export const emblemOnly = () => wrap(emblem());
