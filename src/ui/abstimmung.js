// Kartenabstimmung auf dem Endbildschirm (Server: src/net/abstimmung.js): vier Bilder, Tasten 1 bis 4 oder Klick. Die Farbe der eigenen Wahl ist das Licht der Karte.
import { welt } from './welten.js';

const CSS = `.abstimmung h3{display:flex;justify-content:space-between;align-items:baseline;margin:0 0 .6em;font:700 1.3em/1.2 var(--tech)}.abstimmung h3 small{font-size:.75em;font-weight:500;color:var(--leise);font-variant-numeric:tabular-nums}
.abstimmung .wahl{display:grid;grid-template-columns:1fr 1fr;gap:.6em}.abstimmung .ww-karte{height:5.6em;font-size:1em}.abstimmung img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.abstimmung .ww-karte::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(#050f1400 30%,#050f14e6)}
.abstimmung .ww-karte>span{position:absolute;z-index:2;left:.6em;right:.6em;bottom:.5em;font-size:1.1em}.abstimmung .ww-karte kbd{background:#050f14cc!important;position:absolute;z-index:2;left:.5em;top:.5em}.abstimmung em{position:absolute;z-index:2;right:.4em;top:.4em}.abstimmung em:empty{display:none}
.abstimmung .ww-karte[aria-checked=true]{outline-color:var(--rar)}.abstimmung em{font-style:normal;background:var(--weiss)}`;
const sicher = (s) => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

/** el = Fläche, bild(id), name(id), ich() = eigene ID, waehle(id) = Stimme schicken, wer(id) = Name eines Spielers */
export function createAbstimmung({ el, bild, name, ich, waehle, wer, jetzt }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  let w = null, uhr = 0;
  const zeit = () => { const s = el.querySelector('h3 small'); if (s) s.textContent = `noch ${Math.max(0, Math.ceil((w.bis - jetzt()) / 1000))} s`; };
  const nimm = (id) => { if (!w || !w.karten.includes(id)) return; waehle(id); };
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-karte]'); if (b) nimm(b.dataset.karte); });
  return {
    get offen() { return !!w; },
    zeige(wahl, hier) {
      clearInterval(uhr); w = wahl || null; if (!w) { el.replaceChildren(); return; }
      el.innerHTML = `<div class="abstimmung"><h3>Nächste Karte wählen<small></small></h3><div class="wahl" role="radiogroup" aria-label="Nächste Karte">${w.karten.map((id, i) => `<button type="button" class="ww-karte" role="radio" aria-checked="false" data-karte="${id}" style="--rar:${welt(id).licht}"><img alt="" src="${bild(id)}"><kbd>${i + 1}</kbd><em class="ww-marke"></em><span>${id === hier ? 'Nochmal: ' : ''}${sicher(name(id))}</span></button>`).join('')}</div></div>`;
      zeit(); uhr = setInterval(zeit, 500);
    },
    stand(s) {
      if (!w) return; for (const b of el.querySelectorAll('[data-karte]')) { const l = Object.hasOwn(s, b.dataset.karte) ? s[b.dataset.karte] : [], m = b.querySelector('em'); b.setAttribute('aria-checked', String(l.includes(ich()))); m.textContent = l.length || ''; m.title = l.map(wer).join(', '); }
    },
    /** Zahlentaste. true = verbraucht */
    taste(roh) { const n = /^(?:Digit|Numpad)([1-4])$/.exec(roh); if (!w || !n || !w.karten[n[1] - 1]) return false; nimm(w.karten[n[1] - 1]); return true; },
    aus() { clearInterval(uhr); w = null; el.replaceChildren(); },
  };
}
