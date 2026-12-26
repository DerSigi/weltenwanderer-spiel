// Fenster des Händlers im Battle Royale. Waren kommen vom Server (src/net/geschehen.js), bezahlt wird mit Wegmünzen.
// Neue Arten von Ware melden sich in WARENKUNDE an: art → (ware) => ({ name, text, bild, symbol, farbe }).
import { kbd } from '../game/tasten.js';
import { WEAPONS, AMMO, RARITIES } from '../game/weapons.js';
import { GEAR, gearRarity } from '../game/gear.js';
import { AUFSAETZE } from '../game/aufsaetze.js';
import { RUESTUNG } from '../game/ruestung.js';
import { MEDS } from '../net/heilmittel.js';
import { SHOP_BILD } from './shopBilder.js';
import { symbol } from './symbole.js';

const HEILT = { bandage: 'Stoppt leichte Blutungen', tourniquet: 'Stoppt starke Blutungen', medkit: 'Volles Leben', supply: 'Leben und Schild' };
const rar = r => ({ text: RARITIES[r].name, farbe: RARITIES[r].css });
export const WARENKUNDE = {
  w: o => ({ name: WEAPONS[o.w].name, bild: SHOP_BILD[o.w], ...rar(WEAPONS[o.w].rarity) }),
  g: o => ({ name: GEAR[o.g].name, bild: SHOP_BILD[o.g], ...rar(gearRarity(o)) }),
  u: o => { const d = AUFSAETZE[o.u], r = rar(d.rarity); return { name: d.name, bild: SHOP_BILD[o.u], farbe: r.farbe, text: `${r.text}, für ${d.fuer.length > 3 ? d.fuer.length + ' Waffen' : d.fuer.map(w => WEAPONS[w].name).join(', ')}` }; },
  r: o => { const d = RUESTUNG[o.r], r = rar(d.rarity); return { name: d.name, bild: SHOP_BILD[o.r], farbe: r.farbe, text: `${r.text}, fängt ${Math.round(d.schutz * 100)} % ab` }; },
  m: o => ({ name: (o.n > 1 ? `${o.n}× ` : '') + (MEDS[o.m]?.name || o.m), text: HEILT[o.m] || '', bild: SHOP_BILD[o.m] }),
  a: o => ({ name: o.a ? `${o.n}× ${AMMO[o.a].name}` : 'Munition', text: 'Passend zur Waffe in der Hand', bild: SHOP_BILD.muni }),
};

