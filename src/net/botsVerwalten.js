// Bots während einer laufenden Runde hinzufügen und kicken. Nur der Gastgeber, nur in den Runden-Modi mit Wiedereinstieg (modi.js):
// Im Battle Royale gibt es keinen Einstieg mitten in der Runde, im Sprengsatz sind die Plätze fest und Bots füllen auf.
// Gilt für die laufende Runde, die Bot-Zahl aus der Lobby (`botCount`) bleibt für die nächste stehen.
import { modusById, mitBots } from './modi.js';
import { neuerBot } from './botsArena.js';

/** Darf man in dieser Spielart mitten in der Runde Bots verwalten? (auch der Client fragt hier) */
export const botsFrei = (spielart) => { const m = modusById(spielart); return !!m.arena && mitBots(m) && !m.koop; };
export const botListe = (game) => [...game.players.values()].filter(p => p.bot);

/** Nachricht `bot {was:'dazu', team?}`, `bot {was:'weg', id}` oder `bot {was:'alle'}` vom Gastgeber. */
export function botNachricht(game, p, msg, max) {
  if (p.id !== game.host || game.phase !== 'match' || !game.modus || !botsFrei(game.spielart) || !game.collision) return;
  if (msg.was === 'dazu') { if (!dazu(game, msg.team, max)) return; }
  else if (msg.was === 'weg') { const b = game.players.get(msg.id); if (!b?.bot) return; weg(game, b); }
  else if (msg.was === 'alle') { const l = botListe(game); if (!l.length) return; for (const b of l) weg(game, b); }
  else return;
  game.broadcast(game.lobbyInfo());
}
function dazu(game, team, max) {
  const m = game.modus, belegt = new Set(botListe(game).map(b => b.ai.i)); if (belegt.size >= max) return false;
  let i = 0; while (belegt.has(i)) i++; // kleinste freie Nummer, damit kein Name doppelt vorkommt
  const bot = neuerBot(game, m, i, m.teams && (team === 1 || team === 2) ? team : 0);
  m.einsteigen(bot); m.neu = true; return true;
}
function weg(game, bot) {
  game.modus.weg(bot); bot.alive = bot.inMatch = false; // andere Bots haben ihn vielleicht noch im Blick
  game.players.delete(bot.id); game.broadcast({ t: 'leave', id: bot.id, name: bot.name, bot: true });
}
