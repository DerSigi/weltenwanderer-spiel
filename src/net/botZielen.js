// Zielen der Bots, für alle Spielarten gleich: Nach dem Bemerken (reaktion in botTypen.js) dreht sich ein Bot mit endlichem Tempo zum Gegner,
// legt an und schießt erst dann. Die Trefferquote steigt danach noch weiter an (chance() in botKampf.js, schiessen() in botsArena.js).
// Test: node tools/test-bots-zielen.mjs
const DREHTEMPO = 5.2, GENAU = 0.14; // Drehung in rad/s; Abweichung in rad, ab der er den Gegner im Visier hat

/** Millisekunden vom ersten Anlegen bis zum ersten Schuss: weiter weg und mit Zielfernrohr länger, gute Schützen schneller. */
export const zielzeit = (typ, weit, w) => (280 + Math.min(weit, 60) * 8) * (w?.scope ? 1.35 : 1) / typ.koennen * (0.8 + Math.random() * 0.5);

/** Blick aus der Richtung von weiter zur Richtung hin drehen. true, sobald der Gegner im Visier ist. */
export function richte(bot, von, hin, dt) {
  const d = Math.atan2(Math.sin(hin - von), Math.cos(hin - von)), m = DREHTEMPO * bot.ai.typ.koennen * dt, k = Math.max(-m, Math.min(m, d));
  bot.state.y = von + k; return Math.abs(d - k) < GENAU;
}

/** Anlegen auf den Gegner id. true, sobald er schießen darf. Kurz verdeckte Gegner (1,5 s) behält er im Visier, danach legt er kürzer neu an. */
export function anlegen(bot, id, weit, w, now) {
  const { ai } = bot, a = ai.anlegen;
  if (a?.id !== id || now - a.zuletzt > 1500) ai.anlegen = { id, ab: now + zielzeit(ai.typ, weit, w) * (a?.id === id && now - a.zuletzt < 5000 ? 0.6 : 1), zuletzt: now }; else a.zuletzt = now;
  return now >= ai.anlegen.ab;
}
export const imVisier = (bot, id, now) => bot.ai.anlegen?.id === id && now >= bot.ai.anlegen.ab;
