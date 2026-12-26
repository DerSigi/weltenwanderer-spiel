// Auswahl der Spielart in der Lobby: vier Gruppen als Kacheln mit Symbol, darunter die Spielarten der gewählten Gruppe.
// Eine Kachel wählt die Spielart, die in dieser Gruppe zuletzt dran war. Neue Spielart: in GRUPPEN eintragen, sonst landet sie unter „Besonderes“.
import { MODI } from '../net/modi.js';
import { symbol } from './symbole.js';

export const GRUPPEN = [
  { name: 'Battle Royale', bild: 'royale', arten: ['royale'] },
  { name: 'Arena', bild: 'tdm', arten: ['tdm', 'dm', 'gungame', 'koth', 'herrschaft', 'marken'] },
  { name: 'Einsätze', bild: 'bombe', arten: ['bombe', 'geldraub', 'ctf'] },
  { name: 'Besonderes', bild: 'zombies', arten: ['zombies', 'surf'] },
];
for (const m of MODI) if (!GRUPPEN.some(g => g.arten.includes(m.id))) GRUPPEN.at(-1).arten.push(m.id);
const zuletzt = new Map();

/** HTML der Auswahl, an = gewählte Spielart. Jeder Knopf trägt data-art */
export function artenListe(an, esc) {
  const gruppe = GRUPPEN.find(g => g.arten.includes(an)) || GRUPPEN[0], art = (id) => MODI.find(m => m.id === id); zuletzt.set(gruppe, an);
  return `<div class="arten"><div class="art-gruppen" role="radiogroup" aria-label="Art des Spiels">${GRUPPEN.map(g => `<button type="button" role="radio" data-art="${zuletzt.get(g) || g.arten[0]}" aria-checked="${g === gruppe}">${symbol(g.bild)}<span>${esc(g.name)}</span></button>`).join('')}</div>`
    + `<div class="art-wahl" role="radiogroup" aria-label="Spielart" ${gruppe.arten.length > 1 ? '' : 'hidden'}>${gruppe.arten.map(art).filter(Boolean).map(m => `<button type="button" role="radio" data-art="${m.id}" aria-checked="${m.id === an}" title="${esc(m.kurz)}">${symbol(m.id)}${esc(m.name)}</button>`).join('')}</div></div>`;
}
