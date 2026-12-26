// Schießstand im Übungsbereich (nur Lobby-Phase): Waffen von der Wand, Ringscheiben auf wählbarer Entfernung, Stahlziele,
// Klappscheiben mit 100 Leben und eine Übung auf Zeit. Läuft ganz im Client: jeder sieht und zählt seine eigenen Scheiben.
// Fester Bau und Maße: src/buildings/schiessstand.js. Eingehängt in main.js über strahl()/treffer(), fokus() und update().
import * as THREE from 'three';
import { WEAPONS, WEAPON_IDS, AMMO, RARITIES, weaponModel } from './weapons.js'; import { waffeMit } from './aufsaetze.js';
import { buildSchiessstand, buildScheibenwagen, figurForm, tafel, schrift, BAHNEN, STUFEN, STAHL, KLAPP, FIGUR, TIEFE, BREITE, BODEN } from '../buildings/schiessstand.js';

/** Lage in der Welt: hoch über der Kartenmitte, damit der Stand auf jeder Karte gleich ist und nichts im Weg steht. */
export const HOEHE = 900;
export const RING = 0.05, PAPIER = 1.1, MITTE = 1.5; // Ringbreite, Kantenlänge und Höhe der Scheibenmitte in m
const KALIBER = { '9mm': 0.0045, '12g': 0.0042, '556': 0.0028, '762': 0.0039, '44': 0.0055, '300': 0.0039, cell: 0.004 }; // Radius in m
export const UEBUNG = { ziele: 20, zeit: 2.6 };

