// Prüft die Liste für den Reiter „Neuigkeiten“ an einem kleinen Git-Repo: node tools/test-neues.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { ARTEN, angaben, artikel, kennung, neues, neuesBilder, protokoll } from './neues.mjs';
const o = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-neues-')); let uhr = 1700000000, nr = 0;
const git = (...a) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd: o, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_COMMITTER_DATE: `${++uhr} +0000`, GIT_AUTHOR_DATE: `${uhr} +0000` } });
const schreib = (name, text) => { fs.mkdirSync(path.dirname(path.join(o, name)), { recursive: true }); fs.writeFileSync(path.join(o, name), text); };
const zeilen = [], v = (n) => ({ version: n, datum: '2026-12-22', punkte: [['Punkt ' + n, 'Satz.']] });
/** Ein gemergter Pull Request: geänderte Dateien, Titel und neue Protokollzeilen */
function pr(titel, dateien, ...neu) {
  git('checkout', '-q', '-b', 'pr' + ++nr); for (const [n, t] of Object.entries(dateien)) schreib(n, t);
  zeilen.unshift(...neu.map(z => '- 2026-12-22 · Claude · ' + z)); schreib('HANDOFF.md', zeilen.join('\n') + '\n'); git('add', '.'); git('commit', '-q', '--allow-empty', '-m', 'Arbeit');
  git('checkout', '-q', 'main'); git('merge', '-q', '--no-ff', '-m', `Merge pull request #${nr} from claude/x\n\n${titel}\n\nCloses #1`, 'pr' + nr);
}
const titel = () => neues(o).map(u => (u.version ? u.version + ': ' : '') + u.punkte.map(p => p[0]).join(' + '));
try {
  git('init', '-q', '-b', 'main'); schreib('neuigkeiten.json', JSON.stringify([v('1.0')])); git('add', '.'); git('commit', '-q', '-m', 'Anfang');
  pr('Alt', { 'src/a.js': '1' }, '**Alt**: war vor Version 1.1.');
  pr('Version 1.1', { 'neuigkeiten.json': JSON.stringify([v('1.1'), v('1.0')]), 'src/a.js': '2' }, '**Version 1.1**: neu.');
  assert.deepEqual(titel(), ['1.1: Punkt 1.1', '1.0: Punkt 1.0'], 'eine Version fasst alles davor zusammen'); assert(neues(o)[0].zeit > 0);
  pr('Titel A', { 'src/a.js': '3' }, '**Leiser Motor** (auf Kais Wunsch, #5): der Motor brummt leiser (siehe #4). Kommt aus `motor.js`. Schaden unverändert. **Neu:** `src/x.js`. **Offen:** nichts.');
  assert.deepEqual(neues(o)[0].punkte, [['Leiser Motor', 'Der Motor brummt leiser.', { art: 'Verbesserung', von: 'DerSigi' }]], 'nur, was Spieler verstehen');
  pr('Nur Werkzeug', { 'tools/b.mjs': '1' }, '**Werkzeug**: schneller.'); pr('Nur Doku', { 'desktop/LIES.md': '1' });
  assert.equal(titel()[0], 'Leiser Motor', 'Updates ohne Spielcode fehlen');
  pr('Ohne Protokollzeile', { 'src/a.js': '4' }); assert.equal(titel()[0], 'Ohne Protokollzeile', 'dann zählt der Titel des Pull Requests');
  pr('Zwei', { 'texturen/a.webp': '1' }, '**Eins**: a.', '**Umbau** (#7): Kein Spielcode.', '**Zwei**: b.'); assert.deepEqual(titel(), ['Eins + Zwei', 'Ohne Protokollzeile', 'Leiser Motor', '1.1: Punkt 1.1', '1.0: Punkt 1.0']);
  pr('Patch', { 'src/a.js': '5' }, '**Sprung** (auf Kais Wunsch, #9): **Patch Notes:** Du springst jetzt höher (1,2 m). **Technik:** Wert in `bewegung.js`.'); assert.deepEqual(neues(o)[0].punkte, [['Sprung', 'Du springst jetzt höher (1,2 m).', { art: 'Verbesserung', von: 'DerSigi' }]], 'Patch Notes gehen vor');
  schreib('HANDOFF.md', fs.readFileSync(path.join(o, 'HANDOFF.md'), 'utf8').replace('**Eins**: a.', '**Eins**: a.\n- 2026-12-22 · Claude · **Eins**: **Patch Notes:** Besser erklärt.')); assert.equal(neues(o)[1].punkte[0][1], 'Besser erklärt.', 'nachträglich verbessert, auch bei doppelter Zeile'); git('checkout', '-q', 'HANDOFF.md');
  // Ausführlicher Text einer Version, einzelne Updates davor bleiben mit „davor“ stehen
  const a = artikel('# Reise\n\nHallo <du> & **ihr**\n\n## Eins\n\n### Punkt [Balance]\n\n![Bild](sprung)\n\n- a\n- **b**: c\n\n| A | B |\n|---|---|\n| 1 | |\n\n> Darum.\n\n## Zwei\n\nEnde');
  assert.deepEqual([a.titel, a.kapitel, a.bilder], ['Reise', ['Eins', 'Zwei'], ['sprung']]);
  assert.equal(a.html, '<p>Hallo &lt;du&gt; &amp; <b>ihr</b></p><section data-kapitel="0"><h3>Eins</h3><h4>Punkt <i class="ne-art" data-art="Balance">Balance</i></h4><img data-bild="sprung" alt="Bild" decoding="async"><ul><li>a</li><li><b>b</b>: c</li></ul><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td></td></tr></table><aside class="ne-wort"><b>Kommentar vom Entwickler</b><p>Darum.</p></aside></section><section data-kapitel="1"><h3>Zwei</h3><p>Ende</p></section>');
  assert.throws(() => artikel('### x [Quatsch]'), /unbekannte Art/);
  const vorher = titel(), ab = String(git('rev-parse', 'HEAD')).trim(); git('checkout', '-q', '-b', 'gross');
  pr('Teil von 2.0', { 'src/b.js': '1' }, '**Teil**: x.'); schreib('neuigkeiten/2.0.md', '# Gross\n\n## Eins\n\nText');
  pr('Version 2.0', { 'neuigkeiten.json': JSON.stringify([{ ...v('2.0'), davor: ab, von: 'Krewan', bild: 'sprung' }, v('1.1'), v('1.0')]) });
  assert.deepEqual(titel(), ['2.0: Punkt 2.0', ...vorher], 'mit davor bleiben die einzelnen Updates, die Teile der Version selbst nicht'); assert.equal(neues(o)[0].artikel.titel, 'Gross'); assert.equal(neues(o)[0].punkte[0][2].von, 'Krewan');
  git('checkout', '-q', 'main'); git('reset', '-q', '--hard', ab); assert.deepEqual(titel(), vorher);
  // Bilder: nach dem Titel benannt, weitere mit Nummer, Ausnahmen in bilder.json
  assert.equal(kennung('Käpt’n Größe: „Neu“ – 2 Türen'), 'kaeptn-groesse-neu-2-tueren');
  for (const n of ['sprung', 'sprung-2', 'fremd']) schreib(`texturen/neues/${n}.webp`, n); schreib('texturen/neues/bilder.json', '{"Zwei":["karten/luxor","sprung"]}');
  assert.deepEqual(neues(o)[0].punkte[0][2].bilder, ['sprung', 'sprung-2']); assert.deepEqual(neues(o)[1].punkte.map(p => p[2].bilder), [undefined, ['karten/luxor', 'sprung']]);
  assert.deepEqual(Object.keys(neuesBilder(neues(o), o)), ['sprung', 'sprung-2'], 'nur gebrauchte Bilder, Kartenbilder hat das Spiel schon'); fs.rmSync(path.join(o, 'texturen/neues'), { recursive: true });
  git('checkout', '-q', '-b', 'arbeit', 'main~1'); git('merge', '-q', '--no-ff', '-m', 'main übernommen', 'main'); assert.equal(titel()[0], 'Sprung', 'gilt auch auf einem Arbeitsbranch');
  fs.rmSync(path.join(o, '.git'), { recursive: true }); assert.deepEqual(titel(), ['1.1: Punkt 1.1', '1.0: Punkt 1.0'], 'ohne Git bleiben die Versionen');
  // Art und Ersteller: keine Unterschrift mehr im Text
  const zeile = (wunsch, rest) => `- 2026-12-22 · Claude · **A** (${wunsch}, #1): **Patch Notes:** ${rest} **Technik:** x.`;
  assert.equal(protokoll(zeile('auf Torbens Wunsch', 'Neu. – Krewan')).get('A'), 'Neu.'); assert.equal(protokoll(zeile('auf Torbens Wunsch', 'Neu. **Art:** Balance.')).get('A'), 'Neu.');
  assert.deepEqual(angaben(zeile('auf Torbens Wunsch', 'Neu. **Art:** Balance.'))('A'), { art: 'Balance', von: 'Krewan' }); assert.deepEqual(angaben(zeile('auf Kais Wunsch', 'Für Torbens Wunsch.'))('A'), { art: 'Verbesserung', von: 'DerSigi' });
  assert.deepEqual(angaben('')('Neue Karte X'), { art: 'Neu', von: 'DerSigi' }); assert.deepEqual(angaben('')('Zufällige Karte'), { art: 'Neu', von: 'Krewan' });
  for (const [t, [art, von]] of Object.entries(JSON.parse(fs.readFileSync(new URL('./neues-alt.json', import.meta.url), 'utf8')))) assert(ARTEN.includes(art) && [undefined, 'Krewan', 'DerSigi'].includes(von), t);
  assert.equal(protokoll('- 2026-12-22 · ChatGPT · **Menü** (auf Kais Wunsch, #1). Alle sehen die Karte. Offen bleibt ein Test.').get('Menü'), 'Alle sehen die Karte.', 'Punkt statt Doppelpunkt');
  assert(protokoll(fs.readFileSync(new URL('../HANDOFF.md', import.meta.url), 'utf8')).size > 20, 'Format der Protokollzeilen in HANDOFF.md');
  for (const n of fs.readdirSync(new URL('../neuigkeiten/', import.meta.url))) for (const b of artikel(fs.readFileSync(new URL('../neuigkeiten/' + n, import.meta.url), 'utf8')).bilder) assert(fs.existsSync(new URL(b.startsWith('karten/') ? `../texturen/${b}.webp` : `../texturen/neues/${b}.webp`, import.meta.url)), `${n}: Bild ${b} fehlt`);
  // Die echten Bilder: jeder Name in bilder.json gibt es, keines ist zu groß
  const bo = new URL('../texturen/neues/', import.meta.url), wurzel = new URL('../texturen/', import.meta.url);
  for (const [t, l] of Object.entries(JSON.parse(fs.readFileSync(new URL('bilder.json', bo), 'utf8')))) for (const n of l) assert(fs.existsSync(new URL((n.startsWith('karten/') ? n : 'neues/' + n) + '.webp', wurzel)), `Bild ${n} zu „${t}“ fehlt`);
  for (const n of fs.readdirSync(bo)) assert(fs.statSync(new URL(n, bo)).size < 120e3, `texturen/neues/${n} ist zu groß, mit „node tools/neues.mjs bild“ einbauen`);
  console.log('Neuigkeiten: Updates, Bilder, Protokollzeilen und Versionen stimmen');
} finally { fs.rmSync(o, { recursive: true, force: true }); }
