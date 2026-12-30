// Reisepass: das eigene Profil als aufgeschlagenes Heft (Karriere, erster Reiter). Links Bild, Name, Stufe und Zahlen, rechts je Karte ein Stempel.
// Den Stempel gibt es nach der ersten Runde auf einer Karte, nach einem Sieg dort bekommt er einen goldenen Rand (Zahlen: net/orte.js im Profil).
// Neue Stempel schlagen beim nächsten Öffnen ein; welche man schon gesehen hat, merkt sich das Gerät.
import * as F from '../game/fortschritt.js';
import { MAPS } from '../world/terrain.js';
import { modusById } from '../net/modi.js';
import { welt, weltMotiv } from './welten.js';
import { titelHtml } from './ausweis.js';
import { zaehlHoch } from './zaehlen.js';

const CSS = `
.pass{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,.86fr) minmax(0,1fr);max-height:41em;color:var(--papier-tinte);animation:pass-auf .55s var(--schwung);filter:drop-shadow(0 1.2em 2.2em #000a)}
@keyframes pass-auf{from{opacity:0;transform:perspective(90em) rotateX(14deg) translateY(2em)}}
.pass>*{position:relative;box-sizing:border-box;padding:1.7em 1.7em 1.3em;background:var(--papier);min-width:0;min-height:0}
.pass>:first-child{border-radius:.7em 0 0 .7em;background:linear-gradient(90deg,#0000 88%,#1b323833),repeating-radial-gradient(circle at 20% 118%,#1b32380f 0 1px,#0000 1px 9px),var(--papier);display:flex;flex-direction:column}
.pass>:last-child{border-radius:0 .7em .7em 0;background:linear-gradient(270deg,#0000 90%,#1b323829),repeating-radial-gradient(circle at 84% -20%,#1b32380f 0 1px,#0000 1px 9px),var(--papier);display:flex;flex-direction:column}
.pass h3{display:flex;justify-content:space-between;align-items:baseline;margin:0 0 1em;font:800 1.15em/1 var(--titel);letter-spacing:-.02em}.pass h3 small{font:600 .87em/1 var(--tech);letter-spacing:0;color:var(--papier-leise)}
.pass-ich{display:grid;grid-template-columns:9em minmax(0,1fr);gap:1.3em}.pass-foto{height:11.4em;overflow:hidden;border-radius:.25em;background:linear-gradient(#8fa7a3,#5f7c7e)}.pass-foto img{display:block;width:100%;height:142%;object-fit:cover;object-position:50% 0}
.pass-ich b{display:block;font:800 1.75em/1 var(--titel);letter-spacing:-.03em;overflow-wrap:anywhere}.pass-ich .sktitel{font-style:normal;color:var(--papier-leise)!important;text-shadow:none}
.pass-stufe{margin-top:.8em}.pass-stufe strong{font:800 1.25em/1 var(--titel)}.pass-stufe small{float:right;color:var(--papier-leise);font-variant-numeric:tabular-nums}.pass-stufe .ww-balken{clear:both;height:6px;margin-top:.45em;background:#1b32382e;border-radius:3px}.pass-stufe .ww-balken i{background:var(--papier-tinte)}
.pass dl{display:grid;grid-template-columns:repeat(3,1fr);gap:.9em .8em;margin:1.5em 0 auto}.pass dl div{border-top:1.5px solid #1b323852;padding-top:.4em}.pass dt{font-size:.92em;color:var(--papier-leise)}.pass dd{margin:0;font:800 1.4em/1.1 var(--titel);letter-spacing:-.03em;font-variant-numeric:tabular-nums;white-space:nowrap}
.pass dl{grid-template-columns:repeat(6,1fr)}.pass dl div{grid-column:span 2}.pass dl .breit{grid-column:span 3}.pass .breit dd{font-size:1.2em;white-space:normal}
.pass-zeile{margin:1em 0 0;font:600 .95em/1.35 ui-monospace,"Cascadia Mono",Consolas,monospace;letter-spacing:.06em;color:#1b3238b8;white-space:pre;overflow:hidden}
.pass-stempel{flex:1;min-height:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(7.2em,1fr));grid-auto-rows:max-content;gap:.9em .5em;align-content:start;overflow:auto;scrollbar-width:thin;scrollbar-color:#1b323855 #0000;margin:0 -.6em 0 0;padding:.3em .6em .5em 0;list-style:none}
.pass-stempel li{display:grid;justify-items:center;text-align:center;line-height:1.05;font-weight:600}
.pass-stempel .st{position:relative;display:grid;place-items:center;width:5.3em;height:5.3em;border-radius:50%;--stempel:color-mix(in srgb,var(--welt) 46%,#12262c);color:var(--stempel);transform:rotate(var(--w));mix-blend-mode:multiply;box-shadow:inset 0 0 0 .17em currentColor,inset 0 0 0 .36em #0000,inset 0 0 0 .42em currentColor}.pass-stempel .st svg{width:3em;height:3em;stroke-width:2.1}
.pass-stempel .sieg .st{box-shadow:0 0 0 .22em #b98a2c,inset 0 0 0 .17em currentColor,inset 0 0 0 .42em #0000,inset 0 0 0 .46em currentColor}.pass-stempel .sieg .st::after{content:"";position:absolute;right:-.15em;top:-.1em;width:1.35em;height:1.35em;background:#b98a2c;clip-path:polygon(50% 0,62% 34%,98% 35%,69% 57%,79% 91%,50% 71%,21% 91%,31% 57%,2% 35%,38% 34%)}
.pass-stempel b{margin-top:.5em;font-weight:600;font-size:1.02em}.pass-stempel small{color:var(--papier-leise);font-size:.88em;margin-top:.15em}
.pass-stempel .leer .st{color:#1b323855;box-shadow:inset 0 0 0 1.5px #1b32382e;mix-blend-mode:normal}.pass-stempel .leer b{color:var(--papier-leise)}
.pass-stempel li[data-neu] .st{animation:pass-schlag .55s var(--schwung) both;animation-delay:var(--ab)}@keyframes pass-schlag{0%{opacity:0;transform:rotate(calc(var(--w) + 14deg)) scale(2.6)}42%{opacity:1;transform:rotate(var(--w)) scale(.9)}62%{transform:rotate(var(--w)) scale(1.05)}100%{transform:rotate(var(--w))}}
@media(prefers-reduced-motion:reduce){.pass,.pass-stempel li[data-neu] .st{animation:none}}
@media(max-width:900px){.pass{grid-template-columns:1fr;overflow:auto;max-height:none}.pass>:first-child{border-radius:.7em .7em 0 0}.pass>:last-child{border-radius:0 0 .7em .7em}.pass-stempel{overflow:visible}}`;

