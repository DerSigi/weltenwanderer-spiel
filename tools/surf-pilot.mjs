// Autopilot für den Surf-Parcours: surft nur mit den Eingaben, die auch ein Mensch hat (Blick, A/D, W, Springen).
// Für tools/test-surf.mjs und tools/test-surf-browser.mjs. fehler = Zufallsabweichung, wie bei einem Menschen, der nicht perfekt zielt.
// Vor einer Sperre tiefer oder höher fahren als sonst
const hoehe = (q, s, fehler) => q.sperre && s < q.sperre.s + 2 ? (q.sperre.art === 'oben' ? 0.55 : 0.43) + fehler * 0.3 : 0.5 + fehler;
export function pilot(lauf, { lage, punkt }, e, fehler = 0) {
  const { p, v } = lauf, t = lauf.stueck(lauf.i), o = lage(t, p[0], p[1], p[2], {}); e.vor = 0; e.seite = 0; e.sprung = false; const kurs = Math.atan2(-v[0], -v[2]), wi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  if (t.art === 'bahn' && lauf.boden || lauf.i === 0 && o.s < t.L) { const z = punkt(t, Math.min(t.L + 3, Math.max(0, o.s) + 12)); if (t.tore) { const q = lauf.wahl ? 2 : -2; z.x += Math.cos(z.yaw) * q; z.z -= Math.sin(z.yaw) * q; } e.yaw = Math.atan2(p[0] - z.x, p[2] - z.z); e.vor = 1; e.sprung = lauf.hopst !== false; return e; }
  // Ziel: auf der Schräge halbe Tiefe halten, in der Luft die nächste Ideallinie anfliegen
  const linie = (q, s) => { const a = punkt(q, s); const u = q.art === 'rampe' ? q.seite * q.h * hoehe(q, s, fehler) / q.steil : q.tore ? (lauf.wahl ? 2 : -2) : fehler * 6; return { x: a.x + Math.cos(a.yaw) * u, z: a.z - Math.sin(a.yaw) * u }; };
  const auf = o.s < t.L - 2 ? t : lauf.stueck(lauf.i + 1), lo = lage(auf, p[0], p[1], p[2], {}), z = linie(auf, Math.max(-30, Math.min(auf.L, lo.s + 8))), soll = Math.atan2(p[0] - z.x, p[2] - z.z), ab = wi(soll - kurs);
  if (lauf.schraeg) { // In die Schräge drücken; zu tief: Nase zur Schräge, zu hoch: loslassen
    const u = Math.abs(o.u), mitte = t.w * hoehe(t, o.s, fehler), rein = -Math.sign(o.u); const tief = (u - mitte) / t.w; e.yaw = o.yaw - rein * Math.max(-0.1, Math.min(0.35, tief * 1.2)); e.seite = tief > -0.04 ? rein : 0; return e;
  }
  e.yaw = kurs + Math.max(-0.05, Math.min(0.05, ab)); if (Math.abs(ab) > 0.01) e.seite = ab > 0 ? -1 : 1; return e;
}
