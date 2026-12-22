// Spiel-Updates für die Desktop-App (ohne Electron testbar: node test-updater.mjs).
//
// Die App selbst ist nur eine Hülle. Das eigentliche Spiel besteht aus zwei Dateien
// (Weltenwanderer.html + weltenwanderer-server.cjs) und einer spiel-manifest.json:
//   { "nummer": <Commit-Zeit in Sekunden>, "version": "2.0-abc1234", "name": "2.0", "neues": [["Titel", "Text"]], "commit": "...",
//     "minApp": "1.0.0", "dateien": { "Weltenwanderer.html": { "sha256": "...", "groesse": 123 }, ... } }
// Mitgeliefert liegt ein Stand in <resources>/spiel. Neuere Stände werden aus updateUrl
// geladen, per SHA-256 geprüft und unter <userData>/spiel/<version>/ abgelegt.
// Es gewinnt immer der Stand mit der höchsten "nummer", den diese App-Version ausführen kann.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const MANIFEST = 'spiel-manifest.json';
const PFLICHT = ['Weltenwanderer.html', 'weltenwanderer-server.cjs'];

function liesManifest(dir) {
  try {
    const m = JSON.parse(fs.readFileSync(path.join(dir, MANIFEST), 'utf8'));
    if (!PFLICHT.every(f => fs.existsSync(path.join(dir, f)))) return null;
    return { ...m, dir };
  } catch { return null; }
}

// "1.2.10" >= "1.2.9"
function versionMind(app, min) {
  const a = String(app).split('.').map(Number), b = String(min || '0').split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); }
  return true;
}

// Alle lokal vorhandenen Stände, der beste zuerst.
function lokaleStaende({ mitgeliefert, speicher, appVersion }) {
  const liste = [];
  const m = liesManifest(mitgeliefert); if (m) liste.push({ ...m, quelle: 'mitgeliefert' });
  try {
    for (const d of fs.readdirSync(speicher)) {
      const s = liesManifest(path.join(speicher, d)); if (s) liste.push({ ...s, quelle: 'update' });
    }
  } catch {}
  return liste.filter(s => versionMind(appVersion, s.minApp)).sort((a, b) => (b.nummer || 0) - (a.nummer || 0));
}

async function holeJson(url, ms) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'Cache-Control': 'no-cache' } });
  if (!r.ok) throw new Error(`HTTP ${r.status} bei ${url}`);
  return r.json();
}
async function holeDatei(url, ms) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`HTTP ${r.status} bei ${url}`);
  return Buffer.from(await r.arrayBuffer());
}
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

// Prüft auf einen neueren Stand und lädt ihn herunter.
// Ergebnis: { status: 'aktuell'|'neu'|'offline'|'appZuAlt'|'fehler', stand, meldung }
async function aktualisiere({ updateUrl, mitgeliefert, speicher, appVersion, zeitlimitMs = 8000, log = () => {} }) {
  const lokal = lokaleStaende({ mitgeliefert, speicher, appVersion });
  const bester = lokal[0] || null;
  if (!updateUrl) return { status: 'offline', stand: bester, meldung: 'Keine Update-Adresse eingestellt' };
  let fern;
  try { fern = await holeJson(`${updateUrl}/${MANIFEST}?t=${Date.now()}`, zeitlimitMs); }
  catch (e) { log('Update-Prüfung nicht möglich: ' + e.message); return { status: 'offline', stand: bester, meldung: e.message }; }
  if (!fern || !fern.dateien || !fern.version) return { status: 'fehler', stand: bester, meldung: 'Manifest unvollständig' };
  if (bester && (fern.nummer || 0) <= (bester.nummer || 0)) return { status: 'aktuell', stand: bester };
  if (!versionMind(appVersion, fern.minApp)) return { status: 'appZuAlt', stand: bester, meldung: `Spiel ${fern.version} braucht App ${fern.minApp}` };

  const ziel = path.join(speicher, String(fern.version).replace(/[^\w.-]/g, '_'));
  const tmp = ziel + '.lädt';
  try {
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    for (const [name, info] of Object.entries(fern.dateien)) {
      if (!/^[\w.-]+$/.test(name)) throw new Error('Ungültiger Dateiname ' + name);
      log(`Lade ${name} (${Math.round((info.groesse || 0) / 1024)} KB) …`);
      const buf = await holeDatei(`${updateUrl}/${name}?v=${encodeURIComponent(fern.version)}`, Math.max(zeitlimitMs, 60000));
      if (sha256(buf) !== info.sha256) throw new Error(`Prüfsumme von ${name} stimmt nicht`);
      fs.writeFileSync(path.join(tmp, name), buf);
    }
    fs.writeFileSync(path.join(tmp, MANIFEST), JSON.stringify(fern, null, 2));
    fs.rmSync(ziel, { recursive: true, force: true });
    fs.renameSync(tmp, ziel);
  } catch (e) {
    fs.rmSync(tmp, { recursive: true, force: true });
    log('Update fehlgeschlagen: ' + e.message);
    return { status: 'fehler', stand: bester, meldung: e.message };
  }
  aufraeumen(speicher, ziel);
  return { status: 'neu', stand: liesManifest(ziel) && { ...liesManifest(ziel), quelle: 'update' } };
}

// Behält den neuen und den vorherigen Stand, löscht ältere Downloads.
function aufraeumen(speicher, behalten) {
  try {
    const dirs = fs.readdirSync(speicher).map(d => path.join(speicher, d))
      .map(d => ({ d, m: liesManifest(d) })).sort((a, b) => ((b.m && b.m.nummer) || 0) - ((a.m && a.m.nummer) || 0));
    dirs.forEach((x, i) => { if (x.d !== behalten && (i >= 2 || !x.m)) fs.rmSync(x.d, { recursive: true, force: true }); });
  } catch {}
}

module.exports = { aktualisiere, lokaleStaende, versionMind, sha256, MANIFEST };
