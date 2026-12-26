// Reisekarte: alle Karten einer Spielart als Orte auf einer gezeichneten Karte (reisekarte.js), rechts Bild und Beschreibung des Ortes unter der Maus.
// Öffnet sich in der Lobby über „Reisekarte“. Ein Klick auf einen Ort wählt ihn. Orte, Farben und Zeichen: welten.js.
import { WELTEN, welt, weltMotiv } from './welten.js';
import { kartenZeichnung, route } from './reisekarte.js';

const CSS = `
#lbKarten{position:absolute;inset:0;z-index:6;display:grid;grid-template-columns:minmax(0,1fr) 23em;grid-template-rows:auto minmax(0,1fr);gap:1.2em 2.4em;padding:2.2em var(--rand) 2.4em;background:var(--flaeche-dicht);animation:sicht .15s}
#lbKarten header{grid-column:1/-1;display:flex;align-items:baseline;gap:1em}#lbKarten h2{margin:0;font:800 2.5em/1 var(--titel);letter-spacing:-.03em}#lbKarten header small{font-size:1.2em;color:var(--leise)}#lbKarten header .knopf{margin-left:auto}
.kw-tisch{display:grid;place-items:center;min-height:0;container-type:size}
.kw-karte{position:relative;width:min(100cqw,166.67cqh);aspect-ratio:5/3;color:var(--papier-tinte);background:radial-gradient(ellipse at 45% 40%,#0000 45%,#1b32382e),var(--papier);border-radius:.25em;box-shadow:0 1.2em 3em #0009;animation:kw-auf .5s var(--schwung)}
@keyframes kw-auf{from{opacity:0;transform:rotate(-1.2deg) scale(.95)}}
.kw-karte>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.kw-karte .land{fill:#dde0cd;stroke:var(--papier-tinte);stroke-width:1.7}.kw-karte .see{fill:none;stroke:#3f6d78}.kw-karte .nah{stroke-width:1.1;opacity:.55}.kw-karte .mittel{stroke-width:.9;opacity:.35}.kw-karte .fern{stroke-width:.8;opacity:.2}
.kw-karte .netz{fill:none;stroke:var(--papier-tinte);stroke-width:.5;opacity:.13}.kw-karte .rahmen{fill:none;stroke:var(--papier-tinte);stroke-width:1.2;opacity:.6}.kw-karte .strich{fill:none;stroke:var(--papier-tinte);stroke-width:1.1;stroke-linejoin:round;stroke-linecap:round;opacity:.42}.kw-karte .strich .papier{fill:#dde0cd;stroke:none}.kw-karte .strich .voll{fill:var(--papier-tinte)}
.kw-karte text{font:800 13px var(--titel);text-anchor:middle;fill:var(--papier-tinte);stroke:none}.kw-karte .route{fill:none;stroke:var(--papier-tinte);stroke-width:2;stroke-dasharray:2 7;stroke-linecap:round;opacity:.5}
#intro .kw-ort{position:absolute;display:grid;justify-items:center;gap:.15em;transform:translate(-50%,-1.6em);font-weight:600;line-height:1;color:var(--papier-tinte);white-space:nowrap;outline-offset:.2em}
.kw-ort i{display:grid;place-items:center;width:3.1em;height:3.1em;border-radius:50%;color:var(--papier-tinte);background:color-mix(in srgb,var(--welt) 62%,var(--papier));box-shadow:0 0 0 2px var(--papier-tinte),0 .25em .5em #1b323859;transition:transform var(--ruhig) var(--feder),background var(--schnell)}
.kw-ort svg{width:2.15em;height:2.15em}.kw-ort b{padding:.12em .4em .16em;border-radius:var(--rund);font-weight:700;background:#dde0cdd9}
#intro .kw-ort:is(:hover,:focus-visible,.zeigt){z-index:2}.kw-ort:is(:hover,:focus-visible,.zeigt) i{transform:scale(1.22);background:var(--welt)}
.kw-ort[aria-checked=true] i{background:var(--papier-tinte);color:var(--welt)}.kw-ort[aria-checked=true] b{background:var(--papier-tinte);color:var(--papier)}
.kw-fern{position:absolute;width:1.5em;height:1.5em;transform:translate(-50%,-50%);color:var(--papier-tinte);opacity:.32}
.kw-info{align-self:center;animation:kw-info .3s var(--schwung)}@keyframes kw-info{from{opacity:0;transform:translateY(.6em)}}
.kw-bild{position:relative;aspect-ratio:4/3.4;overflow:hidden;border-radius:var(--rund-gross);background:var(--nacht3)}.kw-bild img{width:100%;height:100%;object-fit:cover;display:block}.kw-bild::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 2px var(--welt),inset 0 0 2.4em var(--welt-tief);border-radius:inherit}
.kw-info small{display:block;margin:1em 0 .2em;font-size:1.15em;font-weight:600;color:var(--welt)}.kw-info h3{margin:0;font:800 2em/1 var(--titel);letter-spacing:-.03em;overflow-wrap:anywhere;hyphens:auto}.kw-info p{margin:.6em 0 0;font-size:1.1em;color:var(--leise);min-height:4.2em}
@media(max-width:900px){#lbKarten{grid-template-columns:1fr;overflow:auto}.kw-info{display:none}}
@media(prefers-reduced-motion:reduce){.kw-karte,.kw-info{animation:none}}`;

