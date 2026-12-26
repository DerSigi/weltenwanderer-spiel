// Soundtrack und Erzählerstimme. Die Stücke liegen in klaenge/musik/ (tools/musik/soundtrack.py), die Sätze in klaenge/stimme/ (tools/musik/stimme.py).
// Regeln: Musik im Menü, zur Ankunft in einer Welt, in den letzten 30 Sekunden und am Ende. Dazwischen bleibt es still, damit man Schritte hört.
// Nur bei den Zombies läuft Musik durch und wird mit jeder Welle dichter.
// main.js ruft schritt() jedes Bild sowie ankunft(), schluss() und tat(); Title Card, Portal und Belohnungen melden sich als Ereignis `ww-klang` ({ was, welt }).
// Jeder gesprochene Satz geht als Ereignis `ww-stimme` ({ text, dauer in s }) an die Anzeige.
import { SIEG_WELLE } from '../net/zombieArten.js';
const RAND = 0.1;                                            // s Überhang der Schleifen vorn und hinten, wie in tools/musik/klang.py
const LAUT = { titel: 1, menue: 0.8, welt: 0.75, portal: 0.8, finale: 0.7, sieg: 0.9, niederlage: 0.9, stufe: 0.7, zombies: 0.5 };
const MENUE_AB = 5.6, FINALE = 30, UEBER_STIMME = 0.35;      // s nach Beginn der Title Card; s vor Schluss; Lautstärke der Musik, solange gesprochen wird
const RUHE = 900, WARTEN = 8000;                             // ms Abstand der Stimme zur eigenen Ausschaltung; so lange wartet die Ankunft auf das Portal
const OHNE_ENDE = new Set(['bombe', 'zombies', 'surf']);     // Spielarten ohne „noch dreißig Sekunden“
/** Lautstärke der vier Zombie-Schichten in Welle nr (0 = vor der ersten). In der Pause bleibt nur die Unruhe. */
export function schichten(nr, kampf) { const k = v => Math.min(1, Math.max(0, v)); return [1, ...(kampf ? [k(0.4 + nr / 5), k((nr - 2) / 4), k((nr - 5) / 4)] : [0, 0, 0])]; }
export const SAETZE = {
  titel: 'Weltenwanderer.', welt_insel: 'Die Lindenau-Insel. Hier beginnt jede Reise.', welt_fjord: 'Der Fjord. Kaltes Wasser, hohe Wände.', welt_mesa: 'Die Mesa. Roter Stein, so weit das Auge reicht.', welt_delta: 'Das Mangrovendelta. Achtet auf das Wasser.',
  welt_stadt: 'Eisenhafen. Die Stadt, die niemals schläft.', welt_ahrweiler: 'Ahrweiler. Vier Tore, eine Stadt.', welt_viertel: 'Das Speicherviertel. Hinter jeder Ecke lauert jemand.', welt_weisseshaus: 'Das Weiße Haus. Heute ohne Einladung.',
  welt_bank: 'Die Notenbank. Der Tresor wartet.', welt_alcatraz: 'Alcatraz. Von hier ist noch niemand entkommen.', welt_louvre: 'Das große Museum. Bitte nichts berühren.', welt_wiesn: 'Das Oktoberfest. Das Zelt ist voll, die Magazine auch.',
  welt_reichstag: 'Der Reichstag. Unter der Kuppel fällt die Entscheidung.', welt_grandcentral: 'Grand Central. Der letzte Zug fährt gleich ab.', welt_luxor: 'Luxor. Die alten Götter sehen zu.', welt_himeji: 'Himeji. Die Burg des weißen Reihers.', welt_calvarienberg: 'Der Calvarienberg. Stille über dem Tal.',
  zombies: 'Sie kommen. Haltet zusammen.', zombies_letzte: 'Die letzte Welle. Haltet durch.', zwei_teams: 'Nur noch zwei Teams.', ein_gegner: 'Nur noch ein Gegner.', letzte_sekunden: 'Noch dreißig Sekunden.',
  sieg_1: 'Sieg! Diese Welt gehört euch.', sieg_2: 'Sieg! Das Portal steht euch offen.', sieg_allein: 'Sieg! Du hast diese Welt bezwungen.', niederlage_1: 'Niederlage. Die nächste Welt wartet schon.', niederlage_2: 'Diese Reise endet hier.',
};

