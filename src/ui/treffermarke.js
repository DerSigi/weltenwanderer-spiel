// Rückmeldung zu eigenen Treffern: Marke am Fadenkreuz, Schadenszahl am Gegner, Zeile bei Ausschaltung. Töne dazu: src/game/trefferklang.js.
// Jede Art hat eine eigene Form, nicht nur eine eigene Farbe: Leben = vier Striche, Schild = vier Bögen, Rüstung = vier Winkel,
// Kopf = Striche mit Zeichen oben, Bruch = Splitter, Ausschaltung = dicke rote Striche.
import { symbol } from './symbole.js';
import { kurzName } from './hud.js';

const CSS = `
#hitmarker{position:fixed;left:50%;top:50%;width:var(--g);height:var(--g);margin:calc(var(--g)/-2) 0 0 calc(var(--g)/-2);--g:clamp(54px,7.2vmin,104px);--m:#fff;opacity:0;overflow:visible;fill:none;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000a)}
#hitmarker g{display:none;stroke:var(--m);stroke-width:3}#hitmarker.schild,#hitmarker.bruch{--m:var(--schild)}#hitmarker.ruestung{--m:#d5e6f2}#hitmarker.leben.kopf{--m:var(--kopf)}#hitmarker.kill{--m:#ff5a45}
#hitmarker.leben .leben,#hitmarker.schild .schild,#hitmarker.ruestung .ruestung,#hitmarker.bruch .bruch,#hitmarker.kill .kill,#hitmarker.kopf .oben{display:block}#hitmarker .kill{stroke-width:5}
#hitmarker.show{animation:marke .32s}#hitmarker.kill.show{animation:marke-kill .75s}#hitmarker.bruch.show{animation:marke-bruch .55s}
@keyframes marke{0%{opacity:1;transform:scale(1.22)}30%{opacity:1;transform:none}100%{opacity:0}}@keyframes marke-kill{0%{opacity:1;transform:scale(1.5)}16%,60%{opacity:1;transform:none}100%{opacity:0;transform:none}}@keyframes marke-bruch{0%{opacity:1;transform:scale(.7)}55%{opacity:1}100%{opacity:0;transform:scale(1.45)}}
.dmg{position:fixed;left:0;top:0;font:700 calc(var(--hud-fs-2)*1.05) var(--tech);font-variant-numeric:tabular-nums;color:#fff;text-shadow:var(--hud-outline);will-change:transform}.dmg.schild{color:var(--schild)}.dmg.ruestung{color:#d5e6f2}.dmg.head{color:var(--kopf);font-size:calc(var(--hud-fs-2)*1.3)}
#killinfo{position:fixed;left:50%;top:calc(50% + clamp(146px,21vmin,226px));transform:translateX(-50%);display:flex;align-items:center;gap:.45em;font-size:var(--hud-fs-2);font-weight:600;white-space:nowrap;opacity:0}#killinfo.an{animation:killinfo 2.4s}#killinfo span{color:var(--hud-text-dim);font-weight:500}#killinfo .ww-symbol{--symbol-licht:var(--kopf)}#killinfo i{font-style:normal;margin-left:.4em;padding:0 .5em;border-radius:var(--rund);color:var(--tinte);background:var(--weiss);text-shadow:none}
@keyframes killinfo{0%{opacity:0;transform:translate(-50%,.4em)}7%,78%{opacity:1;transform:translateX(-50%)}100%{opacity:0;transform:translateX(-50%)}}
@media(prefers-reduced-motion:reduce){@keyframes marke{0%,40%{opacity:1}100%{opacity:0}}@keyframes marke-kill{0%,60%{opacity:1}100%{opacity:0}}@keyframes marke-bruch{0%,60%{opacity:1}100%{opacity:0}}@keyframes killinfo{0%,78%{opacity:1}100%{opacity:0}}}`;

const kreuz = (a, b) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => `M${x * a} ${y * a}L${x * b} ${y * b}`).join('');
const bogen = (r, halb) => [45, 135, 225, 315].map(w => { const q = (g) => { const a = g * Math.PI / 180; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }; return `M${q(w - halb)}A${r} ${r} 0 0 1 ${q(w + halb)}`; }).join('');
const winkel = (a, l) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => `M${x * a} ${y * (a - l)}V${y * a}H${x * (a - l)}`).join('');
const splitter = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4 + 0.2, p = (r, d) => `${(Math.cos(a + d) * r).toFixed(1)} ${(Math.sin(a + d) * r).toFixed(1)}`; return `M${p(19, -0.13)}L${p(29, 0.04)}L${p(21, 0.2)}Z`; }).join('');
const FORMEN = { leben: kreuz(9, 19), schild: bogen(23, 21) + kreuz(8, 11), ruestung: winkel(19, 9), kill: kreuz(10, 25), bruch: splitter, oben: 'M0 -35L5 -29L0 -23L-5 -29Z' };
const SAMMELN = 0.75, STEHT = 1; // s: so lange zählen weitere Treffer auf dieselbe Zahl, so lange bleibt sie danach stehen
const FOLGE_MS = 4500;

