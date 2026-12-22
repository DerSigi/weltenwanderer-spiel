// Anmeldung auf diesem Gerät. localStorage:
//   ww-konto   { name, key, ok, neu }   angemeldetes Konto; key = Anmeldeschlüssel (nie das Passwort), ok = schon einmal bestätigt,
//                                       neu = gerade erstellt, der Host soll es anlegen
//   ww-konten  { <name>: Konto }   auf diesem Gerät bekannte Konten, gehasht und gesalzen, damit niemand ohne Passwort ihren Stand öffnet
import { profilKey } from '../net/profile.js';
import { anmeldeSchluessel, hashSchluessel, pruefeSchluessel, istSchluessel, cleanKonto, PASSWORT_MIN, PASSWORT_MAX } from '../net/konto.js';

const lies = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const schreib = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let aktiv = lies('ww-konto');
if (!aktiv || !profilKey(aktiv.name) || !istSchluessel(aktiv.key)) aktiv = null;
const bekannt = (name) => { const k = profilKey(name), alle = lies('ww-konten'); return k && alle && Object.hasOwn(alle, k) ? cleanKonto(alle[k]) : null; };

/** Name des angemeldeten Kontos oder null */
export const kontoName = () => aktiv && aktiv.name;
/** Name gehört auf diesem Gerät zu einem Konto, das gerade nicht angemeldet ist */
export const gesperrt = (name) => !!bekannt(name) && profilKey(name) !== profilKey(aktiv?.name);
/** Was hello an den Host schickt. Ein bestätigtes Konto legt der Host bei Bedarf selbst an, ein ungeprüftes Passwort nicht. */
export const anmeldung = () => (aktiv ? { key: aktiv.key, neu: !!(aktiv.ok || aktiv.neu) } : undefined);

export function pruefeEingabe(name, passwort) {
  if (!profilKey(name) || String(name).trim().length < 2) return 'Bitte einen Benutzernamen mit 2 bis 16 Zeichen eingeben (nicht „Spieler“).';
  if (passwort.length < PASSWORT_MIN) return `Das Passwort braucht mindestens ${PASSWORT_MIN} Zeichen.`;
  if (passwort.length > PASSWORT_MAX) return `Das Passwort darf höchstens ${PASSWORT_MAX} Zeichen haben.`;
  return '';
}
/** Anmelden (neu = false) oder Konto erstellen. amHost: der Host prüft gleich selbst, der Stand dieses Geräts zählt dann nicht. Rückgabe: Fehlertext oder ''. */
export async function anmelden(name, passwort, { neu = false, amHost = false } = {}) {
  name = String(name).trim().slice(0, 16).trim();
  const f = pruefeEingabe(name, passwort); if (f) return f;
  const key = await anmeldeSchluessel(name, passwort), da = bekannt(name);
  let ok = neu && !amHost;
  if (da && !amHost) {
    if (!await pruefeSchluessel(key, da)) return neu ? 'Diesen Benutzernamen gibt es hier schon, mit einem anderen Passwort.' : 'Das Passwort stimmt nicht.';
    ok = true;
  }
  aktiv = { name, key, ok, neu }; schreib('ww-konto', aktiv);
  if (ok && !amHost) await merken();
  return '';
}
async function merken() {
  const { name, key } = aktiv, k = profilKey(name), alt = bekannt(name);
  if (alt && await pruefeSchluessel(key, alt)) return;
  const h = await hashSchluessel(key); schreib('ww-konten', { ...lies('ww-konten'), [k]: h });
}
/** Der Host hat die Anmeldung angenommen. */
export async function bestaetigt() { if (!aktiv) return; aktiv = { ...aktiv, ok: true, neu: false }; schreib('ww-konto', aktiv); await merken(); }
/** Der Host hat abgelehnt: eine nie bestätigte Anmeldung vergessen, ein bewährtes Konto bleibt (der Name ist dann nur dort vergeben). */
export function verworfen() { if (aktiv && !aktiv.ok) abmelden(); }
export function abmelden() { aktiv = null; schreib('ww-konto', null); }
