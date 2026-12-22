// Alle Tests ohne Browser, parallel. Läuft in der Auslieferung (desktop.yml) und im Merge Train (merge-train.yml).
// Start: node build.mjs && node tools/test-alle.mjs        (--liste zeigt nur, was laufen würde)
// Neue Tests tools/test-*.mjs sind von selbst dabei. Ausgenommen: alles mit Playwright und die Liste OHNE.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const OHNE = {
  'test-spielnetz.mjs': 'wird vom Go-Test in Spielrunde/ gestartet',
  'test-lan-zwei.mjs': 'wartet minutenlang auf die Zone',
  'test-treppen.mjs': 'dauert zu lange, bei Arbeit an Treppen von Hand',
  'test-viele-bots.mjs': 'Lasttest, von Hand', 'test-viele-bots-orte.mjs': 'Lasttest, von Hand',
};
const ZUERST = ['tools/test-lobbys.mjs']; // längster Test, sonst wartet am Ende alles auf ihn
const wurzel = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), GRENZE = 10 * 60e3;
const tests = [
  ...fs.readdirSync(path.join(wurzel, 'tools')).filter(f => /^test-.*\.mjs$/.test(f) && f !== 'test-alle.mjs' && !OHNE[f] && !/['"]playwright['"]/.test(fs.readFileSync(path.join(wurzel, 'tools', f), 'utf8'))).map(f => 'tools/' + f),
  'src/world/extra-maps/test.mjs', 'desktop/test-updater.mjs',
].sort((a, b) => ZUERST.includes(b) - ZUERST.includes(a));
if (process.argv.includes('--liste')) { console.log(tests.join('\n')); process.exit(0); }
if (!fs.existsSync(path.join(wurzel, 'dist/weltenwanderer-server.cjs'))) { console.error('Erst bauen: node build.mjs'); process.exit(1); }

const lauf = (t) => new Promise(ok => {
  const t0 = Date.now(), p = spawn(process.execPath, [t], { cwd: wurzel, stdio: ['ignore', 'pipe', 'pipe'] }); let text = '';
  const uhr = setTimeout(() => { text += '\nAbgebrochen: länger als 10 Minuten'; p.kill('SIGKILL'); }, GRENZE);
  for (const s of [p.stdout, p.stderr]) s.on('data', d => { text += d; });
  p.on('close', code => { clearTimeout(uhr); ok({ t, gut: code === 0, text: text.trim(), s: ((Date.now() - t0) / 1000).toFixed(0) }); });
});
const offen = [...tests], rot = [];
await Promise.all(Array.from({ length: Math.max(2, os.availableParallelism()) }, async () => {
  while (offen.length) { const e = await lauf(offen.shift()); if (!e.gut) rot.push(e); console.log(`${e.gut ? 'ok    ' : 'FEHLER'} ${e.t} (${e.s} s)`); }
}));
for (const e of rot) console.log(`\n===== ${e.t}\n${e.text.split('\n').slice(-25).join('\n')}`);
console.log(rot.length ? `\n${rot.length} von ${tests.length} Tests fehlgeschlagen: ${rot.map(e => e.t).join(', ')}` : `\nAlle ${tests.length} Tests bestanden`);
process.exit(rot.length ? 1 : 0);
