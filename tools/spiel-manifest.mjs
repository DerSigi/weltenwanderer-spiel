// Schreibt spiel-manifest.json für die Desktop-App-Updates.
// Aufruf: node tools/spiel-manifest.mjs <ordner>   (Ordner enthält Weltenwanderer.html + weltenwanderer-server.cjs)
// MIN_APP erhöhen, wenn das Spiel Funktionen einer neueren App-Hülle (desktop/) braucht.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execSync } from 'node:child_process';
const MIN_APP = '1.0.0';
const dir = process.argv[2] || 'dist';
const git = (c, f) => { try { return execSync('git ' + c, { encoding: 'utf8' }).trim(); } catch { return f; } };
const nummer = +git('log -1 --format=%ct', String(Math.floor(Date.now() / 1000)));
const commit = git('rev-parse --short HEAD', 'lokal');
const d = new Date(nummer * 1000).toISOString().slice(0, 10).replace(/-/g, '.');
const dateien = {};
for (const name of ['Weltenwanderer.html', 'weltenwanderer-server.cjs']) {
  const buf = fs.readFileSync(path.join(dir, name));
  dateien[name] = { sha256: crypto.createHash('sha256').update(buf).digest('hex'), groesse: buf.length };
}
const m = { nummer, version: `${d}-${commit}`, commit, minApp: MIN_APP, gebaut: new Date().toISOString(), dateien };
fs.writeFileSync(path.join(dir, 'spiel-manifest.json'), JSON.stringify(m, null, 2));
console.log('spiel-manifest.json', m.version);
