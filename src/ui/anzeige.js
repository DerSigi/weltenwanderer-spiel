// Anzeige-Einstellungen: Fadenkreuz mit Vorschau, Größe der Anzeigen im Spiel, Schadenszahlen, Magazin- und Tastenhinweise.
// Bereich „Anzeige“ im Menü (src/ui/menue.js), im Spiel direkt mit F7. Werte liegen in localStorage `ww-anzeige`, nur Abweichungen vom Standard.
// Aussehen über CSS-Variablen am <html>: --hud-k (Größe, wirkt auf alle --hud-Maße) und --fk-* (Fadenkreuz, Klasse .fk in index.template.html).
import { regler, schalter, setzeRegler } from './menue.js';

const STANDARD = { form: 'kreuzpunkt', farbe: '#ffffff', laenge: 6, dicke: 1, abstand: 0, dynamisch: true, kontur: true, groesse: 100, schaden: true, magazin: true, tipps: true };
const FORMEN = { kreuzpunkt: 'Kreuz mit Punkt', kreuz: 'Kreuz', punkt: 'Punkt', kreis: 'Kreis mit Punkt' };
const FARBEN = { '#ffffff': 'Weiß', '#7dff6b': 'Grün', '#4fe8ff': 'Türkis', '#ffe14d': 'Gelb', '#ff6bd6': 'Pink', '#ff5a45': 'Rot' };
const REGLER = [['laenge', 'Länge der Striche', '', 2, 16, 1], ['dicke', 'Dicke', '', 1, 4, 1], ['abstand', 'Abstand zur Mitte', '', -4, 12, 1]];
const EINHEIT = { groesse: ' %' };

/** Gespeicherte Werte prüfen: Unbekanntes und Unsinniges fällt auf den Standard zurück. */
export function pruefe(o) {
  const w = { ...STANDARD }, z = (k, min, max) => { if (Number.isFinite(o?.[k])) w[k] = Math.max(min, Math.min(max, Math.round(o[k]))); };
  if (!o || typeof o !== 'object') return w;
  if (Object.hasOwn(FORMEN, o.form)) w.form = o.form; if (Object.hasOwn(FARBEN, o.farbe)) w.farbe = o.farbe;
  for (const [k, , , min, max] of REGLER) z(k, min, max); z('groesse', 80, 130);
  for (const k of ['dynamisch', 'kontur', 'schaden', 'magazin', 'tipps']) if (typeof o[k] === 'boolean') w[k] = o[k];
  return w;
}
/** Aktuelle Werte, main.js liest schaden, magazin und tipps */
export const anzeige = pruefe((() => { try { return JSON.parse(localStorage.getItem('ww-anzeige') || '{}'); } catch (e) { return {}; } })());

function anwenden() {
  if (typeof document === 'undefined') return;
  const s = document.documentElement.style, a = anzeige, striche = a.form.startsWith('kreuz');
  s.setProperty('--hud-k', a.groesse / 100);
  for (const [k, v] of Object.entries({ farbe: a.farbe, laenge: a.laenge + 'px', dicke: a.dicke + 'px', abstand: a.abstand + 'px', dyn: a.dynamisch ? 1 : 0, fest: a.dynamisch ? '0px' : '6px',
    kontur: a.kontur ? '0 0 0 .5px #000b,0 0 2px #000c' : 'none', striche: striche ? 'block' : 'none', punkt: a.form === 'kreuz' ? 'none' : 'block', kreis: a.form === 'kreis' ? 'block' : 'none' })) s.setProperty('--fk-' + k, v);
}
anwenden();
function sichern() {
  const e = Object.fromEntries(Object.entries(anzeige).filter(([k, v]) => v !== STANDARD[k]));
  try { localStorage.setItem('ww-anzeige', JSON.stringify(e)); } catch (err) {}
}

