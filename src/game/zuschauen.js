// Wem man nach dem Ausscheiden zusehen darf: nur dem eigenen Team, solange davon noch jemand lebt, danach allen.

const lebt = (r) => !r.dummy && r.alive && r.inMatch !== false;

/** Gibt es noch lebende Mitspieler? kommtWieder = Spielart mit Wiedereinstieg, dort ist das Team nie ausgelöscht. */
const teamLebt = (alle, isMate, kommtWieder) => alle.some(r => isMate(r) && r.inMatch !== false && (kommtWieder || lebt(r)));

/** Alle, denen man gerade zusehen darf, Mitspieler zuerst. Wer noch im Luftschiff sitzt, zählt als lebend, ist aber nicht zu sehen. */
export function zuschauZiele(alle, isMate, kommtWieder = false) {
  const nurTeam = teamLebt(alle, isMate, kommtWieder);
  return alle.filter(r => lebt(r) && r.pose !== 'bus' && (!nurTeam || isMate(r))).sort((a, b) => (isMate(b) - isMate(a)) || a.id - b.id);
}

/** Darf man bei r bleiben? */
export const zuschauErlaubt = (r, alle, isMate, kommtWieder = false) => !!r?.alive && (isMate(r) || !teamLebt(alle, isMate, kommtWieder));

/** Das nächste Ziel in Richtung dir; ist das bisherige nicht mehr dabei, das erste der Liste. */
export function naechstesZiel(ziele, id, dir) {
  const i = ziele.findIndex(r => r.id === id);
  return i < 0 ? ziele[0] ?? null : ziele[(i + dir + ziele.length) % ziele.length];
}
