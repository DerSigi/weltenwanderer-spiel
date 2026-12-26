// Ton-Einstellungen: Lautstärke gesamt und je Gruppe, 3D-Raumklang, Geräusch-Anzeige.
// Bereich „Ton“ im Menü (src/ui/menue.js), im Spiel direkt mit F3. Werte liegen in localStorage `ww-audio` (Sound.settings).
import { regler, schalter, setzeRegler } from './menue.js';
const ROWS = [
  ['master', 'Gesamt'],
  ['weapons', 'Schüsse und Explosionen'],
  ['world', 'Umgebung', 'Schritte, Truhen und Nachladen anderer'],
  ['ui', 'Eigene Aktionen und Menü'],
  ['musik', 'Musik', 'Im Menü, bei der Ankunft in einer Welt und am Rundenende. 0 % schaltet sie aus'],
  ['stimme', 'Erzählerstimme', 'Rundenstart, letzte Gegner und Sieg. 0 % schaltet sie aus'],
];

/** sound = Sound-Instanz, viz = Geräusch-Anzeige ({isOn, toggle}), menue = Rückgabe von createMenue. */
export function createAudioSettings({ sound, viz, menue }) {
  const el = document.createElement('section'); el.id = 'audioSet';
  el.innerHTML = `<h2>Ton</h2>${ROWS.map(r => regler(...r)).join('')}
    ${schalter('hrtf', '3D-Raumklang', 'Ortet Geräusche vorn, hinten, oben und unten. Am besten mit Kopfhörern.')}
    ${schalter('viz', 'Geräusch-Anzeige (F2)', 'Ein Ring um das Fadenkreuz zeigt, woher Schüsse, Schritte und Truhen kommen.')}
    <p><button type="button" class="knopf" data-a="test">Testton abspielen</button></p>`;
  const setze = (k) => { const v = Math.round(sound.settings[k] * 100); setzeRegler(el, k, v, v + ' %'); };
  function fill() {
    sound.init(); for (const [k] of ROWS) setze(k);
    el.querySelector('[data-c=hrtf]').checked = !!sound.settings.hrtf; el.querySelector('[data-c=viz]').checked = viz.isOn();
  }
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (k) { sound.setSettings({ [k]: e.target.value / 100 }); setze(k); }
    if (e.target.dataset.c === 'hrtf') sound.setSettings({ hrtf: e.target.checked });
    if (e.target.dataset.c === 'viz' && e.target.checked !== viz.isOn()) viz.toggle();
  });
  el.addEventListener('click', (e) => { if (e.target.closest('[data-a=test]')) { sound.init(); sound.shot('rifle', 0); setTimeout(() => sound.pickup(), 350); } });
  return menue.bereich({ id: 'ton', name: 'Ton', taste: 'F3', el, auf: fill });
}
