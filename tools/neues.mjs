// Was ist neu? Sammelt beim Bauen je Update die Änderungen für den Lobby-Reiter „Neuigkeiten“ (src/ui/neuigkeiten.js). Niemand pflegt die Liste von Hand:
// - Ein Update ist ein gemergter Pull Request, der etwas am Spiel ändert (SPIEL). Zeitpunkt = Merge.
// - Seine Punkte sind die Zeilen, die er im Protokoll von HANDOFF.md ergänzt: fetter Titel und der Text hinter **Patch Notes:**, ohne den die ersten Sätze.
//   Fehlt die Zeile, steht der Titel des Pull Requests da. Es gilt der heutige Wortlaut, Patch Notes lassen sich also nachträglich verbessern.
// - Bringt er eine neue Version in neuigkeiten.json mit, fasst die alles davor zusammen, und die Zählung der Updates beginnt neu.
// Ohne Git (ZIP) oder ohne die ältere Historie bleiben die Versionen aus neuigkeiten.json.
// Neben dem Datum stehen Art der Änderung (ARTEN, in der Protokollzeile als **Art:**) und Ersteller: Krewan bei „auf Torbens Wunsch“, sonst DerSigi.
// Bilder: texturen/neues/<kennung(Titel)>.webp gehört von selbst zum Punkt mit diesem Titel, weitere heißen …-2.webp, …-3.webp. Ausnahmen und schon vorhandene
// Kartenbilder („karten/<id>“) stehen in texturen/neues/bilder.json. Einbauen: node tools/neues.mjs bild "<Titel>" <Bilddatei> [Nummer]
// Ansehen: node tools/neues.mjs
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ORDNER = fileURLToPath(new URL('..', import.meta.url)), SPIEL = /^(src|texturen|klaenge|desktop|Spielrunde)\/(?!.*\.md$)|^index\.template\.html$/;

