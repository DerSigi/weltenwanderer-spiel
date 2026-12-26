// Auswertung der Runde: rechts auf dem Endbildschirm und danach unter „Letzte Runde“ im Menü. Zahlen aus src/game/rundenwerte.js.
import { waffenSymbol } from './symbole.js';

const CSS = `.auswertung{--symbol-licht:var(--welt);font:500 1em/1.3 var(--tech);color:var(--weiss)}.auswertung h3{margin:0 0 .5em;font-size:1.3em;font-weight:700}
.auswertung dl{display:grid;grid-template-columns:repeat(3,1fr);gap:.8em 1em;margin:0}.auswertung dl>div{display:flex;flex-direction:column-reverse;justify-content:flex-end}.auswertung dd{white-space:nowrap}.auswertung dt{display:flex;flex-wrap:wrap;align-items:center;gap:.2em .5em;font-size:.95em;color:var(--leise);line-height:1.15}.auswertung dd{margin:0;font-size:1.9em;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
.auswertung .ww-marke{font-size:.8em}
.auswertung .zeilen{margin-top:.9em}.auswertung .ww-zeile{padding:.45em 0}.auswertung .ww-zeile>span:last-child{margin-left:auto;text-align:right;color:var(--leise)}.auswertung .ww-zeile>*{white-space:nowrap;flex:none}.auswertung .ww-zeile b{font-weight:600;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis}
#endrechts{position:absolute;right:clamp(16px,4.2vw,120px);top:50%;transform:translateY(-50%);width:25em;max-height:94vh;display:flex;flex-direction:column;gap:.8em;pointer-events:auto}#endrechts>*{padding:1.1em 1.2em}#endrechts>:empty{display:none}
/* Runde vorbei: Anzeigen der Runde stören nur noch */
#hud:has(>#endscreen[style*=flex])>:not(#endscreen){visibility:hidden}
body.ehrung-an #endscreen:has(#endrechts>:not(:empty)){background:#050f14d9}@media(max-width:1199px){#endtabelle{max-width:calc(100% - 27em);overflow:auto}}
#auswertungSet{max-width:36em}`;
const sicher = (s) => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`).replace(/ · Bot$/, ''), z = (n) => n.toLocaleString('de-DE');
if (typeof document !== 'undefined') { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }

/** b = Rundenwerte.bilanz(), r = rekorde(b), waffe(id) → { name }. kurz = ohne das, was der Endbildschirm schon groß zeigt */
export function auswertungHtml(b, r, waffe, kurz = false) {
  const neu = (k) => (r?.neu.includes(k) ? `<span class="ww-marke" title="Bisher ${z(r.alt[k])}">Neuer Rekord</span>` : ''), mal = (n, ein, viele) => `${n} ${n === 1 ? ein : viele}`;
  const zahl = (wert, name, k) => `<div><dt>${name}${k ? neu(k) : ''}</dt><dd>${wert}</dd></div>`, zeile = (l, name, rechts) => `<div class="ww-zeile">${l}<b>${name}</b><span>${rechts}</span></div>`;
  const teile = [!kurz && zahl(z(b.kills), 'Eliminierungen', 'kills'), zahl(z(b.schaden), 'Schaden', 'schaden'), b.quote !== null && zahl(Math.round(b.quote * 100) + ' %', `Treffer, ${z(b.treffer)} von ${z(b.schuesse)}`), b.quote !== null && zahl(z(b.kopf), 'Kopftreffer'),
    b.weit > 0 && zahl(z(b.weit) + ' m', 'Weitester Abschuss', 'weit'), zahl(z(b.erlitten), 'Schaden erlitten'), b.geheilt > 0 && zahl(z(b.geheilt), 'geheilt'), b.geholfen > 0 && zahl(z(b.geholfen), 'aufgeholfen'), zahl(b.weg >= 1000 ? (b.weg / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' km' : z(b.weg) + ' m', 'zu Fuß')].filter(Boolean);
  const w = b.waffe && waffe(b.waffe.id), g = b.art !== 'zombies' && b.opfer, p = b.art !== 'zombies' && b.plage; // Zombies haben keine Namen
  const taten = (e, kills, schaden) => [kills && mal(kills, 'Eliminierung', 'Eliminierungen'), `${z(schaden)} Schaden`].filter(Boolean).join(', ');
  return `<div class="auswertung">${kurz ? '<h3>Deine Runde</h3>' : ''}<dl>${teile.join('')}</dl><div class="zeilen">${w ? zeile(waffenSymbol(b.waffe.id), sicher(w.name), b.waffe.schuesse ? `${mal(b.waffe.kills, 'Eliminierung', 'Eliminierungen')}, ${Math.round(b.waffe.treffer / b.waffe.schuesse * 100)} % Treffer` : mal(b.waffe.kills, 'Eliminierung', 'Eliminierungen')) : ''}${g ? zeile('Lieblingsgegner', sicher(g.name), taten(g, g.kills, g.an)) : ''}${p ? zeile('Härtester Gegner', sicher(p.name), taten(p, p.tode, p.von)) : ''}</div></div>`;
}
/** Hat man überhaupt etwas erlebt? Surf und sofortiger Abbruch haben keine Auswertung. */
export const lohntSich = (b) => b.schuesse + b.schaden + b.erlitten + b.kills > 0;
