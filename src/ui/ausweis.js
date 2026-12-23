// Spielerkarte zeichnen: Banner als Fläche, links das Profilbild, daneben Name und Titel. Listen: src/game/ausweis.js, Bilder: ausweisBilder.js.
// Die Bilder hängen an CSS-Klassen (.bn-<id>, .pb-<id>), damit Tabellen mit vielen Spielern klein bleiben.
import { BANNER_BILD, BILD_BILD } from './ausweisBilder.js';
import { cleanAusweis } from '../net/skinIds.js';
import { titelName } from '../game/ausweis.js';
import { RARITIES } from '../game/weapons.js';

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const st = document.createElement('style');
st.textContent = [['bn', BANNER_BILD], ['pb', BILD_BILD]].map(([k, l]) => Object.entries(l).map(([id, url]) => `.${k}-${id}{background-image:url(${url})}`).join('')).join('');
document.head.appendChild(st);

export const bannerUrl = (id) => BANNER_BILD[id], bildUrl = (id) => BILD_BILD[id];
/** Titel als Text in der Farbe seiner Seltenheit */
export function titelHtml(id) { const t = titelName(cleanAusweis({ titel: id }).titel); return `<i class="sktitel" style="--rar:${RARITIES[t.rarity].css}">${esc(t.name)}</i>`; }
/** Kleines Profilbild für Tabellen, vor dem Namen. Ohne Karte (Übungspuppe, Zombie, alter Gastgeber) leer. */
export const kopfHtml = (a) => (a ? `<i class="pb pb-${cleanAusweis(a).bild}"></i>` : '');
/** Ganze Karte. zusatz = kleiner Text rechts vom Titel (z. B. Stufe), cls = weitere Klassen, clan = Clan-Kürzel vor dem Namen */
export function karteHtml(name, a, { zusatz = '', cls = '', clan = '' } = {}) {
  const k = cleanAusweis(a);
  return `<div class="skarte bn-${k.banner} ${cls}"><i class="pb pb-${k.bild}"></i><div><b>${clan ? `<span class="clan-tag">${esc(clan)}</span> ` : ''}${esc(name)}</b><span>${titelHtml(k.titel)}${zusatz ? `<small>${esc(zusatz)}</small>` : ''}</span></div></div>`;
}
