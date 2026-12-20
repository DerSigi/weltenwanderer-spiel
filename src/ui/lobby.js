// Startbildschirm „Lobby“: eigene bunte Bühne mit Cel-Shading, große Spielfigur, Menüleiste
// (Spielen · Spind · Fortschritt), Stufe/EP oben rechts. Eigenes Design.
// Die Spielfigur nutzt dieselben Modelle wie im Spiel, wird hier aber mit Toon-Materialien und Umrisslinien gezeichnet.
import * as THREE from 'three';
import { toon, palette, mesh } from '../world/materials.js';
import { makeRng } from '../world/noise.js';
import { posePlayer } from '../characters/player.js';
import { SKINS, buildSkinnedPlayer, skinById } from '../characters/skins/index.js';
import { RARITIES } from '../game/weapons.js';
import * as F from '../game/fortschritt.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ctx = (seed) => ({ THREE, toon, palette, mesh, rng: makeRng(seed) });
const JACKE = 0x3f6fa8; // Jackenfarbe der Grundfigur in der Lobby

// ---------- Cel-Shading ----------
function makeGradient() {
  const d = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x14202b, side: THREE.BackSide });
outlineMat.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * 0.0075;');
};
function celify(root, gradientMap, cache) {
  const list = []; root.traverse(o => { if (o.isMesh) list.push(o); });
  for (const m of list) {
    const src = m.material, em = src.emissive && src.emissiveIntensity > 0 && src.emissive.getHex() ? src.emissive.getHex() : 0;
    const key = src.color.getHex() + ':' + em + ':' + (src.transparent ? src.opacity : 1);
    if (!cache.has(key)) cache.set(key, new THREE.MeshToonMaterial({ color: src.color.getHex(), gradientMap, emissive: em, emissiveIntensity: em ? 0.9 : 0, transparent: src.transparent, opacity: src.opacity }));
    m.material = cache.get(key); m.castShadow = false; m.receiveShadow = false;
    if (!src.transparent && m.geometry.attributes.normal) { const o = new THREE.Mesh(m.geometry, outlineMat); o.raycast = () => {}; m.add(o); }
  }
  return root;
}

