// Gemeinsame Anzeigen der Spielarten mit Einkauf (Sprengsatz: bombeClient.js, Zombies: zombieClient.js): eigener Sold unten links und große Meldung im Bild.
import { sold } from '../ui/shop.js';

const CSS = `
#sold{display:none;color:var(--hud-text-dim);line-height:1.2}#sold b{margin-right:.35em;font-size:var(--hud-fs-2);font-weight:700;color:var(--gold);font-variant-numeric:tabular-nums}#sold i{display:block;font-style:normal;font-weight:600;color:var(--welt-hell);margin-bottom:.25em}#sold i:empty{display:none}
#hud.kauf #sold{display:block}#hud.kauf.tot #sold i{display:none}
#rundmeldung{position:fixed;left:50%;top:27%;transform:translateX(-50%);text-align:center;white-space:nowrap;font-size:var(--hud-fs-2);font-weight:500;opacity:0;padding:.5em 4em .6em;background:linear-gradient(90deg,#08141a00,#08141ab8 22% 78%,#08141a00);transition:opacity .25s}#rundmeldung.an{opacity:1}
#rundmeldung b{display:block;font:800 clamp(28px,5vmin,66px)/1 var(--titel);letter-spacing:-.02em;color:var(--f)}`;

export function createKaufHud(hud) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const bau = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; hud.appendChild(e); return e; };
  const geldEl = bau('sold', '<i></i><b></b>Sold'), meldEl = bau('rundmeldung', '<b></b><span></span>'); let bis = 0, notiz = ''; document.getElementById('hud-lu')?.prepend(geldEl);
  return {
    an() { hud.classList.add('kauf'); }, aus() { hud.classList.remove('kauf'); meldEl.classList.remove('an'); this.notiz(''); },
    geld(n) { geldEl.children[1].textContent = sold(n); },
    /** Kurzer Hinweis über dem Sold. */
    notiz(text) { if (text !== notiz) geldEl.firstChild.textContent = notiz = text; },
    melde(titel, text, farbe, ms = 4500) { meldEl.style.setProperty('--f', farbe); meldEl.firstChild.textContent = titel; meldEl.lastChild.textContent = text; meldEl.classList.add('an'); bis = performance.now() + ms; },
    update() { if (bis && performance.now() > bis) { bis = 0; meldEl.classList.remove('an'); } },
  };
}
