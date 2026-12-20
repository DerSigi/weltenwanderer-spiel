// Test der Spiel-Updates ohne Electron: node desktop/test-updater.mjs
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
const { aktualisiere, lokaleStaende, versionMind, sha256 } = createRequire(import.meta.url)('./updater.cjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-upd-'));
const mit = path.join(tmp, 'mit'), speicher = path.join(tmp, 'speicher'), fern = path.join(tmp, 'fern');
const stand = (dir, nummer, version, minApp = '1.0.0', inhalt = version) => {
  fs.mkdirSync(dir, { recursive: true });
  const dateien = {};
  for (const n of ['Weltenwanderer.html', 'weltenwanderer-server.cjs']) { const b = Buffer.from(n + inhalt); fs.writeFileSync(path.join(dir, n), b); dateien[n] = { sha256: sha256(b), groesse: b.length }; }
  fs.writeFileSync(path.join(dir, 'spiel-manifest.json'), JSON.stringify({ nummer, version, minApp, dateien }));
};
let ok = 0; const pruefe = (b, t) => { if (!b) { console.error('FEHLER: ' + t); process.exit(1); } ok++; console.log('✓ ' + t); };
const srv = http.createServer((q, r) => { const f = path.join(fern, q.url.split('?')[0]); if (fs.existsSync(f)) { r.writeHead(200); fs.createReadStream(f).pipe(r); } else { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, r));
const url = `http://127.0.0.1:${srv.address().port}`;
const opt = { updateUrl: url, mitgeliefert: mit, speicher, appVersion: '1.0.0' };

pruefe(versionMind('1.2.10', '1.2.9') && !versionMind('1.0.0', '1.1.0') && versionMind('1.0.0', undefined), 'Versionsvergleich');
stand(mit, 100, 'v100');
let r = await aktualisiere({ ...opt, updateUrl: 'http://127.0.0.1:1' });
pruefe(r.status === 'offline' && r.stand.version === 'v100', 'offline → mitgelieferter Stand');
stand(fern, 200, 'v200');
r = await aktualisiere(opt);
pruefe(r.status === 'neu' && r.stand.version === 'v200' && fs.readFileSync(path.join(r.stand.dir, 'Weltenwanderer.html'), 'utf8') === 'Weltenwanderer.htmlv200', 'neuer Stand geladen');
r = await aktualisiere(opt);
pruefe(r.status === 'aktuell' && r.stand.version === 'v200', 'zweiter Start: aktuell, kein Download');
stand(fern, 300, 'v300'); fs.writeFileSync(path.join(fern, 'Weltenwanderer.html'), 'manipuliert');
r = await aktualisiere(opt);
pruefe(r.status === 'fehler' && r.stand.version === 'v200' && !fs.existsSync(path.join(speicher, 'v300')), 'falsche Prüfsumme wird verworfen');
stand(fern, 400, 'v400', '2.0.0');
r = await aktualisiere(opt);
pruefe(r.status === 'appZuAlt' && r.stand.version === 'v200', 'Spiel braucht neuere App → alter Stand bleibt');
stand(mit, 500, 'v500');
r = await aktualisiere({ ...opt, updateUrl: 'http://127.0.0.1:1' });
pruefe(r.stand.version === 'v500' && r.stand.quelle === 'mitgeliefert', 'neue App mit neuerem mitgeliefertem Stand gewinnt');
for (const [n, v] of [[600, 'v600'], [700, 'v700'], [800, 'v800']]) { stand(fern, n, v); await aktualisiere(opt); }
pruefe(fs.readdirSync(speicher).sort().join() === 'v700,v800', 'alte Downloads aufgeräumt (behält 2)');
pruefe(lokaleStaende(opt)[0].version === 'v800', 'bester lokaler Stand');
srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
console.log(`OK · ${ok} Prüfungen Spiel-Update`);
