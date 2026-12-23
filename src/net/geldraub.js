// Geldraub in der Notenbank. Der Server prüft alle Aktionen aus den Positionen der Spieler.
import { Vector3 } from 'three';
import { heightAt } from '../world/terrain.js';
import { Modus } from './modi.js';

const KNACKEN = 5000, RUECKGABE = 20000;
const von = new Vector3(), richtung = new Vector3();

const position = p => {
  const q = p?.state?.p;
  return Array.isArray(q) && q.length === 3 && q.every(Number.isFinite) ? q : null;
};

export class Geldraub extends Modus {
  constructor(game, arena) {
    super(game, 'geldraub', { ...arena, spawns: { ...arena.spawns, 2: arena.geldraub.wache } });
    this.angriff = 1;
    const { tresor, wagen } = arena.geldraub;
    this.raub = { tresor, wagen, bis: 0, streit: false, offen: false,
      saecke: Array.from({ length: this.ziel }, () => ({ st: 'tresor', by: 0, p: null, bis: 0 })) };
  }
  info() { return { ...super.info(), raub: this.raub }; }
  platz(p) { return super.platz(p, true); } // auch nach dem Tod auf der eigenen Seite
  traegt(p) { return this.raub.saecke.find(s => s.by === p.id); }
  melden(was, p) { this.game.broadcast({ t: 'raub', r: this.raub, was, id: p?.id }); }

  // Gemeinsamer Aufruf aus Modus.tod und Modus.weg, auch beim Entfernen eines Bots.
  flaggeFallen(p) {
    const s = this.traegt(p);
    if (!s || this.game.phase !== 'match') return;
    const ort = position(p);
    if (!ort) { Object.assign(s, { st: 'tresor', by: 0 }); this.melden('zurueck'); return; }
    const [x, y, z] = ort;
    const boden = Math.max(heightAt(x, z), this.game.collision?.floorBelow(x, y + 0.5, z, 20) ?? -Infinity);
    Object.assign(s, { st: 'liegt', by: 0, p: [x, boden, z], bis: this.game.now() + RUECKGABE });
    this.melden('verloren', p);
  }

  // Keine Übergaben durch Wände oder von der Etage darüber.
  erreicht(p, ziel) {
    const [x, y, z] = p.state.p, [a, b, c, r = 1.6] = ziel;
    if (Math.abs(y - b) > 1.8 || Math.hypot(x - a, z - c) > r) return false;
    von.set(x, y + 1.2, z);
    const d = richtung.set(a, b + 0.6, c).sub(von).length();
    return d < 0.1 || !this.game.collision?.raycast(von, richtung.divideScalar(d), d - 0.05);
  }
  knacken(now, leute) {
    const r = this.raub;
    const angriff = leute.some(p => p.team === 1 && this.erreicht(p, r.tresor));
    const streit = angriff && leute.some(p => p.team === 2 && this.erreicht(p, r.tresor));
    const bis = angriff && !streit ? r.bis || now + KNACKEN : 0;
    if (bis && now >= bis) {
      r.offen = true; r.bis = 0; this.melden('offen');
    } else if (r.bis !== bis || r.streit !== streit) {
      r.bis = bis; r.streit = streit; this.melden('tresor');
    }
  }
  tickRaub(now) {
    if (now >= this.bis) return;
    const r = this.raub, leute = this.spieler().filter(p => p.alive && position(p));
    if (!r.offen) this.knacken(now, leute);
    if (!r.offen) return;
    for (const s of r.saecke) {
      if (s.st === 'wagen') continue;
      if (s.st === 'getragen') {
        const p = this.game.players.get(s.by);
        if (p?.alive && position(p) && this.erreicht(p, r.wagen)) {
          s.by = 0; s.st = 'wagen'; this.punkte[1]++; p.punkte += 5; this.neu = true;
          if (p.bot) p.ai.zielT = 0;
          this.melden('geladen', p);
        }
        continue;
      }
      if (s.st === 'liegt') {
        const wache = now < s.bis && leute.find(p => p.team === 2 && this.erreicht(p, s.p));
        if (wache || now >= s.bis) {
          if (wache) { wache.punkte++; this.neu = true; }
          Object.assign(s, { st: 'tresor', p: null, bis: 0 });
          this.melden('zurueck', wache || null); continue;
        }
      }
      const p = leute.find(o => o.team === 1 && !this.traegt(o) && this.erreicht(o, s.p || r.tresor));
      if (p) {
        Object.assign(s, { st: 'getragen', by: p.id, p: null, bis: 0 });
        if (p.bot) p.ai.zielT = 0;
        this.melden('genommen', p);
      }
    }
  }
  pruefen(now = this.game.now()) {
    if (this.game.phase !== 'match') return;
    if (this.punkte[1] === this.ziel) this.ende(1);
    else if (now >= this.bis) this.ende(2);
  }

  // Beim Warten im Tresorraum den Zugang aus Richtung der Schließfächer beobachten.
  wachtRichtung() { return Math.PI; }
  botZiel(bot, weit) {
    const { tresor, wagen, saecke } = this.raub;
    const ziel = (p, radius) => [p[0], p[1], p[2], radius];
    if (this.traegt(bot)) return ziel(wagen, 0.3);
    const boden = saecke.filter(s => s.st === 'liegt').sort((a, b) => weit(a.p) - weit(b.p))[0];
    if (boden) return ziel(boden.p, 0.25);
    const unterwegs = saecke.some(s => s.by);
    if (bot.team === 2) {
      if (unterwegs && (bot.ai.angriff || !saecke.some(s => s.st === 'tresor'))) return ziel(wagen, 4);
      return [...ziel(tresor, bot.ai.angriff ? 2.8 : 0.6), 3000];
    }
    if (saecke.some(s => s.st === 'tresor')) return ziel(tresor, 0.4);
    return ziel(wagen, 3);
  }
}