const CSS = `
#haendler{position:fixed;inset:0;z-index:7;display:grid;align-content:safe center;justify-items:center;padding:1.2em clamp(14px,4vw,90px);box-sizing:border-box;overflow:auto;background:linear-gradient(#050f14a8,#050f14d9);color:var(--weiss);font:500 clamp(11px,min(.95vw,1.7vh),30px)/1.25 var(--tech);animation:ww-sicht .15s}
#haendler[hidden]{display:none}body:has(#haendler:not([hidden])) #hud{visibility:hidden}#haendler>div{width:min(100%,62em)}
#haendler header{display:flex;align-items:flex-end;gap:1.5em;margin-bottom:1.3em}#haendler header p{margin:.35em 0 0;font-size:1.2em;color:var(--leise)}
#haendler .geld{margin-left:auto;display:flex;align-items:center;gap:.35em;font-size:2em;color:var(--gold)}#haendler .geld .ww-symbol{width:1em;height:1em;--symbol-licht:currentColor}
#haendler .waren{display:grid;grid-template-columns:repeat(4,1fr);gap:.8em}
#haendler .ware{padding:.9em 1em .95em;min-height:12.6em;display:flex;flex-direction:column}#haendler .ware .bild{display:grid;place-items:center;height:6em;margin-bottom:.5em}#haendler .ware img{max-width:100%;height:6em;object-fit:contain;filter:drop-shadow(0 .25em .35em #0009)}#haendler .ware .bild .ww-symbol{width:3.6em;height:3.6em}
#haendler .ware b{font-size:1.3em;font-weight:600;line-height:1.1}#haendler .ware small{font-size:1em;color:var(--leise)}#haendler .ware em{margin-top:auto;padding-top:.4em;font:600 1.35em/1 var(--tech);font-variant-numeric:tabular-nums;color:var(--gold)}
#haendler .ware:disabled{cursor:default}#haendler .ware:disabled>*{opacity:.42}#haendler .ware:disabled em{color:var(--weiss)}#haendler .ware:focus-visible,#haendler .ww-knopf:focus-visible,#haendler .ruf button:focus-visible{outline:2px solid var(--weiss);outline-offset:2px}
#haendler .ruf{margin-top:1.2em}#haendler .ruf:empty{display:none}#haendler .ruf>div{font-size:1.2em}#haendler .ruf .ww-symbol{width:2em;height:2em}#haendler .ruf small{display:block;font-size:.85em;color:var(--leise)}#haendler .ruf button{margin-left:auto;font-size:1.05em;background:var(--gold);color:var(--tinte)}#haendler .ruf button:disabled{background:var(--flaeche2);color:var(--weiss)}
#haendler footer{display:flex;justify-content:flex-end;margin-top:1.3em}#haendler footer button{font-size:1.2em}
@media(max-width:760px){#haendler{align-content:start}#haendler .waren{grid-template-columns:repeat(2,1fr)}}`;

/** kaufen(ware, wen), zu() */
export function createHaendlerFenster({ esc, kaufen, zu }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('section'); el.id = 'haendler'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Händler');
  el.innerHTML = `<div><header><div><h2 class="ww-titel">Händler</h2><p>Was du kaufst, hast du sofort bei dir.</p></div><div class="geld ww-gross">${symbol('haendler')}<span></span></div></header><div class="waren"></div><div class="ruf"></div><footer><button type="button" class="ww-knopf" data-zu>Schließen ${kbd('KeyE')}</button></footer></div>`; document.body.appendChild(el);
  const q = s => el.querySelector(s); let key = '';
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.blur(); if (b.dataset.id) kaufen(b.dataset.id, +b.dataset.wen || undefined); else zu(); });
  return {
    get offen() { return !el.hidden; },
    zeigen(an) { el.hidden = !an; key = ''; if (!an) document.activeElement?.blur(); },
    /** waren vom Ort, geld, gefallene: [{ id, name }] */
    stand(waren, geld, gefallene) {
      const k = JSON.stringify([waren, geld, gefallene]); if (k === key) return; key = k; q('.geld span').textContent = geld;
      q('.waren').innerHTML = waren.filter(w => WARENKUNDE[w.k]).map(w => { const d = WARENKUNDE[w.k](w), aus = w.uebrig === 0, arm = geld < w.preis; return `<button type="button" class="ww-karte ware" data-id="${w.id}"${d.farbe ? ` style="--rar:${d.farbe}"` : ''}${aus || arm ? ' disabled' : ''}><span class="bild">${d.bild ? `<img alt="" src="${d.bild}">` : symbol(d.symbol || 'kiste')}</span><b>${esc(d.name)}</b><small>${esc(d.text || '')}</small><em>${aus ? 'Verkauft' : w.preis}</em></button>`; }).join('');
      const r = waren.find(w => w.k === 'rueck'); q('.ruf').innerHTML = r ? gefallene.map(v => `<div class="ww-zeile">${symbol('rueckkehr')}<span>${esc(v.name)} zurückholen<small>Tritt sofort aus dem Portal, auch ohne Reisepass</small></span><button type="button" class="ww-knopf" data-id="${r.id}" data-wen="${v.id}"${geld < r.preis ? ' disabled' : ''}>${r.preis} Münzen</button></div>`).join('') : '';
    },
  };
}
