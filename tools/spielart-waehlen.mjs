// Hilfe für Browser-Tests: Spielart in der Lobby wählen. Zu sehen sind nur die Spielarten der gewählten Gruppe, deshalb notfalls erst auf deren Kachel klicken.
import { GRUPPEN } from '../src/ui/spielarten.js';
/** wo = '#lbArten' vor dem Beitreten, '#lbParty' in der Lobby */
export async function waehleArt(p, wo, id) {
  if (!await p.locator(`${wo} [data-art=${id}]`).count()) await p.click(`${wo} .art-gruppen button:has-text("${GRUPPEN.find(g => g.arten.includes(id)).name}")`);
  await p.click(`${wo} [data-art=${id}]`);
}
