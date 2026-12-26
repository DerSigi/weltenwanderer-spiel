// Siegerehrung: Nach einem Sieg in einem Team-Modus steht das ganze Siegerteam auf der Bühne der Lobby (buehne.js), jeder in seiner Siegespose.
// Sie stehen im Basislager vor dem Portal, dahinter liegt die Welt, auf der gespielt wurde: portal(offen) öffnet es (lobby.js).
// kopf(ausweis) und titel(id) liefern Profilbild und Titel der Spielerkarte (ausweis.js).
// Der Server schickt mit `end` die Liste `sieger` (src/net/siegerehrung.js). Ablauf: Blende → Kamerafahrt → alle im Bild mit Namen →
// weiter() bzw. nach EHRUNG_MS: Das Team rückt nach rechts und links erscheint die Tabelle (Endbildschirm in main.js). stopp() räumt auf.
import * as THREE from 'three';
import { toon, palette, mesh } from '../world/materials.js';
import { makeRng } from '../world/noise.js';
import { Leben } from '../characters/animation.js';
import { buildSkinnedPlayer, skinById } from '../characters/skins/index.js';
import { ruesten } from '../characters/siegesposen.js';
import { poseById, KATEGORIEN } from '../game/kosmetik.js';
import { kbd } from '../game/tasten.js';
import { bevel } from '../modelDetails.js';
import { EHRUNG_MS, REIHE } from '../net/siegerehrung.js';

const ABSTAND = 1.2, STUFE = 0.6, TIEFE = 1.35, BLENDE = 0.35;
const glatt = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, misch = (a, b, k) => a + (b - a) * k;

/** Plätze für n Figuren: beste in der Mitte der ersten Reihe, dann abwechselnd nach außen; weitere Reihen stehen erhöht und auf Lücke dahinter. */
export function plaetze(n) {
  const l = [], reihen = Math.ceil(n / REIHE);
  for (let r = 0; r < reihen; r++) {
    const m = Math.min(REIHE, n - r * REIHE), mitte = (m - 1) / 2, ord = Array.from({ length: m }, (_, i) => i).sort((a, b) => Math.abs(a - mitte) - Math.abs(b - mitte) || b - a);
    for (const i of ord) { const x = (i - mitte) * ABSTAND + (r % 2 ? ABSTAND / 2 : 0); l.push([x, r * STUFE, -r * TIEFE - (r ? 0 : 0.07 * x * x), r]); }
  }
  return l;
}