export class Musik {
  /** stuecke, stimmen: { name: url }. lage() → { lobby, phase, karte, dabei, me, remotes, modus (laufende Spielart oder null), jetzt (Serverzeit ms) } */
  constructor(sound, stuecke, stimmen, lage) {
    Object.assign(this, { sound, stuecke, stimmen, lage, puffer: new Map(), bett: null, bettName: '', stich: null, spricht: null, reihe: [], warte: null, portalT: -1e9, ankunftT: -1e9, tatT: -1e9, schlussT: -1e9, menueAb: 0, titelT: -1e9, naechster: 0 });
    this.neueRunde();
    if (typeof window !== 'undefined') { window.addEventListener('ww-klang', e => this.ereignis(e.detail || {})); document.addEventListener('visibilitychange', () => { if (document.hidden && this.bettName === 'menue') this.bettAus(0.4); }); }
  }
  neueRunde() { this.gesagt = new Set(); this.teams = 0; }
  get ctx() { return this.sound.ctx; }
  get an() { return !!this.ctx && this.sound.settings.musik > 0; }
  /** Musikgruppe mit eigenem Regler davor, der unter der Stimme leiser wird. */
  get bus() { if (!this._bus) { this._bus = this.ctx.createGain(); this._bus.connect(this.sound.groups.musik); } return this._bus; }
  /** Entpackt erst, wenn etwas gebraucht wird: Eine Minute Musik belegt entpackt über 20 MB. */
  lade(name, quelle = this.stuecke) {
    const da = this.puffer.get(name); if (da) return da; if (!quelle[name]) return Promise.resolve(null);
    const p = this.sound.entpacke(quelle[name]).catch(e => { console.warn('Musik nicht ladbar:', name, e); return null; }); this.puffer.set(name, p); return p;
  }
  vergiss(...namen) { for (const n of namen) this.puffer.delete(n); }
  /** Startet einen Puffer mit Einblenden. ab = Stelle in der Datei (s). */
  start(p, laut, { ein = 0.02, ab = 0, schleife = false, um = this.ctx.currentTime, ziel = this.bus } = {}) {
    const c = this.ctx, q = c.createBufferSource(), g = c.createGain(); q.buffer = p; if (schleife) { q.loop = true; q.loopStart = RAND; q.loopEnd = p.duration - RAND; ab += RAND; }
    g.gain.setValueAtTime(0.0001, um); g.gain.linearRampToValueAtTime(laut, um + ein); q.connect(g).connect(ziel); q.start(um, ab); return { q, g };
  }
  weg(s, aus) { if (!s) return; const t = this.ctx.currentTime; s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, aus / 3); try { s.q.stop(t + aus * 1.7); } catch (e) { /* schon zu Ende */ } }

  // ---------- Bett: läuft durch (Menü, Zombies, letzte 30 Sekunden) ----------
  bettAus(aus = 1.2) { for (const s of this.bett || []) this.weg(s, aus); this.bett = null; if (this.bettName === 'finale' || this.bettName === 'zombies') this.vergiss('finale', 'zombies_1', 'zombies_2', 'zombies_3', 'zombies_4'); this.bettName = ''; }
  async bettAn(name, namen, ein, ab = null) {
    if (this.bettName === name) return; this.bettAus(); this.bettName = name; const p = await Promise.all(namen.map(n => this.lade(n)));
    if (this.bettName !== name || p.some(x => !x)) return; // inzwischen anders entschieden
    const um = this.ctx.currentTime + 0.05; this.bett = p.map((x, i) => this.start(x, i ? 0.0001 : LAUT[name], { ein, um, ab: ab ? ab() : 0, schleife: name !== 'finale' }));
  }
  // ---------- Kurze Stücke: immer nur eines ----------
  async spiele(name, laut, seit = 0) {
    if (!this.an) return false; const nr = this.stichNr = (this.stichNr || 0) + 1, t = performance.now(); this.weg(this.stich, 0.5); this.stich = null;
    const p = await this.lade(name); if (nr !== this.stichNr || !p || performance.now() - t > 2500) return false;
    this.stich = this.start(p, laut, { ab: seit ? (performance.now() - seit) / 1000 : 0 }); this.stich.q.onended = () => { if (name.startsWith('welt_')) this.vergiss(name); }; return true;
  }
  /** Title Card: Das Logo erscheint 3,2 s nach dem Beginn, dort sitzt der Einschlag. Der Ton braucht nach dem Start einen Moment; erlaubt der Browser noch keinen, beginnt später gleich die Menümusik. */
  titel(mal = 12) {
    if (this.ctx?.state !== 'running') { if (mal) setTimeout(() => this.titel(mal - 1), 80); return; }
    if (!this.an) return; this.menueAb = this.titelT + MENUE_AB * 1000; this.spiele('titel', LAUT.titel, this.titelT); this.lade('menue');
  }
  /** Reiht einen Satz ein. nach = frühestens in so vielen ms. Je Runde kommt jeder Satz höchstens einmal. */
  sage(name, nach = 0) { if (this.gesagt.has(name) || !this.stimmen[name]) return; this.gesagt.add(name); this.reihe.push({ name, ab: performance.now() + nach, bis: performance.now() + nach + 6000 }); this.lade(name, this.stimmen); }
  async sprich(name) {
    this.spricht = name; const p = await this.lade(name, this.stimmen); this.vergiss(name); if (!p || this.spricht !== name) { this.spricht = null; return; }
    const c = this.ctx, t = c.currentTime, s = this.start(p, 1, { ziel: this.sound.groups.stimme }); this.stimme = s; this.bus.gain.setTargetAtTime(UEBER_STIMME, t, 0.12);
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('ww-stimme', { detail: { text: SAETZE[name], dauer: p.duration } }));
    s.q.onended = () => { if (this.stimme !== s) return; this.stimme = this.spricht = null; this.bus.gain.setTargetAtTime(1, c.currentTime, 0.35); };
  }
  schweig() { this.reihe.length = 0; if (this.stimme) { this.weg(this.stimme, 0.2); this.bus.gain.setTargetAtTime(1, this.ctx.currentTime, 0.3); } this.stimme = this.spricht = null; }

  // ---------- Anlässe ----------
  /** Neue Runde: Die Welt klingt an, sobald man durch das Portal ist (ohne Portal sofort). */
  ankunft(karte, art) { this.neueRunde(); this.schweig(); const t = performance.now(); this.warte = { karte, art, ab: t - this.ankunftT < 3000 ? t : t - this.portalT < WARTEN ? this.portalT + WARTEN : t + 400 }; }
  angekommen({ karte, art }) {
    this.warte = null; if (!this.ctx) return; const z = art === 'zombies'; if (!z) this.spiele('welt_' + karte, LAUT.welt); if (art !== 'surf') this.sage(z ? 'zombies' : 'welt_' + karte, z ? 1500 : 2300);
  }
  /** Rundenende. Gibt false zurück, wenn keine Musik läuft (dann spielt main.js die kurze Tonfolge). */
  schluss(sieg, allein = false) {
    const t = performance.now(); if (t - this.schlussT < 15000) return true; if (!this.ctx || this.lage().lobby) return false; this.schlussT = t; this.warte = null; this.schweig(); this.bettAus(0.5);
    this.sage(sieg ? allein ? 'sieg_allein' : Math.random() < 0.5 ? 'sieg_1' : 'sieg_2' : Math.random() < 0.5 ? 'niederlage_1' : 'niederlage_2', sieg ? 2600 : 1800); if (!this.an) return false; this.spiele(sieg ? 'sieg' : 'niederlage', LAUT[sieg ? 'sieg' : 'niederlage']); return true;
  }
  /** Eigene Ausschaltung: Die Stimme wartet kurz, damit der Trefferton nicht untergeht. */
  tat() { this.tatT = performance.now(); }
  ereignis({ was }) {
    const t = performance.now(), l = this.lage();
    if (was === 'titel') { this.titelT = t; this.sound.init(); this.titel(); }
    else if (was === 'logo') { if (this.ctx?.state === 'running') { this.gesagt.delete('titel'); this.sage('titel', 500); } }
    else if (was === 'titelende') { if (t < this.titelT + 4500) { this.menueAb = t; this.weg(this.stich, 0.6); this.stich = null; this.stichNr++; this.schweig(); } } // übersprungen
    else if (was === 'portal') { this.portalT = t; this.bettAus(1.5); this.spiele('portal', LAUT.portal); if (this.warte) this.warte.ab = t + WARTEN; }
    else if (was === 'ankunft') { this.ankunftT = t; if (this.warte) this.warte.ab = t; }
    else if (was === 'sieg' || was === 'niederlage') { if (l.dabei) this.schluss(was === 'sieg'); }
    else if (was === 'stufe' && (l.lobby || l.phase === 'end') && t - this.schlussT > 7000) this.spiele('stufe', LAUT.stufe);
  }

  /** Jedes Bild; entscheidet fünfmal je Sekunde, was laufen soll. */
  schritt() {
    const t = performance.now(); if (t < this.naechster) return; this.naechster = t + 200; const c = this.ctx; if (!c || c.state !== 'running') return; const l = this.lage(), m = l.modus, runde = l.phase === 'match' && !l.lobby;
    if (l.lobby || !this.an) { if (this.warte && !this.an && t >= this.warte.ab && !l.lobby) this.angekommen(this.warte); }
    else if (this.warte && t >= this.warte.ab) this.angekommen(this.warte);
    // Bett
    const rest = m && !OHNE_ENDE.has(m.id) && m.bis ? (m.bis - l.jetzt) / 1000 : Infinity;
    if (!this.an) { if (this.bettName) this.bettAus(0.3); }
    else if (l.lobby && l.phase !== 'end') { if (t >= this.menueAb && t - this.portalT > 5000 && !(typeof document !== 'undefined' && document.hidden)) this.bettAn('menue', ['menue'], this.menueAb && t - this.menueAb < 1500 ? 1.6 : 2.5); }
    else if (runde && m?.id === 'zombies' && m.welle) {
      this.bettAn('zombies', ['zombies_1', 'zombies_2', 'zombies_3', 'zombies_4'], 3);
      if (this.bettName === 'zombies' && this.bett) schichten(m.welle.nr, m.welle.phase === 'kampf').forEach((v, i) => { const b = this.bett[i]; if (b.v === v) return; if (!i && b.v === undefined) { b.v = v; return; } b.v = v; b.g.gain.setTargetAtTime(v * LAUT.zombies, c.currentTime, 1.4); });
    } else if (runde && l.dabei && rest > 1 && rest <= FINALE) { const ende = m.bis; this.bettAn('finale', ['finale'], 0.3, () => Math.max(0, FINALE - (ende - this.lage().jetzt) / 1000)); }
    else if (this.bettName) this.bettAus(l.phase === 'end' ? 0.5 : 1.2);
    // Stimme
    if (runde && l.dabei) {
      if (rest <= FINALE && rest > FINALE - 3) this.sage('letzte_sekunden');
      if (m?.id === 'zombies' && m.welle?.phase === 'kampf' && m.welle.nr === SIEG_WELLE) this.sage('zombies_letzte', 800);
      if (!m && l.me.alive) this.zaehle(l);
    }
    if (!runde && l.phase !== 'end' && !this.gesagt.has('titel')) this.reihe.length = 0; // zurück im Menü: nichts Altes mehr sagen
    const s = this.reihe[0]; if (s && !this.spricht && t >= s.ab && t - this.tatT > RUHE) { this.reihe.shift(); if (t < s.bis && this.sound.settings.stimme > 0) this.sprich(s.name); }
  }
  /** Battle Royale: letzte zwei Teams, letzter Gegner. Nur wenn die Runde mit mindestens drei Teams begann. */
  zaehle({ me, remotes }) {
    const teams = new Set(); let gegner = 0; for (const r of remotes.values()) if (r.alive && r.inMatch && !r.dummy && r.team !== me.team) { teams.add(r.team); if (!r.down) gegner++; }
    this.teams = Math.max(this.teams, teams.size); if (this.teams < 2 || teams.size !== 1) return;
    if (gegner === 1) { this.gesagt.add('zwei_teams'); this.reihe = this.reihe.filter(s => s.name !== 'zwei_teams'); this.sage('ein_gegner', 900); } else this.sage('zwei_teams', 900);
  }
}
