// Konten: Benutzername + Passwort. Läuft im Browser (Anmeldemaske, Browser-Host) und auf dem Node-Server.
//
// 1. Das Spiel rechnet das Passwort sofort in einen Anmeldeschlüssel um (scrypt, Salz = Benutzername). Das Passwort selbst
//    verlässt das Gerät nie und wird nirgends gespeichert.
// 2. Der Host speichert vom Anmeldeschlüssel nur einen weiteren scrypt-Hash mit zufälligem Salz je Konto.
//
// @noble/hashes statt WebCrypto/node:crypto: crypto.subtle fehlt auf http://192.168.… (kein „secure context“), und so
// rechnen Browser und Node gleich.
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { bytesToHex, hexToBytes, randomBytes } from '@noble/hashes/utils.js';
import { profilKey } from './profile.js';

export const PASSWORT_MIN = 8, PASSWORT_MAX = 128;
const GERAET = { N: 2 ** 15, r: 8, p: 3, dkLen: 32 }; // teuer: bremst Passwortraten
const HOST = { N: 2 ** 14, r: 8, p: 1 };              // zusätzlich, je Anmeldung einmal auf dem Host
const MAX_FEHLER = 5, SPERRE_MS = 60000, MAX_WARTEND = 20;

/** Anmeldeschlüssel (64 Hex-Zeichen) aus Name und Passwort, auf jedem Gerät derselbe. */
export async function anmeldeSchluessel(name, passwort) {
  return bytesToHex(await scryptAsync(String(passwort).normalize('NFKC'), 'weltenwanderer-konto-1:' + profilKey(name), GERAET));
}
export const istSchluessel = (s) => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);

/** Speicherform eines Kontos: Hash und zufälliges Salz, dazu die Rechenstärke (für spätere Erhöhungen). */
export async function hashSchluessel(schluessel) {
  const salz = randomBytes(16);
  return { v: 'scrypt', ...HOST, salz: bytesToHex(salz), hash: bytesToHex(await scryptAsync(hexToBytes(schluessel), salz, { ...HOST, dkLen: 32 })) };
}
export async function pruefeSchluessel(schluessel, k) {
  if (!istSchluessel(schluessel) || !cleanKonto(k)) return false;
  const h = await scryptAsync(hexToBytes(schluessel), hexToBytes(k.salz), { N: k.N, r: k.r, p: k.p, dkLen: 32 }), soll = hexToBytes(k.hash);
  let d = 0; for (let i = 0; i < 32; i++) d |= h[i] ^ soll[i]; // Dauer unabhängig vom Inhalt
  return d === 0;
}
/** Gespeichertes Konto prüfen (Datei von Hand geändert?), sonst null. */
export function cleanKonto(k) {
  return k && k.v === 'scrypt' && [2 ** 14, 2 ** 15, 2 ** 16, 2 ** 17].includes(k.N) && k.r === 8 && k.p >= 1 && k.p <= 5 && Number.isInteger(k.p) &&
    /^[0-9a-f]{32}$/.test(k.salz) && /^[0-9a-f]{64}$/.test(k.hash) ? { v: k.v, N: k.N, r: k.r, p: k.p, salz: k.salz, hash: k.hash } : null;
}

/**
 * Anmeldung beim Host. store = Profilspeicher (createProfilStore). Rückgabe: Funktion (name, {key, neu}) → Promise
 *   { ok: true, gast: true }            ohne Anmeldung, Name ist frei
 *   { ok: true, neu: true|false }       angemeldet, neu = Konto gerade angelegt
 *   { ok: false, grund, warte? }        'konto' (Name gehört zu einem Konto), 'passwort', 'unbekannt', 'gesperrt' (warte s), 'name', 'voll'
 * Es läuft immer nur eine Prüfung gleichzeitig, damit viele Versuche den Host nicht ausbremsen.
 */
export function createAnmeldung(store, { jetzt = Date.now } = {}) {
  const fehler = new Map(); let kette = Promise.resolve(), wartend = 0;
  async function pruefen(name, { key, neu }) {
    const k = profilKey(name); if (!k) return { ok: false, grund: 'name' };
    if (!istSchluessel(key)) return { ok: false, grund: 'passwort' };
    const konto = store.konto(k);
    if (!konto) {
      if (!neu) return { ok: false, grund: 'unbekannt' };
      return store.setKonto(k, await hashSchluessel(key)) ? { ok: true, neu: true } : { ok: false, grund: 'voll' };
    }
    const f = fehler.get(k), t = jetzt();
    if (f && f.bis > t) return { ok: false, grund: 'gesperrt', warte: Math.ceil((f.bis - t) / 1000) };
    if (await pruefeSchluessel(key, konto)) { fehler.delete(k); return { ok: true, neu: false }; }
    const n = (f && !f.bis ? f.n : 0) + 1; fehler.set(k, { n, bis: n >= MAX_FEHLER ? jetzt() + SPERRE_MS : 0 });
    return { ok: false, grund: 'passwort' };
  }
  return (name, konto) => {
    if (!konto) return Promise.resolve(store.konto(profilKey(name)) ? { ok: false, grund: 'konto' } : { ok: true, gast: true });
    if (wartend >= MAX_WARTEND) return Promise.resolve({ ok: false, grund: 'gesperrt', warte: 10 });
    wartend++;
    const r = kette.then(() => pruefen(name, konto)).finally(() => { wartend--; });
    kette = r.catch(() => {}); return r;
  };
}