const CSS = `
.an-kopf{display:grid;grid-template-columns:14em minmax(0,1fr);gap:1.4em;margin-bottom:1.1em}
.an-schau{position:relative;min-height:9.5em;background:linear-gradient(#7d93a3 0 42%,#8d8a6c 42% 58%,#3c4333 58%);overflow:hidden}.an-schau::after{content:"";position:absolute;right:0;top:0;bottom:0;width:50%;background:#0b0f12a6}
.an-schau .fk{position:absolute;left:50%;top:50%;z-index:1}
.an-wahl{display:flex;flex-direction:column;justify-content:space-between;gap:.8em}.an-wahl h3{margin:0 0 .4em}
#menue .an-formen{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}#menue .an-formen button{padding:.6em .3em;text-align:center;font-weight:600;line-height:1.15;background:var(--flaeche2);color:#d3d2ca}#menue .an-formen button:hover{background:#ece7db38;color:var(--weiss)}#menue .an-formen button[aria-checked=true]{background:var(--weiss);color:var(--tinte)}
.an-farben{display:flex;gap:.5em}#menue .an-farben button{width:2.4em;height:1.9em;background:var(--f);opacity:.75}#menue .an-farben button:hover{opacity:1}#menue .an-farben button[aria-checked=true]{opacity:1;outline:2px solid var(--weiss);outline-offset:3px}
@media(max-width:900px){.an-kopf{grid-template-columns:1fr}}`;

/** tippsNeu() zeigt alle Tastenhinweise wieder von vorn, beiGroesse() nach geänderter Größe */
export function createAnzeige({ menue, tippsNeu }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('section'); el.id = 'anzeigeSet';
  const wahl = (k, liste, inhalt) => Object.entries(liste).map(([id, name]) => inhalt(k, id, name)).join('');
  el.innerHTML = `<h2>Anzeige</h2><div class="an-kopf"><div class="an-schau" aria-hidden="true"><div class="fk"><i></i><i></i><i></i><i></i><i></i><i></i></div></div><div class="an-wahl">
      <div><h3>Fadenkreuz</h3><div class="an-formen" role="radiogroup" aria-label="Form des Fadenkreuzes">${wahl('form', FORMEN, (k, id, n) => `<button type="button" role="radio" data-w="${k}" data-v="${id}">${n}</button>`)}</div></div>
      <div class="an-farben" role="radiogroup" aria-label="Farbe des Fadenkreuzes">${wahl('farbe', FARBEN, (k, id, n) => `<button type="button" role="radio" data-w="${k}" data-v="${id}" style="--f:${id}" aria-label="${n}" title="${n}"></button>`)}</div></div></div>
    ${REGLER.map(r => regler(...r)).join('')}
    ${schalter('dynamisch', 'Bewegt sich mit', 'Das Fadenkreuz geht beim Laufen und je nach Waffe auseinander und zeigt so die Streuung.')}
    ${schalter('kontur', 'Dunkler Rand', 'Bleibt auch vor hellem Himmel gut zu sehen.')}
    <h3>Im Spiel</h3>
    ${regler('groesse', 'Größe der Anzeigen', 'Leben, Munition, Minikarte und Meldungen', 80, 130, 5)}
    ${schalter('schaden', 'Schadenszahlen', 'Zeigt bei jedem Treffer, wie viel Schaden er gemacht hat.')}
    ${schalter('magazin', 'Hinweis bei fast leerem Magazin', 'Erinnert unter dem Fadenkreuz ans Nachladen.')}
    ${schalter('tipps', 'Tastenhinweise', 'Kurze Tipps, bis du die Taste einmal benutzt hast.')}
    <p><button type="button" class="knopf" data-a="tipps">Tipps wieder von vorn zeigen</button> <button type="button" class="knopf" data-a="standard">Standard wiederherstellen</button></p>`;
  const nochmal = el.querySelector('[data-a=tipps]');
  function fill() {
    for (const b of el.querySelectorAll('[data-w]')) b.setAttribute('aria-checked', String(anzeige[b.dataset.w] === b.dataset.v));
    for (const k of [...REGLER.map(r => r[0]), 'groesse']) setzeRegler(el, k, anzeige[k], anzeige[k] + (EINHEIT[k] || ''));
    for (const c of el.querySelectorAll('[data-c]')) c.checked = anzeige[c.dataset.c];
  }
  const setze = (neu) => { Object.assign(anzeige, neu); anwenden(); sichern(); fill(); };
  el.addEventListener('input', (e) => { const { k, c } = e.target.dataset; if (k) setze({ [k]: +e.target.value }); else if (c) setze({ [c]: e.target.checked }); });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.w) setze({ [b.dataset.w]: b.dataset.v });
    if (b.dataset.a === 'standard') setze({ ...STANDARD });
    if (b.dataset.a === 'tipps') { tippsNeu(); setze({ tipps: true }); nochmal.textContent = 'Tipps erscheinen wieder'; }
  });
  return menue.bereich({ id: 'anzeige', name: 'Anzeige', taste: 'F7', el, auf() { nochmal.textContent = 'Tipps wieder von vorn zeigen'; fill(); } });
}