/** eltern = #intro, bild(id) → Adresse, esc(text) */
export function createKartenwahl({ eltern, esc }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'lbKarten'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Karte wählen'); eltern.appendChild(el);
  let nimm = null, vorher = null, offen = null, gezeigt = null;
  function zu() { if (el.hidden) return; el.hidden = true; el.innerHTML = ''; nimm = offen = gezeigt = null; if (vorher?.isConnected) vorher.focus({ focusVisible: false }); vorher = null; }
  /** Rechte Seite: Bild und Text der Welt unter der Maus */
  function zeige(id) {
    if (id === gezeigt) return; gezeigt = id; const k = offen.karten.find(x => x.id === id), alt = el.querySelector('.kw-info'), neu = document.createElement('div'); neu.className = 'kw-info'; neu.style.setProperty('--welt', welt(id).licht);
    neu.innerHTML = `<div class="kw-bild"><img alt="" src="${offen.bild(id)}"></div><small>${esc(welt(id).land)}</small><h3>${esc(k.name)}</h3><p>${esc(k.description || '')}</p>`; alt.replaceWith(neu);
    for (const o of el.querySelectorAll('.kw-ort')) o.classList.toggle('zeigt', o.dataset.karte === id);
  }
  el.addEventListener('click', (e) => { const k = e.target.closest('[data-karte]'); if (k) { const f = nimm; zu(); f(k.dataset.karte); } else if (e.target.closest('[data-zu]') || e.target === el) zu(); });
  for (const was of ['pointerover', 'focusin']) el.addEventListener(was, (e) => { const k = e.target.closest('[data-karte]'); if (k) zeige(k.dataset.karte); });
  addEventListener('keydown', (e) => {
    if (el.hidden) return; e.stopImmediatePropagation();
    if (e.code === 'Escape') { e.preventDefault(); zu(); return; }
    pfeile(e, el.querySelector('.kw-karte'));
    if (e.code === 'Tab') { // im Fenster bleiben
      const k = [...el.querySelectorAll('button')], i = k.indexOf(document.activeElement); e.preventDefault(); k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length].focus();
    }
  }, true);
  return {
    /** o: { titel, karten: [{id, name, description}], gewaehlt, bild, fn(id) } */
    open(o) {
      vorher = document.activeElement; nimm = o.fn; offen = o; const da = o.karten.map(k => k.id), platz = (id) => { const [x, y] = welt(id).ort; return `left:${x}%;top:${y}%`; };
      el.innerHTML = `<header><h2>Reisekarte</h2><small>${esc(o.titel)}, wohin geht die nächste Reise?</small><button type="button" class="knopf" data-zu>Schließen <kbd>Esc</kbd></button></header>
        <div class="kw-tisch"><div class="kw-karte" role="radiogroup" aria-label="Karten"><svg viewBox="0 0 1000 600" aria-hidden="true">${kartenZeichnung()}${route(da)}</svg>${Object.keys(WELTEN).filter(id => !da.includes(id)).map(id => `<span class="kw-fern" style="${platz(id)}">${weltMotiv(id)}</span>`).join('')}${o.karten.map(k =>
        `<button type="button" role="radio" class="kw-ort" data-karte="${k.id}" aria-checked="${k.id === o.gewaehlt}" style="${platz(k.id)};--welt:${welt(k.id).licht}"><i>${weltMotiv(k.id)}</i><b>${esc(k.name)}</b></button>`).join('')}</div></div><div class="kw-info"></div>`;
      el.hidden = false; zeige(da.includes(o.gewaehlt) ? o.gewaehlt : da[0]); el.querySelector('[aria-checked=true]')?.focus({ focusVisible: false });
    },
    isOpen: () => !el.hidden, zu,
  };
}

/** Mit den Pfeiltasten zum nächsten Knopf in dieser Richtung, für Listen und Gitter. true = Taste verbraucht */
export function pfeile(e, gruppe) {
  const r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code], von = document.activeElement; if (!r || !gruppe?.contains(von) || !von.matches('button')) return false;
  const mitte = (x) => { const b = x.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, [x, y] = mitte(von); let ziel = null, best = Infinity;
  for (const k of gruppe.querySelectorAll('button:not(:disabled)')) {
    if (k === von || !k.offsetParent) continue; const m = mitte(k), dx = m[0] - x, dy = m[1] - y, vor = dx * r[0] + dy * r[1], quer = Math.abs(dx * r[1]) + Math.abs(dy * r[0]);
    if (vor > 2 && vor + quer * 3 < best) { best = vor + quer * 3; ziel = k; }
  }
  e.preventDefault(); if (ziel) { ziel.focus(); ziel.scrollIntoView({ block: 'nearest' }); } return true;
}
