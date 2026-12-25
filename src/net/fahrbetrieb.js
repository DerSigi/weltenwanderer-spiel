// Fahrzeuge auf dem Server: Bestand, Sitze, Schaden, Überfahren. Der Fahrer rechnet sein Fahrzeug selbst und schickt es
// als `fahrt`; Bots und führerlose Fahrzeuge rechnet der Server (src/game/fahrphysik.js). Bot-Fahrer: botfahrt.js.
// Nachrichten Server → Client: fahrzeuge {l}, fz {l:[[id, …Zustand]]}, sitz {f, s, aus}, fzhp {f, hp}, fzknall {f}, hupe {f}
//              (Bordwaffen: granate, einschlag, fzmun, siehe bordwaffen.js)
//              Client → Server: einsteigen {f}, aussteigen, sitzwechsel, fahrt {z, h}, fztreffer {f, dmg}, hupe
import { heightAt, WATER_LEVEL, MAP_ID, extraMap } from '../world/terrain.js';
import { FAHRZEUGE, BORDWAFFEN, stellplaetze, neuerZustand, simuliere, ruht, packen, entpacken, zurWelt, insFahrzeug, sitzPunkt, bodenUnter, RUHE } from '../game/fahrphysik.js';
import { NICHT_IM_ROYALE } from '../game/fahrzeugDaten.js';
import { bordNachricht, durchschlag, tickGranaten } from './bordwaffen.js';

export const TODESART = { unfall: 'Unfall', ueberfahren: 'Überfahren', explosion: 'Fahrzeugexplosion', bombe: 'Sprengsatz', zombie: 'Zombie', saeure: 'Säure', kanone: 'Panzerkanone', turmmg: 'Turm-MG', bordkanone: 'Bordkanonen' };
const vorrat = (a) => { for (const s of FAHRZEUGE[a].sitze) if (BORDWAFFEN[s.waffe]?.mun) return BORDWAFFEN[s.waffe].mun; return 0; };
export const meldeVorrat = (game, f) => game.broadcast({ t: 'fzmun', f: f.id, m: f.mun });
const info = (f) => ({ id: f.id, a: f.a, z: packen(f.z), hp: Math.ceil(f.hp), s: f.s, w: f.wrack ? 1 : 0, ...(f.mun != null && { m: f.mun }) });
export const fahrzeugListe = (game) => [...game.fz.values()].map(info);
export const andere = (game, f) => [...game.fz.values()].filter(o => o !== f);
export const sitzOrt = (f, i) => zurWelt(f.z, sitzPunkt(FAHRZEUGE[f.a], f.z, i));

/** Alle Fahrzeuge auf ihre Stellplätze (Start, neue Runde, neue Karte). In der Runde Battle Royale fehlen die aus NICHT_IM_ROYALE; game.alleFahrzeuge = true (Tests) hebt das auf. */
export function aufstellen(game, neu = false) {
  if (neu || !game.plaetze) game.plaetze = game.collision && !extraMap()?.arena ? stellplaetze(game.collision) : []; // die kleinen Häuserkampf-Karten bleiben ohne Fahrzeuge
  for (const p of game.players.values()) p.sitz = null;
  const ohne = game.phase === 'match' && !game.modus && !game.alleFahrzeuge ? NICHT_IM_ROYALE : [];
  game.granaten = []; game.fz.clear(); game.plaetze.filter(p => !ohne.includes(p.a)).forEach((p, i) => game.fz.set(i + 1, { id: i + 1, a: p.a, z: neuerZustand(p.x, p.y, p.z, p.ya), hp: FAHRZEUGE[p.a].hp, s: FAHRZEUGE[p.a].sitze.map(() => 0), wrack: 0, platz: p, opfer: new Map(), ...(vorrat(p.a) && { mun: vorrat(p.a) }) }));
  if (game.players.size) game.broadcast({ t: 'fahrzeuge', l: fahrzeugListe(game) });
}
/** Im Browser tauscht main.js die Kollisionswelt erst nach der Nachricht `map`: solange warten. */
export function kartenwechsel(game) { game.granaten = []; game.fz.clear(); for (const p of game.players.values()) p.sitz = null; game.fzWarten = { v: game.collisionFor ? -1 : game.collision?.version ?? -1, bis: game.now() + 15000 }; }

