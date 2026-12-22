// Gemeinsame Anzeigen der Spielarten mit Einkauf (Sprengsatz: bombeClient.js, Zombies: zombieClient.js): eigener Sold unten links und große Meldung im Bild.
import { sold } from '../ui/shop.js';

const CSS = `
#sold{display:none;position:fixed;left:var(--hud-edge);bottom:calc(var(--hud-edge) + 50px + var(--hud-fs-1)*1.1);font-size:var(--hud-fs-3);color:var(--hud-text-dim);line-height:1.2}#sold b{display:block;font-size:var(--hud-fs-2);font-weight:600;color:var(--hud-text);font-variant-numeric:tabular-nums}#sold i{display:block;font-style:normal;font-weight:600;color:var(--bern);margin-bottom:.25em}#sold i:empty{display:none}
#hud.kauf #sold{display:block}#hud.kauf.tot #sold i{display:none}
#rundmeldung{position:fixed;left:50%;top:27%;transform:translateX(-50%);text-align:center;white-space:nowrap;font-size:var(--hud-fs-2);font-weight:500;opacity:0;padding:.5em 4em .6em;background:linear-gradient(90deg,#070a0c00,#070a0cb8 22% 78%,#070a0c00);transition:opacity .25s}#rundmeldung.an{opacity:1}
#rundmeldung b{display:block;font-size:clamp(34px,6.4vmin,84px);line-height:.95;font-weight:700;text-transform:uppercase;letter-spacing:-.01em;color:var(--f)}#hud:has(#rundmeldung.an) #toast{visibility:hidden}`;

export function createKaufHud(hud) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const bau = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; hud.appendChild(e); return e; };
  const geldEl = bau('sold', '<i></i><b></b>Sold'), meldEl = bau('rundmeldung', '<b></b><span></span>'); let bis = 0, notiz = '';
  return {
    an() { hud.classList.add('kauf'); }, aus() { hud.classList.remove('kauf'); meldEl.classList.remove('an'); this.notiz(''); },
    geld(n) { geldEl.children[1].textContent = sold(n); },
    /** Kurzer Hinweis über dem Sold. */
    notiz(text) { if (text !== notiz) geldEl.firstChild.textContent = notiz = text; },
    melde(titel, text, farbe, ms = 4500) { meldEl.style.setProperty('--f', farbe); meldEl.firstChild.textContent = titel; meldEl.lastChild.textContent = text; meldEl.classList.add('an'); bis = performance.now() + ms; },
    update() { if (bis && performance.now() > bis) { bis = 0; meldEl.classList.remove('an'); } },
  };
}
