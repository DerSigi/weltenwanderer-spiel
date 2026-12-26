// Markierungen mit Bedeutung: welche es gibt, was sie heißen und wie lange sie stehen. Client (map.js, main.js) und Server (gamelogic.js) lesen dieselbe Liste.
// Nachricht: ping { x, y, z, art, was? } → an das Team mit id des Absenders. pingja { id } = „Verstanden“ zur Markierung von id → pingja { id, von }.
// text = Zeile im Teamchat (ohne: es erscheint nur die Marke), dauer in ms (ohne: bis zur nächsten), selbst = gilt für den eigenen Standort, nicht für den Zielpunkt.
export const PINGS = {
  hin: { name: 'Hierhin', symbol: 'ping' },
  gegner: { name: 'Gegner', text: 'Gegner gesichtet', symbol: 'gegner', farbe: '#ff8f7d', dauer: 12000 },
  beute: { name: 'Beute', text: 'Hier liegt', symbol: 'beute', dauer: 90000 },
  halten: { name: 'Hier halten', text: 'Wir halten diese Stelle', symbol: 'schild' },
  achtung: { name: 'Vorsicht', text: 'Vorsicht, hier ist es gefährlich', symbol: 'achtung', farbe: '#f3cb6b', dauer: 45000 },
  hilfe: { name: 'Hilfe', text: 'Ich brauche Hilfe', symbol: 'hilfe', farbe: '#ff8f7d', dauer: 30000, selbst: true },
  munition: { name: 'Munition', text: 'Ich brauche Munition', symbol: 'munition', dauer: 30000, selbst: true },
  heilung: { name: 'Heilung', text: 'Ich brauche etwas zum Heilen', symbol: 'verband', dauer: 30000, selbst: true },
};
/** Reihenfolge im Rad, oben beginnend im Uhrzeigersinn */
export const RAD = ['hin', 'gegner', 'achtung', 'hilfe', 'munition', 'heilung', 'beute', 'halten'];
export const PING_PAUSE = 350; // ms zwischen zwei Markierungen eines Menschen

const zahl = (v, max) => { v = +v; return Number.isFinite(v) && Math.abs(v) <= max ? +v.toFixed(1) : null; };
/** Markierung eines Spielers säubern → { x, y, z, art?, was? } oder null. was = [Art der Beute (wie item.k), Kennung] */
export function pruefePing(m) {
  const x = zahl(m.x, 1200), y = zahl(m.y, 2000), z = zahl(m.z, 1200); if (x === null || y === null || z === null) return null;
  const art = Object.hasOwn(PINGS, m.art) && m.art !== 'hin' ? m.art : null, w = art && Array.isArray(m.was) && m.was.length === 2 && m.was.every(s => typeof s === 'string' && /^[\w-]{1,24}$/.test(s)) ? m.was : null;
  return { x, y, z, ...(art && { art }), ...(w && { was: w }) };
}
