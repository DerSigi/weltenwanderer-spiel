// Balken für die Werte einer Waffe, auf Wunsch im Vergleich zu einer anderen Definition. Benutzt von Inventar und Werkbank.
import { waffeMit } from '../game/aufsaetze.js';
import { WEAPONS, fullReloadTime } from '../game/weapons.js';

const zahl = (n, k = 0) => n.toFixed(k).replace('.', ',');
/** Jede Zeile: Name, Wert 0..1 für den Balken, Text, gut = ist mehr besser? Alle Werte stammen aus der fertigen Definition (waffeMit). */
const ZEILEN = [
  { name: 'Schaden', wert: d => d.dmg * d.pellets * (d.burst || 1) / 150, text: d => (d.pellets > 1 ? `${d.pellets} × ${d.dmg}` : d.burst ? `${d.burst} × ${d.dmg}` : String(d.dmg)) },
  { name: 'Feuerrate', wert: d => d.rps * (d.burst || 1) / 12, text: d => `${zahl(d.rps * (d.burst || 1), 1)}/s` },
  { name: 'Reichweite', wert: d => Math.sqrt(d.range / 900), text: d => `${Math.round(d.range)} m` },
  { name: 'Genau aus der Hüfte', wert: d => 1 - Math.min(1, d.spread / 6.5), text: d => `${zahl(d.spread, 1)}°` },
  { name: 'Genau beim Zielen', wert: d => (d.scope ? 1 : 1 - Math.min(1, d.spread * 0.35 * (d.zielStreu || 1) / 2.2)), text: d => (d.scope ? '0°' : `${zahl(d.spread * 0.35 * (d.zielStreu || 1), 2)}°`) },
  { name: 'Ruhig im Dauerfeuer', wert: d => 1 - Math.min(1, STOSS[d.sound] * (d.rueck || 1) / 0.075), text: d => (d.rueck ? `${Math.round((1 - d.rueck) * 100)} % weniger Rückstoß` : '') },
  { name: 'Magazin', wert: d => Math.min(1, Math.sqrt(d.mag / 130)), text: d => String(d.mag) },
  { name: 'Nachladen', wert: d => 1 - Math.min(1, fullReloadTime(d) / 6), text: d => `${zahl(fullReloadTime(d), 1)} s` },
  { name: 'Vergrößerung', wert: d => Math.min(1, d.zoom / 8), text: d => `${zahl(d.zoom, d.zoom % 1 ? 1 : 0)}×` },
];
const STOSS = { pistol: 0.012, revolver: 0.04, shotgun: 0.05, smg: 0.006, rifle: 0.009, lmg: 0.008, sniper: 0.07, energy: 0.004 };
export const WERTE_CSS = `.ww-werte{display:grid;grid-template-columns:auto 1fr auto;gap:.28em .8em;align-items:center;font-size:.95em}.ww-werte .ww-balken{position:relative;height:5px}
.ww-werte .ww-balken>i{position:absolute;inset:0 auto 0 0;background:var(--weiss);transition:none}.ww-werte .ww-balken>i.plus{background:var(--gruen)}.ww-werte .ww-balken>i.minus{background:var(--rot)}
.ww-werte b{font-weight:600;font-variant-numeric:tabular-nums;text-align:right}.ww-werte b.plus{color:var(--gruen)}.ww-werte b.minus{color:var(--rot)}.ww-werte span{color:var(--leise)}`;

/** w = Waffe, auf = Aufsätze, gegen = Definition zum Vergleichen (null = keine) */
export function waffenwerte(w, auf, gegen = WEAPONS[w]) {
  const d = waffeMit(w, auf); if (!d) return '';
  return `<div class="ww-werte">${ZEILEN.map(z => {
    const a = Math.max(0.02, Math.min(1, z.wert(d))), b = gegen ? Math.max(0.02, Math.min(1, z.wert(gegen))) : a, k = a > b + 0.004 ? 'plus' : a < b - 0.004 ? 'minus' : '', p = (n) => (n * 100).toFixed(1) + '%', text = z.text(d); if (!text) return '';
    return `<span>${z.name}</span><i class="ww-balken">${k ? `<i class="${k}" style="width:${p(Math.max(a, b))}"></i>` : ''}<i style="width:${p(Math.min(a, b))}"></i></i><b class="${k}">${text}</b>`;
  }).join('')}</div>`;
}
