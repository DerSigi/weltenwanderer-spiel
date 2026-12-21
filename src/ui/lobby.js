// Startbildschirm „Lobby“: eigene bunte Bühne mit Cel-Shading, große Spielfigur, Menüleiste
// (Spielen · Spind · Fortschritt), Stufe/EP oben rechts. Eigenes Design.
// Die Figuren nutzen dieselben Modelle wie im Spiel, werden hier aber mit Toon-Materialien und Umrisslinien gezeichnet.
// Nach dem Beitreten bleibt die Lobby erreichbar (Taste O im Übungsplatz) und zeigt die Mitspieler neben dir.
// Vor dem Beitreten stehen Freunde aus dem Tailscale-Netz als Hologramm auf den freien Sockeln (Einladen/Beitreten).
// Emotes gehen auch hier (Knopf unter der Figur bzw. Taste N); im Spiel laufen sie als Pose 'emote:<id>', die Mitspieler sehen.
import * as THREE from 'three';
import { toon, palette, mesh } from '../world/materials.js';
import { makeRng } from '../world/noise.js';
import { posePlayer } from '../characters/player.js';
import { buildSkinnedPlayer, skinById } from '../characters/skins/index.js';
import { buildGlider } from '../vehicles/airship.js';
import { KATEGORIEN, gleiterById, emoteById } from '../game/kosmetik.js';
import { RARITIES } from '../game/weapons.js';
import * as F from '../game/fortschritt.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ctx = (seed, extra = {}) => ({ THREE, toon, palette, mesh, rng: makeRng(seed), ...extra });
const JACKE = 0x3f6fa8; // Jackenfarbe der Grundfigur in der Lobby
const LOCK_SVG = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7h1Zm2 0h4V5a2 2 0 0 0-4 0v2Z" fill="currentColor"/></svg>';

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
    const key = src.color.getHex() + ':' + em + ':' + (src.transparent ? src.opacity : 1) + ':' + src.side;
    if (!cache.has(key)) cache.set(key, new THREE.MeshToonMaterial({ color: src.color.getHex(), gradientMap, emissive: em, emissiveIntensity: em ? 0.9 : 0, transparent: src.transparent, opacity: src.opacity, depthWrite: src.depthWrite, side: src.side }));
    m.material = cache.get(key); m.castShadow = false; m.receiveShadow = false;
    if (!src.transparent && src.side === THREE.FrontSide && m.geometry.attributes.normal) { const o = new THREE.Mesh(m.geometry, outlineMat); o.raycast = () => {}; m.add(o); }
  }
  return root;
}
function makeGlider(id, color = JACKE) {
  const g = gleiterById(id);
  const m = g ? g.build(ctx(5)) : buildGlider(ctx(5, { color }));
  m.position.y = 1.45; return m;
}

