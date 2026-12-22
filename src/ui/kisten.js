// Spinner zum Öffnen einer Kiste: Ein Band aus Karten läuft an der Marke vorbei, wird langsamer und hält auf dem Gewinn.
// Gezogen und gespeichert ist der Gewinn schon vor der ersten Bewegung (wirf), das Band zeigt ihn nur. Klick, Leertaste oder Enter überspringt.
import { RARITIES } from '../game/weapons.js';
import { ziehe } from '../game/kisten.js';

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ART = { skin: 'Outfit', gleiter: 'Gleiter', emote: 'Emote', pose: 'Siegespose', messer: 'Messer' };
const TREFFER = 42, KARTEN = 48, DAUER = 6200;

/** bild(kat, id) → <img>, wirf() → Gewinn { kat, s } oder null, kann() = reicht es für eine weitere, anziehen(gewinn), zu() nach dem Schließen */
export function createSpinner({ sound, bild, wirf, kann, preisText, anziehen, zu }) {
  const el = document.getElementById('lbSpinner'), api = { offen: false, start }; let lauf = null, gewinn = null, inhalt = null, kiste = null;
  function start(alle, k) {
    gewinn = wirf(); if (!gewinn) return;
    inhalt = alle; kiste = k; api.offen = true; sound?.init(); sound?.unlock?.();
    const band = Array.from({ length: KARTEN }, (_, i) => (i === TREFFER ? gewinn : ziehe(alle)));
    el.className = 'lb-spinner'; el.hidden = false;
    el.innerHTML = `<h2>${esc(k.name)}</h2><div class="sp-band"><div class="sp-lauf">${band.map(({ kat, s }, i) => `<div class="lb-card${i === TREFFER ? ' treffer' : ''}" style="--rar:${RARITIES[s.rarity].css}">${bild(kat, s.id)}<b>${esc(s.name)}</b></div>`).join('')}</div><i class="sp-marke"></i></div><div class="sp-fuss"><div><span>Klick oder Leertaste überspringt</span></div></div>`;
    const reihe = el.querySelector('.sp-lauf'), a = reihe.children[0], b = reihe.children[1], breite = b.offsetLeft - a.offsetLeft, halb = a.offsetWidth / 2;
    // Die Marke hält irgendwo auf der Karte, nicht immer in der Mitte
    const ziel = TREFFER * breite + halb + (Math.random() - 0.5) * halb * 1.5, kurz = matchMedia('(prefers-reduced-motion: reduce)').matches;
    lauf = { reihe, ziel, breite, t0: performance.now(), dauer: kurz ? 1 : DAUER, karte: 0, mitte: TREFFER * breite + halb };
    requestAnimationFrame(bewege);
  }
  function bewege(jetzt) {
    if (!lauf) return; const u = Math.min(1, Math.max(0, (jetzt - lauf.t0) / lauf.dauer)), x = lauf.ziel * (1 - (1 - u) ** 4.2), n = Math.floor(x / lauf.breite);
    lauf.reihe.style.transform = `translateX(${(-x).toFixed(1)}px)`;
    if (n !== lauf.karte) { lauf.karte = n; sound?.click(1500 + 500 * u, 0.035, 0.12 + 0.1 * u); }
    if (u < 1) requestAnimationFrame(bewege); else setTimeout(fertig, 250);
  }
  function fertig() {
    if (!lauf) return; const { reihe, mitte } = lauf, { kat, s } = gewinn, r = RARITIES[s.rarity]; lauf = null;
    reihe.style.transition = 'transform .35s ease-out'; reihe.style.transform = `translateX(${-mitte}px)`; el.classList.add('sp-fertig');
    if (s.rarity === 'legendary' || s.rarity === 'epic') sound?.win(); else sound?.pickup();
    el.querySelector('.sp-fuss').innerHTML = `<div style="--rar:${r.css}"><small>${esc(r.name)}, ${ART[kat]}</small><b>${esc(s.name)}</b><span>${esc(s.desc)}</span></div><div class="sp-knoepfe">${kat === 'emote' ? '' : '<button type="button" data-sp="an">Ausrüsten</button>'}${kann() ? `<button type="button" data-sp="noch">Noch eine für ${esc(preisText())}</button>` : ''}<button type="button" class="an" data-sp="zu">Fertig</button></div>`;
    el.querySelector('[data-sp=zu]').focus();
  }
  function schliessen() { api.offen = false; lauf = null; el.hidden = true; el.innerHTML = ''; zu(); }
  el.addEventListener('click', (e) => {
    if (lauf) { fertig(); return; }
    const a = e.target.closest('[data-sp]')?.dataset.sp; if (!a) return;
    if (a === 'noch') start(inhalt, kiste); else { if (a === 'an') anziehen(gewinn); schliessen(); }
  });
  addEventListener('keydown', (e) => {
    if (!api.offen) return; e.stopImmediatePropagation();
    if (lauf) { if (['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); if (!e.repeat) fertig(); } } else if (e.code === 'Escape') schliessen();
  }, true);
  return api;
}
