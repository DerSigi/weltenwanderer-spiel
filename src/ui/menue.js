// Pause und Einstellungen in einem Bildschirm: links die Einträge, rechts der gewählte Bereich.
// Bereiche melden sich mit bereich({ id, name, titel, el, auf, zu }) an (Grafik, Ton, Steuerung, Runde). Aussehen: src/ui/menue.css.
// Tasten: Esc schließt, Pfeile hoch/runter wechseln den Eintrag, F1/F3/F4/F6 springen direkt in einen Bereich.

/** titel() → Überschrift, imSpiel() → true, wenn hinter dem Menü gespielt wird, aktionen() → [{ name, frage?, fn }], zu(taste) nach dem Schließen,
 *  auf() vor dem Öffnen. */
export function createMenue({ titel, imSpiel, aktionen, auf, zu }) {
  const el = document.createElement('div'); el.id = 'menue'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = '<div class="me-links"><h1></h1><nav></nav></div><div class="me-rechts"></div><footer><kbd>Esc</kbd> Schließen</footer>';
  document.body.appendChild(el);
  const nav = el.querySelector('nav'), rechts = el.querySelector('.me-rechts'), bereiche = [];
  let aktiv = null, liste = [];

  function links() {
    el.querySelector('h1').textContent = titel(); el.setAttribute('aria-label', titel()); liste = aktionen();
    nav.innerHTML = `<button type="button" class="weiter" data-zu>${imSpiel() ? 'Weiterspielen' : 'Zurück'}</button><hr>` +
      bereiche.filter(b => !b.nur || b.nur()).map(b => `<button type="button" data-b="${b.id}" aria-current="${b === aktiv}">${b.name}</button>`).join('') +
      (liste.length ? '<hr>' : '') + liste.map((a, i) => `<button type="button" data-a="${i}">${a.name}</button>`).join('');
  }
  function zeige(id) {
    const b = bereiche.find(x => x.id === id) || bereiche[0];
    if (aktiv && aktiv !== b) { aktiv.el.hidden = true; aktiv.zu?.(); }
    aktiv = b; b.el.hidden = false; b.auf?.();
    for (const k of nav.querySelectorAll('[data-b]')) k.setAttribute('aria-current', String(k.dataset.b === id));
  }
  function open(id) {
    if (el.hidden) { auf?.(); el.hidden = false; }
    zeige(id); links(); nav.querySelector(`[data-b="${id}"]`)?.focus({ focusVisible: false });
  }
  function close(taste = false) {
    if (el.hidden) return;
    el.hidden = true; if (aktiv) { aktiv.el.hidden = true; aktiv.zu?.(); aktiv = null; } document.activeElement?.blur(); zu?.(taste);
  }
  nav.addEventListener('click', (e) => {
    const k = e.target.closest('button'); if (!k) return;
    if (k.dataset.b) zeige(k.dataset.b);
    else if (k.dataset.a) {
      const a = liste[+k.dataset.a];
      if (a.frage && !k.classList.contains('sicher')) { k.classList.add('sicher'); k.textContent = a.frage; return; } // erst nachfragen
      close('aktion'); a.fn();
    } else close();
  });
  // Vor allen anderen Tasten des Spiels
  addEventListener('keydown', (e) => {
    if (el.hidden) return;
    const direkt = bereiche.find(b => b.taste === e.code);
    if (e.code === 'Escape' || (direkt && direkt === aktiv)) { if (!e.repeat) close(true); }
    else if (direkt) zeige(direkt.id);
    else if ((e.code === 'ArrowDown' || e.code === 'ArrowUp') && !e.target.closest?.('input,select')) {
      const k = [...nav.querySelectorAll('button')], i = k.indexOf(document.activeElement); k[(i + (e.code === 'ArrowDown' ? 1 : -1) + k.length) % k.length].focus();
    } else { e.stopImmediatePropagation(); return; } // Tab, Eingabe und Regler behalten ihre normale Wirkung
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  return {
    /** o: { id, name, taste?, el, auf?, zu?, nur? } */
    bereich(o) { o.el.hidden = true; rechts.appendChild(o.el); bereiche.push(o); return { open: () => open(o.id), toggle: () => (aktiv === o ? close() : open(o.id)), isOpen: () => aktiv === o }; },
    open, close, isOpen: () => !el.hidden,
  };
}
/** Regler-, Schalter- und Auswahl-Zeile, gleich in allen Bereichen */
export const regler = (k, name, hinweis = '', min = 0, max = 100, step = 1) => `<label class="me-zeile"><span>${name}${hinweis && `<small>${hinweis}</small>`}</span><input type="range" min="${min}" max="${max}" step="${step}" data-k="${k}"><output data-o="${k}"></output></label>`;
export const schalter = (k, name, hinweis = '') => `<label class="me-zeile me-schalter"><span>${name}${hinweis && `<small>${hinweis}</small>`}</span><input type="checkbox" role="switch" data-c="${k}"></label>`;
/** werte = [[Wert, Name], …] */
export const auswahl = (k, name, hinweis, werte) => `<label class="me-zeile me-auswahl"><span>${name}${hinweis && `<small>${hinweis}</small>`}</span><select data-k="${k}">${werte.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>`;
export function setzeRegler(el, k, wert, text) { const r = el.querySelector(`[data-k=${k}]`); r.value = wert; r.style.setProperty('--p', `${(wert - r.min) / (r.max - r.min) * 100}%`); el.querySelector(`[data-o=${k}]`).textContent = text; }
