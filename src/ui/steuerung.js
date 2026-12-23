// Steuerung: Mausempfindlichkeit und Tastenbelegung. Bereich „Steuerung“ im Menü (src/ui/menue.js), im Spiel direkt mit F1.
// Mauswerte liegen in localStorage `ww-steuerung`, die Tasten in src/game/tasten.js. Die Tastenliste entsteht aus AKTIONEN, neue Tasten nur dort eintragen.
import { regler, schalter, setzeRegler } from './menue.js';
import { AKTIONEN, tastenVon, tastenName, belege, zuruecksetzen, nimmAuf, istFest, beiAenderung } from '../game/tasten.js';

/** Aktuelle Werte: maus und zielen als Faktor (1 = Standard), umkehren = Blick hoch/runter tauschen */
export const steuerung = { maus: 1, zielen: 1, umkehren: false };
const zahl = (v) => (Number.isFinite(v) ? Math.max(0.1, Math.min(3, v)) : 1);
try { const s = JSON.parse(localStorage.getItem('ww-steuerung') || '{}'); Object.assign(steuerung, { maus: zahl(s.maus), zielen: zahl(s.zielen), umkehren: !!s.umkehren }); } catch (e) {}

const ANLEITUNG = 'Klicke auf ein Feld und drücke dann die neue Taste. Auch Maustasten und das Mausrad gehen. Entf leert ein Feld.';
const FESTE = [['Pause', 'Esc'], ['Steuerung', 'F1'], ['Geräusch-Anzeige', 'F2'], ['Ton', 'F3'], ['Grafik', 'F4'], ['Leistung', 'F6'], ['Anzeige', 'F7'], ['Tailscale-Menü', 'F8'], ['Runde starten, zurück zur Lobby', 'Enter'], ['Emote im Rad wählen', '1 bis 8'], ['Ausrüstung vor dem Wiedereinstieg', '1 bis 5']];

function createTasten() {
  const el = document.getElementById('help'), gruppen = [...new Set(AKTIONEN.map(a => a.gruppe))];
  const kopf = document.createElement('div'); kopf.id = 'tastenKopf';
  kopf.innerHTML = `<h3>Tasten</h3><button type="button" class="knopf">Standard wiederherstellen</button><p role="status" aria-live="polite"></p>`;
  const text = kopf.querySelector('p'), zurueck = kopf.querySelector('button');
  el.insertAdjacentHTML('afterbegin', gruppen.map(g => `<section><h3>${g}</h3>` + AKTIONEN.filter(a => a.gruppe === g).map(a =>
    `<div><span>${a.name}</span><span>${[0, 1].map(i => `<button type="button" class="taste" data-id="${a.id}" data-i="${i}"></button>`).join('')}</span></div>`).join('') + '</section>').join('') +
    `<section><h3>Fest</h3>${FESTE.map(([n, t]) => `<div><span>${n}</span><span><kbd>${t}</kbd></span></div>`).join('')}</section>`);
  const felder = [...el.querySelectorAll('.taste')]; let offen = null;

  function zeige() {
    for (const f of felder) {
      const t = tastenVon(f.dataset.id)[+f.dataset.i], a = AKTIONEN.find(x => x.id === f.dataset.id), da = f === offen;
      f.textContent = da ? 'Taste drücken' : t ? tastenName(t) : '–'; f.classList.toggle('leer', !t && !da); f.classList.toggle('offen', da);
      f.setAttribute('aria-label', `${a.name}, ${f.dataset.i === '0' ? 'Taste' : 'zweite Taste'}: ${t ? tastenName(t) : 'nicht belegt'}`);
    }
  }
  const sage = (s, warnung = false) => { text.textContent = s; text.classList.toggle('warnung', warnung); };
  function ende() { if (!offen) return; offen = null; nimmAuf(null); zeige(); }
  function warte(f) {
    offen = f; zeige(); sage('Drücke die neue Taste. Esc bricht ab, Entf leert das Feld.');
    nimmAuf((t) => {
      if (t === 'Escape') { ende(); sage(ANLEITUNG); return; }
      if (t !== 'Delete' && istFest(t)) { sage('Diese Taste ist fest vergeben. Drücke eine andere oder Esc zum Abbrechen.', true); return; }
      const { id, i } = f.dataset, a = AKTIONEN.find(x => x.id === id); ende();
      const folgen = belege(id, +i, t === 'Delete' ? '' : t);
      const satz = folgen.map(b => (b.taste ? `„${b.name}“ liegt jetzt auf ${tastenName(b.taste)}.` : b.leer ? `„${b.name}“ hat jetzt keine Taste mehr.` : `Von „${b.name}“ wurde die Taste entfernt.`));
      if (t !== 'Delete') satz.unshift(`„${a.name}“ liegt jetzt auf ${tastenName(t)}.`);
      if (!tastenVon(id).some(Boolean)) satz.push(`„${a.name}“ hat jetzt keine Taste mehr.`);
      if (/^Control/.test(t) && !/Electron/.test(navigator.userAgent)) satz.push('Achtung: Im Browser schließt Strg + W das Fenster. In der Desktop-App passiert das nicht.');
      sage(satz.join(' ') || 'Feld geleert.', folgen.some(b => b.leer) || !tastenVon(id).some(Boolean) || satz.some(s => s.startsWith('Achtung')));
      f.focus({ focusVisible: false });
    });
  }
  el.addEventListener('click', (e) => { const f = e.target.closest('.taste'); if (f && !offen) warte(f); });
  zurueck.addEventListener('click', () => {
    if (!zurueck.classList.contains('sicher')) { zurueck.classList.add('sicher'); zurueck.textContent = 'Wirklich alle zurücksetzen?'; return; }
    ruhig(); zuruecksetzen(); sage('Alle Tasten sind wieder auf Standard.');
  });
  const ruhig = () => { zurueck.classList.remove('sicher'); zurueck.textContent = 'Standard wiederherstellen'; };
  beiAenderung(zeige);
  return { kopf, el, auf() { ruhig(); sage(ANLEITUNG); zeige(); }, zu: ende };
}

export function createSteuerung({ menue }) {
  const el = document.createElement('section'), tasten = createTasten(); el.id = 'steuerungSet';
  el.innerHTML = `<h2>Steuerung</h2>${regler('maus', 'Mausempfindlichkeit', '', 0.1, 3, 0.05)}${regler('zielen', 'Beim Zielen', 'Zusätzlich zur Vergrößerung des Visiers', 0.1, 3, 0.05)}${schalter('umkehren', 'Mausachse umkehren', 'Maus nach vorn blickt nach unten')}`;
  el.append(tasten.kopf, tasten.el);
  const setze = (k) => setzeRegler(el, k, steuerung[k], steuerung[k].toFixed(2).replace('.', ','));
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (k) { steuerung[k] = zahl(+e.target.value); setze(k); } else if (e.target.dataset.c) steuerung.umkehren = e.target.checked;
    try { localStorage.setItem('ww-steuerung', JSON.stringify(steuerung)); } catch (err) {}
  });
  return menue.bereich({ id: 'steuerung', name: 'Steuerung', taste: 'F1', el, auf() { setze('maus'); setze('zielen'); el.querySelector('[data-c]').checked = steuerung.umkehren; tasten.auf(); }, zu: tasten.zu });
}
