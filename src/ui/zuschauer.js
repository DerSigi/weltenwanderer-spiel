// Leiste beim Zuschauen, unten in der Mitte: wem man zusieht, wie es ihm geht, womit er kämpft, und wie man weiterschaltet.
// Erscheint, sobald die Meldung zum eigenen Tod weg ist (Klasse `schaut` am HUD).
import { kbd } from '../game/tasten.js';
import { waffenSymbol } from './symbole.js';

const CSS = `#spectating{display:none;grid-template-columns:auto minmax(13em,auto) auto;align-items:center;gap:.2em 1em;padding:.5em .9em;background:var(--flaeche);border-radius:var(--rund-gross);text-shadow:none;font-size:var(--hud-fs-2);white-space:nowrap}
#hud.schaut #spectating:not(:empty){display:grid}#spectating .wer{display:flex;align-items:baseline;gap:.5em}#spectating .wer b{font-size:1.3em;line-height:1.1;overflow:hidden;text-overflow:ellipsis;max-width:12em}#spectating small{font-size:.86em;font-weight:500;color:var(--leise)}
#spectating .bk{display:grid;grid-template-columns:1fr 2.2em;align-items:center;gap:.15em .6em;font-variant-numeric:tabular-nums}#spectating .bk>span{text-align:right;line-height:1}
#spectating .ww-balken>i{background:var(--weiss);transition-duration:.25s}#spectating .sh .ww-balken>i{background:var(--schild)}#spectating .wenig .ww-balken>i{background:var(--rot)}
#spectating .waffe{display:flex;flex-direction:column;align-items:flex-end;gap:.1em}#spectating .waffe .ww-waffe{width:5em;height:2em}#spectating .tasten{grid-column:1/-1;text-align:center}#spectating kbd{margin:0 .2em}`;
const sicher = (s) => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

/** waffe(id) → { name } */
export function createZuschauer({ el, waffe }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  let text = null;
  const setze = (t) => { if (t !== text) { text = t; el.innerHTML = t; } };
  return {
    aus() { setze(''); },
    /** r = beobachteter Spieler, n = wie viele man zur Wahl hat, i = der wievielte, freund = eigenes Team */
    zeige(r, { n, i, freund, jetzt }) {
      const hp = Math.max(0, Math.ceil(r.hp ?? 100)), sh = Math.max(0, Math.ceil(r.shield || 0)), w = r.wid && waffe(r.wid), k = r.kills || 0;
      const balken = (art, v) => `<div class="bk ${art}"><i class="ww-balken"><i style="width:${Math.min(100, v)}%"></i></i><span>${v}</span></div>`;
      setze(`<div class="wer"><small>Du siehst</small><b>${sicher(r.name)}</b><small>zu${n > 1 ? `, ${freund ? 'Mitspieler' : 'Spieler'} ${i + 1} von ${n}` : ''}</small></div>
        ${r.down ? `<div style="color:var(--rot)">Am Boden, noch ${Math.max(0, Math.ceil((r.down.until - jetzt) / 1000))} s</div>` : `<div>${balken('sh', sh)}${balken(hp <= 25 ? 'wenig' : '', hp)}</div>`}
        <div class="waffe">${w ? waffenSymbol(r.wid) + `<small>${sicher(w.name)}</small>` : ''}<small>${k} ${k === 1 ? 'Eliminierung' : 'Eliminierungen'}</small></div>
        <small class="tasten">${n > 1 ? `${kbd('KeyA')}${kbd('KeyD')} oder Klick: wechseln &nbsp; ` : ''}<kbd>Enter</kbd> Lobby</small>`);
    },
  };
}
