// Siegerehrung: Nach einem Sieg in einem Team-Modus sehen alle das ganze Siegerteam mit seinen Siegesposen (Anzeige: src/ui/siegerehrung.js).
// Der Server legt nur fest, wer dabei ist. Ablauf am Spielende: `end` → Siegerehrung → Tabelle → Lobby.
import { starteWahl } from './abstimmung.js';

export const EHRUNG_MS = 9000, TABELLE_MS = 12000, REIHE = 5, HOECHSTENS = REIHE * 3; // auf der Bühne stehen drei Reihen zu fünft

/** Felder für `end`: sieger = [{ id, name, skin, color, siegpose, ausweis, kills }], beste zuerst, bei mehreren Reihen erst die Menschen; mehr = weitere Teammitglieder ohne Platz. */
export function siegerehrung(spieler) {
  const l = spieler.slice().sort((a, b) => (b.punkte || 0) - (a.punkte || 0) || b.kills - a.kills || a.id - b.id);
  if (l.length > REIHE) l.sort((a, b) => !!a.bot - !!b.bot); // mehrere Reihen: Menschen stehen vorn und fehlen nie, auch wenn viele Bots besser waren
  const da = l.slice(0, HOECHSTENS);
  return { mehr: l.length - da.length, sieger: da.map(p => ({ id: p.id, name: p.name, skin: p.skin, color: p.color, siegpose: p.siegpose, ausweis: p.ausweis, kills: p.kills })) };
}

/** Ende der Runde melden und die Rückkehr in die Lobby planen. ehrung = Rückgabe von siegerehrung() oder null (kein Siegerteam). */
export function beenden(game, nachricht, ehrung) {
  game.phase = 'end'; for (const p of game.players.values()) p.fertig = false;
  const bis = game.now() + (ehrung ? EHRUNG_MS : 0) + TABELLE_MS, wahl = starteWahl(game, bis);
  game.broadcast({ t: 'end', ...nachricht, ...ehrung, ...(wahl && { wahl }) });
  game.timers.push({ at: bis, fn: () => game.backToLobby() });
}
/** „Zurück in die Lobby“ am Rundenende: Erst wenn alle Menschen wollen, sonst nähme einer den anderen die Siegerehrung weg. */
export function willZurueck(game, p) { p.fertig = true; return ![...game.players.values()].some(o => !o.bot && !o.aus && !o.fertig); }
