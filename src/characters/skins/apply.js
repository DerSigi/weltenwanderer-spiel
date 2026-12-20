// Baut eine Spielfigur mit Skin. Ein Skin ist ein Objekt:
// { id, name, rarity, desc, look: {jacket, pants, skin, hair, scarf, cap, leather, leatherDark, headStyle},
//   dress({ THREE, toon, palette, mesh, rng, parts, root }) }  // hängt Zusatzteile an parts.head/torso/…
import { buildPlayer } from '../player.js';

export function buildSkinnedPlayer(ctx, skin, bodyColor) {
  const root = buildPlayer({ ...ctx, bodyColor, look: skin && skin.look });
  if (skin && skin.dress) skin.dress({ ...ctx, parts: root.userData.parts, root });
  root.userData.skin = skin ? skin.id : null;
  return root;
}
