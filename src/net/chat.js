// Chat mit Kanälen. Client → Server: chat {text, kanal, an?}, Server → Client: chat {text, kanal, id?, von?, name?, an?, ich?}. Beschrieben in AGENTS.md.
// team und lobby verteilt die Lobby selbst (gamelogic.js), alle und privat der Hauptprozess über alle Lobbys (lobbys.js).
// Ohne Hauptprozess (Solo, Tailscale-Gastgeber) gibt es nur eine Lobby: Dann erledigt gamelogic.js auch alle und privat.
import { modusById } from './modi.js';
import { hoertChat } from './botTeam.js';

const LAENGE = 120, PAUSE = 400, FENSTER = 10000, HOECHSTENS = 8; // höchstens 8 Nachrichten in 10 s an Menschen außerhalb des eigenen Teams
/** Eine Zeile Text, ohne Steuer- und Richtungszeichen (die könnten Namen und Kanal verfälschen) */
export const chatText = (roh) => (typeof roh === 'string' ? roh : '').replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, LAENGE);
/** Darf wer (Spieler oder Nutzer) jetzt schreiben? */
function takt(wer, now, streng) {
  if (now - (wer.chatT || 0) < PAUSE) return false;
  if (streng) { wer.chatZuletzt = (wer.chatZuletzt || []).filter(t => now - t < FENSTER); if (wer.chatZuletzt.length >= HOECHSTENS) return false; wer.chatZuletzt.push(now); }
  wer.chatT = now; return true;
}
/** Hat der Spieler gerade ein Team, dem er schreiben kann? */
export const imTeam = (game, p) => game.phase !== 'lobby' && !!p.inMatch && (game.modus ? game.modus.teams > 0 : modusById(game.spielart).arena ? false : game.teamSize > 1);

/** Chat innerhalb einer Lobby. Ohne kanal (Bots) geht es ans Team, wenn es eines gibt, sonst an die Lobby. */
export function lobbyChat(game, p, msg) {
  const text = chatText(msg.text), team = imTeam(game, p); let kanal = ['team', 'lobby', 'alle', 'privat'].includes(msg.kanal) ? msg.kanal : team ? 'team' : 'lobby';
  if (kanal === 'team' && !team) kanal = 'lobby'; // die Runde ist beim Tippen zu Ende gegangen
  if (!text) return; if (!p.bot && !takt(p, game.now(), kanal !== 'team')) { game.sendTo(p, { t: 'chat', kanal: 'info', text: 'Zu schnell, warte kurz' }); return; }
  if (kanal === 'team') { game.sendTeam(p, { t: 'chat', id: p.id, text, kanal }); hoertChat(game, p, text); return; }
  if (kanal !== 'privat') { game.broadcast({ t: 'chat', id: p.id, text, kanal }); return; }
  const menschen = [...game.players.values()].filter(o => !o.bot), ziel = finde(menschen, msg.an, o => o.id);
  fluestern(ziel, p, msg.an, (o, m) => game.sendTo(o, m), o => o.id, text);
}

/** Chat über alle Lobbys eines Servers. false = betrifft nur die eigene Lobby, die Nachricht geht an sie weiter. */
export function hausChat(haus, u, msg) {
  if (msg.kanal !== 'alle' && msg.kanal !== 'privat') return false;
  const text = chatText(msg.text), senden = (o, m) => o.conn.send(JSON.stringify(m)), leute = [...haus.nutzer.values()]; if (!text) return true;
  if (!takt(u, Date.now(), true)) { senden(u, { t: 'chat', kanal: 'info', text: 'Zu schnell, warte kurz' }); return true; }
  if (msg.kanal === 'alle') for (const o of leute) senden(o, { t: 'chat', kanal: 'alle', von: u.c, name: u.name, clan: haus.clans?.tag(u.konto_) || undefined, text, ...(o === u && { ich: 1 }) });
  else fluestern(finde(leute, msg.an, o => o.c), u, msg.an, senden, o => o.c, text);
  return true;
}

/** Empfänger über seine Nummer oder den getippten Namen. Bei gleichen Namen gewinnt das Konto vor dem Gast. */
function finde(leute, an, nr) {
  if (typeof an === 'number') return leute.find(o => nr(o) === an); const klein = (n) => String(n).trim().toLowerCase(), k = typeof an === 'string' && klein(an); if (!k) return undefined;
  const l = leute.filter(o => klein(o.name) === k); return l.find(o => o.konto_ || o.konto === true) || l[0];
}
function fluestern(ziel, p, an, senden, nr, text) {
  if (!ziel || ziel === p) { senden(p, { t: 'chat', kanal: 'info', text: ziel ? 'Dir selbst kannst du nicht flüstern' : `${typeof an === 'string' && chatText(an).slice(0, 16) || 'Dieser Spieler'} ist nicht online` }); return; }
  senden(ziel, { t: 'chat', kanal: 'privat', von: nr(p), name: p.name, text }); senden(p, { t: 'chat', kanal: 'privat', an: nr(ziel), name: ziel.name, text, ich: 1 });
}
