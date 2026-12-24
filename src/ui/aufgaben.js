// Tägliche Aufgaben: Liste (Lobby-Reiter „Fortschritt“ und Pausemenü), kurz am rechten Rand des Startbildschirms, Zahl am Reiter und Meldung, wenn eine geschafft ist.
// Regeln und Aufgaben stehen in src/net/aufgaben.js, der Stand in fortschritt.js. Aussehen: src/ui/menue.css.
import * as F from '../game/fortschritt.js';

const ganz = (n) => n.toLocaleString('de-DE');
function restZeit() {
  const jetzt = new Date(), min = Math.max(1, Math.ceil((new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + 1) - jetzt) / 6e4));
  return min >= 60 ? `${Math.floor(min / 60)} Std. ${min % 60} Min.` : `${min} Min.`;
}
/** Liste der heutigen Aufgaben als HTML */
export function aufgabenListe() {
  return `<ul class="aufgaben">${F.aufgaben().map(a => {
    const t = a.teiler || 1;
    return `<li class="${a.fertig ? 'fertig' : ''}"><div><b>${a.text}</b>${a.wo ? `<small>${a.wo}</small>` : ''}<i class="bar"><i style="width:${(a.stand / a.ziel * 100).toFixed(0)}%"></i></i></div><span class="stand"><em>+${F.punkteText(a.punkte)}</em><br>${a.fertig ? 'Geschafft' : `${ganz(Math.floor(a.stand / t))} von ${ganz(a.ziel / t)}`}</span></li>`;
  }).join('')}</ul><p class="aufgaben-info">Neue Aufgaben in ${restZeit()} Sie zählen in jeder Runde, auch gegen Bots, aber nicht am Übungsplatz.</p>`;
}
/** Kurzfassung für den Startbildschirm der Lobby */
export function aufgabenKurz() {
  return `<h2>Tägliche Aufgaben<small>Siegpunkte</small></h2><ul>${F.aufgaben().map(a => {
    const t = a.teiler || 1;
    return `<li class="${a.fertig ? 'fertig' : ''}"><span>${a.text} <small>${a.fertig ? 'Geschafft' : `${ganz(Math.floor(a.stand / t))} von ${ganz(a.ziel / t)}`}</small>${a.wo && !a.fertig ? `<small class="wo">${a.wo}</small>` : ''}</span><em>+${a.punkte}</em><i class="bar"><i style="width:${(a.stand / a.ziel * 100).toFixed(0)}%"></i></i></li>`;
  }).join('')}</ul>`;
}
/** Offene Aufgaben als Zahl am Reiter */
export const offeneAufgaben = () => F.aufgaben().filter(a => !a.fertig).length || '';

const schlange = []; let el = null, laeuft = false;
function naechste() {
  const a = schlange.shift(); laeuft = !!a; if (!a) { el.classList.remove('an'); return; }
  el.innerHTML = `<small>${a.kopf || 'Tägliche Aufgabe geschafft'}</small><b>${a.text}</b><em>${a.lohn || `+${F.punkteText(a.punkte)} für den Shop`}</em>`;
  el.classList.remove('an'); void el.offsetWidth; el.classList.add('an'); setTimeout(naechste, 4500);
}
/** Geschaffte Aufgaben und Clan-Challenges (mit eigenem kopf und lohn) nacheinander einblenden, getrennt vom Toast, den jede Eliminierung überschreibt */
export function aufgabeGeschafft(liste) {
  if (!liste.length) return;
  if (!el) { el = document.createElement('div'); el.id = 'aufgabe'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  schlange.push(...liste); if (!laeuft) naechste();
}
