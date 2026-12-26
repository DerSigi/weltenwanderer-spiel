// Gespeicherte Ausrüstungen: Bereich „Ausrüstungen“ im Menü der Lobby, erreichbar über den Knopf bei der Ausrüstung. Gespeichert im Profil (src/net/ausruestungen.js).
// Was dazugehört, melden die Teile selbst an: { id, name, lies() → Wert, setze(Wert) → false, wenn nicht (mehr) freigeschaltet, text(Wert) → Name für die Liste, leer = nicht zeigen }.
import { symbol } from './symbole.js';
import { NAME_LAENGE } from '../net/ausruestungen.js';

const CSS = `#setListe{display:grid;grid-template-columns:minmax(0,1fr);gap:.6em;margin-top:1em}#setListe .platz{display:flex;align-items:center;gap:.8em;padding:.7em .8em;background:var(--flaeche2);border-radius:var(--rund)}#setListe .platz.an{box-shadow:inset 3px 0 var(--welt)}
#setListe .text{flex:1;min-width:0}#setListe input{width:100%;box-sizing:border-box;font:700 1.15em/1.3 var(--tech);color:var(--weiss);background:none;border:0;border-bottom:1px solid transparent;padding:0}#setListe input:is(:hover,:focus){border-color:var(--linie);outline:0}#setListe input:focus{border-color:var(--welt)}
#setListe small{display:block;color:var(--leise);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#setListe button{flex:none;width:auto;margin:0}`;
const sicher = (s) => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), fest = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([p], [q]) => (p < q ? -1 : 1))) : x)), gleich = (a, b) => fest(a) === fest(b);

/** F = fortschritt.js, teile = Liste wie oben, fertig() nach dem Anziehen, toast, nur() → true, wo man umziehen darf */
export function createAusruestungen({ menue, F, teile, fertig, toast, nur }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('section'); el.id = 'ausruestungenSet'; el.innerHTML = '<h2>Ausrüstungen</h2><p class="ww-leise">Speichere, was du gerade trägst, und zieh es später mit einem Klick wieder an.</p><div id="setListe"></div>';
  const liste = el.querySelector('#setListe'); let frage = '';
  const jetzt = () => Object.fromEntries(teile.map(t => [t.id, t.lies()]).filter(([, v]) => v != null));
  const traegt = (w) => { const j = jetzt(); return Object.entries(w).every(([k, v]) => !(k in j) || gleich(j[k], v)); };
  function fuelle() {
    liste.innerHTML = F.sets().map((s, i) => {
      if (!s.w) return `<div class="platz"><div class="text"><b>Platz ${i + 1}</b><small>Leer</small></div><button type="button" class="knopf" data-was="neu" data-i="${i}">Aktuelle speichern</button></div>`;
      const an = traegt(s.w), k = (was, text, sicherText) => `<button type="button" class="knopf" data-was="${was}" data-i="${i}">${frage === was + i ? sicherText : text}</button>`;
      return `<div class="platz${an ? ' an' : ''}"><div class="text"><input value="${sicher(s.n)}" maxlength="${NAME_LAENGE}" data-i="${i}" aria-label="Name der Ausrüstung" spellcheck="false"><small>${sicher(teile.filter(t => !t.leer && s.w[t.id] != null).map(t => t.text(s.w[t.id])).filter(Boolean).join(', '))}</small></div>${an ? '<span class="ww-leise">Angezogen</span>' : k('an', 'Anziehen', '') + k('neu', 'Überschreiben', 'Wirklich?')}${k('weg', 'Löschen', 'Wirklich?')}</div>`;
    }).join('');
  }
  function anziehen(i) {
    const s = F.sets()[i]; if (!s?.w) return; const fehlt = [];
    for (const t of teile) if (s.w[t.id] != null && !gleich(t.lies(), s.w[t.id]) && t.setze(s.w[t.id]) === false) fehlt.push(t.name);
    fertig(); toast(fehlt.length ? `${s.n} angezogen. Nicht verfügbar: ${fehlt.join(', ')}` : `${s.n} angezogen`);
  }
  liste.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-was]'); if (!b) return; const i = +b.dataset.i, was = b.dataset.was, s = F.sets()[i];
    if (s.w && was !== 'an' && frage !== was + i) { frage = was + i; fuelle(); return; } frage = '';
    if (was === 'an') anziehen(i); else F.setSet(i, was === 'weg' ? null : { n: s.n || `Ausrüstung ${i + 1}`, w: jetzt() }); fuelle();
  });
  liste.addEventListener('change', (e) => { const i = +e.target.dataset.i, s = F.sets()[i]; if (s?.w) F.setSet(i, { n: e.target.value.trim() || s.n, w: s.w }); fuelle(); });
  liste.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); });
  const bereich = menue.bereich({ id: 'ausruestungen', name: 'Ausrüstungen', el, nur, auf() { frage = ''; fuelle(); } });
  // Knopf in der Lobby bei der Ausrüstung, nicht im Shop
  const kopf = document.querySelector('.lb-pane[data-pane~=spind] .lb-kats'); if (kopf) { const b = document.createElement('button'); b.type = 'button'; b.className = 'lb-sets'; b.innerHTML = symbol('ausruestung') + 'Gespeichert'; b.title = 'Gespeicherte Ausrüstungen'; b.addEventListener('click', () => bereich.open()); kopf.appendChild(b); }
  st.textContent += '#intro:not([data-tab=spind]) .lb-kats .lb-sets{display:none}';
  return { ...bereich, anziehen };
}