const darf = (game, p) => p.alive && !p.down && !p.helping && (game.phase === 'lobby' || (game.phase === 'match' && p.inMatch));
function meldeSitz(game, f, aus) { game.broadcast({ t: 'sitz', f: f.id, s: f.s, ...(aus ? { aus } : {}) }); }

export function einsteigen(game, p, fid, wunsch = null) {
  const f = game.fz.get(fid); if (!f || f.wrack || p.sitz || !darf(game, p) || !p.state?.p || (!p.bot && ['bus', 'fall', 'glide'].includes(p.state.po))) return false;
  const d = FAHRZEUGE[f.a]; if (Math.hypot(p.state.p[0] - f.z.x, (p.state.p[1] - f.z.y) * 0.7, p.state.p[2] - f.z.z) > d.laenge / 2 + (p.bot && f.a === 'boot' ? 13 : 4)) return false;
  if (game.phase === 'match') for (const id of f.s) { const o = id && game.players.get(id); if (o && o.team !== p.team) { if (!p.bot) game.sendTo(p, { t: 'toast', text: 'Das Fahrzeug ist von Gegnern besetzt' }); return false; } }
  const i = wunsch != null && f.s[wunsch] === 0 ? wunsch : f.s.indexOf(0); if (i < 0) { if (!p.bot) game.sendTo(p, { t: 'toast', text: 'Alle Plätze sind besetzt' }); return false; }
  f.s[i] = p.id; p.sitz = { f: f.id, i }; f.zuletzt = game.now(); meldeSitz(game, f); return true;
}
/** Freier Standplatz neben dem Fahrzeug; in der Luft steigt man mit Schirm aus. */
function ausstieg(game, f, i, bot) {
  const d = FAHRZEUGE[f.a], z = f.z, col = game.collision, seite = Math.sign(d.sitze[i].p[0]) || (i % 2 ? 1 : -1), q = { x: 0, y: 0, z: 0 };
  const boden = Math.max(bodenUnter(col, z.x, z.y, z.z, 1), WATER_LEVEL); if (z.y - boden > 6) { zurWelt(z, [seite * (d.breite / 2 + 0.9), 0.2, d.sitze[i].p[2]], q); return { p: [q.x, q.y, q.z], luft: true }; }
  let wasser = null; const weit = bot && f.a === 'boot' ? 14 : f.a === 'boot' ? 7 : 4;
  for (let r = d.breite / 2 + 0.65; r < weit; r += 0.8) for (const w of [0, 0.5, -0.5, 1, -1, 1.57, -1.57, 2.2, -2.2, 3.14]) {
    zurWelt({ ...z, ni: 0, ro: 0 }, [seite * Math.cos(w) * r, 0, d.sitze[i].p[2] * 0.6 + Math.sin(w) * (r + d.laenge / 2 - d.breite / 2)], q);
    const h = bodenUnter(col, q.x, z.y, q.z, 1.1); if (h < WATER_LEVEL - 1) { wasser ||= [q.x, WATER_LEVEL - 1, q.z]; continue; } if (h - z.y > 1.5 || z.y - h > 3) continue;
    if (col) { const c = col.capsule({ x: q.x, y: h + 0.02, z: q.z }, 1.8, 0.36); if (Math.hypot(c.dx, c.dy, c.dz) > 0.02) continue; }
    return { p: [q.x, h + 0.03, q.z] };
  }
  if (wasser) return bot ? null : { p: wasser }; return { p: [z.x, z.y + d.hoehe + 0.1, z.z] };
}
export function aussteigen(game, p, zwang = false) {
  if (!p.sitz) return false; const f = game.fz.get(p.sitz.f), i = p.sitz.i; if (!f) { p.sitz = null; return true; }
  const a = ausstieg(game, f, i, p.bot) || (zwang ? { p: [f.z.x, f.z.y + 1, f.z.z] } : null); if (!a) return false;
  f.s[i] = 0; p.sitz = null; a.p = a.p.map(v => +v.toFixed(2)); const zuviel = Math.min(1, 38 / (Math.hypot(f.z.vx, f.z.vy, f.z.vz) || 1)); /* Schleudersitz bremst aus dem schnellen Flug ab */ a.v = [f.z.vx, f.z.vy, f.z.vz].map(v => +(v * zuviel).toFixed(1)); f.zuletzt = game.now();
  if (p.state) { p.state.p = a.p.slice(); if (p.bot) { p.state.po = p.down ? 'down' : a.luft ? 'glide' : 'idle'; p.state.w = p.down ? null : p.ai.w; if (a.luft) p.ai.dest = [a.p[0], Math.max(heightAt(a.p[0], a.p[2]), 0), a.p[2]]; } }
  meldeSitz(game, f, { [p.id]: a }); return true;
}
/** Nächster freier Platz im selben Fahrzeug, z. B. ans Steuer. */
export function sitzwechsel(game, p, ziel = null) {
  const f = p.sitz && game.fz.get(p.sitz.f); if (!f || !darf(game, p)) return false; const n = f.s.length;
  for (let k = 1; k < n; k++) { const i = ziel ?? (p.sitz.i + k) % n; if (f.s[i]) { if (ziel != null) return false; continue; } f.s[p.sitz.i] = 0; f.s[i] = p.id; p.sitz = { f: f.id, i }; meldeSitz(game, f); return true; }
  return false;
}
export function schaden(game, f, dmg, by = null, w = null) {
  if (f.wrack || !(dmg > 0)) return; f.hp = Math.max(0, f.hp - dmg); if (by) { f.von = by.id; f.womit = w; }
  if (f.hp > 0) { game.broadcast({ t: 'fzhp', f: f.id, hp: Math.ceil(f.hp), by: by ? by.id : 0 }); return; }
  const taeter = by || game.players.get(f.von) || null, leute = f.s.map(id => game.players.get(id)).filter(Boolean), { x, y, z } = f.z; f.wrack = game.now(); f.versunken = f.z.nass;
  for (const p of leute) aussteigen(game, p, true);
  game.broadcast({ t: 'fzknall', f: f.id, still: f.versunken ? 1 : 0 }); if (game.phase !== 'match' || f.versunken) return;
  for (const v of [...game.players.values()]) {
    if (!v.alive || !v.inMatch || !v.state?.p || v.state.po === 'bus') continue; const drin = leute.includes(v), r = Math.hypot(v.state.p[0] - x, v.state.p[1] - y, v.state.p[2] - z);
    if (drin) game.damage(v, 130, taeter && taeter.team !== v.team ? taeter : null, 'explosion', false, [x, y, z]); else if (r < 8 && !(taeter && taeter.team === v.team && taeter !== v)) game.damage(v, Math.round(95 * (1 - r / 9)), taeter && taeter !== v ? taeter : null, 'explosion', false, [x, y, z]);
  }
}
/** Folgen eines Aufpralls mit Tempo h (m/s). */
function aufprall(game, f, h) {
  const jetzt = game.now(); if (h < 7 || jetzt - (f.prall || 0) < 350) return; f.prall = jetzt; const leute = f.s.map(id => game.players.get(id)).filter(Boolean);
  if (h > 13 && game.phase === 'match') for (const p of leute) game.damage(p, Math.round((h - 12) * (f.a === 'motorrad' ? 5 : 3)), null, 'unfall', false);
  schaden(game, f, FAHRZEUGE[f.a].art === 'luft' ? Math.max(0, h - 8) ** 2 * 9 : FAHRZEUGE[f.a].schwer ? (h - 6) ** 2 * 0.4 : (h - 6) ** 2 * (f.a === 'motorrad' ? 0.9 : 1.6));
}
function ueberfahren(game, f, jetzt) {
  const z = f.z, v = Math.hypot(z.vx, z.vz); if (v < 5 || game.phase !== 'match') return; const d = FAHRZEUGE[f.a], fahrer = game.players.get(f.s[0]) || null, q = {};
  for (const p of game.players.values()) {
    if (!p.alive || !p.inMatch || p.sitz || !p.state?.p || ['bus', 'fall', 'glide'].includes(p.state.po) || (fahrer && fahrer.team === p.team)) continue;
    const [x, y, w] = p.state.p; if (Math.abs(x - z.x) > 7 || Math.abs(w - z.z) > 7 || y - z.y > d.hoehe || z.y - y > 1.6) continue;
    insFahrzeug(z, x - z.x, 0, w - z.z, q); if (Math.abs(q.x) > d.breite / 2 + 0.45 || Math.abs(q.z) > Math.min(d.laenge, 6.4) / 2 + 0.5 || (z.vx * (x - z.x) + z.vz * (w - z.z)) < 0) continue;
    if (jetzt - (f.opfer.get(p.id) || 0) < 900) continue; f.opfer.set(p.id, jetzt); game.damage(p, Math.round((v - 3) * 7), fahrer, 'ueberfahren', false); schaden(game, f, 12);
  }
}
/** Der Panzer rammt leichte Fahrzeuge aus dem Weg und zerdrückt sie dabei. */
function rammen(game, f, dt) {
  const z = f.z, v = Math.hypot(z.vx, z.vz); if (v < 0.6) return; const d = FAHRZEUGE[f.a], s = Math.sin(z.ya), c = Math.cos(z.ya), fahrer = game.players.get(f.s[0]);
  for (const o of game.fz.values()) {
    const D = FAHRZEUGE[o.a]; if (o === f || D.schwer || Math.abs(o.z.x - z.x) > 12 || Math.abs(o.z.z - z.z) > 12 || Math.abs(o.z.y - z.y) > 2.2) continue; const S = Math.sin(o.z.ya), C = Math.cos(o.z.ya); let tief = 0;
    for (const [x, w, r] of d.koerper) for (const [X, W, R] of D.koerper) { const dx = o.z.x + X * C + W * S - (z.x + x * c + w * s), dz = o.z.z - X * S + W * C - (z.z - x * s + w * c); if (dx * z.vx + dz * z.vz > 0) tief = Math.max(tief, r + R - Math.hypot(dx, dz)); }
    if (tief <= 0) continue; const jetzt = game.now(), stoss = jetzt - (o.gerammt || 0) < 400 ? 0 : Math.max(0, v - (o.z.vx * z.vx + o.z.vz * z.vz) / v); /* Tempo beim ersten Anstoß */ if (stoss > 2) o.gerammt = jetzt; if (!o.s[0]) { o.z.x += z.vx / v * Math.min(tief, 1.5); o.z.z += z.vz / v * Math.min(tief, 1.5); o.z.vx = z.vx; o.z.vz = z.vz; o.z.b = true; o.zuletzt = jetzt; }
    if (!o.wrack && !o.s.some(id => id && game.players.get(id)?.team === fahrer?.team)) schaden(game, o, 35 * v * dt + stoss * stoss * 2, fahrer || null, 'ueberfahren');
  }
}
/** Alle 100 ms aus GameServer.tick. */
export function tickFahrzeuge(game, jetzt) {
  const w = game.fzWarten; if (w && game.collision && ((game.collision.version ?? -1) !== w.v || game.collisionFor || jetzt > w.bis)) { game.fzWarten = null; aufstellen(game, true); }
  const dt = Math.min(0.2, Math.max(0, (jetzt - (game.fzTick ?? jetzt)) / 1000)); game.fzTick = jetzt; if (!game.fz.size) return; tickGranaten(game, dt); const l = [];
  for (const f of game.fz.values()) {
    for (const id of f.s) if (id) { const p = game.players.get(id); if (!p) { f.s[f.s.indexOf(id)] = 0; meldeSitz(game, f); } else if (!p.alive || p.down) aussteigen(game, p, true); }
    const fahrer = game.players.get(f.s[0]);
    if (fahrer?.bot || (!fahrer && !ruht(f.a, f.z))) { // Bots und führerlose Fahrzeuge
      const h = simuliere(f.a, f.z, fahrer && !f.wrack ? fahrer.ai.eingabe || RUHE : RUHE, dt, { col: game.collision, andere: andere(game, f) }, 1 / 30); aufprall(game, f, h); l.push([f.id, ...packen(f.z)]);
    }
    ueberfahren(game, f, jetzt); if (FAHRZEUGE[f.a].schwer) rammen(game, f, dt);
    if (f.z.nass && f.a !== 'boot' && !f.wrack) { f.nassT = (f.nassT || 0) + dt; if (f.nassT > 1.2) { for (const id of f.s) { const p = id && game.players.get(id); if (p) aussteigen(game, p, true); } schaden(game, f, 260 * dt); } } else f.nassT = 0;
    if (f.hp < FAHRZEUGE[f.a].hp * 0.18 && !f.wrack && !f.z.nass) schaden(game, f, 9 * dt); // brennt aus
    if (game.phase === 'lobby' && f.mun === 0 && !(f.leerT > jetzt)) { if (f.leerT) { f.mun = vorrat(f.a); f.leerT = 0; meldeVorrat(game, f); } else f.leerT = jetzt + 4000; } // Übungsplatz: Vorrat kommt nach
    // Übungsplatz: Wracks und verlassene Fahrzeuge kommen zurück
    if (game.phase === 'lobby' && !f.s.some(Boolean) && ((f.wrack && jetzt - f.wrack > 9000) || (f.zuletzt && jetzt - f.zuletzt > 60000 && Math.hypot(f.z.x - f.platz.x, f.z.z - f.platz.z) > 30))) {
      const p = f.platz; Object.assign(f, { z: neuerZustand(p.x, p.y, p.z, p.ya), hp: FAHRZEUGE[f.a].hp, wrack: 0, zuletzt: 0, von: 0, ...(f.mun != null && { mun: vorrat(f.a) }) }); game.broadcast({ t: 'fahrzeuge', l: [info(f)], teil: 1 });
    }
  }
  if (l.length) game.broadcast({ t: 'fz', l });
}
/** Nachrichten vom Client. true = erledigt. */
export function fahrNachricht(game, p, m) {
  if (bordNachricht(game, p, m)) return true;
  switch (m.t) {
    case 'einsteigen': einsteigen(game, p, m.f | 0); return true;
    case 'aussteigen': aussteigen(game, p); return true;
    case 'sitzwechsel': sitzwechsel(game, p); return true;
    case 'fahrt': { const f = p.sitz && p.sitz.i === 0 && game.fz.get(p.sitz.f); if (!f || f.wrack || f.id !== m.f || !entpacken(m.z, f.z)) return true; game.broadcast({ t: 'fz', l: [[f.id, ...m.z]] }, p); if (Number.isFinite(m.h)) aufprall(game, f, Math.min(60, m.h)); return true; }
    case 'fztreffer': { const f = game.fz.get(m.f | 0); if (!f || !p.alive || p.down || (game.phase !== 'match' && game.phase !== 'lobby')) return true; if (game.phase === 'match' && f.s.some(id => id && game.players.get(id)?.team === p.team)) return true; schaden(game, f, durchschlag(f, Math.max(0, Math.min(400, +m.dmg || 0)), p.state?.p, m.w), p, m.w); return true; }
    case 'hupe': if (p.sitz && p.sitz.i === 0) game.broadcast({ t: 'hupe', f: p.sitz.f }, p); return true;
  }
  return false;
}
