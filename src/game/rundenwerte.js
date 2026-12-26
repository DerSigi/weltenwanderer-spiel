// Zahlen einer Runde für die Auswertung (Anzeige: src/ui/auswertung.js): Schüsse, Treffer, Schaden, Eliminierungen, Gegner, Weg. Läuft nur im Client.
// Dazu die eigenen Rekorde je Spielart, gemerkt auf diesem Gerät (localStorage `ww-rekorde:<Konto>`).
import { profilKey } from '../net/profile.js';
import { kontoName } from './konto.js';

/** Werte mit Rekord: Schlüssel → [Name, Einheit] */
export const REKORDE = { kills: ['Eliminierungen', ''], schaden: ['Schaden', ''], weit: ['Weitester Abschuss', ' m'] };
const ab = (v) => Math.max(0, Math.round(v || 0));

export class Rundenwerte {
  constructor(art = 'royale', karte = '') {
    Object.assign(this, { art, karte, schuesse: 0, treffer: 0, kopf: 0, schaden: 0, erlitten: 0, geheilt: 0, weit: 0, weitVon: '', weg: 0, geholfen: 0, tode: 0, kills: 0, liste: [], waffen: new Map(), gegner: new Map(), offen: null });
  }
  waffe(w) { let e = this.waffen.get(w); if (!e) this.waffen.set(w, e = { schuesse: 0, treffer: 0, kopf: 0, kills: 0 }); return e; }
  person(id, name) { let e = this.gegner.get(id); if (!e) this.gegner.set(id, e = { name, an: 0, von: 0, kills: 0, tode: 0 }); if (name) e.name = name; return e; }
  /** Schuss abgegeben. Mehrere Kugeln (Schrot) zählen als einer. */
  schuss(w) { this.schuesse++; this.waffe(w).schuesse++; this.offen = { w, kopf: false, traf: false }; }
  /** Kugel getroffen, gehört zum letzten Schuss derselben Waffe. Messer und Bordwaffen ohne schuss() zählen nicht zur Trefferquote. */
  kugel(w, kopf) {
    const o = this.offen; if (!o || o.w !== w) return; const e = this.waffe(w);
    if (!o.traf) { o.traf = true; this.treffer++; e.treffer++; } if (kopf && !o.kopf) { o.kopf = true; this.kopf++; e.kopf++; }
  }
  /** Leben und Schild haben sich geändert: vorher/nachher = Summe aus beidem. von, an = Spieler-IDs, ich = eigene */
  werte({ an, von, ich, vorher, nachher, name, heil }) {
    const d = vorher - nachher; if (heil) { if (an === ich) this.geheilt += ab(-d); return; } if (!(d > 0)) return;
    if (an === ich) { this.erlitten += d; if (von && von !== ich) this.person(von, name).von += d; } else if (von === ich) { this.schaden += d; this.person(an, name).an += d; }
  }
  kill(id, name, w, weit = 0) { this.kills++; this.liste.push({ name, w, weit: ab(weit) }); this.person(id, name).kills++; if (w) this.waffe(w).kills++; if (weit > this.weit) { this.weit = weit; this.weitVon = name; } }
  tod(id, name) { this.tode++; if (id) this.person(id, name).tode++; }
  /** Zu Fuß gelaufene Meter seit dem letzten Bild */
  strecke(m) { if (m < 3) this.weg += m; }
  /** Fertige Zahlen für die Anzeige */
  bilanz() {
    const w = [...this.waffen].filter(([, e]) => e.kills || e.treffer).sort((a, b) => b[1].kills - a[1].kills || b[1].treffer - a[1].treffer)[0];
    const l = [...this.gegner.values()], meist = (f) => l.filter(e => f(e) > 0).sort((a, b) => f(b) - f(a))[0] || null, plage = meist(e => e.tode * 1000 + e.von), opfer = meist(e => e.kills * 1000 + e.an);
    return { art: this.art, karte: this.karte, kills: this.kills, tode: this.tode, schaden: ab(this.schaden), erlitten: ab(this.erlitten), geheilt: ab(this.geheilt), schuesse: this.schuesse, treffer: this.treffer, quote: this.schuesse ? this.treffer / this.schuesse : null, kopf: this.kopf,
      weit: ab(this.weit), weitVon: this.weitVon, weg: ab(this.weg), geholfen: this.geholfen, waffe: w ? { id: w[0], ...w[1] } : null, plage: plage && { ...plage, an: ab(plage.an), von: ab(plage.von) }, opfer: opfer && { ...opfer, an: ab(opfer.an), von: ab(opfer.von) } };
  }
}

const schluessel = () => 'ww-rekorde:' + (profilKey(kontoName() || '') || ''), lies = () => { try { const o = JSON.parse(localStorage.getItem(schluessel()) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
/** Bilanz mit den bisherigen Rekorden dieser Spielart vergleichen und neue speichern. → { neu: [Schlüssel], alt: { kills, schaden, weit } }. In der ersten Runde einer Spielart gilt nichts als neuer Rekord. */
export function rekorde(b, speicher = { lies, schreib: (o) => { try { localStorage.setItem(schluessel(), JSON.stringify(o)); } catch (e) {} } }) {
  const o = speicher.lies(), da = Object.hasOwn(o, b.art) && o[b.art] && typeof o[b.art] === 'object', alt = da ? o[b.art] : {}, neu = [], jetzt = {}, r = {};
  for (const k of Object.keys(REKORDE)) { r[k] = ab(alt[k]); jetzt[k] = Math.max(r[k], b[k]); if (da && b[k] > r[k]) neu.push(k); }
  speicher.schreib({ ...o, [b.art]: jetzt }); return { neu, alt: r };
}