export function createLobby({ onLook, onEmote, poseOf } = {}) {
  const intro = $('intro'), canvas = $('lobbyStage');
  const lobby = { active: true, visible: true, connected: false, skinId: F.getAuswahl('skin'), gliderId: F.getAuswahl('gleiter'), emoteId: null, kat: 'skin', preview: null, danceId: null, myName: '' };
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { lobby.active = false; }
  const gradientMap = makeGradient(), matCache = new Map();
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x6a7fb0, 1.6); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-2, 4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fe7ff, 1.4); rim.position.set(3, 2, -3); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);

  // Bühne: runder Sockel mit Ring und kleinen Sternen
  const stage = new THREE.Group(); scene.add(stage);
  const sockel = (r, parent, x = 0, z = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    for (const [rr, h, col, y] of [[r, 0.22, 0x3a4fb8, -0.11], [r * 0.86, 0.05, 0x5fd3ff, 0.025]]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * 1.04, h, 48), new THREE.MeshToonMaterial({ color: col, gradientMap })); m.position.y = y; m.add(new THREE.Mesh(m.geometry, outlineMat)); g.add(m);
    }
    return g;
  };
  sockel(1.05, stage);
  const ringMat = new THREE.MeshToonMaterial({ color: 0xffd34d, gradientMap, emissive: 0xffb300, emissiveIntensity: 0.5 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.03, 8, 64), ringMat); ring.rotation.x = Math.PI / 2; stage.add(ring);
  const sparks = [];
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.06 + (i % 3) * 0.02), ringMat);
    s.userData.a = i / 7 * Math.PI * 2; s.userData.h = 0.4 + (i * 0.37) % 1.4; stage.add(s); sparks.push(s);
  }

  let figure = null, glider = null, spin = 0.35, drag = null, hop = 0, emoteT0 = 0;
  const shown = () => ({ skin: lobby.kat === 'skin' && lobby.preview ? lobby.preview : lobby.skinId, glider: lobby.kat === 'gleiter' && lobby.preview ? lobby.preview : lobby.gliderId });
  function rebuild() {
    const s = shown();
    if (figure) stage.remove(figure);
    figure = celify(buildSkinnedPlayer(ctx(7), skinById(s.skin), JACKE), gradientMap, matCache); stage.add(figure); hop = 0.0001;
    glider = null;
    if (lobby.kat === 'gleiter') { glider = celify(makeGlider(s.glider), gradientMap, matCache); figure.add(glider); }
    // Name und Seltenheit unten links
    const kat = KATEGORIEN[lobby.kat], id = lobby.kat === 'skin' ? s.skin : lobby.kat === 'gleiter' ? s.glider : (lobby.emoteId || null);
    let item = kat.liste.find(k => k.id === id), katId = lobby.kat;
    if (!item) { item = KATEGORIEN.skin.liste.find(k => k.id === s.skin); katId = 'skin'; }
    const r = RARITIES[item.rarity], info = F.unlockInfo(item.id, F.stats(), katId);
    $('lbSkinName').innerHTML = `<small style="--rar:${r.css}">${esc(r.name)} · ${esc(KATEGORIEN[katId].name)}${info.frei ? '' : ' · gesperrt'}</small><b>${esc(item.name)}</b><span>${esc(item.desc || '')}</span>`;
  }
  // Ziehen dreht die Figur
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, s: spin }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag) spin = drag.s + (e.clientX - drag.x) * 0.01; });
  canvas.addEventListener('pointerup', () => { drag = null; });

  // ---------- Mitspieler neben dir auf eigenen Sockeln, Tailscale-Freunde als Hologramm, freie Plätze ----------
  const party = new THREE.Group(); scene.add(party);
  const tags = $('lbTags');
  let partyKey = '', partyList = [], friends = { available: false }, ts = null;
  const SLOTS = [[-1.55, -0.7], [1.55, -0.7], [-2.9, -1.6], [2.9, -1.6], [-4.1, -2.6], [4.1, -2.6], [0, -3.2]];
  const holoMat = new THREE.MeshBasicMaterial({ color: 0x7fe6ff, transparent: true, opacity: 0.42, depthWrite: false });
  const holoMat2 = new THREE.MeshBasicMaterial({ color: 0xd8f8ff, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.BackSide });
  const tag = (cls, html) => { const d = document.createElement('div'); d.className = 'lb-tag ' + cls; d.innerHTML = html; tags.appendChild(d); return d; };
  const myTag = tag('me', ''); myTag.hidden = true;
  function setMyTag() {
    const name = lobby.myName || $('pname')?.value.trim() || 'Du';
    myTag.innerHTML = `${esc(name)}<small>Stufe ${F.stats().level}${lobby.danceId ? ' · tanzt' : ''}</small>`;
  }
  $('pname')?.addEventListener('input', () => { if (!lobby.connected && F.setName($('pname').value)) lobby.refreshProfil(); else setMyTag(); });
  /** Freunde aus dem Tailscale-Netz, die (noch) nicht in deiner Runde sind */
  const holoFriends = () => friends.available && friends.phase === 'online' && !friends.room && !lobby.connected ? friends.peers.filter(p => p.Online) : [];
  function buildParty() {
    const list = partyList.src || [], holos = holoFriends();
    const k = JSON.stringify([list.map(p => [p.id, p.skin, p.name, p.host]), holos.map(p => [p.ID, p.Name]), friends.available, lobby.connected]);
    if (k === partyKey) return; partyKey = k;
    party.clear(); for (const p of partyList) p.tag.remove(); partyList = []; partyList.src = list;
    let i = 0;
    for (const p of list.slice(0, SLOTS.length)) {
      const [x, z] = SLOTS[i], g = sockel(0.62, party, x, z);
      const f = celify(buildSkinnedPlayer(ctx(Math.abs(p.id) * 31 + 7), skinById(p.skin), p.color ?? JACKE), gradientMap, matCache);
      f.scale.setScalar(0.92); f.rotation.y = Math.PI - x * 0.12; g.add(f);
      partyList.push({ id: p.id, f, tag: tag('', `${p.host ? '★ ' : ''}${esc(p.name)}<small>${p.host ? 'Gastgeber' : 'Bereit'}</small>`), t: i * 1.7, emoteKey: null, emoteT0: 0 });
      i++;
    }
    for (const p of holos.slice(0, Math.max(0, SLOTS.length - i))) {
      const [x, z] = SLOTS[i], g = sockel(0.62, party, x, z);
      const f = buildSkinnedPlayer(ctx(7), skinById('wanderer'), JACKE);
      const meshes = []; f.traverse(o => { if (o.isMesh) meshes.push(o); });
      for (const o of meshes) { o.material = holoMat; o.castShadow = false; const o2 = new THREE.Mesh(o.geometry, holoMat2); o2.scale.setScalar(1.04); o2.raycast = () => {}; o.add(o2); }
      f.scale.setScalar(0.92); f.rotation.y = Math.PI - x * 0.12; g.add(f);
      const el = tag('holo', `${esc(p.Name || p.IP)}<small>Tailscale · online</small><button type="button" data-invite="${esc(p.ID)}">Einladen</button>`);
      partyList.push({ f, tag: el, t: i * 1.7, holo: true });
      i++;
    }
    // freie Plätze mit „+“ (nur mit Tailscale-Spielnetz und solange du noch keiner Runde beigetreten bist)
    if (friends.available && !lobby.connected) for (; i < 2; i++) {
      const [x, z] = SLOTS[i], g = sockel(0.62, party, x, z);
      const el = document.createElement('button'); el.type = 'button'; el.className = 'lb-plus'; el.innerHTML = '<i>+</i>Einladen'; el.dataset.invite = ''; tags.appendChild(el);
      partyList.push({ f: g, tag: el, t: 0, plus: true });
    }
  }
  lobby.setParty = (list) => { partyList.src = list; buildParty(); };
  tags.addEventListener('click', (e) => { const b = e.target.closest('[data-invite]'); if (b && ts) ts.invite(b.dataset.invite || null); });
  const _v = new THREE.Vector3();
  // Bildschirmposition eines Punkts (Namensschild unter den Füßen)
  const screenAt = (obj, dy) => { obj.getWorldPosition(_v); _v.y += dy; _v.project(camera); return `translate(${((_v.x + 1) / 2 * innerWidth).toFixed(0)}px,${((1 - _v.y) / 2 * innerHeight).toFixed(0)}px)`; };

  // ---------- Freundesliste (Tailscale) ----------
  const fBox = $('lbFriends'), fBtn = $('lbFriendsBtn');
  let fOpen = null; // null = automatisch: offen, solange Tailscale nicht verbunden ist (danach stehen die Freunde als Hologramm auf der Bühne)
  const farbe = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 85% 68%)`; };
  function hudFriends() {
    const offen = fOpen ?? (friends.phase !== 'online' || !holoFriends().length);
    fBtn.hidden = !friends.available; fBox.hidden = !friends.available || !offen;
    fBtn.setAttribute('aria-pressed', String(offen && friends.available));
    if (!friends.available) return;
    const peers = friends.peers || [], on = peers.filter(p => p.Online);
    $('lbFriendsCount').textContent = on.length; fBtn.classList.toggle('on', on.length > 0);
    const head = `<header><h3>Freunde</h3><small>Tailscale</small></header>`;
    if (friends.phase !== 'online') {
      fBox.innerHTML = head + `<p>${friends.phase === 'login' ? 'Tailscale wartet auf deine Anmeldung.' : 'Verbinde das Spielnetz, dann siehst du hier alle Geräte deiner Freunde und kannst sie in deine Lobby holen.'}</p><div class="foot"><button type="button" data-f="open">${friends.phase === 'login' ? 'Anmelden' : 'Tailscale verbinden'}</button></div>`;
      return;
    }
    const li = (p) => `<li class="${p.Online ? 'on' : 'off'}"><span class="av" style="--c:${farbe(p.ID)}">${esc((p.Name || p.IP || '?')[0].toUpperCase())}</span><span class="who"><b>${esc(p.Name || p.IP)}</b><small>${esc([p.User, p.Online ? 'online' : 'offline'].filter(Boolean).join(' · '))}</small>${friends.room ? '' : `<span class="acts"><button type="button" data-f="invite" data-id="${esc(p.ID)}" title="In deine Lobby einladen">Einladen</button><button type="button" class="join" data-f="join" data-id="${esc(p.ID)}" title="Der Lobby dieses Geräts beitreten">Beitreten</button></span>`}</span></li>`;
    const off = peers.filter(p => !p.Online);
    fBox.innerHTML = head + (friends.room ? `<p>Du bist in einer Runde über Tailscale${friends.host ? ' und leitest sie' : ''}.</p>` : '') +
      (peers.length ? `<h4>Online · ${on.length}</h4><ul>${on.map(li).join('') || '<li><span class="who"><small>Gerade niemand online.</small></span></li>'}</ul>${off.length ? `<h4>Offline · ${off.length}</h4><ul>${off.map(li).join('')}</ul>` : ''}`
        : '<p>Noch keine Geräte sichtbar. Teile dein Spielgerät mit Freunden (Link im Tailscale-Fenster).</p>') +
      `<div class="foot"><button type="button" data-f="open">${friends.room ? 'Runde verwalten' : 'Tailscale-Menü'} <kbd>F8</kbd></button></div>`;
  }
  fBox.addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b || !ts) return;
    if (b.dataset.f === 'open') ts.open(); else if (b.dataset.f === 'invite') ts.invite(b.dataset.id); else ts.join(b.dataset.id);
  });
  fBtn.addEventListener('click', () => { fOpen = fBox.hidden; hudFriends(); });
  /** Zustand des Tailscale-Spielnetzes (aus spielnetz.js): { available, phase, peers, room, host } */
  lobby.setFriends = (info) => {
    const k = JSON.stringify(info);
    if (k === lobby._fk) return; lobby._fk = k;
    friends = { peers: [], ...info }; hudFriends(); buildParty(); setMyTag();
  };
  lobby.setTailscale = (api) => { ts = api; };

  // ---------- Emotes in der Lobby ----------
  const emBox = $('lbEmotes'), emBtn = $('lbEmoteBtn');
  function hudEmoteBtn() { emBtn.classList.toggle('dancing', !!lobby.danceId); emBtn.querySelector('span').textContent = lobby.danceId ? 'Stopp' : 'Emote'; setMyTag(); }
  function openEmotes() {
    const st = F.stats(), liste = KATEGORIEN.emote.liste;
    $('lbWheel').innerHTML = liste.slice(0, 8).map((e, i) => {
      const u = F.unlockInfo(e.id, st, 'emote');
      return `<button type="button" data-dance="${e.id}" style="--a:${i * 45}deg;--rar:${RARITIES[e.rarity].css}" ${u.frei ? '' : `disabled title="Gesperrt: ${esc(u.text)}"`}><img alt="" src="${thumb('emote', e.id)}"><kbd>${i + 1}</kbd><b>${esc(e.name)}</b></button>`;
    }).join('') + `<div class="mitte">Emotes<small>Klicken oder 1–8 · N/Esc schließt</small></div>` + (lobby.danceId ? '<button type="button" class="stopp" data-dance="">Stopp</button>' : '');
    emBox.hidden = false;
  }
  const closeEmotes = () => { emBox.hidden = true; };
  lobby.dance = (id, fromGame) => {
    if (id && !F.unlockInfo(id, F.stats(), 'emote').frei) return;
    lobby.danceId = id || null; emoteT0 = (performance.now() - t0) / 1000;
    closeEmotes(); hudEmoteBtn();
    if (!fromGame) onEmote && onEmote(lobby.danceId);
  };
  emBtn.addEventListener('click', () => { if (lobby.danceId) lobby.dance(null); else openEmotes(); });
  emBox.addEventListener('click', (e) => { const b = e.target.closest('[data-dance]'); if (b) { if (!b.disabled) lobby.dance(b.dataset.dance); } else closeEmotes(); });
  addEventListener('keydown', (e) => {
    if (!lobby.visible || intro.dataset.tab !== 'spielen' || e.repeat || e.target.closest?.('input,select,textarea') || document.querySelector('dialog[open]')) return;
    if (!emBox.hidden) {
      const n = /^Digit([1-8])$/.exec(e.code), liste = KATEGORIEN.emote.liste;
      if (n && liste[+n[1] - 1]) lobby.dance(liste[+n[1] - 1].id);
      else if (e.code === 'KeyN' || e.code === 'Escape') closeEmotes();
      e.stopImmediatePropagation(); return;
    }
    if (e.code === 'KeyN') { if (lobby.danceId) lobby.dance(null); else openEmotes(); }
  }, true);

  let camZ = 6.3, camY = 1.1, lookY = 0.95;
  function resize() {
    if (!renderer) return;
    const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function placeCamera(dt) {
    const w = innerWidth, h = innerHeight, narrow = w < 900;
    const wide = lobby.kat === 'gleiter' && intro.dataset.tab === 'spind', crowd = partyList.length > 0 && intro.dataset.tab === 'spielen';
    const zt = wide ? 15 : crowd ? 8.4 : 6.3, yt = wide ? 3.3 : 1.1, lt = wide ? 3.0 : 0.95;
    const k = Math.min(1, dt * 4); camZ += (zt - camZ) * k; camY += (yt - camY) * k; lookY += (lt - lookY) * k;
    const x = narrow ? 0 : 0.95 * camZ / 6.3;
    camera.position.set(x, camY, camZ); camera.lookAt(x, lookY, 0);
    camera.setViewOffset(w, h, narrow ? 0 : -w * 0.1, narrow ? h * 0.12 : 0, w, h); camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);

  const t0 = performance.now(); let last = t0;
  function frame(now) {
    if (!lobby.visible || !renderer) return;
    const t = (now - t0) / 1000, dt = Math.min(0.1, (now - last) / 1000); last = now;
    placeCamera(dt);
    if (figure) {
      if (!drag) spin += Math.sin(t * 0.5) * 0.0015;
      figure.rotation.y = Math.PI + spin;
      const em = (lobby.emoteId || (intro.dataset.tab === 'spielen' && lobby.danceId)) && emoteById(lobby.emoteId || lobby.danceId);
      if (em) em.pose(figure.userData.parts, t - emoteT0);
      else { posePlayer(figure.userData.parts, 'idle', t); figure.userData.parts.armL.rotation.z -= 0.12; figure.userData.parts.armR.rotation.z += 0.12; }
      if (hop) { hop += dt; const k = Math.min(1, hop / 0.45); figure.position.y = Math.sin(k * Math.PI) * 0.22; if (k >= 1) { hop = 0; figure.position.y = 0; } }
      if (glider) { figure.position.y = 0.35 + Math.sin(t * 1.4) * 0.08; glider.userData.update?.(t); }
    }
    const showTags = intro.dataset.tab === 'spielen';
    for (const p of partyList) {
      if (!p.plus) {
        // Mitspieler tanzen mit, wenn sie im Spiel ein Emote machen (Pose 'emote:<id>' aus ihrem Zustand)
        const po = !p.holo && poseOf ? poseOf(p.id) : null, em = po && po.startsWith('emote:') && emoteById(po.slice(6));
        if (em) { if (p.emoteKey !== po) { p.emoteKey = po; p.emoteT0 = t; } em.pose(p.f.userData.parts, t - p.emoteT0); }
        else { p.emoteKey = null; posePlayer(p.f.userData.parts, 'idle', t + p.t); p.f.userData.parts.armL.rotation.z -= 0.12; p.f.userData.parts.armR.rotation.z += 0.12; }
        if (p.holo) p.f.position.y = 0.06 + Math.sin(t * 2 + p.t) * 0.04;
      }
      p.tag.hidden = !showTags;
      p.tag.style.transform = screenAt(p.f, p.plus ? 1.1 : -0.32) + (p.plus ? ' translate(-50%,-50%)' : ' translate(-50%,0)');
    }
    myTag.hidden = !showTags || !figure;
    if (figure && showTags) myTag.style.transform = screenAt(stage, -0.3) + ' translate(-50%,0)';
    party.visible = showTags;
    ring.rotation.z = t * 0.4;
    sparks.forEach((s, i) => { const a = s.userData.a + t * 0.5; s.position.set(Math.cos(a) * 1.25, s.userData.h + Math.sin(t * 1.3 + i) * 0.08, Math.sin(a) * 1.25); s.rotation.y = t * 2; });
    renderer.render(scene, camera);
  }

  // ---------- Kopfzeile: Stufe und EP ----------
  function hudLevel() {
    const st = F.stats();
    $('lbLevel').innerHTML = `<span class="lvl" title="Stufe">${st.level}</span><div><div class="xp"><i style="width:${(st.stufe.rest / st.stufe.noetig * 100).toFixed(1)}%"></i></div><small>${st.stufe.rest} / ${st.stufe.noetig} EP</small></div>`;
  }

  // ---------- Spind: Vorschaubilder ----------
  const thumbs = new Map();
  function thumb(kat, id) {
    const k = kat + ':' + id;
    if (thumbs.has(k) || !renderer) return thumbs.get(k) || '';
    const W = 160, H = 200, rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
    const sc = new THREE.Scene(); sc.add(hemi.clone()); sc.add(key.clone());
    let cam;
    if (kat === 'gleiter') {
      const g = celify(makeGlider(id), gradientMap, matCache); g.position.y = 0; g.rotation.y = Math.PI + 0.5; g.userData.update?.(1.3); sc.add(g);
      cam = new THREE.PerspectiveCamera(34, W / H, 0.1, 40); cam.position.set(0, 3.4, 6.6); cam.lookAt(0, 1.7, 0);
    } else {
      const f = celify(buildSkinnedPlayer(ctx(7), skinById(kat === 'skin' ? id : lobby.skinId), JACKE), gradientMap, matCache); f.rotation.y = Math.PI + 0.35; sc.add(f);
      if (kat === 'emote') emoteById(id).pose(f.userData.parts, 0.55); else posePlayer(f.userData.parts, 'idle', 0);
      cam = new THREE.PerspectiveCamera(kat === 'emote' ? 30 : 24, W / H, 0.1, 20); cam.position.set(0, 1.35, kat === 'emote' ? 4.4 : 4.3); cam.lookAt(0, kat === 'emote' ? 1.0 : 1.05, 0);
    }
    renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(null);
    const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); rt.dispose();
    const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const g = c2.getContext('2d'), img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    g.putImageData(img, 0, 0); const url = c2.toDataURL(); thumbs.set(k, url); return url;
  }
  const equipped = (kat, id) => (kat === 'skin' ? lobby.skinId === id : kat === 'gleiter' ? lobby.gliderId === id : false);
  function hudSpind() {
    const st = F.stats(), kat = KATEGORIEN[lobby.kat], liste = kat.liste;
    for (const b of intro.querySelectorAll('[data-kat]')) b.setAttribute('aria-selected', b.dataset.kat === lobby.kat);
    const frei = liste.filter(s => F.unlockInfo(s.id, st, lobby.kat).frei).length;
    $('lbSpindCount').textContent = `${kat.name}: ${frei} von ${liste.length} freigeschaltet`;
    const sel = lobby.kat === 'emote' ? lobby.emoteId : (lobby.preview || (lobby.kat === 'skin' ? lobby.skinId : lobby.gliderId));
    $('lbSkins').innerHTML = liste.map(s => {
      const r = RARITIES[s.rarity], u = F.unlockInfo(s.id, st, lobby.kat);
      return `<button type="button" class="lb-card${u.frei ? '' : ' locked'}${s.id === sel ? ' prev' : ''}" data-item="${s.id}" style="--rar:${r.css}">
        <img alt="" src="${thumb(lobby.kat, s.id)}"><b>${esc(s.name)}</b><small>${esc(r.name)}</small>
        ${u.frei ? (equipped(lobby.kat, s.id) ? '<em>Ausgerüstet</em>' : '') : `<span class="lock">${LOCK_SVG}${esc(u.text)}</span><i class="bar"><i style="width:${(u.anteil * 100).toFixed(0)}%"></i></i>`}
      </button>`;
    }).join('');
    const btn = $('lbEquip');
    if (lobby.kat === 'emote') {
      const e = lobby.emoteId && liste.find(s => s.id === lobby.emoteId), u = e && F.unlockInfo(e.id, st, 'emote');
      btn.disabled = true;
      btn.textContent = !e ? 'Emote anklicken zum Ansehen' : u.frei ? `${e.name} · im Spiel mit N tanzen` : `Gesperrt · ${u.text}${u.ziel ? ` (${u.wert}/${u.ziel})` : ''}`;
      return;
    }
    const p = liste.find(s => s.id === sel), pu = F.unlockInfo(p.id, st, lobby.kat);
    btn.disabled = !pu.frei || equipped(lobby.kat, p.id);
    btn.textContent = !pu.frei ? `Gesperrt · ${pu.text}${pu.ziel ? ` (${pu.wert}/${pu.ziel})` : ''}` : equipped(lobby.kat, p.id) ? 'Ausgerüstet' : `${p.name} ausrüsten`;
  }
  $('lbSkins').addEventListener('click', (e) => {
    const b = e.target.closest('[data-item]'); if (!b) return;
    if (lobby.kat === 'emote') { lobby.emoteId = b.dataset.item; emoteT0 = (performance.now() - t0) / 1000; }
    else lobby.preview = b.dataset.item;
    rebuild(); hudSpind();
  });
  $('lbSkins').addEventListener('dblclick', (e) => { const b = e.target.closest('[data-item]'); if (b) equip(b.dataset.item); });
  intro.querySelector('.lb-kats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-kat]'); if (!b) return;
    lobby.kat = b.dataset.kat; lobby.preview = null; lobby.emoteId = null; rebuild(); hudSpind();
  });
  function equip(id) {
    if (lobby.kat === 'emote' || !F.unlockInfo(id, F.stats(), lobby.kat).frei) return;
    F.setAuswahl(lobby.kat, id);
    if (lobby.kat === 'skin') lobby.skinId = id; else lobby.gliderId = id;
    lobby.preview = null; rebuild(); hudSpind();
    onLook && onLook(lobby.skinId, lobby.gliderId);
  }
  $('lbEquip').addEventListener('click', () => equip(lobby.preview || (lobby.kat === 'skin' ? lobby.skinId : lobby.gliderId)));

  // ---------- Fortschritt ----------
  function hudFortschritt() {
    const st = F.stats(), h = Math.floor(st.minuten / 60), m = st.minuten % 60;
    const kacheln = [['Stufe', st.level], ['Spielzeit', h ? `${h} Std. ${m} Min.` : `${m} Min.`], ['Runden', st.matches], ['Eliminierungen', st.kills], ['Siege', st.siege], ['EP gesamt', st.ep]];
    const naechste = Object.entries(KATEGORIEN).flatMap(([k, kat]) => kat.liste.map(s => ({ s, k, u: F.unlockInfo(s.id, st, k) })))
      .filter(x => !x.u.frei).sort((a, b) => b.u.anteil - a.u.anteil).slice(0, 5);
    $('lbStats').innerHTML = kacheln.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
    $('lbNext').innerHTML = naechste.length ? naechste.map(({ s, k, u }) => `<li style="--rar:${RARITIES[s.rarity].css}"><b>${esc(s.name)}</b> <small>${esc(KATEGORIEN[k].name)}</small><span>${esc(u.text)} · ${u.wert}/${u.ziel}</span><i class="bar"><i style="width:${(u.anteil * 100).toFixed(0)}%"></i></i></li>`).join('') : '<li><b>Alles freigeschaltet!</b></li>';
    $('lbEpInfo').textContent = `EP gibt es fürs Spielen: ${F.EP.minute} pro Minute, ${F.EP.match} pro Runde, ${F.EP.kill} pro Eliminierung, ${F.EP.sieg} für einen Sieg.`;
  }

  // ---------- Reiter ----------
  function tab(name) {
    for (const b of intro.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', b.dataset.tab === name);
    for (const p of intro.querySelectorAll('[data-pane]')) p.hidden = p.dataset.pane !== name;
    intro.dataset.tab = name;
    if (name !== 'spind' && (lobby.preview || lobby.emoteId || lobby.kat !== 'skin')) { lobby.preview = null; lobby.emoteId = null; lobby.kat = 'skin'; rebuild(); }
    if (name === 'spind') hudSpind();
    if (name === 'fortschritt') hudFortschritt();
  }
  intro.querySelector('.lb-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) tab(b.dataset.tab); });

  hudLevel(); rebuild(); setMyTag();
  const q = new URLSearchParams(location.search);
  tab(['spind', 'fortschritt'].includes(q.get('lobby')) ? q.get('lobby') : 'spielen');
  if (KATEGORIEN[q.get('kat')]) { lobby.kat = q.get('kat'); rebuild(); hudSpind(); }
  if (renderer) { resize(); renderer.setAnimationLoop(frame); }

  /** Profil wurde gewechselt (anderer Name) oder vom Host übernommen: Auswahl, Stufe und Spind neu zeigen */
  lobby.refreshProfil = () => {
    lobby.skinId = F.getAuswahl('skin'); lobby.gliderId = F.getAuswahl('gleiter'); lobby.preview = null;
    hudLevel(); setMyTag(); rebuild(); hudSpind(); if (intro.dataset.tab === 'fortschritt') hudFortschritt();
  };
  lobby.skin = () => lobby.skinId;
  lobby.glider = () => lobby.gliderId;
  /** Nach dem Beitreten: Formular weg, Mitspieler-Karte an */
  lobby.setConnected = (name) => { lobby.connected = true; if (name) lobby.myName = name; intro.classList.add('connected'); setMyTag(); buildParty(); };
  lobby.show = (tabName = 'spielen') => {
    if (!lobby.active) return;
    lobby.visible = true; intro.style.display = ''; hudLevel(); setMyTag(); tab(tabName); resize(); last = performance.now();
    renderer.setAnimationLoop(frame);
  };
  lobby.hide = () => { lobby.visible = false; closeEmotes(); intro.style.display = 'none'; if (renderer) renderer.setAnimationLoop(null); };
  lobby.close = lobby.hide;
  return lobby;
}
