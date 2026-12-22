// Was ist neu? Sammelt beim Bauen je Update die Änderungen für den Lobby-Reiter „Neuigkeiten“ (src/ui/neuigkeiten.js). Niemand pflegt die Liste von Hand:
// - Ein Update ist ein gemergter Pull Request, der etwas am Spiel ändert (SPIEL). Zeitpunkt = Merge.
// - Seine Punkte sind die Zeilen, die er im Protokoll von HANDOFF.md ergänzt: fetter Titel und der Text hinter **Patch Notes:**, ohne den die ersten Sätze.
//   Fehlt die Zeile, steht der Titel des Pull Requests da. Es gilt der heutige Wortlaut, Patch Notes lassen sich also nachträglich verbessern.
// - Bringt er eine neue Version in neuigkeiten.json mit, fasst die alles davor zusammen, und die Zählung der Updates beginnt neu.
// Ohne Git (ZIP) oder ohne die ältere Historie bleiben die Versionen aus neuigkeiten.json.
// Ansehen: node tools/neues.mjs
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ORDNER = fileURLToPath(new URL('..', import.meta.url)), SPIEL = /^(src|texturen|klaenge|desktop|Spielrunde)\/(?!.*\.md$)|^index\.template\.html$/;

/** Protokollzeilen als Map Titel -> Text für Spieler (ohne Dateinamen, Issue-Nummern und Technik) */
export function protokoll(md) {
  const aus = new Map();
  for (const z of md.split('\n')) {
    const m = /^- \d{4}-\d\d-\d\d · [^·]+ · \*\*(.+?)\*\*(.*)$/.exec(z); if (!m) continue; const notiz = /\*\*Patch Notes:\*\*\s*([^*]+)/.exec(m[2])?.[1].trim();
    if (aus.has(m[1]) && !notiz) continue; // beim Zusammenführen doppelt gewordene Zeile
    const text = notiz || kurz(m[2]), krewan = /^\s*\([^)]*Torbens Wunsch/.test(m[2]) && text && !/– Krewan$/.test(text); // Torbens Seite unterschreibt ihre Patch Notes
    aus.set(m[1], /Kein Spielcode/i.test(m[2]) ? null : text + (krewan ? ' – Krewan' : ''));
  }
  return aus;
}
function kurz(text) {
  const t = text.replace(/\*\*(Neu|Geändert|Offen)\b.*|\b(Dateien|Geändert|Neu|Offen):.*/s, '').replace(/^\s*(\([^)]*\))?[^:(]{0,40}(\([^)]*\))?\s*:\s*/, '').replace(/\s*\([^()]*[#`][^()]*\)/g, '').replace(/\*\*/g, '').replace(/^[\s.:,]+/, '').trim();
  let aus = '';
  for (const s of t.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ„])/)) { if (/`|\.m?js\b|\bClaude\b|unverändert\.$|^Offen\b/.test(s)) continue; if (aus && aus.length + s.length > 260) break; aus += (aus ? ' ' : '') + s; }
  return aus;
}
const punkt = ([titel, text]) => [titel, text && text[0].toUpperCase() + text.slice(1)];
/** Neueste zuerst: [{ zeit? (Sekunden), datum?, version?, punkte: [[Titel, Text]] }]. Erst jedes Update seit der letzten Version, dann die Versionen. */
export function neues(ordner = ORDNER) {
  const git = (...a) => execFileSync('git', a, { cwd: ordner, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  const datei = (stand, name) => { try { return git('show', `${stand}:${name}`); } catch { return ''; } }, version = (stand) => JSON.parse(datei(stand, 'neuigkeiten.json') || '[]')[0]?.version;
  const versionen = JSON.parse(fs.readFileSync(path.join(ordner, 'neuigkeiten.json'), 'utf8')).map(v => ({ ...v })), updates = [], heute = protokoll(fs.existsSync(path.join(ordner, 'HANDOFF.md')) ? fs.readFileSync(path.join(ordner, 'HANDOFF.md'), 'utf8') : '');
  try {
    for (const z of git('log', '--merges', '--grep=^Merge pull request #', '--format=%H%x1f%P%x1f%ct%x1f%b%x1e').split('\x1e')) {
      const [h, eltern, zeit, text] = z.trim().split('\x1f'); if (!h || version(h) !== versionen[0].version) break;
      const vor = eltern.split(' ')[0], namen = git('diff', '--name-only', vor, h).split('\n'); // wirft, wenn die ältere Historie fehlt
      if (version(vor) !== versionen[0].version) { versionen[0].zeit = +zeit; break; }
      if (!namen.some(n => SPIEL.test(n))) continue;
      const bekannt = protokoll(datei(vor, 'HANDOFF.md')), titel = text.split('\n')[0].trim();
      const punkte = [...protokoll(datei(h, 'HANDOFF.md'))].filter(([t]) => !bekannt.has(t)).map(([t, s]) => [t, heute.has(t) ? heute.get(t) : s]).filter(([, s]) => s !== null);
      updates.push({ zeit: +zeit, punkte: (punkte.length ? punkte : [[titel, heute.get(titel) || '']]).map(punkt) });
    }
  } catch { /* kein Git oder nur ein Teil der Historie */ }
  return [...updates, ...versionen];
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const u of neues()) console.log(`\n${u.zeit ? new Date(u.zeit * 1000).toLocaleString('de-DE') : u.datum}${u.version ? ' · Version ' + u.version : ''}\n` + u.punkte.map(([t, s]) => `  ${t}${s ? ': ' + s : ''}`).join('\n'));
