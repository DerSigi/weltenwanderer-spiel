// Liegende Beute nur in der Nähe zeichnen: In langen Runden liegen über 1.000 Teile auf der Karte, jedes kostet mehrere Zeichenaufrufe und noch einmal Schatten.
// Ausgeblendete Teile sind ganz aus der Szene, sonst rechnet three jedes Bild ihre Lage nach. Aufheben und Antippen laufen über die Liste in main.js, nicht über die Szene.
export const SICHT = { klein: 60, gross: 90, selten: 130 }; // Meter ohne Zoom: Munition und Verbandszeug, Waffen, Ausrüstung und Rüstung, ab „episch“ mit Lichtfaden
export const SCHATTEN = 25, SPIEL = 1.08; // SPIEL: etwas Spielraum gegen Hin und Her an der Grenze

export const sichtweite = (art, stufe) => art !== 'w' && art !== 'g' && art !== 'r' ? SICHT.klein : stufe === 'epic' || stufe === 'legendary' ? SICHT.selten : SICHT.gross;

/** Merkt sich je Beutestück Grenze und schattenwerfende Teile, einmal nach dem Bauen. */
export function beuteAnmelden(g, art, stufe) {
  const werfer = []; g.traverse(o => { if (o.isMesh && o.castShadow) werfer.push(o); });
  g.userData.sicht = { weite: sichtweite(art, stufe), werfer, schatten: true };
}

/** Je Bild: k = Zoomfaktor geteilt durch die Detailweite. Im Zielfernrohr (k < 1) reicht die Sicht entsprechend weiter. */
export function beuteZeigen(beute, szene, auge, k) {
  for (const g of beute) {
    const s = g.userData.sicht, d = g.position.distanceTo(auge) * k, da = g.parent === szene;
    const zeigen = d < s.weite * (da ? SPIEL : 1);
    if (zeigen !== da) { if (zeigen) szene.add(g); else szene.remove(g); }
    if (!zeigen) continue;
    const schatten = d < SCHATTEN * (s.schatten ? SPIEL : 1);
    if (schatten !== s.schatten) { s.schatten = schatten; for (const m of s.werfer) m.castShadow = schatten; }
  }
}
