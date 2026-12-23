// Shop des Bombenmodus: Fenster in der Kaufphase (Taste B). Waren und Preise stehen in src/net/shop.js, gebucht wird auf dem Server.
import { kbd } from '../game/tasten.js';
import { SHOP, hindernis, hatSchon } from '../net/shop.js';
import { SHOP_BILD } from './shopBilder.js';

export const sold = (n) => Math.round(n).toLocaleString('de-DE');
const CSS = `
#shop{position:fixed;inset:0;z-index:7;display:grid;align-content:safe center;justify-items:center;padding:1.2em clamp(14px,3vw,90px);box-sizing:border-box;overflow:auto;background:linear-gradient(#050709b8,#050709e0);color:var(--weiss);font:500 clamp(10px,min(.86vw,1.5vh),28px)/1.25 var(--tech);animation:sicht .15s}
#shop[hidden]{display:none}body:has(#shop:not([hidden])) #hud{visibility:hidden}#shop>div{width:min(100%,88em)}
#shop header{display:flex;align-items:flex-end;gap:2em;margin-bottom:1.3em}#shop h2{margin:0;font-size:3.6em;line-height:.88;font-weight:700;text-transform:uppercase;letter-spacing:-.012em}
#shop header p{margin:0;font-size:1.3em;color:var(--leise)}#shop header .uhr{margin-left:auto;text-align:right;font-size:1.17em;color:var(--leise)}#shop header .uhr b{display:block;font-size:1.9em;line-height:1;font-weight:600;color:var(--weiss);font-variant-numeric:tabular-nums}#shop header .uhr.geld b{color:var(--bern)}
#shop .gruppen{display:grid;grid-template-columns:repeat(5,1fr);gap:.9em;align-items:start}#shop h3{margin:0 0 .5em;font-size:1.3em;font-weight:600}
#shop button{font:inherit;color:inherit;border:0;text-align:left;cursor:pointer}
#shop .ware{position:relative;display:block;width:100%;box-sizing:border-box;margin-bottom:.45em;padding:.6em .8em .65em;background:#ece7db17;transition:background .1s}
#shop .ware img{display:block;width:100%;height:5.1em;object-fit:contain;margin-bottom:.25em;filter:drop-shadow(0 .2em .3em #0008)}
#shop .ware b{display:block;font-size:1.3em;line-height:1.1;font-weight:600;padding-right:2.9em}#shop .ware small{display:block;font-size:1em;color:var(--leise)}
#shop .ware .preis{position:absolute;right:.75em;bottom:.55em;font-size:1.3em;font-weight:600;font-variant-numeric:tabular-nums}#shop .ware .preis em{font-style:normal;font-size:.8em;color:var(--leise);font-weight:500}
#shop .ware small{padding-right:4.2em}#shop .ware:hover:enabled{background:var(--weiss);color:var(--tinte)}#shop .ware:hover:enabled small{color:#4b463c}#shop button:focus-visible{outline:2px solid var(--bern);outline-offset:2px}
#shop .ware:disabled{cursor:default}#shop .ware.zu:disabled>:is(img,b,small,.preis){opacity:.42}#shop .ware.da{background:#e6a76533;box-shadow:inset 3px 0 var(--bern)}#shop .ware.da .preis{color:var(--bern)}
#shop footer{display:flex;align-items:center;gap:1.6em;margin-top:1em}#shop footer ul{display:flex;flex-wrap:wrap;gap:.2em 1.6em;margin:0;padding:0;list-style:none;flex:1;font-size:1.1em;color:var(--leise)}#shop footer li b{font-weight:600;color:var(--weiss);font-variant-numeric:tabular-nums;margin-left:.35em}
#shop footer button{padding:.6em 1.2em;font-size:1.25em;font-weight:600;background:var(--flaeche2);white-space:nowrap}#shop footer button:hover:enabled{background:var(--bern);color:var(--tinte)}#shop footer button:disabled{opacity:.42;cursor:default}#shop footer .fertig{background:var(--weiss);color:var(--tinte)}
@media(max-width:900px){#shop{align-content:start}#shop .gruppen{grid-template-columns:repeat(2,1fr)}#shop header{flex-wrap:wrap;gap:.6em 1.4em}}`;

/** kaufen(id), zu() = Fenster schließen (Knopf „Fertig“), weiter() = zusätzlicher Knopf „Bereit“ (Zombie-Modus). */
export function createShop({ esc, kaufen, zu, id = 'shop', gruppen = SHOP, weiter }) {
  const st = document.createElement('style'); st.textContent = CSS.replaceAll('#shop', '#' + id); document.head.appendChild(st);
  const el = document.createElement('section'); el.id = id; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Einkaufen');
  el.innerHTML = `<div><header><h2>Einkaufen</h2><p></p><div class="uhr zeit"><b></b>bis zum Start</div><div class="uhr geld"><b></b>Sold</div></header><div class="gruppen">${gruppen.map(g => `<div><h3>${g.name}</h3>${g.waren.map(w => `<button type="button" class="ware" data-id="${w.id}">${SHOP_BILD[w.id] ? `<img alt="" src="${SHOP_BILD[w.id]}">` : ''}<b>${esc(w.name)}</b><small>${esc(w.text)}</small><span class="preis"></span></button>`).join('')}</div>`).join('')}</div>
    <footer><ul></ul><button type="button" data-id="zurueck">Alles zurückgeben</button>${weiter ? '<button type="button" data-weiter>Bereit <kbd>Enter</kbd></button>' : ''}<button type="button" class="fertig" data-zu>Fertig ${kbd('KeyB')}</button></footer></div>`;
  document.body.appendChild(el);
  const q = (s) => el.querySelector(s), waren = gruppen.flatMap(g => g.waren).map(w => ({ w, el: q(`[data-id=${w.id}]`) })); let sek = -1;
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.blur(); if (b.dataset.id) kaufen(b.dataset.id); else if ('weiter' in b.dataset) weiter(); else zu(); });
  return {
    get offen() { return !el.hidden; },
    zeigen(an) { el.hidden = !an; if (!an) document.activeElement?.blur(); },
    uhr(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); if (s !== sek) { sek = s; q('.zeit b').textContent = s; } },
    /** b = { geld, besitz, geaendert, team: [[id, Sold]] } vom Server */
    stand(b, verteidigt, titel, name) {
      q('header p').textContent = titel; q('.geld b').textContent = sold(b.geld); q('[data-id=zurueck]').disabled = !b.geaendert;
      for (const { w, el: k } of waren) {
        const h = hindernis(b.besitz, b.geld, w, verteidigt), da = hatSchon(b.besitz, w); k.disabled = !!h; k.classList.toggle('da', da); k.classList.toggle('zu', !!h && !da);
        k.querySelector('.preis').innerHTML = da ? '<em style="color:inherit">dabei</em>' : h === 'nur Verteidiger' ? '<em>Verteidiger</em>' : w.preis ? sold(w.preis) : 'gratis';
      }
      q('footer ul').innerHTML = b.team.map(([id, n]) => `<li>${esc(name(id))}<b>${sold(n)}</b></li>`).join('');
    },
  };
}
