// Client des Zombie-Modus (Server: src/net/zombies.js): Wellen und Pausen melden, Einkauf, Säure in der Luft und am Boden, Stimmen, Wegmarken.
// Wird von modusClient.js benutzt und hat dieselben Einstiegspunkte wie bombeClient.js. Die Wellenanzeige oben zeichnet modusHud.js.
import * as THREE from 'three';
import { kbd } from './tasten.js';
import { createShop, sold } from '../ui/shop.js';
import { ZOMBIE_SHOP } from '../net/zombieShop.js';
import { ARTEN, KOLOSS_ALLE, SIEG_WELLE } from '../net/zombieArten.js';
import { createZombieStimmen } from './zombieStimmen.js';

const ROT = '#e8604c', BERN = '#e6a765', GRUEN = '#7fd88a', PFUETZE_S = 2.2;

/** o wie in bombeClient.js, dazu kaufHud (kaufHud.js) und auffuellen() = Magazine und Vorrat voll machen */
export function createZombieClient(o) {
  const { scene, esc, toast, sound, me, remotes, game, send, serverNow, kaufHud } = o, stimmen = createZombieStimmen(sound);
  let shop = null, m = null, besitz = null, getragen = '', offenSeit = 0, bereit = false, rufT = 0, plusBis = 0, plus = 0;
  const welt = new THREE.Group(), fluege = [], pfuetzen = []; welt.name = 'Zombies';
  const saft = new THREE.MeshStandardMaterial({ color: 0x7fa01e, emissive: 0x5f8a10, emissiveIntensity: 0.9, roughness: 0.25 }), kugel = new THREE.IcosahedronGeometry(0.11, 2), tropfen = new THREE.IcosahedronGeometry(0.05, 1), scheibe = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  { const p = scheibe.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 0.72 + 0.16 * Math.sin(a * 3 + 1) + 0.12 * Math.sin(a * 7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
  const pause = () => !!m && m.welle.phase === 'pause', kauf = () => pause() && game.phase === 'match' && me.alive && !me.down;
  const schluessel = (b) => JSON.stringify([b.haupt, b.neben, b.gadget]), zombies = () => [...remotes.values()].filter(r => r.zombie && r.alive);

  const laden = () => shop ||= createShop({ esc, id: 'zshop', gruppen: ZOMBIE_SHOP, kaufen: (k) => send({ t: 'kauf', k }), zu: () => oeffnen(false), weiter: () => { bereitMelden(); oeffnen(false); } });
  function oeffnen(an) {
    if (an === !!shop?.offen || an && !kauf()) return;
    if (an) { laden(); offenSeit = performance.now(); shopStand(); } shop.zeigen(an); o.maus(an);
  }
  function shopStand() { if (!besitz || !m) return; shop.stand(besitz, false, m.welle.nr ? `Vor Welle ${m.welle.nr + 1}` : 'Vor der ersten Welle', o.name); shop.uhr(m.welle.ab - serverNow()); }
  function bereitMelden() { if (!pause() || !m.welle.nr || bereit) return; bereit = true; send({ t: 'weiter' }); }
  function leeren() { for (const f of [...fluege, ...pfuetzen]) { f.g.removeFromParent(); f.mat?.dispose(); } fluege.length = pfuetzen.length = 0; welt.removeFromParent(); }

  function spucke(t) {
    const g = new THREE.Group(); g.add(new THREE.Mesh(kugel, saft)); for (let i = 0; i < 4; i++) { const q = new THREE.Mesh(tropfen, saft); q.position.set((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.3); g.add(q); }
    const von = new THREE.Vector3(...t.von), nach = new THREE.Vector3(...t.nach); g.position.copy(von); welt.add(g); fluege.push({ g, von, nach, t: 0, d: t.ms / 1000, hoch: von.distanceTo(nach) * 0.1 }); stimmen.spucken(von);
  }
  function platsch(p) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x4f6a12, emissive: 0x3a5a06, emissiveIntensity: 0.3, roughness: 0.2, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const g = new THREE.Mesh(scheibe, mat); g.position.copy(p).y += 0.03; g.rotation.y = Math.random() * 6; g.scale.setScalar(0.2); welt.add(g); pfuetzen.push({ g, mat, t: 0 }); stimmen.platschen(p);
  }

  const C = {
    koop: true, get offen() { return !!shop?.offen; }, get geld() { return besitz?.team ? new Map(besitz.team) : new Map(); }, get bereit() { return bereit; },
    start(modus) { m = modus; besitz = null; bereit = false; plus = 0; scene.add(welt); kaufHud.an(); },
    ende() { if (!m) return; if (shop?.offen) shop.zeigen(false); m = null; leeren(); kaufHud.aus(); },
    oeffnen, handelt: () => false, halten() {}, loslassen() {},
    mausGefangen() { if (!C.offen) return; if (performance.now() - offenSeit < 1200) o.maus(true); else shop.zeigen(false); },
    taste(code) {
      if (!m || game.phase !== 'match') return false;
      if (C.offen && (code === 'KeyB' || code === 'Escape')) { oeffnen(false); return true; }
      if (!me.alive) return false;
      if (code === 'KeyB') { if (kauf()) oeffnen(true); else toast('Einkaufen geht nur zwischen den Wellen'); return true; }
      if (code === 'Enter' && pause() && m.welle.nr) { bereitMelden(); if (C.offen) oeffnen(false); return true; }
      return false;
    },
    prompt(pr) { if (m && kauf() && !C.offen && !pr.style.display.includes('block')) { pr.innerHTML = kbd('KeyB') + ' einkaufen'; pr.style.display = 'block'; } },
    /** Mitspieler am Boden und die letzten Zombies einer Welle. */
    ziele() {
      if (!m) return []; const l = []; for (const r of remotes.values()) if (r.down && r.alive && r.team === me.team) l.push({ p: [r.cur.x, r.cur.y - 1, r.cur.z], f: ROT, zeichen: '', text: r.name + ' am Boden' });
      if (m.welle.phase === 'kampf' && m.welle.rest <= 3) for (const r of zombies()) l.push({ p: [r.cur.x, r.cur.y, r.cur.z], f: BERN, zeichen: '', text: r.name });
      return l;
    },
    /** Ein Zombie ist gefallen (die Nachricht „kill“ wertet sonst main.js aus). */
    gefallen(r) { stimmen.sterben(r.zombie, r.cur.clone().setY(r.cur.y + 1.4)); },
    onNet(t) {
      if (!m) return false;
      switch (t.t) {
        case 'welle': {
          const alt = m.welle, w = m.welle = t.w; if (alt.phase === w.phase && alt.nr === w.nr) return true;
          if (w.phase === 'kampf') { oeffnen(false); kaufHud.melde('Welle ' + w.nr, w.nr % KOLOSS_ALLE ? `${w.gesamt} Zombies kommen` : `${w.gesamt} Zombies kommen, ein Koloss ist dabei`, ROT, 3600); stimmen.horn(); }
          else { bereit = false; m.wartetLohn = true; sound.melodie([392, 523, 659], 150, 0.16); }
          return true;
        }
        case 'besitz': {
          const vorher = besitz; besitz = t; const neu = schluessel(t.besitz);
          if (kauf() && getragen && neu !== getragen) { getragen = neu; o.anlegen(t.besitz); } else if (t.voll && me.alive) o.auffuellen();
          if (vorher && t.geld < vorher.geld) sound.pickup();
          if (vorher && t.geld > vorher.geld && !t.lohn && !pause()) { plus = (performance.now() < plusBis ? plus : 0) + t.geld - vorher.geld; plusBis = performance.now() + 1400; }
          if (t.lohn && m.wartetLohn) { m.wartetLohn = false; const n = m.welle.nr; kaufHud.melde(`Welle ${n} überstanden`, `+${sold(t.lohn)} Sold${n === SIEG_WELLE ? '. Ab jetzt zählt die Runde als Sieg' : ''}`, GRUEN, 4200); }
          kaufHud.geld(t.geld); if (C.offen) shopStand(); return true;
        }
        case 'zombie': {
          const r = remotes.get(t.id); if (t.was === 'spuck') { spucke(t); r?.leben.pranke(t.ms); return true; }
          if (r) { r.leben.pranke(t.ms); stimmen.angriff(r.zombie, r.cur.clone().setY(r.cur.y + 1.5)); } return true;
        }
      }
      return false;
    },
    eingestiegen(t) { getragen = schluessel({ haupt: t.waffen[0], neben: t.waffen[1], gadget: t.gadget ?? null }); },
    update(zeit) {
      if (!m) return; const now = serverNow(), dt = Math.min(0.1, Math.max(0, zeit - (C.zeit ?? zeit))); C.zeit = zeit;
      if (C.offen) { if (!kauf() || o.verdeckt()) oeffnen(false); else shop.uhr(m.welle.ab - now); }
      kaufHud.notiz(performance.now() < plusBis ? `+${sold(plus)}` : '');
      for (let i = fluege.length - 1; i >= 0; i--) { const f = fluege[i], k = Math.min(1, (f.t += dt) / f.d); f.g.position.lerpVectors(f.von, f.nach, k).y += f.hoch * 4 * k * (1 - k); f.g.rotation.x += dt * 7; if (k >= 1) { f.g.removeFromParent(); fluege.splice(i, 1); platsch(f.nach); } }
      for (let i = pfuetzen.length - 1; i >= 0; i--) { const f = pfuetzen[i], k = (f.t += dt) / PFUETZE_S; f.g.scale.setScalar(0.2 + 0.9 * Math.min(1, f.t / 0.12)); f.mat.opacity = Math.min(1, 2 * (1 - k)) * 0.85; if (k >= 1) { f.g.removeFromParent(); f.mat.dispose(); pfuetzen.splice(i, 1); } }
      if (zeit > rufT && game.phase === 'match') { // einer aus der Nähe stöhnt, bei vielen öfter
        const nah = zombies().filter(r => sound.dist(r.cur) < 34); rufT = zeit + (0.5 + Math.random() * 1.6) / (1 + nah.length / 8); const r = nah[Math.floor(Math.random() * nah.length)]; if (r) stimmen.stoehnen(r.zombie, r.cur.clone().setY(r.cur.y + 1.5));
      }
    },
  };
  return C;
}
/** Maßstab der Figur, auch für die Trefferprüfung. */
export const groesseVon = (art) => ARTEN[art]?.groesse || 1;