/** buehne() → Bühne der Lobby oder null, esc = HTML maskieren */
export function createSiegerehrung({ buehne, esc, kopf = () => '', titel = () => '', portal = () => {} }) {
  const el = document.createElement('div'); el.id = 'ehrung'; el.hidden = true;
  el.innerHTML = '<div class="kopf"><small></small><b></b><span></span></div><div class="namen"></div><p class="hinweis">' + kbd('Space') + ' Weiter zur Tabelle</p><i class="blende"></i>'; document.body.appendChild(el);
  const namen = el.querySelector('.namen'), blende = el.querySelector('.blende'), v = new THREE.Vector3();
  let B = null, gruppe = null, figuren = [], offen = [], t = 0, breit = 0, reihen = 1, fertig = null, geoeffnet = false, seite = 0, rand = 0, vorherSichtbar = null, podest = null;

  function bauePodest(n) {
    const g = new THREE.Group(), stahl = B.material.stahl, gelb = B.material.gelb;
    for (let r = 1; r < Math.ceil(n / REIHE); r++) {
      const w = (REIHE + 1) * ABSTAND + 0.2, h = r * STUFE, z = -r * TIEFE, d = TIEFE;
      const k = mesh(bevel(THREE, w, h, d, 0.02), B.material.traeger); k.position.set(0, h / 2, z - 0.02); g.add(k);
      const kante = mesh(bevel(THREE, w, 0.05, 0.04, 0.008), gelb); kante.position.set(0, h - 0.03, z + d / 2 - 0.01); g.add(kante);
      for (let i = 0; i < 4; i++) { const p = mesh(bevel(THREE, 0.05, h - 0.08, 0.03, 0.006), stahl); p.position.set((i / 3 - 0.5) * (w - 0.3), h / 2 - 0.03, z + d / 2); g.add(p); }
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
  }
  function baue(s, i, [x, y, z, r]) {
    const f = buildSkinnedPlayer({ THREE, toon, palette, mesh, rng: makeRng(Math.abs(s.id) * 31 + 7) }, skinById(s.skin), s.color), pose = poseById(s.siegpose) || poseById(KATEGORIEN.pose.standard);
    f.traverse(o => { if (o.isMesh) o.castShadow = true; }); ruesten(f, pose, s.skin);
    const p = r ? new THREE.Group() : B.platz(gruppe, x, z, false); if (r) { p.position.set(x, y, z); gruppe.add(p); }
    f.rotation.y = Math.PI - x * 0.07; p.add(f);
    figuren.push({ f, pose, leben: new Leben(f.userData.parts, s.id, { buehne: true }), ab: BLENDE + 0.25 + (i % REIHE) * 0.22 + r * 0.35, tag: null, s, r });
  }
  const ruhe = { pose: 'idle', yaw: 0 };
  function bewege(dt) {
    for (const q of figuren) {
      q.leben.schritt(dt, ruhe); const s = t - q.ab;
      if (s < 0) q.leben.pose(dt, 'idle'); else q.leben.fremd(dt, q.pose.id, () => q.pose.pose(q.f.userData.parts, s));
    }
  }
  function kamera(dt) {
    const c = B.camera, w = innerWidth, h = innerHeight; c.aspect = w / h;
    const hoch = Math.tan(c.fov * Math.PI / 360), quer = hoch * c.aspect, oben = 2.35 + (reihen - 1) * STUFE; // so hoch reichen gehobene Arme
    seite += ((fertig ? 0 : 1) - seite) * Math.min(1, dt * 3); const zur = w / h > 1.15 ? 1 - seite : 0, neben = zur * rand / 2, frei = 1 - zur * rand; // neben der Tabelle bleibt rechts ein Streifen fürs Team
    const weit = Math.max((breit + 0.75) / (quer * frei), (oben / 2 + 0.38) / hoch) + 0.35, k = glatt((t - 0.2) / 2.8), zieh = Math.min(t, 14) * 0.018;
    const mz = -(reihen - 1) * TIEFE / 2, my = oben / 2 - 0.12;
    c.position.set(misch(-Math.min(2.7, breit * 0.8 + 0.7), 0.15, k) + Math.sin(t * 0.31) * 0.03, misch(0.55, my + 0.42, k) + Math.sin(t * 0.43) * 0.015, misch(3.0, weit + mz * 0.4 - zieh, k));
    v.set(misch(Math.min(0.9, breit * 0.4), 0, k), misch(1.25, my, k), misch(-0.4, mz * 0.6, k)); c.lookAt(v);
    if (neben > 0.001) c.setViewOffset(w, h, -w * neben, 0, w, h); else c.clearViewOffset(); c.updateProjectionMatrix();
  }
  function schilder() {
    for (const q of figuren) {
      const a = glatt((t - Math.max(2.1, q.ab)) / 0.5) * seite; q.tag.style.opacity = a < 0.02 ? 0 : a; if (a < 0.02) continue;
      q.f.getWorldPosition(v); if (q.r) v.y += 0.02; else v.y -= 0.1; v.project(B.camera);
      q.tag.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,0)`;
    }
  }
  addEventListener('resize', () => { if (E.aktiv) B.groesse(); });
  const E = {
    aktiv: false,
    /** Zeitpunkt der Tabelle nach echter Uhr: Auf langsamen Rechnern läuft t langsamer, der Server wartet aber nicht länger */
    bis: 0,
    /** true, solange die Tabelle noch nicht dran ist */
    get laeuft() { return E.aktiv && !fertig; }, get zeit() { return t; },
    /** m = Nachricht `end`; text = { ort, titel, unter, sieg }; danach = wird einmal aufgerufen, wenn die Tabelle kommen soll. false = nicht möglich */
    start(m, text, ich, danach) {
      B = buehne(); if (!B || !m.sieger?.length) return false;
      E.stopp(); E.aktiv = true; E.danach = danach; E.sieg = !!text.sieg; geoeffnet = fertig = false; t = 0; E.bis = performance.now() + EHRUNG_MS - 300; seite = 1; rand = m.modus ? 0.6 : 0.4; const P = plaetze(m.sieger.length);
      breit = Math.max(...P.map(p => Math.abs(p[0]))); reihen = P.at(-1)[3] + 1;
      B.drehe(0); vorherSichtbar = B.figuren.children.map(o => [o, o.visible]); for (const o of B.figuren.children) o.visible = false;
      gruppe = new THREE.Group(); B.figuren.add(gruppe); podest = bauePodest(m.sieger.length); gruppe.add(podest); B.licht(breit, -(reihen - 1) * TIEFE / 2);
      offen = m.sieger.map((s, i) => () => baue(s, i, P[i]));
      el.querySelector('.kopf small').textContent = text.ort; el.querySelector('.kopf b').textContent = text.titel; el.querySelector('.kopf span').textContent = text.unter + (m.mehr ? `, hier ${m.sieger.length} von ${m.sieger.length + m.mehr}` : '');
      namen.innerHTML = m.sieger.map(s => `<div class="${s.id === ich ? 'ich' : ''}">${s.ausweis ? kopf(s.ausweis) : ''}<b>${esc(s.name)}</b>${s.ausweis ? titel(s.ausweis.titel) : ''}<small>${s.kills} ${s.kills === 1 ? 'Abschuss' : 'Abschüsse'}</small></div>`).join('');
      el.classList.toggle('sieg', !!text.sieg); el.classList.toggle('eng', reihen > 1); el.classList.remove('tabelle'); el.hidden = false; blende.style.opacity = 1; return true;
    },
    /** Zur Tabelle weiterschalten (Taste oder Zeitablauf) */
    weiter() { if (!E.laeuft) return; fertig = true; el.classList.add('tabelle'); E.danach?.(); },
    bild(dt) {
      if (!E.aktiv) return;
      if (offen.length) { for (let i = 0; i < 2 && offen.length; i++) offen.shift()(); if (offen.length) return; [...namen.children].forEach((n, i) => { figuren[i].tag = n; }); dt = 0; } // hinter der schwarzen Blende aufbauen
      dt = Math.min(dt, 0.1); t += dt; blende.style.opacity = 1 - glatt(t / BLENDE);
      B.lampe.color.setHex(0xd8efe8); B.lampe.position.set(0, 3.6, -5.2); B.lampe.intensity = 95; portal(glatt((t - 0.55) / 1.5)); if (!geoeffnet && t > 0.55) { geoeffnet = true; dispatchEvent(new CustomEvent('ww-klang', { detail: { was: E.sieg ? 'sieg' : 'niederlage' } })); }
      bewege(dt); kamera(dt); B.camera.updateMatrixWorld(); schilder(); B.render(performance.now() / 1000);
      if (performance.now() >= E.bis) E.weiter();
    },
    stopp() {
      if (!E.aktiv) return; E.aktiv = false; el.hidden = true; offen = []; namen.innerHTML = '';
      gruppe.traverse(o => { if (o.isMesh && !o.userData.fremd && o.geometry.type !== 'PlaneGeometry') o.geometry.dispose(); }); gruppe.removeFromParent(); figuren = [];
      for (const [o, s] of vorherSichtbar) o.visible = s; B.camera.clearViewOffset(); B.licht(); B.frei();
    },
  };
  return E;
}
