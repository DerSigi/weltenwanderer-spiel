// Startet alle Tests aus tools/tests.txt, je Prozessorkern einen gleichzeitig: node tools/test-alle.mjs
// Alle auf einmal nahmen sich gegenseitig die Rechenzeit weg, ein Testserver brauchte dann über 90 s zum Starten.
// Tests mit dem Zusatz „allein“ messen echte Rechenzeit und laufen danach einzeln, sonst bremsen die anderen sie aus.
// Zeigt von jedem Test das Ende der Ausgabe, von fehlgeschlagenen mehr. Exit-Code 1, sobald einer scheitert.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';

const tests = fs.readFileSync(new URL('./tests.txt', import.meta.url), 'utf8')
  .split('\n').map(z => z.trim()).filter(z => z && !z.startsWith('#'));
const allein = tests.filter(z => / allein$/.test(z)).map(z => z.replace(/ allein$/, ''));
const zusammen = tests.filter(z => !/ allein$/.test(z));
if (!tests.length) { console.error('tools/tests.txt enthält keine Tests'); process.exit(1); }

const lauf = datei => new Promise(fertig => {
  let text = '';
  const start = Date.now();
  const kind = spawn(process.execPath, [datei], { env: { ...process.env, WW_PROBE: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  kind.stdout.on('data', d => { text += d; });
  kind.stderr.on('data', d => { text += d; });
  kind.on('close', code => fertig({ datei, ok: code === 0, text, s: ((Date.now() - start) / 1000).toFixed(0) }));
});

const ergebnisse = [], offen = [...zusammen];
const spur = async () => { while (offen.length) ergebnisse.push(await lauf(offen.shift())); };
await Promise.all(Array.from({ length: Math.max(2, os.availableParallelism()) }, spur));
for (const t of allein) ergebnisse.push(await lauf(t));
ergebnisse.sort((a, b) => b.ok - a.ok); // Fehler ans Ende, dort sucht man zuerst
for (const e of ergebnisse) {
  console.log(`\n${e.ok ? 'ok    ' : 'FEHLER'} ${e.datei} (${e.s} s)`);
  console.log(e.text.trimEnd().split('\n').slice(e.ok ? -3 : -40).join('\n'));
}
const rot = ergebnisse.filter(e => !e.ok).map(e => e.datei);
console.log(rot.length ? `\n${rot.length} von ${tests.length} Tests fehlgeschlagen: ${rot.join(', ')}` : `\nAlle ${tests.length} Tests bestanden`);
process.exit(rot.length ? 1 : 0);
