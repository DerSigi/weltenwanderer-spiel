// Belohnungen am Rundenende: Zahlen zählen hoch, der EP-Balken füllt sich über Stufen hinweg, neue Stempel schlagen ein. Füllt #endzahlen und #endep.
// Klang: „ww-klang“ mit was = zaehlen, stufe, stempel.
import { stufeAus } from '../game/fortschritt.js';
import { zaehlHoch } from './zaehlen.js';
import { welt, weltMotiv } from './welten.js';

const CSS = `
#endep{display:flex;align-items:center;gap:1.6em}#endep .be-stufe{display:block;flex:1;min-width:0}#endep .be-stufe>div{display:flex;justify-content:space-between;align-items:baseline;gap:1em}#endep .be-stufe b{font:800 1.7em/1 var(--titel);letter-spacing:-.03em}#endep .be-stufe small{font-size:1.05em;color:#cad6d3;font-variant-numeric:tabular-nums}
#endep .ww-balken{height:8px;border-radius:4px;margin-top:.6em}#endep .ww-balken i{transition:none;border-radius:4px;box-shadow:0 0 1em var(--glut)}
#endep .auf{animation:be-auf .7s var(--schwung)}@keyframes be-auf{0%{transform:scale(1.9);color:var(--welt)}50%{transform:scale(.94)}100%{transform:none}}#endep .be-stufe b{transform-origin:0 60%}
#endep .be-stempel{display:grid;margin:0;justify-items:center;flex:none;gap:.4em;font-weight:600;line-height:1.1;text-align:center;opacity:0}#endep .be-stempel.da{opacity:1}.be-stempel i{display:grid;place-items:center;width:5.6em;height:5.6em;border-radius:50%;color:var(--papier-tinte);background:var(--welt);box-shadow:inset 0 0 0 .2em var(--welt),inset 0 0 0 .34em var(--papier-tinte),0 0 2em var(--glut)}.be-stempel.gold i{box-shadow:0 0 0 .28em var(--gold),inset 0 0 0 .2em var(--welt),inset 0 0 0 .34em var(--papier-tinte),0 0 2.4em var(--gold)}
.be-stempel svg{width:3.4em;height:3.4em}.be-stempel.da i{animation:ww-stempeln .5s var(--schwung) both}.zahlen [data-zahl].voll{animation:be-voll .35s var(--schwung)}@keyframes be-voll{40%{transform:scale(1.12);color:var(--welt)}}.zahlen b[data-zahl]{width:fit-content;transform-origin:0 60%}
.be-ruck{animation:be-ruck .28s}@keyframes be-ruck{25%{transform:translate(3px,-4px)}60%{transform:translate(-3px,3px)}}
@media(prefers-reduced-motion:reduce){.be-stempel.da i,.zahlen [data-zahl].voll,.be-ruck,#endep .auf{animation:none}}`;
let stil = false, lauf = 0;
const klang = (was, mehr) => dispatchEvent(new CustomEvent('ww-klang', { detail: { was, ...mehr } }));

/** von, bis = EP vor und nach der Runde · stempel = { karte, name, sieg } oder null. Aufrufen, wenn der Endbildschirm sichtbar wird */
export function zeigeBelohnung({ zahlen, ep, von, bis, stempel }) {
  if (!stil) { stil = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  const l = ++lauf, ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, ganz = (n) => Math.round(n).toLocaleString('de-DE'); zaehlHoch(zahlen.querySelectorAll('[data-zahl]'), { ab: 250, abstand: 160, dauer: 800 });
  ep.innerHTML = `<div class="be-stufe"><div><b></b><small></small></div><i class="ww-balken"><i></i></i></div>${stempel ? `<div class="be-stempel${stempel.sieg ? ' gold' : ''}" style="--welt:${welt(stempel.karte).licht}"><i>${weltMotiv(stempel.karte)}</i><span></span></div>` : ''}`;
  const [titel, rest, balken] = ['b', 'small', '.ww-balken>i'].map(s => ep.querySelector(s)); let stufe = 0;
  const setze = (n) => { const s = stufeAus(Math.round(n)); if (s.stufe !== stufe) { const auf = stufe; stufe = s.stufe; titel.textContent = `Stufe ${stufe}`; if (auf) { titel.classList.remove('auf'); void titel.offsetWidth; titel.classList.add('auf'); klang('stufe', { stufe }); } } rest.textContent = `${ganz(s.rest)} von ${ganz(s.noetig)} EP`; balken.style.width = `${(s.rest / s.noetig * 100).toFixed(1)}%`; };
  if (stempel) { ep.querySelector('.be-stempel span').textContent = stempel.sieg ? `Sieg auf ${stempel.name}` : 'Neuer Stempel'; setTimeout(() => { if (l !== lauf) return; ep.querySelector('.be-stempel')?.classList.add('da'); klang('stempel'); setTimeout(() => { ep.classList.add('be-ruck'); setTimeout(() => ep.classList.remove('be-ruck'), 300); }, 190); }, ruhig ? 0 : 2100); }
  if (ruhig || bis <= von) { setze(bis); return; }
  setze(von); const start = performance.now() + 700, dauer = 1300;
  const schritt = (t) => { if (l !== lauf || !balken.isConnected) return; const k = Math.min(1, Math.max(0, (t - start) / dauer)); setze(von + (bis - von) * (1 - (1 - k) ** 2)); if (k < 1) requestAnimationFrame(schritt); }; requestAnimationFrame(schritt);
}
