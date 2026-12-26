// Auswahlrad für die Runde: Taste halten öffnet, Maus oder Zahl wählt, loslassen bestätigt. In der Mitte loslassen, Rechtsklick oder Esc bricht ab.
// Benutzt von Heilrad (H) und Markierungen (Q). Die Kamera steht still, solange es offen ist, laufen kann man weiter. Farben und Regeln: STIL.md.
// Neues Rad: halten.runter({ tippen, oeffnen: () => rad.auf({ titel, eintraege, waehle }) }) beim Drücken, halten.hoch() beim Loslassen.
import { symbol } from './symbole.js';

export const HALTEN_MS = 200;
const INNEN = 0.36, WEG = 90; // Anteil der toten Mitte, Mausweg in Pixeln bis zum Rand
const CSS = `#rad{position:fixed;left:50%;top:50%;width:calc(var(--hud-fs-2)*21);height:calc(var(--hud-fs-2)*21);transform:translate(-50%,-50%);z-index:6;font:600 var(--hud-fs-2)/1.15 var(--tech);color:var(--weiss);text-shadow:none;pointer-events:none}
#rad[hidden]{display:none}#rad>svg{position:absolute;inset:0;width:100%;height:100%;animation:rad-auf var(--schnell) var(--schwung)}@keyframes rad-auf{from{opacity:0;transform:scale(.92)}}
#rad :is(path,circle){fill:var(--flaeche-dicht);fill-opacity:.84;transition:fill var(--schnell)}#rad path.an{fill:var(--welt);fill-opacity:1}
#rad .e{position:absolute;width:6.2em;transform:translate(-50%,-50%);text-align:center}#rad .e .ww-symbol{display:block;margin:0 auto .15em;width:1.75em;height:1.75em}
#rad .e small{display:block;font-size:.82em;font-weight:500;color:var(--leise)}#rad .e.aus{opacity:.38}#rad .e.an{color:var(--tinte);--symbol-licht:currentColor}#rad .e.an small{color:inherit}
#rad .e.rat:not(.an) b{color:var(--welt-hell)}#hud.rad-offen :is(#pings,#crosshair,#prompt,.zielmarke){visibility:hidden}
#rad .mitte{position:absolute;left:50%;top:50%;width:6.4em;transform:translate(-50%,-50%);text-align:center}#rad .mitte small{display:block;font-size:.85em;font-weight:500}
@media(prefers-reduced-motion:reduce){#rad>svg{animation:none}}`;

/** Welcher von n Einträgen liegt in Richtung (x, y)? Eintrag 0 oben, weiter im Uhrzeigersinn. -1 in der Mitte. x, y je -1 bis 1. */
export function radWahl(n, x, y) {
  if (!n || Math.hypot(x, y) < INNEN) return -1; const t = Math.PI * 2;
  return Math.round((((Math.atan2(x, -y) % t) + t) % t) / t * n) % n;
}
const punkt = (w, r) => `${(100 + Math.sin(w) * r).toFixed(2)} ${(100 - Math.cos(w) * r).toFixed(2)}`;
function stueck(i, n) { // Ringstück mit schmaler Fuge
  const t = Math.PI * 2 / n, a = (i - 0.5) * t, b = (i + 0.5) * t, f = 0.8, r0 = 38, r1 = 99, g = t > Math.PI ? 1 : 0;
  return `M${punkt(a + f / r0, r0)}L${punkt(a + f / r1, r1)}A${r1} ${r1} 0 ${g} 1 ${punkt(b - f / r1, r1)}L${punkt(b - f / r0, r0)}A${r0} ${r0} 0 ${g} 0 ${punkt(a + f / r0, r0)}Z`;
}

