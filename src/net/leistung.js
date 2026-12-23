// Leistungsprotokoll: Regeln, die Browser und Server teilen. Gemessen wird in src/game/messung.js, abgelegt in leistungAblage.js.
// Ein Abschnitt (rund 10 s) = { bilder, dauer, fps, p50, p95, p99, max, teile, gpu, z, k, ruckler, ruckMs, haenger }, Aufbau in AGENTS.md.

/** Spielteile in der Reihenfolge der Anzeige. Zeiten je Bild in ms, einmal für den Prozessor und einmal für die Grafikkarte. */
export const TEILE = {
  bewegung: 'Bewegung und Waffen', figuren: 'Figuren', beute: 'Kisten und Beute', leben: 'Welt und Effekte', anzeige: 'HUD und Karte', netz: 'Nachrichten vom Server', bots: 'Bots und Regeln (nur Solo oder Gastgeber)',
  umgebung: 'Umgebungslicht', schatten: 'Schatten', welt: 'Welt zeichnen', nach: 'Bildeffekte', lobby: 'Lobby',
};
export const URSACHEN = {
  karte: 'Karte geladen', shader: 'Shader übersetzt', gpu: 'Grafikkarte', layout: 'Seitenaufbau (HUD, Menüs)', cpu: 'Prozessor', offen: 'Nicht zugeordnet',
};
const summe = (o) => Object.values(o || {}).reduce((s, v) => s + (+v || 0), 0);
const groesster = (o) => Object.entries(o || {}).reduce((a, b) => (b[1] > a[1] ? b : a), ['', 0]);

/** Wahrscheinliche Ursache eines Rucklers { ms, teile, gpu, layout, neu: { shader }, ereignis } → [Ursache, Spielteil]. */
export function ursache(r) {
  const [cT, cMs] = groesster(r.teile), [gT, gMs] = groesster(r.gpu), cpu = summe(r.teile);
  if (/^Karte/.test(r.ereignis || '')) return ['karte', ''];
  if (r.neu?.shader > 0 && cpu > r.ms * 0.4) return ['shader', cT];
  if (summe(r.gpu) > r.ms * 0.6 && gMs > 0) return ['gpu', gT]; // vor dem Prozessor: der wartet dann oft nur auf die Karte
  if (r.layout > r.ms * 0.35) return ['layout', ''];
  if (cMs > r.ms * 0.35 || cpu > r.ms * 0.6) return ['cpu', cT];
  return ['offen', '']; // Browser, Speicherbereinigung, Treiber oder ein anderes Programm
}
export const ursacheText = ([u, t]) => (URSACHEN[u] || String(u)) + (TEILE[t] ? `: ${TEILE[t]}` : '');

/** Nur einfache, kurze Werte durchlassen: Die Daten kommen aus fremden Browsern und landen in einer Datei. */
export function saeubern(v, tiefe = 0) {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 100) / 100 : 0;
  if (typeof v === 'string') return v.replace(/[\p{C}\u2028\u2029]/gu, '').slice(0, 90);
  if (typeof v === 'boolean') return v;
  if (!v || typeof v !== 'object' || tiefe > 4) return null;
  if (Array.isArray(v)) return v.slice(0, 16).map(x => saeubern(x, tiefe + 1));
  return Object.fromEntries(Object.entries(v).filter(([k]) => /^[a-zA-Z0-9]{1,16}$/.test(k)).slice(0, 24).map(([k, x]) => [k, saeubern(x, tiefe + 1)]));
}

