// Steuerung: Mausempfindlichkeit und Tastenbelegung. Bereich „Steuerung“ im Menü (src/ui/menue.js), im Spiel direkt mit F1.
// Mauswerte liegen in localStorage `ww-steuerung`, die Tasten in src/game/tasten.js. Die Tastenliste entsteht aus AKTIONEN, neue Tasten nur dort eintragen.
import { schalter } from './menue.js';
import { cmProDrehung } from '../game/maus.js';
import { AKTIONEN, tastenVon, tastenName, belege, zuruecksetzen, nimmAuf, istFest, beiAenderung } from '../game/tasten.js';

/** Aktuelle Werte als Faktor (1 = Standard): maus, zielen (Visier), fernrohr (Zielfernrohr), hoch (senkrecht im Verhältnis zu waagerecht).
 *  umkehren = Blick hoch/runter tauschen, direkt = Maus ohne Beschleunigung des Systems, dpi nur für die Anzeige des Mauswegs. */
export const steuerung = { maus: 1, zielen: 1, fernrohr: 1, hoch: 1, umkehren: false, direkt: true, dpi: 800 };
const zahl = (v, sonst = 1) => (Number.isFinite(v) ? Math.max(0.01, Math.min(10, v)) : sonst), dpi = (v) => (Number.isFinite(v) ? Math.max(100, Math.min(32000, Math.round(v))) : 800);
try {
  const s = JSON.parse(localStorage.getItem('ww-steuerung') || '{}'), zielen = zahl(s.zielen); // früher galt „Beim Zielen“ auch fürs Fernrohr
  Object.assign(steuerung, { maus: zahl(s.maus), zielen, fernrohr: zahl(s.fernrohr, zielen), hoch: zahl(s.hoch), umkehren: !!s.umkehren, direkt: s.direkt !== false, dpi: dpi(s.dpi) });
} catch (e) {}
const MAUS = [['maus', 'Mausempfindlichkeit'], ['zielen', 'Beim Zielen', 'Über Kimme und Korn oder Rotpunkt'], ['fernrohr', 'Im Zielfernrohr', 'Zusätzlich zur Vergrößerung'], ['hoch', 'Senkrecht', 'Hoch und runter im Verhältnis zu links und rechts']];
/** Regler für den groben Wert, Feld daneben für den genauen. */
const feinRegler = ([k, name, hinweis = '']) => `<div class="me-zeile me-fein"><span>${name}${hinweis && `<small>${hinweis}</small>`}</span><input type="range" min="0.05" max="3" step="0.01" data-k="${k}" aria-label="${name}"><input type="text" inputmode="decimal" maxlength="5" autocomplete="off" data-n="${k}" aria-label="${name}, genauer Wert"></div>`;
const text2 = (v) => v.toFixed(2).replace('.', ',');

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
  el.innerHTML = `<h2>Steuerung</h2>${MAUS.map(feinRegler).join('')}
    <div class="me-zeile me-fein"><span>DPI deiner Maus<small data-weg></small></span><i></i><input type="text" inputmode="numeric" maxlength="5" autocomplete="off" data-n="dpi" aria-label="DPI deiner Maus"></div>
    ${schalter('direkt', 'Direkte Mauseingabe', 'Ohne Zeigerbeschleunigung und Zeigertempo des Systems. Gilt, sobald du weiterspielst.')}${schalter('umkehren', 'Mausachse umkehren', 'Maus nach vorn blickt nach unten')}`;
  el.append(tasten.kopf, tasten.el);
  const feld = (k) => el.querySelector(`[data-n=${k}]`);
  function setze(k, auchFeld = true) {
    if (k !== 'dpi') { const r = el.querySelector(`[data-k=${k}]`); r.value = steuerung[k]; r.style.setProperty('--p', `${(r.value - r.min) / (r.max - r.min) * 100}%`); }
    if (auchFeld) feld(k).value = k === 'dpi' ? steuerung.dpi : text2(steuerung[k]);
    el.querySelector('[data-weg]').textContent = `Eine ganze Drehung braucht ${cmProDrehung(steuerung.maus, steuerung.dpi).toFixed(1).replace('.', ',')} cm Mausweg`;
  }
  el.addEventListener('input', (e) => {
    const { k, n, c } = e.target.dataset;
    if (k) { steuerung[k] = zahl(+e.target.value); setze(k); } else if (c) steuerung[c] = e.target.checked;
    else if (n) { const v = parseFloat(e.target.value.replace(',', '.')); if (!(v > 0)) return; steuerung[n] = n === 'dpi' ? dpi(v) : zahl(v); setze(n, false); } else return;
    try { localStorage.setItem('ww-steuerung', JSON.stringify(steuerung)); } catch (err) {}
  });
  el.addEventListener('change', (e) => { if (e.target.dataset.n) setze(e.target.dataset.n); }); // Eingabe fertig: gültigen Wert zeigen
  return menue.bereich({ id: 'steuerung', name: 'Steuerung', taste: 'F1', el, auf() { for (const [k] of MAUS) setze(k); setze('dpi'); for (const c of el.querySelectorAll('[data-c]')) c.checked = steuerung[c.dataset.c]; tasten.auf(); }, zu: tasten.zu });
}
