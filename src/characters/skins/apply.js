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

// ---------- PLATZHALTER (Arbeiter „figuren“ liefert die echte Fassung) ----------
/** Ärmelfarbe für die Hände in der Ich-Ansicht. */
export function jackenFarbe(skin, bodyColor) { return skin?.look?.jacket ?? bodyColor ?? 0x3f6fa8; }
/** Kopf und Arme nur für die Kamera ausblenden, Schatten bleiben. */
export function egoKoerper(root, an) {
  const { head, armL, armR } = root.userData.parts;
  for (const p of [head, armL, armR]) p.traverse(o => {
    if (!o.isMesh || o.userData.fremd) return; o.userData.voll ??= o.material;
    if (an) { o.userData.geist ??= Object.assign(o.userData.voll.clone(), { colorWrite: false, depthWrite: false }); o.material = o.userData.geist; } else o.material = o.userData.voll;
  });
}
