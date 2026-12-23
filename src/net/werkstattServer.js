// Werkstatt auf dem Server: nimmt Kosmetik-Dateien an (mit Schlüssel), prüft sie, legt sie neben die Konten und liefert die Liste aus.
//   GET  /werkstatt.json              alle Stücke
//   POST /werkstatt/stueck            Datei als Inhalt, Kopfzeile X-Schluessel
//   DELETE /werkstatt/stueck/<art>/<id>
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { pruefe, ARTEN, MAX_BYTES, MAX_STUECKE } from './werkstattPruefen.js';

export function createWerkstatt({ ordner, schluessel = process.env.WW_WERKSTATT_SCHLUESSEL, log = console.log }) {
  const dir = path.join(ordner, 'werkstatt'), keyDatei = path.join(ordner, 'weltenwanderer-werkstatt-schluessel.txt');
  if (!schluessel) {
    try { schluessel = fs.readFileSync(keyDatei, 'utf8').trim(); } catch {}
    if (!schluessel) { schluessel = crypto.randomBytes(9).toString('base64url'); try { fs.writeFileSync(keyDatei, schluessel + '\n', { mode: 0o600 }); } catch (e) { log('Werkstatt: Schlüssel nicht gespeichert: ' + e.message); } }
  }
  const stuecke = new Map();
  try { for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) { try { const r = pruefe(fs.readFileSync(path.join(dir, f), 'utf8')); if (r.ok) stuecke.set(r.def.art + '-' + r.def.id, r.def); else log(`Werkstatt: ${f} übersprungen (${r.fehler})`); } catch (e) { log(`Werkstatt: ${f}: ${e.message}`); } } } catch {}

  const hash = (s) => crypto.createHash('sha256').update(String(s)).digest();
  let falsch = 0, seit = 0; // Raten bremsen: nach 10 falschen Schlüsseln eine Minute Pause
  function darf(req) {
    if (Date.now() - seit > 60000) { falsch = 0; seit = Date.now(); }
    if (falsch >= 10) return 429;
    if (crypto.timingSafeEqual(hash(req.headers['x-schluessel'] || ''), hash(schluessel))) return 0;
    falsch++; return 403;
  }
  const antwort = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };

  /** → true, wenn die Anfrage zur Werkstatt gehörte. */
  function handle(req, res) {
    const url = req.url.split('?')[0];
    if (url === '/werkstatt.json' && req.method === 'GET') {
      const inhalt = JSON.stringify({ liste: [...stuecke.values()] }), etag = '"' + hash(inhalt).toString('base64url').slice(0, 20) + '"';
      if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag }); res.end(); } else { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache', ETag: etag }); res.end(inhalt); }
      return true;
    }
    if (!url.startsWith('/werkstatt/stueck')) return false;
    const nein = darf(req);
    if (nein) { req.resume(); antwort(res, nein, { fehler: nein === 429 ? 'Zu viele Versuche, warte eine Minute.' : 'Falscher Schlüssel.' }); return true; }
    if (req.method === 'DELETE') {
      const [, art, id] = url.match(/^\/werkstatt\/stueck\/([a-z]+)\/([a-z0-9-]{1,32})$/) || [];
      if (!ARTEN.includes(art) || !stuecke.delete(art + '-' + id)) { antwort(res, 404, { fehler: 'Gibt es nicht.' }); return true; }
      try { fs.rmSync(path.join(dir, `${art}-${id}.json`), { force: true }); } catch (e) { log('Werkstatt: ' + e.message); }
      log(`Werkstatt: ${art} „${id}“ gelöscht`); antwort(res, 200, { ok: true }); return true;
    }
    if (req.method !== 'POST') { antwort(res, 405, { fehler: 'Nur POST oder DELETE.' }); return true; }
    const teile = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n <= MAX_BYTES * 2) teile.push(c); });
    req.on('end', () => {
      if (n > MAX_BYTES * 2) return antwort(res, 413, { fehler: 'Datei zu groß.' });
      const r = pruefe(Buffer.concat(teile).toString('utf8')); if (!r.ok) return antwort(res, 422, { fehler: r.fehler });
      const k = r.def.art + '-' + r.def.id, ersetzt = stuecke.has(k);
      if (!ersetzt && stuecke.size >= MAX_STUECKE) return antwort(res, 409, { fehler: `Schon ${MAX_STUECKE} Stücke, erst eines löschen.` });
      try { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, k + '.json'); fs.writeFileSync(f + '.tmp', JSON.stringify(r.def)); fs.renameSync(f + '.tmp', f); }
      catch (e) { log('Werkstatt: ' + e.message); return antwort(res, 500, { fehler: 'Speichern fehlgeschlagen.' }); }
      stuecke.set(k, r.def); log(`Werkstatt: ${r.def.art} „${r.def.id}“ ${ersetzt ? 'ersetzt' : 'neu'}`); antwort(res, 200, { ok: true, ersetzt });
    });
    return true;
  }
  return { handle, schluessel, anzahl: () => stuecke.size, keyDatei };
}
