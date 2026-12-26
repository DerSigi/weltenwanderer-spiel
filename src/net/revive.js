// Niederschlagen und Wiederbeleben in Teamrunden (Server-Logik, läuft im Node-Server und im Browser).
// Ein Spieler auf 0 HP geht zu Boden, solange ein handlungsfähiges Teammitglied lebt.
// Am Boden läuft eine Ausblutzeit; Schaden, Zone und Blutungen verkürzen sie.
import { falle } from '../game/sturz.js';

export const DOWN_TIME = 40000;      // ms bis zum Ausbluten
export const DOWN_DMG_MS = 250;      // jeder Schadenspunkt am Boden kostet 0,25 s
export const REVIVE_TIME = 5000;     // ms Taste halten
export const REVIVE_RANGE = 2.6;     // m, etwas Spiel zur 2-m-Anzeige im Client
export const REVIVE_HP = 25;

/** Kann kämpfen, heilen und helfen: lebt, ist im Match und steht. */
export const able = (p) => !!(p && p.alive && p.inMatch && !p.down);

function hasAbleMate(game, v) {
  for (const o of game.players.values()) if (o !== v && o.team === v.team && able(o)) return true;
  return false;
}
function dist(a, b) {
  const p = a.state?.p, q = b.state?.p;
  if (!p || !q) return Infinity;
  return Math.hypot(p[0] - q[0], (p[1] - q[1]) * 0.5, p[2] - q[2]);
}
const downMsg = (v) => ({ t: 'down', id: v.id, by: v.down.by, w: v.down.w, until: v.down.until });

/** Wird statt der Eliminierung aufgerufen, wenn der Spieler auf 0 HP fällt. Gibt true zurück, wenn er zu Boden ging. */
export function tryKnock(game, v, by, w) {
  if (game.phase !== 'match' || !v.inMatch || v.down || !hasAbleMate(game, v)) return false;
  stopHelping(game, v);
  v.hp = 0; v.shield = 0; v.using = null; game.geschehen?.zuBoden(v);
  v.down = { until: game.now() + DOWN_TIME, by: by && by !== v ? by.id : 0, w: w || null, helper: 0, start: 0 };
  if (v.bot && v.state) { v.state.po = 'down'; v.state.w = null; }
  game.broadcast(downMsg(v));
  return true;
}

/** Schaden auf einen Niedergeschlagenen verkürzt die Ausblutzeit. */
export function hurtDowned(game, v, dmg, by, w) {
  v.down.until -= dmg * DOWN_DMG_MS;
  if (v.down.until > game.now()) { game.broadcast(downMsg(v)); return; }
  // Direkter Treffer eines Gegners erledigt den Spieler, sonst (Blutung, Zone) gilt er als ausgeblutet.
  const direct = by && by !== v && by.team !== v.team && !v.bleedTick;
  finish(game, v, direct ? by : null, direct ? w : null, !direct);
}

/** Endgültige Eliminierung eines Niedergeschlagenen; ohne Schützen zählt der Niederschlagende. */
function finish(game, v, killer, w, bled) {
  const d = v.down; if (!d || !v.alive) return;
  killer = killer || game.players.get(d.by) || null;
  clearDown(game, v);
  v.bledOut = bled; v.raus = true; // endgültig, nicht noch einmal niederschlagen
  game.eliminate(v, killer, w || d.w);
  v.bledOut = v.raus = false;
}

/** Nach jeder Eliminierung/jedem Verlassen: ohne handlungsfähiges Mitglied scheiden alle Niedergeschlagenen aus. */
export function teamWipe(game, team) {
  if (game.phase !== 'match') return;
  const members = [...game.players.values()].filter(p => p.team === team && p.inMatch && p.alive);
  if (members.some(able)) return;
  for (const p of members) if (p.alive && p.down) finish(game, p, null, null, false);
}

/** Aufräumen, wenn ein Spieler endgültig ausscheidet oder das Spiel verlässt. */
export function clearDown(game, p) {
  stopHelping(game, p);
  if (p.down && p.down.helper) cancel(game, p);
  for (const o of game.players.values()) if (o.down && o.down.helper === p.id) cancel(game, o);
  p.down = null;
}

function cancel(game, target) {
  const h = game.players.get(target.down.helper);
  if (h && h.helping === target.id) h.helping = 0;
  target.down.helper = 0; target.down.start = 0;
  game.broadcast({ t: 'reviving', id: target.id, by: 0 });
}

/** Helfer bricht ab (Taste losgelassen, Treffer, Ausscheiden). */
export function stopHelping(game, helper) {
  const id = helper.helping; if (!id) return;
  helper.helping = 0;
  const t = game.players.get(id);
  if (t && t.down && t.down.helper === helper.id) cancel(game, t);
}

/** Helfer beginnt mit dem Wiederbeleben. */
export function startRevive(game, helper, targetId) {
  const t = game.players.get(targetId);
  if (game.phase !== 'match' || !able(helper) || !t || t === helper || !t.alive || !t.down || t.team !== helper.team) return false;
  if (t.down.helper && t.down.helper !== helper.id) return false;
  if (dist(helper, t) > REVIVE_RANGE) return false;
  if (t.down.helper === helper.id) return true;
  stopHelping(game, helper);
  const now = game.now();
  t.down.helper = helper.id; t.down.start = now; helper.helping = t.id;
  game.broadcast({ t: 'reviving', id: t.id, by: helper.id, until: now + REVIVE_TIME });
  return true;
}

function revive(game, p, h) {
  p.down = null; h.helping = 0;
  p.hp = REVIVE_HP; p.shield = 0; p.bleed = { light: false, heavy: false };
  if (p.bot && p.state) { p.state.po = 'idle'; p.state.w = p.ai?.w || null; }
  game.broadcast({ t: 'revived', id: p.id, by: h.id, hp: p.hp });
  game.broadcast({ t: 'hp', id: p.id, hp: p.hp, sh: 0, by: 0, dmg: 0, heal: true });
  game.broadcast({ t: 'bleed', id: p.id, light: false, heavy: false });
}

/** In der Luft getroffene Bots (Helikopter, Gleiter) fallen zu Boden, dort kann man ihnen helfen. */
function sinke(game, p, dt) {
  const f = p.down.fall ||= { liegt: false }; if (f.liegt) return; const [x, y, z] = p.state.p, o = { x, y, z };
  falle(f, o, dt, game.collision); p.state.p = [+o.x.toFixed(2), +o.y.toFixed(2), +o.z.toFixed(2)];
}

/** Alle 100 ms aus GameServer.tick: Fortschritt, Abbruch bei Entfernung, Ausbluten. */
export function tickDowned(game, now) {
  const dt = Math.max(0, Math.min(1000, now - (game.lastDownTick || now)));
  game.lastDownTick = now;
  if (game.phase !== 'match') return;
  for (const p of game.players.values()) {
    if (!p.down || !p.alive) continue;
    const d = p.down;
    if (p.bot && !p.sitz && p.state?.p) sinke(game, p, dt / 1000);
    if (d.helper) {
      const h = game.players.get(d.helper);
      if (!able(h) || h.helping !== p.id || dist(h, p) > REVIVE_RANGE) cancel(game, p);
      else {
        d.until += dt; // Während der Hilfe steht die Ausblutzeit still.
        if (now - d.start >= REVIVE_TIME) { revive(game, p, h); continue; }
      }
    }
    if (now >= d.until) finish(game, p, null, null, true);
  }
}
