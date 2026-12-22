// Freunde: wer mit wem befreundet ist, offene Anfragen und gemerkte Lobbys. Nur für den Node-Server (lobbys.js).
// Freunde gibt es nur zwischen Konten, der Schlüssel ist der Kontoname in Kleinbuchstaben (profilKey).
// Steht in einer eigenen Datei neben den Profilen: { namen, freunde, anfragen, lobbys }.
import { profilKey } from './profile.js';

export const MAX_FREUNDE = 100, MAX_ANFRAGEN = 50, MERKEN_MS = 15 * 60000;
const liste = (l) => new Set((Array.isArray(l) ? l : []).filter(k => typeof k === 'string' && profilKey(k) === k));

/** load() → gespeichertes Objekt oder null, write(obj) speichert alles (gebündelt). kennt(name) = gibt es das Konto? */
export function createFreunde({ load = () => null, write = () => {}, kennt = () => true, delay = 1500, uhr = Date.now } = {}) {
  let alt = null; try { alt = load(); } catch (e) { console.log('Freunde-Datei ist nicht lesbar: ' + e.message); }
  const namen = new Map(), freunde = new Map(), anfragen = new Map(), lobbys = new Map(); // anfragen: Empfänger → Absender
  for (const [k, n] of Object.entries(alt?.namen || {})) if (profilKey(n) === k) namen.set(k, String(n));
  for (const [ziel, quelle] of [[freunde, alt?.freunde], [anfragen, alt?.anfragen]]) for (const [k, l] of Object.entries(quelle || {})) if (profilKey(k) === k) ziel.set(k, liste(l));
  for (const [code, l] of Object.entries(alt?.lobbys || {})) if (l?.bis > uhr()) lobbys.set(code, l);
  let timer = null;
  const alsListen = (m) => Object.fromEntries([...m].filter(([, s]) => s.size).map(([k, s]) => [k, [...s]]));
  const schreiben = () => { timer = null; try { write({ namen: Object.fromEntries(namen), freunde: alsListen(freunde), anfragen: alsListen(anfragen), lobbys: Object.fromEntries(lobbys) }); } catch (e) { console.log('Freunde nicht gespeichert: ' + e.message); } };
  const spaeter = () => { if (!timer) timer = setTimeout(schreiben, delay); };
  const von = (m, k) => { let s = m.get(k); if (!s) m.set(k, s = new Set()); return s; };
  const zeige = (k) => namen.get(k) || k;
  function verbinden(a, b) {
    if (von(freunde, a).size >= MAX_FREUNDE || von(freunde, b).size >= MAX_FREUNDE) return { ok: false, text: 'Eine der beiden Freundeslisten ist voll' };
    von(freunde, a).add(b); von(freunde, b).add(a); von(anfragen, a).delete(b); von(anfragen, b).delete(a); spaeter();
    return { ok: true, art: 'freund', wer: b, text: `${zeige(b)} ist jetzt dein Freund` };
  }
  return {
    zeige, sind: (a, b) => !!freunde.get(a)?.has(b), wartet: (ziel, absender) => !!anfragen.get(ziel)?.has(absender),
    freunde: (k) => [...freunde.get(k) || []], anfragen: (k) => [...anfragen.get(k) || []],
    gesendet: (k) => [...anfragen].filter(([, s]) => s.has(k)).map(([z]) => z),
    /** Schreibweise des Namens merken (Anzeige in fremden Listen) */
    merkeName(k, name) { if (namen.get(k) !== name) { namen.set(k, name); spaeter(); } },
    /** Anfrage stellen. Liegt schon eine in der Gegenrichtung vor, sind beide sofort befreundet. */
    anfragenAn(k, name) {
      const z = profilKey(name); if (!z || !kennt(z)) return { ok: false, text: `Es gibt hier kein Konto „${String(name ?? '').slice(0, 16)}“` };
      if (z === k) return { ok: false, text: 'Das bist du selbst' };
      if (von(freunde, k).has(z)) return { ok: false, text: `${zeige(z)} ist schon dein Freund` };
      if (von(anfragen, k).has(z)) return verbinden(k, z);
      if (von(anfragen, z).size >= MAX_ANFRAGEN) return { ok: false, text: `${zeige(z)} hat zu viele offene Anfragen` };
      von(anfragen, z).add(k); spaeter(); return { ok: true, art: 'anfrage', wer: z, text: `Anfrage an ${zeige(z)} geschickt` };
    },
    annehmen(k, name) { const z = profilKey(name); return z && von(anfragen, k).has(z) ? verbinden(k, z) : { ok: false, text: 'Diese Anfrage gibt es nicht mehr' }; },
    /** Anfrage ablehnen, eigene Anfrage zurückziehen oder Freundschaft beenden */
    entfernen(k, name) { const z = profilKey(name); if (!z) return; for (const m of [anfragen, freunde]) { m.get(k)?.delete(z); m.get(z)?.delete(k); } spaeter(); },
    /** Lobbys überstehen so einen Neustart des Servers (Update) und das Neuladen der Seite. */
    merkeLobby(code, l) { for (const [c, x] of lobbys) if (x.bis <= uhr()) lobbys.delete(c); lobbys.set(code, { ...l, bis: uhr() + MERKEN_MS }); spaeter(); },
    gemerkt(code) { const l = lobbys.get(code); return l && l.bis > uhr() ? l : null; },
    flush() { clearTimeout(timer); schreiben(); },
  };
}