/** Ringe eines Treffers (0 bis 10). Berührt das Loch die Ringlinie, zählt der höhere Ring. */
export function ringWert(x, y, kaliber = 0) { return Math.max(0, 10 - Math.floor(Math.max(0, Math.hypot(x, y) - kaliber - 1e-9) / RING)); }
/** Streukreis: größter Abstand zweier Treffer in m. */
export function streukreis(l) { let m = 0; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) m = Math.max(m, Math.hypot(l[i].x - l[j].x, l[i].y - l[j].y)); return m; }
/** Punkte für ein getroffenes Ziel der Übung: schnell zählt mehr, Kopf 25 extra. */
export const uebungsPunkte = (zeit, kopf) => Math.round(40 + 60 * Math.max(0, 1 - zeit / UEBUNG.zeit)) + (kopf ? 25 : 0);
/** Trefferzone einer Klappscheibe an der Stelle x, y über ihrem Fuß: 'kopf', 'koerper' oder null */
export function figurZone(x, y) {
  const F = FIGUR; if (Math.hypot(x, y - F.kopf.y) <= F.kopf.r) return 'kopf';
  if (y < 0 || y > F.schulter + 0.05) return null; const b = y < 0.8 ? F.huefte : y < 1.1 ? F.huefte + (F.breit - F.huefte) * (y - 0.8) / 0.3 : F.breit;
  return Math.abs(x) <= b ? 'koerper' : null;
}
/** Fester Bau samt Kollision (bau.userData.fest). Die Kollision kommt bei jedem Kartenwechsel zu world.colliders. */
export function baueStand(ctx, scene) {
  const bau = buildSchiessstand(ctx), fest = bau.userData.fest = []; bau.position.y = HOEHE; bau.visible = false; scene.add(bau); bau.updateMatrixWorld(true);
  bau.traverse(o => { if (!o.isMesh || o.userData.optik) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', o.geometry.attributes.position.clone()); g.applyMatrix4(o.matrixWorld); g.userData = { oberflaeche: o.material.userData.surf }; fest.push(g); });
  return bau;
}

const komma = (v, n = 1) => v.toFixed(n).replace('.', ',');
const SPEICHER = 'ww-schiessstand';

/** c: { bau, ctx, me, camera, hud, sound, toast, effekte, esc, lobbyPhase(), waffeNeu(), hudWaffe(), zahl(p, schaden, kopf), spawn({x,y,z}), gelaende() } */
export function createSchiessstand(c) {
  const { bau, ctx, me, camera, sound, toast } = c, { mesh, toon } = ctx, ort = (x, y, z) => new THREE.Vector3(x, HOEHE + y, z);
  const best = (() => { try { return JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch (e) { return {}; } })();
  const griffe = []; // Bedienbares: { p, r = Zielradius in m, weit, text(), tu() }
  const stahlZahl = { schuss: 0, treffer: 0, letzter: null }, klappZahl = { text: '', zeit: null };
  let uebung = null, ergebnis = null, neu = true, sperre = 0, warDrin = false;

  // ---------- Waffenwand ----------
  const wand = new Map();
  WEAPON_IDS.forEach((id, i) => {
    const d = WEAPONS[id], m = weaponModel(id), x = 4 - (i % 5) * 2, y = i < 5 ? 2.3 : 1.35, halter = new THREE.Group(), box = new THREE.Box3().setFromObject(m), mitte = box.getCenter(new THREE.Vector3());
    m.position.set(-mitte.x, -mitte.y, -mitte.z); halter.add(m); halter.scale.setScalar(1.3); halter.rotation.y = -Math.PI / 2; halter.position.set(x, y, TIEFE - 0.2); m.traverse(o => { o.castShadow = false; }); bau.add(halter); wand.set(id, m);
    const s = tafel(ctx, 1.7, 0.26, 320, (g, w, h) => { g.fillStyle = '#17191a'; g.fillRect(0, 0, w, h); g.fillStyle = RARITIES[d.rarity].css; g.fillRect(0, 0, w * 0.018, h); schrift(g, d.name, w * 0.045, h * 0.34, h * 0.5, '#ece8dc', { an: 'left' }); schrift(g, `${d.type}, ${AMMO[d.ammo].name}`, w * 0.045, h * 0.77, h * 0.34, '#a9a89f', { an: 'left', fett: 500 }); }, { leucht: 0.08 });
    s.position.set(x, y - 0.4, TIEFE - 0.09); s.rotation.y = Math.PI; bau.add(s);
    const hat = () => me.inv.some(w => w?.w === id);
    griffe.push({ p: ort(x, y - 0.12, TIEFE - 0.2), r: 0.7, weit: 3.4, text: () => `<b style="color:${RARITIES[d.rarity].css}">${c.esc(d.name)}</b> ${hat() ? 'zurückhängen' : 'nehmen'}`, tu: () => nimm(id) });
  });
  function nimm(id) {
    const da = me.inv.findIndex(w => w?.w === id);
    if (da >= 0) me.inv[da] = null;
    else { const frei = me.inv[me.slot] ? me.inv.findIndex(w => !w) : me.slot; if (frei >= 0) me.slot = frei; const auf = c.aufbau?.(id) || []; me.inv[me.slot] = { w: id, ammo: waffeMit(id, auf).mag, auf }; vorrat(); }
    me.reloadT = 0; me.burst = 0; sound.pickup(); c.waffeNeu();
  }
  /** Am Stand geht die Munition nicht aus, nachladen muss man trotzdem. */
  function vorrat() {
    let voll = true; for (const w of me.inv) if (w) { const a = WEAPONS[w.w].ammo; if ((me.ammo[a] || 0) < AMMO[a].max) { me.ammo[a] = AMMO[a].max; voll = false; } }
    if (!voll) c.hudWaffe();
  }

  // ---------- Bahnen 1 bis 4: Ringscheiben ----------
  const PX = 704, jeM = PX / PAPIER;
  function papier(g) {
    g.fillStyle = '#ded6c0'; g.fillRect(0, 0, PX, PX); const m = PX / 2;
    g.fillStyle = '#1a1a19'; g.beginPath(); g.arc(m, m, 6 * RING * jeM, 0, 7); g.fill(); // Spiegel: Ringe 5 bis 10
    for (let r = 1; r <= 10; r++) { g.strokeStyle = r > 6 ? '#26261f' : '#d8d2be'; g.lineWidth = 1.6; g.beginPath(); g.arc(m, m, r * RING * jeM, 0, 7); g.stroke();
      const n = 11 - r, a = (r - 0.5) * RING * jeM; if (n < 10) for (const [x, y] of [[a, 0], [-a, 0], [0, a], [0, -a]]) schrift(g, n, m + x, m + y, 17, r > 6 ? '#26261f' : '#d8d2be', { fett: 600 }); }
  }
  const papierGeo = new THREE.PlaneGeometry(PAPIER, PAPIER), bahnen = BAHNEN.slice(0, 4).map((x, i) => {
    const flaeche = document.createElement('canvas'); flaeche.width = flaeche.height = PX; const bild = new THREE.CanvasTexture(flaeche); bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 8;
    const wagen = buildScheibenwagen(ctx, PAPIER, MITTE), blatt = mesh(papierGeo, new THREE.MeshStandardMaterial({ map: bild, roughness: 0.92, side: THREE.DoubleSide })); blatt.position.set(0, MITTE, 0.001); wagen.add(blatt); wagen.position.x = x; bau.add(wagen);
    const stufe = [2, 3, 4, 5][i], b = { nr: i, x, flaeche, g: flaeche.getContext('2d'), bild, wagen, stufe, z: STUFEN[stufe], v: 0, treffer: [], schuss: 0, ringe: 0 };
    papier(b.g); return b;
  });
  function neueScheibe(b) { papier(b.g); b.bild.needsUpdate = true; b.treffer.length = 0; b.schuss = b.ringe = 0; neu = true; sound.click(900, 0.12, 0.3, 'bandpass', 0.8); }
  function fahre(b, stufe) { b.stufe = Math.max(0, Math.min(STUFEN.length - 1, stufe)); neu = true; sound.click(420, 0.2, 0.25); }
  function loch(b, x, y, k) {
    const ring = ringWert(x, y, k), px = PX / 2 + x * jeM, py = PX / 2 - y * jeM, r = Math.max(3.4, k * jeM * 1.35); b.treffer.push({ x, y, ring }); b.ringe += ring;
    b.g.fillStyle = '#0a0a09'; b.g.beginPath(); b.g.arc(px, py, r, 0, 7); b.g.fill(); b.g.strokeStyle = '#8f8a7a'; b.g.lineWidth = 1.2; b.g.beginPath(); b.g.arc(px, py, r + 0.8, 0, 7); b.g.stroke(); b.bild.needsUpdate = true; neu = true;
  }

  // ---------- Bahn 5: Stahl ----------
  const stahl = STAHL.map(s => {
    const g = new THREE.Group(), m = mesh(new THREE.CylinderGeometry(s.r, s.r, 0.025, 28).rotateX(Math.PI / 2), toon(s.platte ? 0xe8e2d2 : 0xc9632c, { surf: 'metall', kachel: 1.4, roughness: 0.55, metalness: 0.2, roh: true }));
    const arm = s.platte ? -(s.r + 0.06) : s.r + 0.26; g.position.set(BAHNEN[4] + s.x, s.y + arm, -s.z); m.position.y = -arm; g.add(m); // Drehpunkt: Platte unten, Gong oben am Träger
    if (!s.platte) for (const q of [-1, 1]) { const k = mesh(new THREE.CylinderGeometry(0.008, 0.008, s.r * 0.5 + 0.24, 6), toon(0x33373a)); k.position.set(q * s.r * 0.6, -(s.r * 0.5 + 0.24) / 2, 0); g.add(k); }
    bau.add(g); return { ...s, g, w: 0, v: 0, um: false };
  });
  let aufstellen = 0;
  function klang(s, laut) { const p = ort(BAHNEN[4] + s.x, s.y, -s.z), f = 340 + 150 / s.r; setTimeout(() => { sound.beep(f, 0.9, 'sine', 0.3 * laut, 0.995, p); sound.beep(f * 2.76, 0.45, 'sine', 0.14 * laut, 0.99, p); sound.beep(f * 5.4, 0.12, 'triangle', 0.1 * laut, 0.98, p); }, s.z / 343 * 1000); }

  // ---------- Bahn 6: Klappscheiben ----------
  const figurGeo = figurForm(THREE), figurMat = toon(0x5a6148, { surf: 'polymer', kachel: 1.4, roughness: 0.75 });
  const klapp = KLAPP.map(([x, z]) => { const m = mesh(figurGeo, figurMat); m.position.set(BAHNEN[5] + x, BODEN + 0.12, -z); bau.add(m); return { x: BAHNEN[5] + x, z, m, w: 0, soll: 0, hp: 100, wieder: 0, erster: 0, seit: 0 }; });
  function lege(k, liegt) { if (k.soll === (liegt ? 1 : 0)) return; k.soll = liegt ? 1 : 0; if (!liegt) { k.hp = 100; k.erster = 0; } sound.click(liegt ? 260 : 380, 0.14, 0.5, 'bandpass', 0.9, 0, ort(k.x, 0.3, -k.z)); }
  const waffeJetzt = () => me.inv[me.slot]?.w;
  function starte() { if (uebung) { uebung = null; for (const k of klapp) lege(k, false); neu = true; return; } if (!waffeJetzt()) { toast('Nimm dir zuerst eine Waffe von der Wand', '#e8a03b'); return; } ergebnis = null; uebung = { t: -3, n: 0, treffer: 0, punkte: 0, zeit: 0, ziel: null, pause: 0, alt: null, piep: 4 }; for (const k of klapp) lege(k, true); neu = true; }
  function uebungSchritt(dt) {
    const u = uebung; u.t += dt;
    if (bahnNr() !== 5) { uebung = null; for (const k of klapp) lege(k, false); toast('Übung abgebrochen'); neu = true; return; }
    if (u.t < 0) { const p = Math.ceil(-u.t); if (p < u.piep) { u.piep = p; sound.beep(880, 0.12, 'square', 0.12); neu = true; } return; }
    if (u.piep) { u.piep = 0; sound.beep(1760, 0.35, 'square', 0.14); neu = true; }
    if (u.ziel) { if (u.t - u.seit > UEBUNG.zeit) { lege(u.ziel, true); weiter(u); } return; }
    if ((u.pause -= dt) > 0) return;
    if (u.n >= UEBUNG.ziele) { fertig(u); return; }
    const frei = klapp.filter(k => k !== u.alt), k = frei[Math.random() * frei.length | 0]; lege(k, false); u.ziel = u.alt = k; u.seit = u.t; u.n++; neu = true;
  }
  const weiter = (u) => { u.ziel = null; u.pause = 0.35 + Math.random() * 0.6; neu = true; };
  function fertig(u) {
    const id = waffeJetzt(), alt = best[id] || 0, rekord = !!id && u.punkte > alt; if (rekord) { best[id] = u.punkte; try { localStorage.setItem(SPEICHER, JSON.stringify(best)); } catch (e) {} }
    ergebnis = { treffer: u.treffer, punkte: u.punkte, zeit: u.treffer ? u.zeit / u.treffer : null, rekord }; uebung = null; neu = true; sound.beep(1760, 0.5, 'square', 0.14); if (rekord) toast(`Neue Bestleistung: ${u.punkte} Punkte`, '#ffd34d');
    for (const k of klapp) k.wieder = 2;
  }

  // ---------- Pulte: Tasten und Bildschirm je Bahn ----------
  BAHNEN.forEach((x, i) => {
    const tasten = i < 4 ? ['Näher', 'Weiter', 'Neue Scheibe'] : i === 4 ? ['Zurücksetzen'] : ['Übung starten'], b = 0.24 * tasten.length;
    const pult = tafel(ctx, b, 0.2, 500, (g, w, h) => { g.fillStyle = '#22272a'; g.fillRect(0, 0, w, h); tasten.forEach((t, k) => { const q = w / tasten.length; g.fillStyle = k === 2 || i > 3 ? '#b5522b' : '#c9c5b8'; g.fillRect(q * k + 10, 10, q - 20, h - 20); schrift(g, t, q * (k + 0.5), h * 0.52, 23, k === 2 || i > 3 ? '#fff' : '#17191a'); }); }, { leucht: 0.05 });
    pult.position.set(x - 0.95, 1.09, -0.5); pult.rotation.x = -0.85; bau.add(pult);
    const tu = i < 4 ? [() => fahre(bahnen[i], bahnen[i].stufe - 1), () => fahre(bahnen[i], bahnen[i].stufe + 1), () => neueScheibe(bahnen[i])] : i === 4 ? [stahlZurueck] : [starte];
    const text = i < 4 ? [() => `Scheibe <b>näher</b> holen <small>${STUFEN[Math.max(0, bahnen[i].stufe - 1)]} m</small>`, () => `Scheibe <b>weiter</b> weg <small>${STUFEN[Math.min(STUFEN.length - 1, bahnen[i].stufe + 1)]} m</small>`, () => '<b>Neue Scheibe</b> aufhängen'] : i === 4 ? [() => 'Zählung <b>zurücksetzen</b>'] : [() => (uebung ? 'Übung <b>abbrechen</b>' : `<b>Übung starten</b> <small>${UEBUNG.ziele} Ziele auf Zeit</small>`)];
    tasten.forEach((_, k) => griffe.push({ p: ort(x - 0.95 + (k - (tasten.length - 1) / 2) * 0.24, 1.09, -0.5), r: 0.13, weit: 2.2, text: text[k], tu: tu[k] }));
    if (i < 4) { // Bildschirm zeigt die Scheibe aus der Nähe
      const s = mesh(new THREE.PlaneGeometry(0.44, 0.44), new THREE.MeshStandardMaterial({ map: bahnen[i].bild, emissive: 0xffffff, emissiveMap: bahnen[i].bild, emissiveIntensity: 0.35, roughness: 0.3 })), r = mesh(new THREE.BoxGeometry(0.5, 0.5, 0.04), toon(0x1c1f21)); s.castShadow = false;
      const k = new THREE.Group(); s.position.z = 0.022; k.add(s, r); k.position.set(x - 1.62, 1.33, -0.74); k.rotation.set(-0.12, 0.35, 0); bau.add(k);
    }
  });
  function stahlZurueck() { Object.assign(stahlZahl, { schuss: 0, treffer: 0, letzter: null }); for (const s of stahl) s.um = false; neu = true; sound.click(600, 0.1, 0.3); }
  griffe.push({ p: bau.userData.tuer.clone().setY(HOEHE + 1.2), r: 0.8, weit: 3, text: () => 'Zum <b>Gelände</b>', tu: () => c.gelaende() });

  // ---------- Lage und Anzeige ----------
  const drin = () => c.lobbyPhase() && me.pos.y > HOEHE - 5 && me.pos.y < HOEHE + 8 && Math.abs(me.pos.x) < BREITE + 1 && me.pos.z > -3 && me.pos.z < TIEFE + 1;
  /** Bahn, an der man steht (0 bis 5), sonst -1 */
  const bahnNr = () => { if (me.pos.z > 2.6) return -1; let n = 0; BAHNEN.forEach((x, i) => { if (Math.abs(me.pos.x - x) < Math.abs(me.pos.x - BAHNEN[n])) n = i; }); return n; };
  const el = document.createElement('div'); el.id = 'schiess'; el.innerHTML = '<h3></h3><canvas width="300" height="300"></canvas><dl></dl><p></p>'; c.hud.appendChild(el);
  const [kopf, lupe, werte, hinweis] = el.children, lg = lupe.getContext('2d'); let anzeigeNr = null;
  const zeile = (n, w) => `<dt>${n}</dt><dd>${w}</dd>`;
  function anzeige(nr) {
    const b = bahnen[nr], id = waffeJetzt(); lupe.style.display = b ? '' : 'none';
    if (b) {
      const l = b.treffer, z = l[l.length - 1]; kopf.innerHTML = `Bahn ${nr + 1} <small>${STUFEN[b.stufe]} m</small>`;
      lg.drawImage(b.flaeche, 0, 0, 300, 300); const p = (t) => [150 + t.x * 300 / PAPIER, 150 - t.y * 300 / PAPIER];
      for (const t of l.slice(-10)) { const [x, y] = p(t); lg.fillStyle = t === z ? '#ff7a2f' : '#f2c14e'; lg.beginPath(); lg.arc(x, y, t === z ? 6 : 4, 0, 7); lg.fill(); lg.strokeStyle = '#000'; lg.lineWidth = 1; lg.stroke(); }
      werte.innerHTML = zeile('Letzter Treffer', z ? (z.ring ? `${z.ring} Ringe` : 'daneben') : '–') + zeile('Schüsse', b.schuss) + zeile('Treffer', l.length) + zeile('Ringe', b.ringe) + zeile('Schnitt', l.length ? komma(b.ringe / l.length) : '–') + zeile('Streukreis', l.length > 1 ? `${komma(streukreis(l.slice(-10)) * 100)} cm` : '–');
      hinweis.textContent = id ? 'Der Streukreis gilt für die letzten zehn Treffer.' : 'Nimm dir eine Waffe von der Wand hinter dir.';
    } else if (nr === 4) {
      kopf.innerHTML = 'Bahn 5 <small>Stahl</small>'; const q = stahlZahl; werte.innerHTML = zeile('Letzter Treffer', q.letzter ? `${q.letzter} m` : '–') + zeile('Schüsse', q.schuss) + zeile('Treffer', q.treffer);
      hinweis.textContent = 'Platten auf 20 m, Gongs auf 50, 100 und 195 m. Liegen alle Platten, stellen sie sich wieder auf.';
    } else if (nr === 5) {
      kopf.innerHTML = `Bahn 6 <small>${uebung ? 'Übung läuft' : 'Klappscheiben'}</small>`; const u = uebung, e = ergebnis, r = best[id];
      if (u) werte.innerHTML = u.t < 0 ? zeile('Start in', Math.max(1, Math.ceil(-u.t))) : zeile('Ziel', `${u.n} von ${UEBUNG.ziele}`) + zeile('Treffer', u.treffer) + zeile('Punkte', u.punkte);
      else werte.innerHTML = (e ? zeile('Getroffen', `${e.treffer} von ${UEBUNG.ziele}`) + zeile('Zeit je Ziel', e.zeit ? `${komma(e.zeit, 2)} s` : '–') + zeile('Punkte', e.punkte) : zeile('Letzter Treffer', klappZahl.text || '–') + zeile('Zeit bis zum Fall', klappZahl.zeit != null ? `${komma(klappZahl.zeit, 2)} s` : '–')) + (r ? zeile('Bestleistung', r) : '');
      hinweis.textContent = u ? 'Triff jedes Ziel, bevor es wieder umklappt. Kopftreffer bringen Zusatzpunkte.' : id && r ? `Bestleistung mit ${WEAPONS[id].name}. Jede Scheibe hält 100 Leben aus.` : 'Jede Scheibe hält 100 Leben aus, wie ein Spieler ohne Schild.';
    } else { kopf.textContent = 'Schießstand'; werte.innerHTML = ''; hinweis.textContent = `Alle ${WEAPON_IDS.length} Waffen hängen an der Wand. Munition geht hier nicht aus. Stell dich an eine Bahn, um zu schießen.`; }
  }

  const _v = new THREE.Vector3(), _d = new THREE.Vector3(), api = {
    bahnen, stahl, klapp, griffe, drin, bahnNr, get uebung() { return uebung; }, get ergebnis() { return ergebnis; }, nimm, fahre,
    /** Von der Lobby oder dem Gelände an den Stand, Blick zur Waffenwand. */
    betreten() { c.spawn({ x: 1 + (Math.random() - 0.5) * 1.6, y: HOEHE + 0.02, z: 5 }); me.yaw = Math.PI; me.pitch = 0; neu = true; },
    /** Bedienbares im Blick, sonst an der Schützenlinie die Hauptfunktion der Bahn. */
    fokus() {
      if (!drin() || !me.alive) return null; camera.getWorldDirection(_d); let b = null, bw = 1;
      for (const g of griffe) { _v.copy(g.p).sub(camera.position); const l = _v.length(); if (l > g.weit) continue; const w = Math.acos(Math.min(1, _v.dot(_d) / l)) / Math.atan(g.r / l); if (w < bw) { bw = w; b = g; } }
      if (b) return { type: 'welt', text: b.text(), tu: b.tu };
      const n = bahnNr(); if (me.ads || _d.z > -0.7) return null;
      if (n >= 0 && n < 4) { const q = bahnen[n], s = (q.stufe + 1) % STUFEN.length; return { type: 'welt', text: `Scheibe auf <b>${STUFEN[s]} m</b>`, tu: () => fahre(q, s) }; }
      return n === 5 && !uebung ? { type: 'welt', text: `<b>Übung starten</b> <small>${UEBUNG.ziele} Ziele auf Zeit</small>`, tu: starte } : null;
    },
    /** Ein Schuss ist gefallen (einmal je Abzug, auch bei Schrot). */
    abgefeuert() { if (!drin()) return; const n = bahnNr(); if (n >= 0 && n < 4) bahnen[n].schuss++; else if (n === 4) stahlZahl.schuss++; neu = true; },
    /** Strahl gegen Papier (geht durch, wird gleich gewertet), Stahl und Klappscheiben. Gibt das nächste feste Ziel { t, s | k, kopf } oder null. */
    strahl(o, d, weit, def) {
      if (!drin() || d.z > -1e-4) return null; let h = null; const bei = (z) => (-z - o.z) / d.z, oy = o.y - HOEHE;
      for (const s of stahl) { if (s.w > 0.6) continue; const t = bei(s.z); if (t > 0 && t < (h ? h.t : weit) && Math.hypot(o.x + d.x * t - BAHNEN[4] - s.x, oy + d.y * t - s.y) <= s.r) h = { t, s }; }
      for (const k of klapp) { if (k.w > 0.4 || k.soll) continue; const t = bei(k.z); if (t <= 0 || t >= (h ? h.t : weit)) continue; const zone = figurZone(o.x + d.x * t - k.x, oy + d.y * t - k.m.position.y); if (zone) h = { t, k, kopf: zone === 'kopf' }; }
      const ende = h ? h.t : weit;
      for (const b of bahnen) { const t = bei(b.z); if (t <= 0 || t > ende) continue; const x = o.x + d.x * t - b.x, y = oy + d.y * t - MITTE; if (Math.abs(x) < PAPIER / 2 && Math.abs(y) < PAPIER / 2) loch(b, x, y, KALIBER[def.ammo] || 0.004); }
      return h;
    },
    /** Festes Ziel getroffen. jetzt = Spielzeit in s (für die Zeit bis zum Fall). */
    treffer(h, schaden, jetzt) {
      neu = true;
      if (h.s) { const s = h.s; stahlZahl.treffer++; stahlZahl.letzter = s.z; klang(s, Math.min(1, 0.45 + schaden / 60)); if (s.platte) s.um = true; else s.v -= Math.min(5, 0.12 * schaden / (s.r * 4)); return; }
      const k = h.k; c.zahl(ort(k.x, 1.9, -k.z), schaden, h.kopf); if (!k.erster) k.erster = jetzt; k.hp -= schaden; klappZahl.text = `${schaden} ${h.kopf ? 'Kopf' : 'Körper'}`; sound.click(900, 0.05, 0.35, 'bandpass', 1.5, k.z / 343, ort(k.x, 1.2, -k.z));
      if (uebung) { if (uebung.ziel !== k) return; const z = uebung.t - uebung.seit; uebung.treffer++; uebung.zeit += z; uebung.punkte += uebungsPunkte(z, h.kopf); lege(k, true); weiter(uebung); return; }
      if (k.hp <= 0) { klappZahl.zeit = jetzt - k.erster; lege(k, true); k.wieder = 2.5; }
    },
    update(dt) {
      const da = drin(); bau.visible = me.pos.y > HOEHE - 100 && c.lobbyPhase();
      if (da !== warDrin) { warDrin = da; c.hud.classList.toggle('stand', da); neu = true; if (!da && uebung) { uebung = null; for (const k of klapp) lege(k, false); } }
      if (!da) return;
      vorrat(); for (const [id, m] of wand) m.visible = !me.inv.some(w => w?.w === id);
      // Bahnen sind gesperrt: an der Schützenlinie ist Schluss
      if (me.pos.z < 0.12 && !me.fly) { me.pos.z = 0.12; if (me.vel.z < 0) me.vel.z = 0; if (me.mantle) me.mantle = null; if ((sperre -= dt) < 0 && me.moving) { sperre = 4; toast('Niemand betritt die Bahnen'); } } else sperre = Math.max(0, sperre - dt);
      for (const b of bahnen) { const ziel = STUFEN[b.stufe], r = ziel - b.z; if (Math.abs(r) < 0.01) { b.z = ziel; b.v = 0; } else { b.v = Math.min(b.v + 30 * dt, 28, Math.sqrt(2 * 22 * Math.abs(r)) + 0.15); b.z += Math.sign(r) * Math.min(Math.abs(r), b.v * dt); } b.wagen.position.z = -b.z; }
      let steht = false; for (const s of stahl) {
        if (s.platte) { s.w += ((s.um ? 1.45 : 0) - s.w) * (1 - Math.exp(-(s.um ? 14 : 5) * dt)); if (!s.um) steht = true; }
        else if (s.w || s.v) { const n = Math.ceil(dt / 0.02); for (let i = 0; i < n; i++) { s.v += (-s.w * 9.8 / (s.r + 0.26) - s.v * 0.7) * dt / n; s.w += s.v * dt / n; } if (Math.abs(s.w) + Math.abs(s.v) < 0.002) s.w = s.v = 0; }
        s.g.rotation.x = s.platte ? -s.w : -s.w * 0.8;
      }
      if (steht) aufstellen = 0; else if ((aufstellen += dt) > 1.6) { aufstellen = 0; for (const s of stahl) s.um = false; }
      if (uebung) uebungSchritt(dt);
      for (const k of klapp) { if (k.wieder > 0 && !uebung && (k.wieder -= dt) <= 0) lege(k, false); k.w += (k.soll - k.w) * (1 - Math.exp(-(k.soll ? 16 : 13) * dt)); k.m.rotation.x = -k.w * 1.5; }
      const nr = bahnNr() + (waffeJetzt() || ''); if (neu || nr !== anzeigeNr) { neu = false; anzeigeNr = nr; anzeige(bahnNr()); }
    },
  };
  return api;
}