export function createLobby({ onStartTab } = {}) {
  const intro = $('intro'), canvas = $('lobbyStage');
  const lobby = { active: true, skinId: F.getSkin(), previewId: null };
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { lobby.active = false; }
  const gradientMap = makeGradient(), matCache = new Map();
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6a7fb0, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-2, 4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fe7ff, 1.4); rim.position.set(3, 2, -3); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

  // Bühne: runder Sockel mit Ring und kleinen Sternen
  const stage = new THREE.Group(); scene.add(stage);
  const cyl = (r, h, col, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, h, 48), new THREE.MeshToonMaterial({ color: col, gradientMap })); m.position.y = y; m.add(new THREE.Mesh(m.geometry, outlineMat)); stage.add(m); return m; };
  cyl(1.05, 0.22, 0x3a4fb8, -0.11); cyl(0.9, 0.05, 0x5fd3ff, 0.025);
  const ringMat = new THREE.MeshToonMaterial({ color: 0xffd34d, gradientMap, emissive: 0xffb300, emissiveIntensity: 0.5 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.03, 8, 64), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.0; stage.add(ring);
  const sparks = [];
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.06 + (i % 3) * 0.02), ringMat);
    s.userData.a = i / 7 * Math.PI * 2; s.userData.h = 0.4 + (i * 0.37) % 1.4; stage.add(s); sparks.push(s);
  }

  let figure = null, spin = 0.35, drag = null, hop = 0;
  function showSkin(id) {
    if (figure) { stage.remove(figure); }
    figure = celify(buildSkinnedPlayer(ctx(7), skinById(id), JACKE), gradientMap, matCache);
    stage.add(figure); hop = 0.0001;
    const s = SKINS.find(k => k.id === id) || SKINS[0], r = RARITIES[s.rarity];
    const info = F.unlockInfo(s.id);
    $('lbSkinName').innerHTML = `<small style="--rar:${r.css}">${esc(r.name)}${info.frei ? '' : ' · gesperrt'}</small><b>${esc(s.name)}</b><span>${esc(s.desc || '')}</span>`;
  }
  // Ziehen dreht die Figur
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, s: spin }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag) spin = drag.s + (e.clientX - drag.x) * 0.01; });
  canvas.addEventListener('pointerup', () => { drag = null; });

  function resize() {
    if (!renderer) return;
    const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Figur links der Mitte, auf schmalen Bildschirmen mittig
    const narrow = w < 900;
    camera.position.set(narrow ? 0 : 0.95, 1.1, 6.3); camera.lookAt(narrow ? 0 : 0.95, 0.95, 0);
    camera.setViewOffset(w, h, narrow ? 0 : -w * 0.1, narrow ? h * 0.12 : 0, w, h);
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);

  let t0 = performance.now();
  function frame(now) {
    if (!lobby.active || !renderer) return;
    const t = (now - t0) / 1000;
    if (figure) {
      if (!drag) spin += Math.sin(t * 0.5) * 0.0015;
      figure.rotation.y = Math.PI + spin;
      posePlayer(figure.userData.parts, 'idle', t);
      figure.userData.parts.armL.rotation.z -= 0.12; figure.userData.parts.armR.rotation.z += 0.12;
      if (hop) { hop += 1 / 60; const k = Math.min(1, hop / 0.45); figure.position.y = Math.sin(k * Math.PI) * 0.22; if (k >= 1) { hop = 0; figure.position.y = 0; } }
    }
    ring.rotation.z = t * 0.4;
    sparks.forEach((s, i) => { const a = s.userData.a + t * 0.5; s.position.set(Math.cos(a) * 1.25, s.userData.h + Math.sin(t * 1.3 + i) * 0.08, Math.sin(a) * 1.25); s.rotation.y = t * 2; });
    renderer.render(scene, camera);
  }
  if (renderer) { resize(); renderer.setAnimationLoop(frame); }

  // ---------- Kopfzeile: Stufe und EP ----------
  function hudLevel() {
    const st = F.stats();
    $('lbLevel').innerHTML = `<span class="lvl" title="Stufe">${st.level}</span><div><div class="xp"><i style="width:${(st.stufe.rest / st.stufe.noetig * 100).toFixed(1)}%"></i></div><small>${st.stufe.rest} / ${st.stufe.noetig} EP</small></div>`;
  }

  // ---------- Spind ----------
  const thumbs = new Map();
  function thumb(id) {
    if (thumbs.has(id) || !renderer) return thumbs.get(id) || '';
    const W = 160, H = 200, rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfff4e0, 0x6a7fb0, 1.6)); const l = key.clone(); sc.add(l);
    const f = celify(buildSkinnedPlayer(ctx(7), skinById(id), JACKE), gradientMap, matCache); f.rotation.y = Math.PI + 0.35; sc.add(f);
    posePlayer(f.userData.parts, 'idle', 0);
    const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 20); cam.position.set(0, 1.35, 4.3); cam.lookAt(0, 1.05, 0);
    renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(null);
    const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); rt.dispose();
    const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const g = c2.getContext('2d'), img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    g.putImageData(img, 0, 0); const url = c2.toDataURL(); thumbs.set(id, url); return url;
  }
  function hudSpind() {
    const st = F.stats(), frei = SKINS.filter(s => F.unlockInfo(s.id, st).frei).length;
    $('lbSpindCount').textContent = `${frei} von ${SKINS.length} freigeschaltet`;
    $('lbSkins').innerHTML = SKINS.map(s => {
      const r = RARITIES[s.rarity], u = F.unlockInfo(s.id, st), sel = s.id === lobby.skinId, prev = s.id === (lobby.previewId || lobby.skinId);
      return `<button type="button" class="lb-card${u.frei ? '' : ' locked'}${sel ? ' sel' : ''}${prev ? ' prev' : ''}" data-skin="${s.id}" style="--rar:${r.css}">
        <img alt="" src="${thumb(s.id)}"><b>${esc(s.name)}</b><small>${esc(r.name)}</small>
        ${u.frei ? (sel ? '<em>Ausgerüstet</em>' : '') : `<span class="lock"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7h1Zm2 0h4V5a2 2 0 0 0-4 0v2Z" fill="currentColor"/></svg>${esc(u.text)}</span><i class="bar"><i style="width:${(u.anteil * 100).toFixed(0)}%"></i></i>`}
      </button>`;
    }).join('');
    const p = SKINS.find(s => s.id === (lobby.previewId || lobby.skinId)), pu = F.unlockInfo(p.id, st);
    $('lbEquip').disabled = !pu.frei || p.id === lobby.skinId;
    $('lbEquip').textContent = !pu.frei ? `Gesperrt · ${pu.text}${pu.ziel ? ` (${pu.wert}/${pu.ziel})` : ''}` : p.id === lobby.skinId ? 'Ausgerüstet' : `${p.name} ausrüsten`;
  }
  $('lbSkins').addEventListener('click', (e) => {
    const b = e.target.closest('[data-skin]'); if (!b) return;
    lobby.previewId = b.dataset.skin; showSkin(lobby.previewId); hudSpind();
  });
  $('lbSkins').addEventListener('dblclick', (e) => { const b = e.target.closest('[data-skin]'); if (b) equip(b.dataset.skin); });
  function equip(id) {
    if (!F.unlockInfo(id).frei) return;
    F.setSkin(id); lobby.skinId = id; lobby.previewId = null; showSkin(id); hudSpind();
  }
  $('lbEquip').addEventListener('click', () => equip(lobby.previewId || lobby.skinId));

  // ---------- Fortschritt ----------
  function hudFortschritt() {
    const st = F.stats(), h = Math.floor(st.minuten / 60), m = st.minuten % 60;
    const kacheln = [['Stufe', st.level], ['Spielzeit', h ? `${h} Std. ${m} Min.` : `${m} Min.`], ['Runden', st.matches], ['Eliminierungen', st.kills], ['Siege', st.siege], ['EP gesamt', st.ep]];
    const naechste = SKINS.map(s => ({ s, u: F.unlockInfo(s.id, st) })).filter(x => !x.u.frei).sort((a, b) => b.u.anteil - a.u.anteil).slice(0, 4);
    $('lbStats').innerHTML = kacheln.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
    $('lbNext').innerHTML = naechste.length ? naechste.map(({ s, u }) => `<li style="--rar:${RARITIES[s.rarity].css}"><b>${esc(s.name)}</b><span>${esc(u.text)} · ${u.wert}/${u.ziel}</span><i class="bar"><i style="width:${(u.anteil * 100).toFixed(0)}%"></i></i></li>`).join('') : '<li><b>Alles freigeschaltet!</b></li>';
    $('lbEpInfo').textContent = `EP gibt es fürs Spielen: ${F.EP.minute} pro Minute, ${F.EP.match} pro Runde, ${F.EP.kill} pro Eliminierung, ${F.EP.sieg} für einen Sieg.`;
  }

  // ---------- Reiter ----------
  function tab(name) {
    for (const b of intro.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', b.dataset.tab === name);
    for (const p of intro.querySelectorAll('[data-pane]')) p.hidden = p.dataset.pane !== name;
    intro.dataset.tab = name;
    if (name !== 'spind' && lobby.previewId) { lobby.previewId = null; showSkin(lobby.skinId); }
    if (name === 'spind') hudSpind();
    if (name === 'fortschritt') hudFortschritt();
    if (name === 'spielen' && onStartTab) onStartTab();
  }
  intro.querySelector('.lb-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) tab(b.dataset.tab); });

  hudLevel(); showSkin(lobby.skinId);
  const want = new URLSearchParams(location.search).get('lobby'); tab(['spind', 'fortschritt'].includes(want) ? want : 'spielen');

  lobby.skin = () => lobby.skinId;
  // Schließen pausiert die Bühne nur, damit die Lobby nach einer Runde wieder aufgehen kann
  lobby.close = () => { lobby.active = false; if (renderer) renderer.setAnimationLoop(null); };
  lobby.open = () => {
    lobby.active = !!renderer; hudLevel(); showSkin(lobby.skinId); tab('spielen');
    if (renderer) { resize(); renderer.setAnimationLoop(frame); }
  };
  return lobby;
}