const de = (v, n = 1) => (+v || 0).toLocaleString('de-DE', { maximumFractionDigits: n, minimumFractionDigits: n });
const prozent = (a, b) => `${Math.round(100 * a / Math.max(1e-9, b))} %`;
/** Zeilen des Protokolls ({ zeit, name, geraet, f }) → lesbarer Bericht, je Spieler und Gerät ein Teil. */
export function bericht(zeilen) {
  const gruppen = new Map(); for (const z of zeilen) { if (!(z?.f?.bilder > 0) || !(z.f.dauer > 0)) continue; const k = `${z.name} · ${z.geraet?.karte || 'Grafikkarte unbekannt'}`; gruppen.set(k, [...gruppen.get(k) || [], z]); }
  if (!gruppen.size) return 'Noch keine Messwerte. Im Spiel mit F6 „Leistung aufzeichnen“ einschalten und auf dem Server spielen.';
  const out = [];
  for (const [k, l] of gruppen) {
    const G = l.at(-1).geraet || {}, bilder = l.reduce((s, z) => s + z.f.bilder, 0), dauer = l.reduce((s, z) => s + z.f.dauer, 0);
    out.push(`\n=== ${k} ===`, `${l[0].zeit} bis ${l.at(-1).zeit}, ${de(dauer / 60000)} Minuten gemessen`, `Gerät: ${[G.system, G.kerne && `${G.kerne} Kerne`, G.hz && `Bildschirm ${G.hz} Hz`, G.version].filter(Boolean).join(', ')}`);
    // Je Karte, Spielart und Stufe
    const orte = new Map(); for (const z of l) { const K = z.f.k || {}, n = `${K.lobby ? 'Lobby' : `${K.map}, ${K.art}, ${K.phase === 'lobby' ? 'Übungsplatz' : 'Runde'}`}, Stufe ${K.stufe}, ${K.b}×${K.h}`; orte.set(n, [...orte.get(n) || [], z.f]); }
    out.push('\nBildrate (schwächste 1 % = Bildrate der langsamsten Bilder):');
    for (const [n, f] of [...orte].sort((a, b) => b[1].length - a[1].length)) {
      const d = f.reduce((s, x) => s + x.dauer, 0), b = f.reduce((s, x) => s + x.bilder, 0), p99 = f.reduce((s, x) => s + x.p99 * x.bilder, 0) / b;
      out.push(`  ${n}: ${de(b * 1000 / d, 0)} FPS, schwächste 1 % ${de(1000 / p99, 0)} FPS, ${f.reduce((s, x) => s + (x.ruckler || 0), 0)} Ruckler in ${de(d / 60000)} min`);
    }
    // Zeit je Spielteil, ohne Lobby
    const spiel = l.filter(z => !z.f.k?.lobby).map(z => z.f), sb = spiel.reduce((s, f) => s + f.bilder, 0);
    if (sb) {
      const mittel = (feld) => { const o = {}; for (const f of spiel) for (const [t, v] of Object.entries(f[feld] || {})) { const a = o[t] ||= [0, 0]; a[0] += (+v?.[0] || 0) * f.bilder / sb; a[1] = Math.max(a[1], +v?.[1] || 0); } return Object.entries(o).sort((a, b) => b[1][0] - a[1][0]); };
      for (const [titel, feld] of [['Prozessor', 'teile'], ['Grafikkarte', 'gpu']]) {
        const m = mittel(feld); if (!m.length) { out.push(`\n${titel}: dieser Browser liefert keine Zeiten`); continue; }
        out.push(`\n${titel}, im Mittel ${de(m.reduce((s, x) => s + x[1][0], 0))} ms je Bild:`, ...m.map(([t, [a, x]]) => `  ${(TEILE[t] || t).padEnd(28)} ${de(a, 2).padStart(7)} ms   längstes ${de(x).padStart(7)} ms`));
      }
      const zmax = (f) => Math.max(...spiel.map(s => +s.z?.[f] || 0)); out.push(`\nHöchstwerte: ${de(zmax('aufrufe'), 0)} Zeichenaufrufe, ${de(zmax('dreiecke') / 1e6)} Mio. Dreiecke, ${de(zmax('texturen'), 0)} Texturen, ${de(zmax('geometrien'), 0)} Geometrien, ${de(zmax('shader'), 0)} Shader`);
      // Langsamste Gegenden, Raster 100 m
      const felder = new Map(); for (const f of spiel) { const K = f.k || {}; if (!Number.isFinite(K.x)) continue; const n = `${K.map} bei x ${Math.round(K.x / 100) * 100}, z ${Math.round(K.z / 100) * 100}`, a = felder.get(n) || [0, 0]; a[0] += f.bilder; a[1] += f.dauer; felder.set(n, a); }
      out.push('\nLangsamste Gegenden:', ...[...felder].filter(([, a]) => a[1] >= 15000).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 5).map(([n, a]) => `  ${n}: ${de(a[0] * 1000 / a[1], 0)} FPS (${de(a[1] / 1000, 0)} s)`));
    }
    // Ruckler
    const h = l.flatMap(z => (Array.isArray(z.f.haenger) ? z.f.haenger : []).filter(Boolean).map(r => ({ ...r, zeit: z.zeit, k: z.f.k || {} }))), alle = l.reduce((s, z) => s + (z.f.ruckler || 0), 0), ms = h.reduce((s, r) => s + r.ms, 0), arten = new Map();
    for (const r of h) { const n = ursacheText(ursache(r)), a = arten.get(n) || [0, 0, 0]; a[0]++; a[1] += r.ms; a[2] = Math.max(a[2], r.ms); arten.set(n, a); }
    out.push(`\nRuckler: ${alle}${alle > h.length ? ` (die ${h.length} schlimmsten im Einzelnen gespeichert)` : ''}`, ...[...arten].sort((a, b) => b[1][1] - a[1][1]).map(([n, a]) => `  ${n}: ${a[0]}×, ${prozent(a[1], ms)} der Zeit, längster ${de(a[2], 0)} ms`));
    if (h.length && !G.gpuZeit) out.push('  Hinweis: Dieser Browser misst die Grafikkarte nicht. „Nicht zugeordnet“ ist dann oft die Grafikkarte.');
    if (h.length) out.push('\nLängste Ruckler:', ...h.sort((a, b) => b.ms - a.ms).slice(0, 10).map(r => `  ${r.zeit}  ${de(r.ms, 0).padStart(5)} ms  ${ursacheText(ursache(r))}${r.ereignis ? `, dabei: ${r.ereignis}` : ''}${r.nachricht ? `, Nachricht ${r.nachricht}` : ''}${r.neu?.texturen ? `, ${r.neu.texturen} neue Texturen` : ''}${r.skript ? `, Auslöser ${r.skript}` : ''} (${r.k.lobby ? 'Lobby' : `${r.k.map} x ${r.x} z ${r.z}`})`));
  }
  return out.join('\n').trim();
}
