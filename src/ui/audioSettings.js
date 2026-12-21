// Ton-Einstellungen: Lautstärke gesamt und je Gruppe, 3D-Raumklang, Geräusch-Anzeige.
// Fenster wird per Knopf in der Lobby-Leiste (Lautsprecher) oder im Spiel mit F3 geöffnet.
// Aussehen: Klassen .einst und .lb-icon in index.template.html. Werte liegen in localStorage `ww-audio` (Sound.settings).
const ROWS = [
  ['master', 'Gesamt'],
  ['weapons', 'Schüsse & Explosionen'],
  ['world', 'Umgebung (Schritte, Truhen, Nachladen anderer)'],
  ['ui', 'Eigene Aktionen & Menü'],
];
const ICON = '<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M15 7.5a5 5 0 0 1 0 7M17.5 5a8.5 8.5 0 0 1 0 12"/></svg>';

/** sound = Sound-Instanz, viz = Geräusch-Anzeige ({isOn, toggle}). */
export function createAudioSettings({ sound, viz }) {
  const el = document.createElement('div'); el.id = 'audioSet'; el.className = 'einst'; el.hidden = true;
  el.innerHTML = `<div class="box" role="dialog" aria-label="Ton-Einstellungen"><h2>Ton</h2>
    ${ROWS.map(([k, n]) => `<label class="row"><span>${n}</span><input type="range" min="0" max="100" step="1" data-k="${k}"><output data-o="${k}"></output></label>`).join('')}
    <label class="chk"><input type="checkbox" data-c="hrtf"><span>3D-Raumklang<small>Ortet Geräusche vorn/hinten/oben/unten. Am besten mit Kopfhörern.</small></span></label>
    <label class="chk"><input type="checkbox" data-c="viz"><span>Geräusch-Anzeige (F2)<small>Ring um das Fadenkreuz zeigt, woher Schüsse, Schritte und Truhen kommen.</small></span></label>
    <div class="foot"><button type="button" class="alt" data-a="test">Testton</button><button type="button" data-a="close">Fertig</button></div></div>`;
  document.body.appendChild(el);

  function fill() {
    const s = sound.settings;
    for (const [k] of ROWS) { el.querySelector(`[data-k=${k}]`).value = Math.round(s[k] * 100); el.querySelector(`[data-o=${k}]`).textContent = Math.round(s[k] * 100) + ' %'; }
    el.querySelector('[data-c=hrtf]').checked = !!s.hrtf; el.querySelector('[data-c=viz]').checked = viz.isOn();
  }
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (k) { sound.setSettings({ [k]: e.target.value / 100 }); el.querySelector(`[data-o=${k}]`).textContent = e.target.value + ' %'; }
    if (e.target.dataset.c === 'hrtf') sound.setSettings({ hrtf: e.target.checked });
    if (e.target.dataset.c === 'viz' && e.target.checked !== viz.isOn()) viz.toggle();
  });
  el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (e.target === el || a === 'close') close();
    if (a === 'test') { sound.init(); sound.shot('rifle', 0); setTimeout(() => sound.pickup(), 350); }
  });
  el.addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'F3') { e.preventDefault(); e.stopPropagation(); close(); } });
  function open() { sound.init(); fill(); el.hidden = false; if (document.pointerLockElement) document.exitPointerLock(); el.querySelector('input').focus(); }
  function close() { el.hidden = true; document.activeElement?.blur(); }

  // Knopf in der Lobby-Leiste (vor der Stufenanzeige)
  const top = document.querySelector('#intro .lb-top');
  if (top) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'audioBtn'; b.className = 'lb-icon'; b.title = 'Ton-Einstellungen (F3)'; b.innerHTML = ICON;
    b.addEventListener('click', open); top.insertBefore(b, document.getElementById('lbLevel'));
  }
  return { open, close, toggle: () => (el.hidden ? open() : close()), isOpen: () => !el.hidden };
}
