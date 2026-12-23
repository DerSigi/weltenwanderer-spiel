// Leistungsprotokolle auf dem Server: je Tag eine Datei <Ordner>/JJJJ-MM-TT.jsonl, eine Zeile je Abschnitt. Kein Zugriff über das Netz, nur auf dem Server selbst.
// Lesen: node weltenwanderer-server.cjs leistung [Ordner] [Tage=2] [Name]
import fs from 'node:fs'; import path from 'node:path';
import { bericht, saeubern } from './leistung.js';

export const TAGE = 14, JE_TAG = 40 * 2 ** 20, JE_SPIELER = 8 * 2 ** 20, PAUSE_MS = 4000;
const uhrzeit = (t) => { const d = new Date(t), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`; };
export const ordnerVon = (profilDatei) => process.env.WW_LEISTUNG || path.join(path.dirname(profilDatei), 'leistung');

export function createAblage(ordner, { uhr = () => Date.now(), log = console.log } = {}) {
  let tag = '', gesamt = 0, je = new Map(), kaputt = false, kette = Promise.resolve();
  function neuerTag(t) {
    tag = t; je = new Map(); fs.mkdirSync(ordner, { recursive: true, mode: 0o700 });
    const alt = fs.readdirSync(ordner).filter(f => /^\d{4}-\d\d-\d\d\.jsonl$/.test(f)).sort(); for (const f of alt.slice(0, Math.max(0, alt.length - TAGE))) fs.rmSync(path.join(ordner, f), { force: true });
    try { gesamt = fs.statSync(path.join(ordner, `${t}.jsonl`)).size; } catch { gesamt = 0; }
  }
  return {
    /** u = Nutzer aus lobbys.js, m = Nachricht `leistung` */
    schreiben(u, m) {
      const t = uhr(); if (kaputt || t - (u.leistungT || 0) < PAUSE_MS || !m.f || typeof m.f !== 'object') return false; u.leistungT = t;
      try {
        const zeit = uhrzeit(t); if (zeit.slice(0, 10) !== tag) neuerTag(zeit.slice(0, 10));
        const s = JSON.stringify({ zeit, name: saeubern(u.name), sitzung: saeubern(String(m.sitzung ?? '')), geraet: saeubern(m.geraet), f: saeubern(m.f) }) + '\n', n = Buffer.byteLength(s), bisher = je.get(u.key) || 0;
        if (n > 24000 || gesamt + n > JE_TAG || bisher + n > JE_SPIELER) return false;
        gesamt += n; je.set(u.key, bisher + n); const datei = path.join(ordner, `${tag}.jsonl`);
        kette = kette.then(() => fs.promises.appendFile(datei, s, { mode: 0o600 })).catch(e => { if (!kaputt) log('Leistungsprotokoll lässt sich nicht schreiben: ' + e.message); kaputt = true; });
        return true;
      } catch (e) { kaputt = true; log('Leistungsprotokoll lässt sich nicht schreiben: ' + e.message); return false; }
    },
    fertig: () => kette,
  };
}

export function lesen(ordner, tage = 2, name = '') {
  let dateien = []; try { dateien = fs.readdirSync(ordner).filter(f => /^\d{4}-\d\d-\d\d\.jsonl$/.test(f)).sort().slice(-tage); } catch { return []; }
  const zeilen = dateien.flatMap(f => fs.readFileSync(path.join(ordner, f), 'utf8').split('\n')).map(z => { try { return JSON.parse(z); } catch { return null; } }).filter(Boolean);
  return name ? zeilen.filter(z => String(z.name).toLowerCase() === name.toLowerCase()) : zeilen;
}
export function ausgeben([ordner, tage, name]) { console.log(bericht(lesen(ordner || ordnerVon(process.env.WW_PROFILE || path.join(__dirname, 'x')), Math.max(1, +tage || 2), name))); }
