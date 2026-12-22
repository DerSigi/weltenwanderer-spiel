// Merge Train: bringt alle Pull Requests mit dem Label „merge-train“ auf main.
// Läuft in .github/workflows/merge-train.yml. Ablauf für Menschen und KI-Assistenten: AGENTS.md, „Merge Train“.
// Von Hand, ohne etwas zu verändern: node tools/merge-zug.mjs --probe 53 64   (passen diese PRs zusammen auf main und bestehen die Tests?)
//
// Ein Zug = main + alle wartenden PRs in der Reihenfolge des Labels, einmal gebaut und getestet. Grün: alles geht zusammen auf main.
// Rot: jeder PR fährt einzeln, der fehlerhafte fliegt mit Kommentar raus. Gebaut wird in einem eigenen Arbeitsordner.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const LABEL = 'merge-train', GEBAUT = { 'Weltenwanderer.html': 'dist/index.html', 'weltenwanderer-server.cjs': 'dist/weltenwanderer-server.cjs' };
const PROBE = process.argv[2] === '--probe' ? process.argv.slice(3).map(Number) : null;
const REPO = process.env.GITHUB_REPOSITORY || 'DerSigi/weltenwanderer-spiel', QUELLE = process.env.ZUG_REPO || `https://github.com/${REPO}.git`, TOKEN = process.env.GH_TOKEN || '';
const wurzel = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), ordner = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ww-zug-')), 'spiel');
const LAUF = process.env.GITHUB_RUN_ID ? `[Lauf ansehen](https://github.com/${REPO}/actions/runs/${process.env.GITHUB_RUN_ID})` : '';
const { GH_TOKEN: _, ...OHNE_TOKEN } = process.env; // Bau und Tests der Pull Requests sehen den Schlüssel nicht

const ruf = (cmd, args, o = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...o }); return { gut: r.status === 0, aus: (r.stdout || '').trim(), text: ((r.stdout || '') + (r.stderr || '') + (r.error ? r.error.message : '')).trim() }; };
const muss = (r, was) => { if (!r.gut) throw new Error(`${was}: ${r.text.split(TOKEN || '\0').join('***').slice(-2000)}`); return r.aus; };
const git = (...a) => ruf('git', a, { cwd: ordner, env: OHNE_TOKEN }), gitMuss = (...a) => muss(git(...a), 'git ' + a[0]);
const api = (pfad, daten, art = 'POST') => { const r = ruf('gh', ['api', `repos/${REPO}/${pfad}`, ...(daten ? ['-X', art, '--input', '-'] : [])], { input: daten ? JSON.stringify(daten) : undefined }); const t = muss(r, 'GitHub ' + pfad); return t ? JSON.parse(t) : null; };
const warte = (s) => new Promise(ok => setTimeout(ok, s * 1000));

