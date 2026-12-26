// Symbole aus symbole.js auf ein Canvas zeichnen (Karte, Minimap, Zettel in der Welt): maleSymbol(c, 'tresor', x, y, groesse, farbe, licht)
import { SYMBOLE } from './symbole.js';
const lager = new Map();
function teile(id) {
  if (!lager.has(id)) lager.set(id, [...(SYMBOLE[id] || '').matchAll(/<(path|circle)([^>]*)>/g)].map(([, art, text]) => {
    const a = n => text.match(new RegExp(`\\b${n}="([^"]*)"`))?.[1], cls = a('class') || ''; let w; if (art === 'path') w = new Path2D(a('d')); else { w = new Path2D(); w.arc(+a('cx'), +a('cy'), +a('r'), 0, Math.PI * 2); } return { w, licht: /\bl\b/.test(cls), voll: /\bf\b/.test(cls) };
  })); return lager.get(id);
}
export function maleSymbol(c, id, x, y, gr, farbe, licht = farbe, dick = 1.8) {
  c.save(); c.translate(x - gr / 2, y - gr / 2); c.scale(gr / 24, gr / 24); c.lineWidth = dick; c.lineJoin = c.lineCap = 'round';
  for (const t of teile(id)) { c.fillStyle = c.strokeStyle = t.licht ? licht : farbe; if (t.voll) c.fill(t.w); else c.stroke(t.w); } c.restore();
}
