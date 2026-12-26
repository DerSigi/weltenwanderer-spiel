// Welches Heilmittel gerade das richtige ist (Taste H tippen) und was im Heilrad steht (H halten).
import { beschaedigt } from './ruestung.js';
import { MEDS } from '../net/heilmittel.js';

export const WIRKUNG = { flick: 'Halbe Haltbarkeit für Weste und Helm', bandage: 'Stoppt leichte Blutung, +5 Leben', tourniquet: 'Stoppt starke Blutung, +5 Leben', medkit: '+50 Leben, stoppt leichte Blutung', supply: 'Bis zu 50 Punkte, erst Leben, dann Schild' };
const SYMBOL = { flick: 'ruestung', bandage: 'verband', tourniquet: 'aderpresse', medkit: 'medkit', supply: 'versorgung' };

/** Heilmittel, das „automatisch behandeln“ nimmt, oder null */
export function empfohlen({ hp, shield, bleed, meds, ruest }) {
  if (bleed.heavy && meds.tourniquet > 0) return 'tourniquet';
  if (bleed.light && meds.bandage > 0) return 'bandage';
  if (hp < 100 && meds.supply > 0) return 'supply';
  if (hp < 100 && meds.medkit > 0) return 'medkit';
  if (bleed.light && meds.medkit > 0) return 'medkit';
  if (shield < 100 && meds.supply > 0) return 'supply';
  if (meds.flick > 0 && beschaedigt(ruest)) return 'flick';
  return null;
}
/** Einträge für das Rad (src/ui/rad.js). Neue Heilmittel in MEDS erscheinen von selbst. mult = Heiltempo durch Ausrüstung. Läuft schon eine Behandlung, lässt sie sich abbrechen. */
export function heilEintraege(me, mult = 1) {
  const rat = empfohlen(me), sek = (s) => s.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' s';
  const l = Object.entries(MEDS).map(([id, m]) => { const n = me.meds[id] || 0; return { id, name: m.name, symbol: SYMBOL[id] || m.symbol || 'verband', klein: n ? `${n}×, ${sek(m.time * mult)}` : 'keins dabei', info: WIRKUNG[id] || m.info || '', aus: !n || me.using?.kind === id, rat: id === rat }; });
  return me.using ? [...l, { id: 'abbrechen', name: 'Abbrechen', symbol: 'zu', info: 'Behandlung beenden' }] : l;
}
