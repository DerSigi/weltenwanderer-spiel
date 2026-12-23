// Werkstatt von der Kommandozeile (WERKSTATT.md):
//   node tools/werkstatt.mjs pruefen datei.json …
//   WW_WERKSTATT_SCHLUESSEL=… node tools/werkstatt.mjs hochladen http://server:8080 datei.json …
import fs from 'node:fs';
import { pruefe } from '../src/net/werkstattPruefen.js';

const [befehl, ...rest] = process.argv.slice(2);
const server = befehl === 'hochladen' ? rest.shift() : null;
if (!['pruefen', 'hochladen'].includes(befehl) || !rest.length) { console.log('node tools/werkstatt.mjs pruefen <dateien> | hochladen <server> <dateien>'); process.exit(2); }
for (const datei of rest) {
  const r = pruefe(fs.readFileSync(datei, 'utf8'));
  if (!r.ok) { console.error(`✗ ${datei}: ${r.fehler}`); process.exitCode = 1; continue; }
  if (!server) { console.log(`✓ ${datei}: ${r.def.art} „${r.def.name}“`); continue; }
  const a = await fetch(new URL('/werkstatt/stueck', server), { method: 'POST', headers: { 'X-Schluessel': process.env.WW_WERKSTATT_SCHLUESSEL || '' }, body: JSON.stringify(r.def) });
  const j = await a.json().catch(() => ({}));
  if (a.ok) console.log(`✓ ${datei} hochgeladen${j.ersetzt ? ' (ersetzt)' : ''}`); else { console.error(`✗ ${datei}: ${j.fehler || a.status}`); process.exitCode = 1; }
}
