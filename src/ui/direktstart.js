// Auf einem Server gleich nach dem Öffnen verbinden, ohne Klick auf „Spielen“. Wer noch keinen Namen hat, sieht weiter das Startformular.
// Verbunden lassen sich Name und Konto noch wechseln, solange keine Runde läuft: Die Seite lädt dann neu und meldet sich mit dem neuen Stand an.
import * as Konto from '../game/konto.js';
import { lobbyVergessen } from './freunde.js';

const $ = (id) => document.getElementById(id);
const sichtbar = () => new Promise(f => { if (!document.hidden) { f(); return; } const da = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', da); f(); } }; document.addEventListener('visibilitychange', da); });

/** an = läuft das Spiel über den Node-Server? · start() tritt bei · verbunden() · meinName() beim Server · inRunde() · allein() = niemand sonst in der Lobby */
export function createDirektstart({ an, start, verbunden, meinName, inRunde, allein }) {
  const intro = $('intro'), feld = $('pname'), knopf = $('startbtn'), titel = knopf.querySelector('b'), text = titel.textContent;
  const warten = (ja) => { knopf.disabled = ja; titel.textContent = ja ? 'Verbinde …' : text; };
  function neuLaden(name) {
    try { if (name) localStorage.setItem('ww-name', name); else localStorage.removeItem('ww-name'); } catch (e) {}
    if (allein()) lobbyVergessen(); location.reload(); // die eigene leere Lobby gehört sonst noch dem alten Namen
  }
  feld.addEventListener('change', () => {
    if (!an || !verbunden() || feld.readOnly) return; const name = feld.value.trim();
    if (!name || name === meinName() || inRunde()) feld.value = meinName(); else neuLaden(name);
  });
  return {
    /** Nach dem Vorspann verbinden. Ein Name, dessen Konto hier abgemeldet ist, braucht erst das Passwort. */
    async los(vorspann) {
      if (!an || !(Konto.kontoName() || feld.value.trim() && !Konto.gesperrt(feld.value))) return;
      warten(true); await vorspann; await sichtbar(); // ein Tab im Hintergrund belegt noch keine Lobby
      if (Konto.kontoName() || feld.value.trim()) start(); else warten(false);
    },
    abgelehnt() { warten(false); },
    /** An- oder abgemeldet, während man schon verbunden ist */
    kontoWechsel() { if (an && verbunden()) neuLaden(Konto.kontoName()); },
    /** Bei jeder Änderung der Lobby: Name und Konto sind nur außerhalb einer Runde frei */
    stand() { const frei = an && verbunden() && !inRunde(); intro.classList.toggle('umbenennbar', frei); feld.readOnly = !frei || !!Konto.kontoName(); },
  };
}