/** Wartende Pull Requests, der am längsten wartende zuerst. */
function schlange() {
  if (PROBE) return PROBE.map(n => wagen(api(`pulls/${n}`)));
  return api(`issues?labels=${LABEL}&state=open&per_page=100`).filter(i => i.pull_request).map(i => {
    const seit = api(`issues/${i.number}/events?per_page=100`).filter(e => e.event === 'labeled' && e.label.name === LABEL).at(-1)?.created_at || i.updated_at;
    return { ...wagen(api(`pulls/${i.number}`)), seit };
  }).filter(w => w.wartet).sort((a, b) => a.seit.localeCompare(b.seit) || a.nr - b.nr);
}
const wagen = (p) => ({ nr: p.number, wartet: p.state === 'open' && p.labels.some(l => l.name === LABEL), // die Liste oben hinkt manchmal nach
  titel: p.title, sha: p.head.sha, zweig: p.head.ref, fremd: p.head.repo?.full_name !== p.base.repo.full_name, entwurf: p.draft, ziel: p.base.ref, issues: [...new Set([...(p.body || '').matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+#(\d+)/gi)].map(m => +m[1]))] });

/** Aus dem Zug nehmen: Label weg, Grund als Kommentar. */
function raus(w, grund) {
  console.log(`PR ${w.nr} raus: ${grund}`); w.raus = true;
  if (PROBE) return;
  ruf('gh', ['api', '-X', 'DELETE', `repos/${REPO}/issues/${w.nr}/labels/${LABEL}`]);
  api(`issues/${w.nr}/comments`, { body: `**Merge Train:** ${grund}\n\nNach der Korrektur das Label \`${LABEL}\` wieder setzen. ${LAUF}` });
}

/** Einen Pull Request in den Arbeitsordner mergen. Gibt den Hinderungsgrund zurück, sonst null. */
function anhaengen(w) {
  gitMuss('fetch', '-q', 'origin', `refs/pull/${w.nr}/head`); // auch ältere Stände desselben PRs sind damit da
  if (git('merge-base', '--is-ancestor', w.sha, 'HEAD').gut) return 'Der Stand ist schon auf `main`.';
  const m = git('merge', '--no-ff', '--no-commit', w.sha), offen = git('diff', '--name-only', '--diff-filter=U').aus.split('\n').filter(Boolean), streit = [];
  if (!m.gut && !offen.length) { git('merge', '--abort'); return 'Der Merge ist fehlgeschlagen:\n```\n' + m.text.slice(-1500) + '\n```'; }
  for (const f of offen) {
    if (GEBAUT[f] && git('checkout', '--ours', '--', f).gut) { gitMuss('add', '--', f); continue; } // wird unten neu gebaut
    if (f === 'HANDOFF.md' && protokoll(f)) continue;
    streit.push(f);
  }
  if (streit.length) { gitMuss('merge', '--abort'); return `Konflikt mit \`main\` in ${streit.map(f => `\`${f}\``).join(', ')}. Bitte \`main\` in den Branch mergen und die Konflikte dort lösen.`; }
  gitMuss('commit', '-q', '-m', `Merge pull request #${w.nr} from ${REPO.split('/')[0]}/${w.zweig}\n\n${w.titel}${w.issues.length ? '\n\n' + w.issues.map(n => `Closes #${n}`).join('\n') : ''}`);
  return null;
}
/** HANDOFF.md: Zwei neue Protokollzeilen an derselben Stelle sind kein Streit, beide bleiben. */
function protokoll(f) {
  const teil = (n) => { const r = spawnSync('git', ['show', `:${n}:${f}`], { cwd: ordner }), d = path.join(path.dirname(ordner), 'teil' + n); if (r.status !== 0) return null; fs.writeFileSync(d, r.stdout); return d; };
  const [alt, unser, ihr] = [1, 2, 3].map(teil); if (!alt || !unser || !ihr) return false;
  if (!ruf('git', ['merge-file', '--union', unser, alt, ihr]).gut) return false;
  fs.copyFileSync(unser, path.join(ordner, f)); return git('add', '--', f).gut;
}

const nurDoku = (von) => gitMuss('diff', '--name-only', von, 'HEAD').split('\n').every(f => !f || /\.md$/.test(f) || f.startsWith('grafik/') || f === 'LICENSE'); // wie paths-ignore in desktop.yml
let pakete = '';
/** Bauen, gebaute Dateien mitnehmen, testen. Gibt das Ende der Ausgabe bei Fehlern zurück, sonst null. */
function pruefen(von) {
  if (nurDoku(von)) return null;
  const lauf = (cmd, ...a) => { console.log('>', cmd, ...a); const r = ruf(cmd, a, { cwd: ordner, env: OHNE_TOKEN }); console.log(r.text.slice(-6000)); return r.gut ? null : r.text.slice(-3500); };
  const schloss = fs.readFileSync(path.join(ordner, 'package-lock.json'), 'utf8');
  if (schloss !== pakete) { const f = lauf('npm', 'ci', '--no-audit', '--no-fund'); if (f) return f; pakete = schloss; }
  const f = lauf('node', 'build.mjs'); if (f) return f;
  for (const [ziel, quelle] of Object.entries(GEBAUT)) fs.copyFileSync(path.join(ordner, quelle), path.join(ordner, ziel));
  gitMuss('add', '--', ...Object.keys(GEBAUT));
  if (!git('diff', '--cached', '--quiet').gut) gitMuss('commit', '-q', '-m', 'Merge Train: Spiel neu gebaut');
  return lauf('node', 'tools/test-alle.mjs');
}

/** Auf main schieben. 'ok', 'neu' (main hat sich inzwischen bewegt) oder der Fehlertext. */
function schieben() {
  const ziel = process.env.ZUG_REPO || `https://x-access-token:${TOKEN}@github.com/${REPO}.git`, r = git('push', ziel, 'HEAD:refs/heads/main');
  if (r.gut) return 'ok';
  return /non-fast-forward|fetch first|cannot lock ref/.test(r.text) ? 'neu' : r.text.split(TOKEN || '\0').join('***').slice(-1500);
}

/** Nach dem Schieben: Update ausliefern, Pull Requests und Issues abschließen. */
async function abschliessen(zug, von) {
  if (!nurDoku(von)) {
    // Ein Push mit dem Schlüssel der Action startet desktop.yml nicht, deshalb hier von Hand.
    // App-Hülle neu bauen, wenn sie sich seit der letzten gelungenen Auslieferung geändert hat (überholte Läufe werden abgebrochen).
    const letzte = api('actions/workflows/desktop.yml/runs?branch=main&status=success&per_page=1').workflow_runs[0]?.head_sha;
    const d = letzte ? git('diff', '--name-only', letzte, 'HEAD') : { gut: false }, app = !d.gut || /^(desktop\/|Spielrunde\/|\.github\/workflows\/desktop\.yml)/m.test(d.aus);
    api('actions/workflows/desktop.yml/dispatches', { ref: 'main', inputs: { app: String(app) } });
    console.log(`Auslieferung gestartet, App-Hülle: ${app ? 'ja' : 'nein'}`);
  }
  for (const w of zug) {
    let zu = false; for (let i = 0; i < 10 && !zu; i++) { zu = api(`pulls/${w.nr}`).merged; if (!zu) await warte(3); }
    if (!zu) raus(w, `Der Stand ${w.sha.slice(0, 7)} ist auf \`main\`. Dieser Pull Request ist noch offen, vermutlich kamen danach weitere Commits dazu. Sind sie wichtig, bitte erneut einreihen.`);
    else ruf('gh', ['api', '-X', 'DELETE', `repos/${REPO}/issues/${w.nr}/labels/${LABEL}`]);
    if (zu) for (const n of w.issues) if (api(`issues/${n}`).state === 'open') api(`issues/${n}`, { state: 'closed', state_reason: 'completed' }, 'PATCH');
  }
}

/** Einen Zug zusammenstellen, prüfen und losschicken. Gibt false zurück, wenn main sich bewegt hat. */
async function fahren(liste) {
  gitMuss('fetch', '-q', 'origin', 'main'); gitMuss('reset', '-q', '--hard', 'FETCH_HEAD'); const von = gitMuss('rev-parse', 'HEAD'), zug = [];
  for (const w of liste) { 
    const grund = anhaengen(w);
    if (!grund) zug.push(w);
    else if (zug.length && !PROBE) console.log(`PR ${w.nr} passt nicht zu den Wagen davor und wartet auf den nächsten Zug`); // dann ist klar, ob der Konflikt mit main besteht
    else raus(w, grund);
  }
  if (!zug.length) return true;
  console.log(`\nZug: ${zug.map(w => 'PR ' + w.nr).join(', ')}`);
  let fehler = pruefen(von);
  if (!fehler) {
    if (PROBE) { console.log('\nProbe bestanden, nichts verändert.'); return true; }
    const r = schieben(); if (r === 'neu') { console.log('main hat sich bewegt, noch einmal von vorn'); return false; }
    if (r === 'ok') { console.log('Auf main:', gitMuss('rev-parse', '--short', 'HEAD')); await abschliessen(zug, von); return true; }
    fehler = /workflow/i.test(r) ? null : r;
    if (!fehler && zug.length === 1) { raus(zug[0], 'Alle Prüfungen sind bestanden, aber der Pull Request ändert `.github/workflows/`. Das darf die Action nicht selbst mergen. Bitte jetzt von Hand mergen, bevor sich `main` bewegt.'); return true; }
  }
  if (zug.length === 1) { raus(zug[0], 'Bauen oder Testen ist zusammen mit dem aktuellen `main` fehlgeschlagen.\n\n```\n' + fehler.replaceAll('```', "'''") + '\n```'); return true; }
  console.log('Der gemeinsame Zug geht so nicht, jetzt jeder einzeln');
  for (const w of zug) for (let i = 0; i < 3 && !await fahren([w]); i++);
  return true;
}

try {
  muss(ruf('git', ['clone', '-q', '--no-checkout', QUELLE, ordner], { env: OHNE_TOKEN }), 'git clone');
  gitMuss('config', 'user.name', 'Merge Train'); gitMuss('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com');
  for (let runde = 0; runde < 20; runde++) { // wer während der Fahrt dazukommt, fährt im nächsten Zug mit
    const alle = schlange(); if (!alle.length) { console.log('Niemand wartet.'); break; }
    for (const w of alle) {
      if (w.fremd) raus(w, 'Pull Requests aus Forks fahren nicht mit.');
      else if (w.entwurf) raus(w, 'Der Pull Request ist noch ein Entwurf.');
      else if (w.ziel !== 'main') raus(w, `Der Pull Request zielt auf \`${w.ziel}\`, nicht auf \`main\`.`);
    }
    const bereit = alle.filter(w => !w.raus); if (bereit.length) await fahren(bereit);
    if (PROBE) { if (alle.some(w => w.raus)) process.exitCode = 1; break; }
  }
} finally { fs.rmSync(path.dirname(ordner), { recursive: true, force: true }); }