/** Protokollzeilen als Map Titel -> Text für Spieler (ohne Dateinamen, Issue-Nummern und Technik) */
export function protokoll(md) {
  const aus = new Map();
  for (const z of md.split('\n')) {
    const m = /^- \d{4}-\d\d-\d\d · [^·]+ · \*\*(.+?)\*\*(.*)$/.exec(z); if (!m) continue; const notiz = /\*\*Patch Notes:\*\*\s*([^*]+)/.exec(m[2])?.[1].trim();
    if (aus.has(m[1]) && !notiz) continue; // beim Zusammenführen doppelt gewordene Zeile
    const text = (notiz || kurz(m[2])).replace(/\s*– Krewan$/, ''); // so unterschrieb Torbens Seite früher, der Ersteller steht jetzt beim Datum
    aus.set(m[1], /Kein Spielcode/i.test(m[2]) ? null : text);
  }
  return aus;
}
export const ARTEN = ['Neu', 'Verbesserung', 'Balance', 'Leistung', 'Fehlerbehebung'];
const ALT = JSON.parse(fs.readFileSync(new URL('./neues-alt.json', import.meta.url), 'utf8')); // Titel -> [Art, Ersteller?] für alles vor dem 26.12.2026
/** Art der Änderung und Ersteller je Titel: aus **Art:** und „auf … Wunsch“ der Protokollzeile, bei älteren aus neues-alt.json */
export function angaben(md) {
  const zeilen = new Map();
  for (const z of md.split('\n')) {
    const m = /^- \d{4}-\d\d-\d\d · [^·]+ · \*\*(.+?)\*\*(.*)$/.exec(z); if (!m) continue;
    const art = ARTEN.find(a => a === /\*\*Art:\*\*\s*([A-Za-zäöüß]+)/.exec(m[2])?.[1]), von = /^\s*\([^)]*Torbens Wunsch/.test(m[2]) ? 'Krewan' : 'DerSigi', da = zeilen.get(m[1]);
    if (!da || (art && !da.art)) zeilen.set(m[1], { art, von });
  }
  return (titel) => { const z = zeilen.get(titel), [art, von] = ALT[titel] || []; return { art: z?.art || art || (/^(\d+ )?neue?[rsnm]?\b/i.test(titel) ? 'Neu' : 'Verbesserung'), von: von || z?.von || 'DerSigi' }; };
}
function kurz(text) {
  const t = text.replace(/\*\*(Neu|Geändert|Offen)\b.*|\b(Dateien|Geändert|Neu|Offen):.*/s, '').replace(/^\s*(\([^)]*\))?[^:(]{0,40}(\([^)]*\))?\s*:\s*/, '').replace(/\s*\([^()]*[#`][^()]*\)/g, '').replace(/\*\*/g, '').replace(/^[\s.:,]+/, '').trim();
  let aus = '';
  for (const s of t.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ„])/)) { if (/`|\.m?js\b|\bClaude\b|unverändert\.$|^Offen\b/.test(s)) continue; if (aus && aus.length + s.length > 260) break; aus += (aus ? ' ' : '') + s; }
  return aus;
}
/** Dateiname zu einem Titel: „Neue Karte: Luxor“ → neue-karte-luxor */
export const kennung = (titel) => titel.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const BILDORDNER = path.join('texturen', 'neues');
/** Hängt an jeden Punkt, was neben dem Text steht: [Titel, Text, { art, von, bilder? }] */
function ergaenzen(liste, ordner, angabe) {
  const o = path.join(ordner, BILDORDNER), da = (n) => fs.existsSync(path.join(o, n + '.webp')), fest = fs.existsSync(path.join(o, 'bilder.json')) ? JSON.parse(fs.readFileSync(path.join(o, 'bilder.json'), 'utf8')) : {};
  for (const u of liste) u.punkte = u.punkte.map(([titel, text]) => {
    const k = kennung(titel), bilder = [...(da(k) ? [k] : []), ...(fest[titel] || [])];
    for (let i = 2; da(`${k}-${i}`); i++) bilder.push(`${k}-${i}`);
    return [titel, text, { ...angabe(titel), ...(bilder.length && { bilder }) }];
  });
  return liste;
}
/** Die gebrauchten Bilder aus texturen/neues/ als data-Adressen, Kartenbilder hat das Spiel schon */
export function neuesBilder(liste, ordner = ORDNER) {
  const namen = new Set(liste.flatMap(u => u.punkte.flatMap(p => p[2].bilder || [])).filter(n => !n.startsWith('karten/')));
  return Object.fromEntries([...namen].map(n => [n, 'data:image/webp;base64,' + fs.readFileSync(path.join(ordner, BILDORDNER, n + '.webp'), 'base64')]));
}
const punkt = ([titel, text]) => [titel, text && text[0].toUpperCase() + text.slice(1)];
/** Neueste zuerst: [{ zeit? (Sekunden), datum?, version?, punkte: [[Titel, Text, { art, von, bilder? }]] }]. Erst jedes Update seit der letzten Version, dann die Versionen. */
export function neues(ordner = ORDNER) {
  const git = (...a) => execFileSync('git', a, { cwd: ordner, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  const datei = (stand, name) => { try { return git('show', `${stand}:${name}`); } catch { return ''; } }, version = (stand) => JSON.parse(datei(stand, 'neuigkeiten.json') || '[]')[0]?.version;
  const versionen = JSON.parse(fs.readFileSync(path.join(ordner, 'neuigkeiten.json'), 'utf8')).map(v => ({ ...v })), updates = [], md = fs.existsSync(path.join(ordner, 'HANDOFF.md')) ? fs.readFileSync(path.join(ordner, 'HANDOFF.md'), 'utf8') : '', heute = protokoll(md);
  try {
    for (const z of git('log', '--merges', '--grep=^Merge pull request #', '--format=%H%x1f%P%x1f%ct%x1f%b%x1e').split('\x1e')) {
      const [h, eltern, zeit, text] = z.trim().split('\x1f'); if (!h || version(h) !== versionen[0].version) break;
      const vor = eltern.split(' ')[0], namen = git('diff', '--name-only', vor, h).split('\n'); // wirft, wenn die ältere Historie fehlt
      if (version(vor) !== versionen[0].version) { versionen[0].zeit = +zeit; break; }
      if (!namen.some(n => SPIEL.test(n))) continue;
      const bekannt = protokoll(datei(vor, 'HANDOFF.md')), titel = text.split('\n')[0].trim();
      const zeilen = [...protokoll(datei(h, 'HANDOFF.md'))].filter(([t]) => !bekannt.has(t)).map(([t, s]) => [t, heute.has(t) ? heute.get(t) : s]), punkte = zeilen.filter(([, s]) => s !== null);
      if (zeilen.length && !punkte.length) continue; // alles „Kein Spielcode“: Spieler merken davon nichts
      updates.push({ zeit: +zeit, punkte: (punkte.length ? punkte : [[titel, heute.get(titel) || '']]).map(punkt) });
    }
  } catch { /* kein Git oder nur ein Teil der Historie */ }
  return ergaenzen([...updates, ...versionen], ordner, angaben(md));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [was, titel, datei, nr] = process.argv.slice(2);
  if (was === 'bild') { // auf 800 × 450 zuschneiden, braucht ffmpeg
    const ziel = path.join(ORDNER, BILDORDNER, kennung(titel) + (nr > 1 ? '-' + nr : '') + '.webp'); fs.mkdirSync(path.dirname(ziel), { recursive: true });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', datei, '-vf', 'scale=800:450:force_original_aspect_ratio=increase:flags=lanczos,crop=800:450', '-frames:v', '1', '-quality', '74', ziel], { stdio: 'inherit' });
    console.log(path.relative(ORDNER, ziel), Math.round(fs.statSync(ziel).size / 1024), 'KB');
  } else for (const u of neues()) console.log(`\n${u.zeit ? new Date(u.zeit * 1000).toLocaleString('de-DE') : u.datum}${u.version ? ' · Version ' + u.version : ''}\n` + u.punkte.map(([t, s, b]) => `  [${b.art}, ${b.von}${b.bilder ? `, ${b.bilder.length} ${b.bilder.length > 1 ? 'Bilder' : 'Bild'}` : ''}] ${t}${s ? ': ' + s : ''}`).join('\n'));
}
