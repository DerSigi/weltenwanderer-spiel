// Baut eine Spielfigur mit Skin. Ein Skin ist ein Objekt:
// { id, name, rarity, desc, look: {jacket, pants, skin, hair, scarf, cap, leather, leatherDark, headStyle},
//   bau(b, K),                 // eigenes Kostüm: b = Bau (siehe ../bausatz.js), K = Kleidung und Körperteile (siehe ../koerper.js)
//   farben: { platz: hex } }   // Farben der im Kostüm benutzten Plätze (überschreiben look)
import { buildPlayer, teamstoff } from '../player.js';
import { nurSchatten } from '../bausatz.js';

export function buildSkinnedPlayer(ctx, skin, bodyColor) {
  const root = buildPlayer({ ...ctx, bodyColor, look: skin && skin.look, kostuem: skin && skin.bau ? skin : null });
  if (skin && skin.dress) skin.dress({ ...ctx, parts: root.userData.parts, root });
  root.userData.skin = skin ? skin.id : null;
  return root;
}

/** Ärmelfarbe (Hex) für die Hände in der Ich-Ansicht. */
export function jackenFarbe(skin, bodyColor) { return skin?.look?.aermel ?? skin?.look?.jacket ?? teamstoff(bodyColor); }
/** Kopf, Hals und Arme nur für die Kamera ausblenden, der Schatten bleibt vollständig. */
export function egoKoerper(root, an) {
  root.children.find((o) => o.name === 'koerper')?.ego(an);
  const { head, armL, armR } = root.userData.parts;
  for (const p of [head, armL, armR]) p.traverse((o) => { if (o.isMesh && !o.userData.fremd) { o.userData.voll ??= o.material; o.material = an ? nurSchatten : o.userData.voll; } });
}
