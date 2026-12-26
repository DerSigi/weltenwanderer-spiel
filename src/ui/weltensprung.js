// Weltensprung: Rundenstart durchs Portal, zugleich der Ladebildschirm. Das Bild der Welt wächst aus dem Portal über den ganzen Bildschirm, zeigt Name und Tipp,
// und öffnet sich zum Spiel, sobald es zeichnet. Fängt keine Eingaben ab. Farbe und Zeichen kommen aus welten.js, Klang: „ww-klang“ mit was = portal, ankunft.
import { welt, weltMotiv } from './welten.js';

const TIPPS = ['Schritte hört man durch Wände. Wer geht, ist leiser als wer rennt.', 'Mit Q und E blätterst du im Menü durch die Reiter.', 'Jeder erste Besuch einer Karte bringt einen Stempel in deinen Reisepass.', 'Ein Sieg gibt einen Siegpunkt für den Shop, in jeder Spielart.', 'Die täglichen Aufgaben findest du unter Karriere.', 'Zielen macht die Waffe ruhig, Hocken noch ruhiger.'];
const CSS = `
#sprung{position:fixed;inset:0;z-index:70;pointer-events:none;overflow:hidden;color:var(--weiss);font:500 clamp(14px,min(.95vw,1.69vh),30px)/1.3 var(--tech);--x:50%;--y:42%}#sprung[hidden]{display:none}
#sprung .bild{position:absolute;inset:0;background:var(--nacht) center/cover;clip-path:circle(0 at var(--x) var(--y))}
#sprung .bild::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#040d12f0 0,#040d1266 38%,#040d1200 66%),radial-gradient(circle at var(--x) var(--y),#0000 34%,color-mix(in srgb,var(--welt) 34%,#0000) 100%)}
#sprung .ring{position:absolute;left:var(--x);top:var(--y);width:200vmax;height:200vmax;margin:-100vmax;border-radius:50%;box-shadow:inset 0 0 0 .7vmax #fff,inset 0 0 0 1.6vmax var(--welt),inset 0 0 9vmax 1vmax var(--welt),0 0 7vmax var(--welt);transform:scale(0)}
#sprung .text{position:absolute;left:clamp(16px,4.2vw,120px);bottom:clamp(20px,9vh,110px);display:grid;grid-template-columns:auto auto;gap:0 1.4em;align-items:center;opacity:0}#sprung .ww-motiv{grid-row:1/3;width:6.4em;height:6.4em;color:var(--welt)}
#sprung small{align-self:end;font-size:1.35em;font-weight:600;color:var(--welt)}#sprung b{align-self:start;font:800 4.6em/1 var(--titel);letter-spacing:-.04em}#sprung p{grid-column:1/-1;margin:1.1em 0 0;font-size:1.2em;color:#d5e0dd}
#sprung.rein .bild{animation:sp-rein .62s cubic-bezier(.6,0,.2,1) forwards}#sprung.rein .ring{animation:sp-ring .62s cubic-bezier(.6,0,.2,1) forwards}#sprung.rein .text{animation:sp-text .4s .28s var(--schwung) both}
#sprung.da .bild{clip-path:none}#sprung.da .text{opacity:1}
#sprung.raus{-webkit-mask:radial-gradient(circle at var(--x) var(--y),#0000 calc(var(--r)*1vmax),#000 calc(var(--r)*1vmax + 2px));mask:radial-gradient(circle at var(--x) var(--y),#0000 calc(var(--r)*1vmax),#000 calc(var(--r)*1vmax + 2px));animation:sp-raus .7s cubic-bezier(.5,0,.3,1) forwards}#sprung.raus .text{opacity:1;animation:sp-weg .25s forwards}#sprung.raus .bild{clip-path:none}
@property --r{syntax:"<number>";inherits:false;initial-value:0}@keyframes sp-rein{to{clip-path:circle(125vmax at var(--x) var(--y))}}@keyframes sp-ring{from{transform:scale(0)}80%{opacity:1}to{transform:scale(1.25);opacity:0}}@keyframes sp-text{from{opacity:0;transform:translateY(1em)}to{opacity:1}}@keyframes sp-raus{to{--r:62}}@keyframes sp-weg{to{opacity:0}}
@media(prefers-reduced-motion:reduce){#sprung.rein .bild{animation:none;clip-path:none}#sprung .ring{display:none}#sprung.raus{-webkit-mask:none;mask:none;animation:sp-weg .3s forwards}}`;

/** bild(id) → Adresse, name(id) → Name der Karte, esc */
export function createWeltensprung({ bild, name, esc }) {
  let el = null, lauf = 0, seit = 0, tipp = Math.floor(Math.random() * TIPPS.length); const klang = (was, id) => dispatchEvent(new CustomEvent('ww-klang', { detail: { was, welt: id } }));
  const S = {
    aktiv: false,
    /** Ins Portal: text = Zeile über dem Namen. von = [x, y] in Prozent, wo das Portal gerade steht */
    rein(id, text, von = [50, 42]) {
      if (!el) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); el = document.createElement('div'); el.id = 'sprung'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
      const l = ++lauf; S.aktiv = true; seit = performance.now(); el.className = ''; el.hidden = false; el.style.setProperty('--welt', welt(id).licht); el.style.setProperty('--x', von[0] + '%'); el.style.setProperty('--y', von[1] + '%');
      el.innerHTML = `<div class="bild" style="background-image:url(${bild(id)})"></div><i class="ring"></i><div class="text">${weltMotiv(id)}<small>${esc(text || welt(id).land)}</small><b>${esc(name(id))}</b><p>${TIPPS[tipp++ % TIPPS.length]}</p></div>`;
      void el.offsetWidth; el.classList.add('rein'); klang('portal', id); setTimeout(() => { if (l === lauf && el.classList.contains('rein')) el.classList.replace('rein', 'da'); }, 700);
      setTimeout(() => { if (l === lauf) S.raus(id); }, 12000); // nie hängen bleiben
    },
    /** Das Spiel zeichnet: nach einer kurzen Mindestzeit öffnen */
    raus(id) {
      if (!S.aktiv) return; S.aktiv = false; const l = lauf;
      setTimeout(() => { if (l !== lauf) return; el.className = 'raus'; el.style.setProperty('--x', '50%'); el.style.setProperty('--y', '50%'); klang('ankunft', id); setTimeout(() => { if (l === lauf) { el.hidden = true; el.innerHTML = ''; } }, 720); }, Math.max(0, 1250 - (performance.now() - seit)));
    },
    aus() { lauf++; S.aktiv = false; if (el) { el.hidden = true; el.innerHTML = ''; } },
  };
  return S;
}