const gesehen = { lies: () => { try { return JSON.parse(localStorage.getItem('ww-stempel') || '{}') || {}; } catch (e) { return {}; } }, merke: (o) => { try { localStorage.setItem('ww-stempel', JSON.stringify(o)); } catch (e) {} } };
const stempelStufe = (w) => (w?.[1] ? 2 : w?.[0] ? 1 : 0);
/** Wie viele Stempel sind seit dem letzten Blick in den Pass dazugekommen? */
export const neueStempel = () => { const g = gesehen.lies(), o = F.stats().orte || {}; return MAPS.filter(m => stempelStufe(o[m.id]) > (g[m.id] || 0)).length; };
/** Ein Stempel als HTML, auch für den Endbildschirm */
export const stempelHtml = (id) => `<span class="st" style="--welt:${welt(id).licht}">${weltMotiv(id)}</span>`;

/** name() = Rufname, clan() = Kürzel oder leer, foto(id) = <img> der Figur, ausweis() = Spielerkarte */
export function createReisepass({ el, esc, name, clan, foto, ausweis }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const ganz = (n) => n.toLocaleString('de-DE'), roh = (t) => t.normalize('NFD').replace(/ß/g, 'ss').replace(/[^A-Za-z0-9]+/g, '<').toUpperCase();
  return {
    zeigen() {
      const s = F.stats(), h = Math.floor(s.minuten / 60), orte = s.orte || {}, alt = gesehen.lies(), da = MAPS.filter(m => stempelStufe(orte[m.id])), n = name(), c = clan();
      const zahlen = [['Runden', s.matches], ['Siege', s.siege], ['Eliminierungen', s.kills], ['Spielzeit', h ? `${ganz(h)} Std.` : `${s.minuten} Min.`], ['Siegpunkte', F.punkte() === Infinity ? '∞' : F.punkte()], ['EP gesamt', s.ep]], meist = (o, w) => Object.entries(o).sort((a, b) => w(b[1]) - w(a[1])).find(x => w(x[1]) > 0)?.[0];
      const ort = meist(orte, w => w[0]), art = meist(s.stat.m, w => w.n), lieber = [['Lieblingswelt', ort ? MAPS.find(m => m.id === ort)?.name : ''], ['Lieblingsspiel', art ? modusById(art).name : '']].filter(x => x[1]);
      let nr = 0; const liste = [...MAPS].sort((a, b) => stempelStufe(orte[b.id]) - stempelStufe(orte[a.id]));
      el.innerHTML = `<div class="pass"><section><h3>Reisepass<small>der Weltenwanderer</small></h3>
        <div class="pass-ich"><div class="pass-foto">${foto(F.getAuswahl('skin'))}</div><div><b>${esc(n)}</b>${titelHtml(ausweis().titel)}${c ? `<div>Clan ${esc(c)}</div>` : ''}<div class="pass-stufe"><strong>Stufe ${s.level}</strong><small>${ganz(s.stufe.rest)} von ${ganz(s.stufe.noetig)} EP</small><i class="ww-balken"><i style="width:${(s.stufe.rest / s.stufe.noetig * 100).toFixed(1)}%"></i></i></div></div></div>
        <dl>${zahlen.map(([k, v]) => `<div><dt>${k}</dt><dd${typeof v === 'number' ? ` data-zahl="${v}"` : ''}>${typeof v === 'number' ? ganz(v) : v}</dd></div>`).join('')}${lieber.map(([k, v]) => `<div class="breit"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <p class="pass-zeile" aria-hidden="true">${esc(('WW<' + roh(n) + '<<STUFE<' + s.level).padEnd(44, '<').slice(0, 44))}\n${('R' + s.matches + 'S' + s.siege + 'E' + s.kills).padEnd(44, '<')}</p></section>
        <section><h3>Besuchte Welten<small>${da.length} von ${MAPS.length}</small></h3><ul class="pass-stempel">${liste.map((m, i) => {
          const o = orte[m.id], stufe = stempelStufe(o), neu = stufe > (alt[m.id] || 0), text = !stufe ? 'Noch nicht besucht' : `${o[0] || 1} ${(o[0] || 1) === 1 ? 'Runde' : 'Runden'}${o[1] ? `, ${o[1]} ${o[1] === 1 ? 'Sieg' : 'Siege'}` : ''}`;
          return `<li class="${stufe === 2 ? 'sieg' : stufe ? '' : 'leer'}" ${neu ? 'data-neu' : ''} style="--w:${((i * 37) % 23) - 11}deg;--ab:${neu ? 0.45 + nr++ * 0.22 : 0}s">${stempelHtml(m.id)}<b>${esc(m.name)}</b><small>${text}</small></li>`; }).join('')}</ul></section></div>`;
      zaehlHoch(el.querySelectorAll('[data-zahl]'));
      for (let i = 0; i < Math.min(nr, 6); i++) setTimeout(() => { if (el.isConnected && !el.hidden) dispatchEvent(new CustomEvent('ww-klang', { detail: { was: 'stempel' } })); }, 650 + i * 220);
      gesehen.merke({ ...alt, ...Object.fromEntries(da.map(m => [m.id, stempelStufe(orte[m.id])])) });
    },
  };
}