/** esc = Text sicher machen, zahlen() = Schadenszahlen eingeschaltet */
export function createTreffermarke({ hud, camera, esc, zahlen = () => true }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  hud.insertAdjacentHTML('beforeend', `<svg id="hitmarker" viewBox="-50 -50 100 100" aria-hidden="true">${Object.entries(FORMEN).map(([k, d]) => `<g class="${k}"><path d="${d}"/></g>`).join('')}</svg><div id="killinfo" role="status"></div>`);
  const el = document.getElementById('hitmarker'), info = document.getElementById('killinfo'), offen = []; let vorrang = 0, folge = 0, folgeBis = 0;
  const neu = (e, klasse) => { e.classList.remove(klasse); void e.getBoundingClientRect(); e.classList.add(klasse); };
  function marke(klassen, rang, ms) {
    const t = performance.now(); if (t < vorrang && rang < 2) return; vorrang = rang ? t + ms : 0; // Bruch und Ausschaltung werden nicht vom nächsten Treffer überschrieben
    el.setAttribute('class', klassen); neu(el, 'show');
  }
  return {
    /** art: 'leben' | 'schild' | 'ruestung' */
    treffer(art = 'leben', kopf = false) { marke(art + (kopf ? ' kopf' : ''), 0, 0); },
    bruch() { marke('bruch', 1, 260); },
    /** name = null: nur die Marke (Zombies, Übungspuppe). was = Text hinter dem Namen */
    kill({ name = null, kopf = false, was = 'ausgeschaltet', zaehlt = true } = {}) {
      marke('kill' + (kopf ? ' kopf' : ''), 2, 380); if (name == null) return;
      const t = performance.now(); if (zaehlt) { folge = t < folgeBis ? folge + 1 : 1; folgeBis = t + FOLGE_MS; }
      info.innerHTML = `${kopf ? symbol('kopf') : ''}<b>${esc(kurzName(name))}</b> <span>${was}</span>${zaehlt && folge > 1 ? `<i>${folge} in Folge</i>` : ''}`; neu(info, 'an');
    },
    /** Schadenszahl am Gegner; schnelle Treffer auf denselben zählen zusammen. id = null: eigene Zahl */
    zahl(id, p, dmg, art = 'leben', kopf = false) {
      if (!zahlen()) return; let z = id == null ? null : offen.find(o => o.id === id && o.t < SAMMELN);
      if (!z) { const e = document.createElement('div'); hud.appendChild(e); z = { id, e, summe: 0, kopf: false }; offen.push(z); }
      z.summe += dmg; z.kopf ||= kopf; z.p = p; z.t = 0; z.e.textContent = z.summe; z.e.className = `dmg ${art}${z.kopf ? ' head' : ''}`;
    },
    update(dt) {
      for (let i = offen.length - 1; i >= 0; i--) {
        const z = offen[i]; z.t += dt; if (z.t > STEHT) { z.e.remove(); offen.splice(i, 1); continue; }
        const v = z.v = (z.v || z.p.clone()).copy(z.p).project(camera); if (v.z > 1) { z.e.style.display = 'none'; continue; }
        const auf = Math.max(0, 1 - z.t / 0.12) * 0.35, hoch = Math.max(0, z.t - 0.35) * 26; z.e.style.display = ''; z.e.style.opacity = Math.min(1, (STEHT - z.t) / 0.4);
        z.e.style.transform = `translate(${((v.x + 1) / 2 * innerWidth + 26).toFixed(1)}px,${((1 - v.y) / 2 * innerHeight - hoch).toFixed(1)}px) translate(0,-50%) scale(${(1 + auf).toFixed(2)})`; // rechts neben dem Gegner, das Ziel bleibt frei
      }
    },
    leeren() { for (const z of offen) z.e.remove(); offen.length = 0; el.classList.remove('show'); info.classList.remove('an'); vorrang = folge = folgeBis = 0; },
  };
}