export function createRad({ hud, klang = () => {} }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'rad'; el.hidden = true; el.setAttribute('role', 'menu'); hud.appendChild(el);
  let jetzt = null, wahl = -1, x = 0, y = 0;
  function zeige(i) {
    if (i >= 0 && jetzt.eintraege[i].aus) i = -1; if (i === wahl) return; wahl = i; if (i >= 0) klang();
    el.querySelectorAll('path').forEach((p, k) => p.classList.toggle('an', k === i)); el.querySelectorAll('.e').forEach((p, k) => p.classList.toggle('an', k === i));
    mitte();
  }
  function mitte() { const e = jetzt.eintraege[wahl], m = el.querySelector('.mitte'); m.innerHTML = '<b></b><small></small>'; m.firstChild.textContent = e ? e.lang || e.name : jetzt.titel; m.lastChild.textContent = e ? e.info || '' : jetzt.hinweis || ''; }
  const rad = {
    get offen() { return !!jetzt; }, get wahl() { return wahl; },
    /** o: { titel, hinweis?, eintraege: [{ id, name, symbol, klein?, info?, aus?, rat? }], waehle(id) } – aus = nicht wählbar, rat = empfohlen */
    auf(o) {
      jetzt = o; wahl = -1; x = y = 0; const n = o.eintraege.length; el.setAttribute('aria-label', o.titel);
      el.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="37"/>${o.eintraege.map((e, i) => `<path d="${stueck(i, n)}"/>`).join('')}</svg>` + o.eintraege.map((e, i) => {
        const w = i / n * Math.PI * 2; return `<div class="e${e.aus ? ' aus' : ''}${e.rat ? ' rat' : ''}" role="menuitem" style="left:${(50 + Math.sin(w) * 34.5).toFixed(2)}%;top:${(50 - Math.cos(w) * 34.5).toFixed(2)}%">${symbol(e.symbol)}<b></b><small></small></div>`;
      }).join('') + '<div class="mitte"></div>';
      el.querySelectorAll('.e').forEach((d, i) => { d.querySelector('b').textContent = o.eintraege[i].name; const k = d.querySelector('small'); k.textContent = o.eintraege[i].klein ?? ''; if (!k.textContent) k.remove(); });
      el.hidden = false; hud.classList.add('rad-offen'); mitte();
    },
    /** Mausbewegung in Pixeln */
    maus(dx, dy) { if (!jetzt) return; x += dx / WEG; y += dy / WEG; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } zeige(radWahl(jetzt.eintraege.length, x, y)); },
    /** Mausrad: einen Eintrag weiter, Gesperrtes wird übersprungen */
    dreh(richtung) { if (!jetzt) return; const n = jetzt.eintraege.length; let i = wahl; for (let k = 0; k < n; k++) { i = i < 0 ? (richtung > 0 ? 0 : n - 1) : (i + richtung + n) % n; if (!jetzt.eintraege[i].aus) { const w = i / n * Math.PI * 2; x = Math.sin(w); y = -Math.cos(w); zeige(i); return; } } },
    /** Bestätigen (Taste losgelassen oder Klick). i = Eintrag über seine Zahl */
    fertig(i = wahl) { if (!jetzt) return; const o = jetzt, e = o.eintraege[i]; rad.zu(); if (e && !e.aus) o.waehle(e.id); },
    zu() { jetzt = null; wahl = -1; el.hidden = true; hud.classList.remove('rad-offen'); },
  };
  return rad;
}

/** Eine Taste mit zwei Bedeutungen: kurz tippen oder halten. Tippen wirkt beim Loslassen. */
export function createHalten({ ms = HALTEN_MS, spaeter = setTimeout, weg = clearTimeout } = {}) {
  let uhr = 0, jetzt = null;
  return {
    runter(o) { weg(uhr); jetzt = { ...o, lang: false }; uhr = spaeter(() => { if (jetzt) { jetzt.lang = true; jetzt.oeffnen(); } }, ms); },
    /** true, wenn das Loslassen hierher gehörte */
    hoch(code) { if (!jetzt || jetzt.code !== code) return false; weg(uhr); const j = jetzt; jetzt = null; if (j.lang) j.los(); else j.tippen(); return true; },
    abbrechen() { weg(uhr); jetzt = null; },
  };
}
