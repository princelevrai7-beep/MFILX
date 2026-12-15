import { esc } from '../../core/utils';

/** Affiches / fonds générés en SVG (aucun réseau requis pour la démo). */
export function art(title: string, hue: number, wide = false): string {
  const w = wide ? 1280 : 400, h = wide ? 720 : 600;
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>` +
    `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${hue},62%,46%)'/>` +
    `<stop offset='1' stop-color='hsl(${(hue + 70) % 360},55%,10%)'/></linearGradient></defs>` +
    `<rect width='100%' height='100%' fill='url(#g)'/>` +
    `<circle cx='${w * 0.8}' cy='${h * 0.22}' r='${h * 0.34}' fill='white' fill-opacity='.09'/>` +
    `<circle cx='${w * 0.2}' cy='${h * 0.6}' r='${h * 0.5}' fill='black' fill-opacity='.12'/>` +
    `<text x='${w * 0.07}' y='${h * 0.92}' font-family='sans-serif' font-weight='800' font-size='${h * 0.1}' fill='white' fill-opacity='.92'>${esc(title.slice(0, 16))}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')}`;
}

/** Page de lecteur factice, affichée dans l'iframe de démonstration. */
export function demoEmbed(label: string): string {
  const html =
    `<body style="margin:0;height:100vh;display:grid;place-items:center;background:linear-gradient(135deg,#2b1d4a,#100d16);color:#f4efe8;font-family:sans-serif;text-align:center">` +
    `<div><div style="font-size:42px">▶</div><p style="font-weight:700;margin:8px 0 4px">${esc(label)}</p>` +
    `<p style="opacity:.6;font-size:13px;margin:0">Lecteur de démonstration</p></div></body>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}
