// Startbildschirm „Lobby“: 3D-Bühne in buehne.js, darauf das Basislager (basislager.js) mit der Spielfigur in der Mitte. Vier Hauptreiter (Spielen, Ausrüstung, Karriere,
// Shop), zu jedem fährt die Kamera an einen Ort im Lager (ortVon). Ausrüstung = data-tab „spind“, Karriere = pass, fortschritt, statistik und clan. Spind und Shop teilen sich einen Bereich:
// der Spind zeigt, was man hat oder erspielt, der Shop die Ware für Siegpunkte (Einträge mit preis in kosmetik.js). Aussehen: src/ui/menue.css und hauptmenue.css.
// Die Figuren sind dieselben Modelle wie im Spiel. Gezeichnet wird mit dem Renderer des Spiels (createLobby({ renderer })).
// Nach dem Beitreten bleibt die Lobby erreichbar (Taste O im Übungsplatz) und zeigt die Mitspieler neben dir.
// Vor dem Beitreten stehen Freunde aus dem Tailscale-Netz als Hologramm auf den freien Plätzen (Einladen/Beitreten).
// Emotes gehen auch hier (Knopf unter der Figur bzw. Taste N); im Spiel laufen sie als Pose 'emote:<id>', die Mitspieler sehen.
import { messung } from '../game/messung.js';
import { deute } from '../game/tasten.js';
import * as THREE from 'three';
import { toon, palette, mesh } from '../world/materials.js';
import { makeRng } from '../world/noise.js';
import { posePlayer } from '../characters/player.js';
import { Leben } from '../characters/animation.js';
import { buildSkinnedPlayer, skinById } from '../characters/skins/index.js';
import { buildGlider } from '../vehicles/airship.js';
import { ruesten } from '../characters/siegesposen.js';
import { messerModell } from '../weapons/messer.js';
import { KATEGORIEN, AUSWEIS, ART_NAME, gleiterById, emoteById, poseById } from '../game/kosmetik.js';
import { buildShopKiste } from '../items/shopkisten.js';
import { kisteById, chancen } from '../game/kisten.js';
import { createSpinner } from './kisten.js';
import { karteHtml, bannerUrl, bildUrl } from './ausweis.js';
import { RARITIES, WEAPONS, weaponModel } from '../game/weapons.js';
import { SAETZE } from '../weapons/saetze.js';
import { hautZeit } from '../weapons/haut.js';
import * as F from '../game/fortschritt.js';
import { aufgabenListe, aufgabenKurz, offeneAufgaben } from './aufgaben.js';
import { kontoName } from '../game/konto.js';
import { createBuehne } from './buehne.js';
import { setzeWelt, welt as weltVon } from './welten.js';
import { createLagerKamera } from './lagerKamera.js';
import { createWerkbank } from './werkbank.js';
import { klappe, klappKopf } from './freunde.js';
import { createStatistik } from './statistik.js';
import { createReisepass, neueStempel } from './reisepass.js';
import { schriftzug } from './logo.js';
import { symbol, waffenSymbol } from './symbole.js';
import { zeigeNeues, neuestesKarte } from './neuigkeiten.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ctx = (seed, extra = {}) => ({ THREE, toon, palette, mesh, rng: makeRng(seed), ...extra });
const KARRIERE = ['pass', 'fortschritt', 'statistik', 'clan']; // Unterseiten des Reiters „Karriere“
const WERKBANK = ['messer', 'waffe']; // Kategorien, die auf der Werkbank liegen
const JACKE = 0x3f6fa8; // Jackenfarbe der Grundfigur in der Lobby
const LOCK_SVG = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7h1Zm2 0h4V5a2 2 0 0 0-4 0v2Z" fill="currentColor"/></svg>';

/** Geometrien eines weggeworfenen Modells freigeben (Materialien sind gemeinsam und bleiben). */
const weg = (o) => o && o.traverse(m => m.geometry && m.geometry.dispose());
function makeGlider(id, color = JACKE) {
  const g = gleiterById(id);
  const m = g ? g.build(ctx(5)) : buildGlider(ctx(5, { color }));
  m.position.y = 1.45; return m;
}

/** Messer zum Anschauen: Klinge nach oben, die Mitte im Ursprung, gross = Vergrößerung. */
function messerSchau(id, gross = 5.2) {
  const m = messerModell(id), aussen = new THREE.Group(), kipp = new THREE.Group(), b = new THREE.Box3(), c = new THREE.Vector3();
  m.children[0].rotation.set(Math.PI / 2, 0, 0); kipp.add(m); m.updateMatrixWorld(true); b.setFromObject(m).getCenter(c); m.position.sub(c);
  m.rotation.y = 0; kipp.rotation.set(0, Math.PI / 2, 0); const roll = new THREE.Group(); roll.rotation.z = m.userData.form === 'flasche' ? Math.PI - 0.3 : -0.5; roll.add(kipp); aussen.add(roll); aussen.scale.setScalar(gross); return aussen;
}

/** Waffe mit Skin zum Anschauen: linke Seite nach vorn, die Mitte im Ursprung. id = Eintrag aus KATEGORIEN.waffe, laenge = Größe in m */
export function waffenSchau(id, laenge = 1.6) {
  const s = KATEGORIEN.waffe.liste.find(x => x.id === id), m = weaponModel(s.waffe, [], s.satz), aussen = new THREE.Group(), b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3());
  const dreh = new THREE.Group(); m.position.sub(c); dreh.add(m); dreh.rotation.y = Math.PI / 2; aussen.add(dreh); aussen.scale.setScalar(Math.min(laenge / (b.max.z - b.min.z), laenge * 2.6)); return aussen;
}

/** Waffe mit Aufsätzen und gewähltem Skin zum Anschauen: von der Seite, Mitte im Ursprung, alle etwa gleich breit. */
function aufsatzSchau(w, auf) {
  const m = weaponModel(w, auf, F.getHaut()[w]), aussen = new THREE.Group(), b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), g = b.getSize(new THREE.Vector3());
  m.position.sub(c); const seite = new THREE.Group(); seite.rotation.y = Math.PI / 2; seite.add(m); aussen.add(seite); aussen.scale.setScalar(Math.min(1.9 / Math.max(g.x, g.z), 5)); return aussen;
}

/** renderer = WebGLRenderer des Spiels (sein Bild liegt hinter dem Lobby-Bildschirm), grafik = Zeichenweg des Spiels (nur Qualitätsstufe),
 *  karte = Funktion, die sagt, zu welcher Karte die Kulisse gehört,
 *  bereit = Promise, das nach dem Laden der Texturen erfüllt wird (Umgebungskarte und Vorschaubilder entstehen dann neu). */
export function createLobby({ onLook, onEmote, poseOf, sound = null, renderer = null, grafik = null, bereit = null, karte = undefined, welt = () => 'zufall', weltBild = null } = {}) {
  const intro = $('intro'), canvas = $('lobbyStage');
  const lobby = { active: true, visible: true, connected: false, skinId: F.getAuswahl('skin'), gliderId: F.getAuswahl('gleiter'), poseId: F.getAuswahl('pose'), messerId: F.getAuswahl('messer'), ausweis: F.getAusweis(), emoteId: null, kat: 'skin', kiste: null, preview: null, danceId: null, myName: '' };
  let buehne = null;
  try { buehne = lobby.buehne = renderer && createBuehne(renderer, () => grafik?.qualitaet, karte); } catch (e) { console.error(e); }
  if (!buehne) lobby.active = false;
  const camera = buehne ? buehne.camera : new THREE.PerspectiveCamera(30, 1, 0.1, 80), figuren = buehne ? buehne.figuren : new THREE.Group();
  const sockel = (gross, parent, x = 0, z = 0) => { if (buehne) return buehne.platz(parent, x, z, gross); const g = new THREE.Group(); parent.add(g); return g; };
  const stage = sockel(true, figuren);

  let figure = null, glider = null, truhe = null, truheAuf = 0, spin = 0.35, seite = 0, drag = null, emoteT0 = 0;
  const shown = () => ({ skin: lobby.kat === 'skin' && lobby.preview ? lobby.preview : lobby.skinId, glider: lobby.kat === 'gleiter' && lobby.preview ? lobby.preview : lobby.gliderId });
  // Werkbank (src/ui/werkbank.js), Unterseite von „Ausrüstung“. lobby.werk = [Waffe, Aufsätze] auf der Bühne, solange sie offen ist.
  const werkbank = createWerkbank({ modell: (w, auf) => { lobby.werk = [w, auf]; rebuild(); }, klang: () => sound?.pickup?.() });
  let schau = null; // großes Messer oder große Waffe statt der Figur, solange der Reiter „Messer“ oder „Waffen“ offen ist
  const waffeGezeigt = () => lobby.preview || Object.entries(F.getHaut()).map(([w, s]) => s + '-' + w)[0] || KATEGORIEN.waffe.liste[0].id;
  function rebuild() {
    const s = shown(), karteAn = AUSWEIS.includes(lobby.kat); schau?.removeFromParent(); schau = null;
    $('lbKarte').innerHTML = karteAn ? karteHtml(meinName(), lobby.preview ? { ...lobby.ausweis, [lobby.kat]: lobby.preview } : lobby.ausweis, { clan: lobby.connected && lobby.clan?.kuerzel(lobby.myId), zusatz: `Stufe ${F.stats().level}` }) : ''; // Vorschau der eigenen Spielerkarte
    if (figure) { stage.remove(figure); weg(figure); figure = null; }
    if (truhe) { stage.remove(truhe); weg(truhe); truhe = null; }
    if (lobby.werk) { glider = null; schau = aufsatzSchau(...lobby.werk); stage.add(schau); $('lbSkinName').innerHTML = ''; return; }
    const kiste = lobby.kiste && !lobby.preview && !lobby.emoteId ? kisteById(lobby.kiste) : null;
    if (kiste) { // Kiste statt Figur auf der Bühne
      glider = null; truhe = buildShopKiste(ctx(3), kiste); truhe.position.y = 0.02; truhe.scale.setScalar(1.35); stage.add(truhe);
      $('lbSkinName').innerHTML = `<small style="--rar:${RARITIES[kiste.rarity].css}">${esc(F.punkteText(kiste.preis))}</small><b>${esc(kiste.name)}</b><span>${esc(kiste.desc)}</span>`; return;
    }
    if (lobby.kat === 'messer') { schau = messerSchau(lobby.preview || lobby.messerId); stage.add(schau); }
    if (lobby.kat === 'waffe') { schau = waffenSchau(waffeGezeigt()); stage.add(schau); }
    figure = buildSkinnedPlayer(ctx(7), skinById(s.skin), JACKE); stage.add(figure);
    glider = null;
    figure.visible = !schau;
    if (lobby.kat === 'gleiter') { glider = makeGlider(s.glider); figure.add(glider); }
    // Name und Seltenheit unten links
    const kat = KATEGORIEN[lobby.kat], id = AUSWEIS.includes(lobby.kat) ? (lobby.preview || lobby.ausweis[lobby.kat]) : lobby.kat === 'skin' ? s.skin : lobby.kat === 'gleiter' ? s.glider : lobby.kat === 'pose' ? (lobby.preview || lobby.poseId) : lobby.kat === 'messer' ? (lobby.preview || lobby.messerId) : lobby.kat === 'waffe' ? waffeGezeigt() : (lobby.emoteId || null);
    let item = kat.liste.find(k => k.id === id), katId = lobby.kat;
    if (!item) { item = KATEGORIEN.skin.liste.find(k => k.id === s.skin); katId = 'skin'; }
    const r = RARITIES[item.rarity], info = F.unlockInfo(item.id, F.stats(), katId);
    $('lbSkinName').innerHTML = `<small style="--rar:${r.css}">${esc(r.name)}${info.frei ? '' : info.ware ? ', ' + esc(info.text) : ', gesperrt'}</small><b>${esc(item.name)}</b><span>${esc(item.desc || '')}</span>`;
  }
  // Ziehen dreht die Figur
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, s: spin }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag) spin = drag.s + (e.clientX - drag.x) * 0.01; });
  canvas.addEventListener('pointerup', () => { drag = null; });

  // ---------- Mitspieler neben dir auf eigenen Sockeln, Tailscale-Freunde als Hologramm, freie Plätze ----------
  const party = new THREE.Group(); figuren.add(party);
  const tags = $('lbTags');
  let partyKey = '', partyList = [], friends = { available: false }, ts = null;
  const SLOTS = [[1.55, -0.7], [-1.55, -0.7], [2.9, -1.6], [4.1, -2.6], [0, -3.2], [-2.9, -1.6], [-4.1, -2.6]]; // rechts zuerst, links steht das Menü
  // Hologramm: nur die Kanten leuchten, feine Zeilen
  const holoMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 n,v; varying float y; void main(){ vec4 p=modelViewMatrix*vec4(position,1.0); n=normalMatrix*normal; v=-p.xyz; y=(modelMatrix*vec4(position,1.0)).y; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec3 n,v; varying float y; uniform float t; void main(){ float k=pow(1.0-abs(dot(normalize(n),normalize(v))),1.8); gl_FragColor=vec4(vec3(.42,.62,.72)*(k*.75+.035)*(.8+.2*sin(y*190.0-t*3.0)),1.0); }' });
  const tag = (cls, html) => { const d = document.createElement('div'); d.className = 'lb-tag ' + cls; d.innerHTML = html; tags.appendChild(d); return d; };
  const myTag = tag('me', ''); myTag.hidden = true;
  function meinName() { return lobby.myName || $('pname')?.value.trim() || 'Du'; }
  function setMyTag() {
    myTag.innerHTML = karteHtml(meinName(), lobby.ausweis, { clan: lobby.connected && lobby.clan?.kuerzel(lobby.myId), zusatz: `Stufe ${F.stats().level}` });
  }
  $('pname')?.addEventListener('input', () => { if (!lobby.connected && F.setName(kontoName() || $('pname').value)) lobby.refreshProfil(); else { setMyTag(); if (intro.dataset.tab === 'pass') pass.zeigen(); } });
  /** Freunde aus dem Tailscale-Netz, die (noch) nicht in deiner Runde sind */
  const holoFriends = () => friends.available && friends.phase === 'online' && !friends.room && !lobby.connected ? friends.peers.filter(p => p.Online) : [];
  function buildParty() {
    const list = partyList.src || [], holos = holoFriends();
    const k = JSON.stringify([list.map(p => [p.id, p.skin, p.name, p.host, p.ausweis, p.clan]), holos.map(p => [p.ID, p.Name]), friends.available, lobby.connected]);
    if (k === partyKey) return; partyKey = k;
    for (const p of partyList) { p.tag.remove(); if (!p.plus) weg(p.f); } party.clear(); partyList = []; partyList.src = list;
    tags.classList.toggle('eng', list.length > 2); let i = 0; // zu viert stehen alle dichter, die Karten werden schmaler
    for (const p of list.slice(0, SLOTS.length)) {
      const [x, z] = SLOTS[i], g = sockel(false, party, x, z);
      const f = buildSkinnedPlayer(ctx(Math.abs(p.id) * 31 + 7), skinById(p.skin), p.color ?? JACKE);
      f.rotation.y = Math.PI - x * 0.12; g.add(f);
      partyList.push({ id: p.id, f, ry: f.rotation.y, seite: 0, tag: tag(x < 0 ? 'links' : '', karteHtml(p.name, p.ausweis, { clan: p.clan, zusatz: p.host ? 'Anführer' : 'Bereit' })), t: i * 1.7, emoteKey: null, emoteT0: 0 });
      i++;
    }
    for (const p of holos.slice(0, Math.max(0, SLOTS.length - i))) {
      const [x, z] = SLOTS[i], g = sockel(false, party, x, z);
      const f = buildSkinnedPlayer(ctx(7), skinById('wanderer'), JACKE); if (g.userData.kontakt) g.userData.kontakt.visible = false;
      f.traverse(o => { if (o.isMesh) { o.material = holoMat; o.castShadow = false; } });
      f.rotation.y = Math.PI - x * 0.12; g.add(f);
      const el = tag('holo', `${esc(p.Name || p.IP)}<small>Online</small><button type="button" data-invite="${esc(p.ID)}">Einladen</button>`);
      partyList.push({ f, tag: el, t: i * 1.7, holo: true });
      i++;
    }
    // freie Plätze mit „+“ (nur mit Tailscale-Spielnetz und solange du noch keiner Runde beigetreten bist)
    if (friends.available && !lobby.connected) for (; i < 2; i++) {
      const [x, z] = SLOTS[i], g = sockel(false, party, x, z);
      const el = document.createElement('button'); el.type = 'button'; el.className = 'lb-plus'; el.innerHTML = '<i>+</i>Einladen'; el.dataset.invite = ''; tags.appendChild(el);
      partyList.push({ f: g, tag: el, t: 0, plus: true });
    }
  }
  lobby.setParty = (list, myId) => { partyList.src = list; lobby.myId = myId; buildParty(); setMyTag(); };
  tags.addEventListener('click', (e) => { const b = e.target.closest('[data-invite]'); if (b && ts) ts.invite(b.dataset.invite || null); });
  const _v = new THREE.Vector3();
  // Bildschirmposition eines Punkts (Namensschild unter den Füßen)
  /** Unterkante für Namensschilder: über dem Chatfeld, sonst am Bildrand */
  const unten = () => { const o = lobby.connected && document.querySelector('#chat form')?.getBoundingClientRect(); return (o && o.height ? Math.min(o.top, innerHeight) : innerHeight) - 8; };
  const screenAt = (obj, dy, schild) => { obj.getWorldPosition(_v); _v.y += dy; _v.project(camera); let y = (1 - _v.y) / 2 * innerHeight; if (schild) y = Math.min(y, unten() - schild.offsetHeight); return `translate(${((_v.x + 1) / 2 * innerWidth).toFixed(0)}px,${y.toFixed(0)}px)`; };

  // ---------- Freundesliste (Tailscale) ----------
  const fBox = $('lbFriends'), fBtn = $('lbFriendsBtn');
  let fOpen = klappe.offen; // null = automatisch: offen, solange Tailscale nicht verbunden ist (danach stehen die Freunde als Hologramm auf der Bühne)
  function hudFriends() {
    const offen = fOpen ?? (friends.phase !== 'online' || !holoFriends().length);
    fBtn.hidden = !friends.available; fBox.hidden = !friends.available || !offen;
    fBtn.setAttribute('aria-expanded', String(offen && friends.available));
    if (!friends.available) return;
    const peers = friends.peers || [], on = peers.filter(p => p.Online);
    $('lbFriendsCount').textContent = on.length; fBtn.classList.toggle('on', on.length > 0);
    const head = klappKopf(friends.phase === 'online' ? `${on.length} online` : 'Nicht verbunden');
    if (friends.phase !== 'online') {
      fBox.innerHTML = head + `<p>${friends.phase === 'login' ? 'Tailscale wartet auf deine Anmeldung.' : 'Verbinde das Spielnetz, dann siehst du hier alle Geräte deiner Freunde und kannst sie in deine Lobby holen.'}</p><div class="foot"><button type="button" class="knopf" data-f="open">${friends.phase === 'login' ? 'Anmelden' : 'Tailscale verbinden'}</button></div>`;
      return;
    }
    const li = (p) => `<li class="${p.Online ? 'on' : 'off'}"><span class="who"><b>${esc(p.Name || p.IP)}</b><small>${esc([p.Online ? 'Online' : 'Offline', p.User].filter(Boolean).join(', '))}</small></span>${friends.room || !p.Online ? '' : `<span class="acts"><button type="button" class="knopf" data-f="invite" data-id="${esc(p.ID)}" title="In deine Lobby einladen">Einladen</button><button type="button" class="knopf" data-f="join" data-id="${esc(p.ID)}" title="Der Lobby dieses Geräts beitreten">Beitreten</button></span>`}</li>`;
    const off = peers.filter(p => !p.Online);
    fBox.innerHTML = head + (friends.room ? `<p>Du bist in einer Runde über Tailscale${friends.host ? ' und leitest sie' : ''}.</p>` : '') +
      (peers.length ? `<ul>${on.map(li).join('')}${off.map(li).join('')}</ul>`
        : '<p>Noch keine Geräte sichtbar. Teile dein Spielgerät mit Freunden (Link im Tailscale-Fenster).</p>') +
      `<div class="foot"><button type="button" class="knopf" data-f="open">${friends.room ? 'Runde verwalten' : 'Tailscale-Menü'} <kbd>F8</kbd></button></div>`;
  }
  const klappen = (an) => { klappe.offen = fOpen = an; hudFriends(); };
  fBox.addEventListener('click', (e) => {
    if (e.target.closest('[data-klapp]')) { klappen(false); fBtn.focus({ focusVisible: false }); return; }
    const b = e.target.closest('[data-f]'); if (!b || !ts) return;
    if (b.dataset.f === 'open') ts.open(); else if (b.dataset.f === 'invite') ts.invite(b.dataset.id); else ts.join(b.dataset.id);
  });
  fBtn.addEventListener('click', () => klappen(fBox.hidden));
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
    const { liste, seite, seiten } = F.emoteSeite(blatt);
    $('lbWheel').innerHTML = liste.map((e, i) => `<button type="button" data-dance="${e.id}" style="--a:${i * 45}deg;--rar:${RARITIES[e.rarity].css}">${bildchen('emote', e.id)}<kbd>${i + 1}</kbd><b>${esc(e.name)}</b></button>`).join('')
      + `<div class="mitte">Emotes<small>Anklicken oder Taste 1 bis ${liste.length}${seiten > 1 ? `<br>Seite ${seite + 1} von ${seiten}, weiter mit Tab` : ''}</small></div>` + (lobby.danceId ? '<button type="button" class="stopp" data-dance="">Stopp</button>' : '');
    emBox.hidden = false;
  }
  let blatt = 0; const blaettern = (n) => { blatt += n; openEmotes(); };
  emBox.addEventListener('wheel', (e) => blaettern(Math.sign(e.deltaY)), { passive: true });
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
      const n = /^Digit([1-8])$/.exec(e.code), { liste } = F.emoteSeite(blatt);
      if (n && liste[+n[1] - 1]) lobby.dance(liste[+n[1] - 1].id);
      else if (e.code === 'Tab' || e.code === 'ArrowRight' || e.code === 'ArrowLeft') { e.preventDefault(); blaettern(e.code === 'ArrowLeft' ? -1 : 1); }
      else if (deute(e.code) === 'KeyN' || e.code === 'Escape') closeEmotes();
      e.stopImmediatePropagation(); return;
    }
    if (deute(e.code) === 'KeyN') { if (lobby.danceId) lobby.dance(null); else openEmotes(); }
  }, true);

  // ---------- Portal: zeigt die gewählte Welt, beim Wechsel schließt es sich kurz ----------
  let imPortal = null, auf = 0, anPortal = null; const bilder = new Map(), lader = new THREE.TextureLoader();
  function portalBild(id) { const url = weltBild?.(id); if (!url) return null; if (!bilder.has(url)) { const t = lader.load(url, () => { imPortal = null; }); t.colorSpace = THREE.SRGBColorSpace; bilder.set(url, t); } return bilder.get(url); }
  function portalTakt(dt) {
    const id = welt(), P = buehne.teile?.portal; if (id !== document.documentElement.dataset.welt) setzeWelt(id); if (P !== anPortal) { anPortal = P; imPortal = null; auf = 0; } if (!P) return;
    const da = imPortal === id; auf = Math.max(0, Math.min(1, auf + (da ? dt / 0.7 : -dt / 0.22)));
    if (!da && auf <= 0) { imPortal = id; const b = portalBild(id); P.setze({ farbe: weltVon(id).licht, bild: b?.image ? b : null }); buehne.kante.color.set(weltVon(id).licht); }
    P.setze({ offen: auf >= 1 ? 1 : 1 - Math.pow(1 - auf, 3) });
  }
  /** Siegerehrung: diese Welt sofort ins Portal, offen = 0 … 1 */
  lobby.portalZeigt = (id, offen) => {
    const P = buehne?.teile?.portal; if (P !== anPortal) { anPortal = P; imPortal = null; } if (!P) return; if (offen > 0 && imPortal !== id) { imPortal = id; const b = portalBild(id); setzeWelt(id); P.setze({ farbe: weltVon(id).licht, bild: b?.image ? b : null }); buehne.kante.color.set(weltVon(id).licht); }
    P.setze({ offen, hell: 1 + Math.max(0, Math.sin(Math.min(1, offen) * Math.PI)) * 1.6 }); auf = offen;
  };
  const auswahl = () => intro.dataset.tab === 'spind' || intro.dataset.tab === 'shop';
  let versatz = 0.1; const fahrt = buehne && createLagerKamera(buehne);
  /** Zu jedem Reiter gehört ein Ort im Basislager (basislager.js) */
  const ortVon = () => { const t = intro.dataset.tab; return t === 'shop' ? 'stand' : t === 'spind' ? (lobby.werk || WERKBANK.includes(lobby.kat) ? 'werkbank' : 'zelt') : KARRIERE.includes(t) ? 'tisch' : 'portal'; };
  function resize() { if (buehne && lobby.visible) buehne.groesse(); }
  const GLEITER_BLICK = { weit: 9, hoch: 1.9, blick: 2.75, fov: 48 }; // Figur mit Schirm: die Kamera bleibt auf der Lichtung, dahinter stehen Felsen und Bäume im Weg
  function placeCamera(dt) {
    const w = innerWidth, h = innerHeight, narrow = w < 900 && h > 480;
    const ort = ortVon(), wide = lobby.kat === 'gleiter' && auswahl(), crowd = partyList.length > 0 && ort === 'portal';
    const bank = ort === 'werkbank' && buehne.teile?.waffenplatz; // Messer und Waffen schweben über der Werkbank
    if (schau) { if (bank && schau.parent !== bank) { bank.add(schau); schau.scale.multiplyScalar(0.5); } schau.position.y = (bank ? 0.12 : 1.0) + Math.sin(last * 0.0012) * 0.012; schau.rotation.y = spin + (bank ? 0 : fahrt.winkel); }
    buehne.schirm = !!glider; const p = fahrt.fahre(ort, dt, last * 0.001, wide ? GLEITER_BLICK : crowd ? { weit: 8.4 } : null);
    versatz += ((ort === 'portal' ? (crowd ? 0.225 : 0.17) : wide ? -0.11 : ort === 'tisch' ? -0.2 : -0.09) - versatz) * Math.min(1, dt * 4);
    const x = narrow || ort === 'tisch' ? 0 : ort === 'werkbank' ? 0.42 : 0.95 * p.weit / 6.3 * Math.tan(p.fov * Math.PI / 360) / Math.tan(Math.PI / 12);
    const s = last * 0.001, hx = Math.sin(s * 0.31) * 0.022 + Math.sin(s * 0.83) * 0.007, hy = Math.sin(s * 0.43 + 1) * 0.013; // ruhige Handkamera
    fahrt.stelle(camera, x, hx, hy);
    camera.setViewOffset(w, h, narrow ? 0 : -w * versatz, narrow ? h * 0.12 : 0, w, h); camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);

  const t0 = performance.now(); let last = t0, laeuft = 0, bildZahl = 0, ersteDa = () => {}; lobby.ersteBilder = new Promise(f => { ersteDa = f; });
  const weiter = () => { if (!laeuft && buehne) laeuft = requestAnimationFrame(n => messung.misst('lobby', () => frame(n), true)); };
  /** Figur auf der Bühne: tanzt oder steht lebendig da (Gewicht verlagern, umsehen, Gesten). Wer neu dazukommt, winkt. */
  const ruhelage = { pose: 'idle', yaw: 0 };
  function beleben(f, saat, dt, em, emT, pose) {
    const parts = f.userData.parts; let l = f.userData.leben; if (!l) { l = f.userData.leben = new Leben(parts, saat, { buehne: true }); if (pose === 'idle') l.winken(); }
    ruhelage.pose = pose; l.schritt(dt, ruhelage);
    if (em) l.fremd(dt, em.id, () => em.pose(parts, emT)); else l.pose(dt, pose);
  }
  function frame(now) {
    laeuft = 0; if (!lobby.visible || !buehne) return; weiter(); if (lobby.ruht && bildZahl > 3) return; bildZahl++; if (bildZahl === 3) ersteDa(); // unter der Title Card nur die ersten Bilder, sie übersetzen die Shader
    const t = (now - t0) / 1000, dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; if (!lobby.connected) hautZeit.value += dt; // danach zählt die Ich-Ansicht des Spiels weiter
    placeCamera(dt); portalTakt(dt);
    if (truhe) { truheAuf += ((spinner.offen ? 1 : 0) - truheAuf) * Math.min(1, dt * 5); truhe.userData.oeffnen(truheAuf); truhe.rotation.y = Math.PI + spin + fahrt.winkel; }
    if (figure) {
      if (!drag) spin += Math.sin(t * 0.5) * 0.0015;
      const pose = lobby.kat === 'pose' && auswahl() ? poseById(lobby.preview || lobby.poseId) : null; ruesten(figure, pose, lobby.skinId);
      const em = pose || (lobby.emoteId || (intro.dataset.tab === 'spielen' && lobby.danceId)) && emoteById(lobby.emoteId || lobby.danceId);
      seite += ((em?.seite || 0) - seite) * Math.min(1, dt * 6); figure.rotation.y = Math.PI + spin + seite + fahrt.winkel; figure.visible = !schau && fahrt.figurSichtbar(); // manche Emotes sieht man nur von der Seite
      beleben(figure, 1, dt, em, t - emoteT0, glider ? 'glide' : 'idle');
      figure.position.y = 0;
      if (glider) { figure.position.y = 0.35 + Math.sin(t * 1.4) * 0.05; glider.userData.update?.(t); }
    }
    const showTags = intro.dataset.tab === 'spielen';
    for (const p of partyList) {
      if (!p.plus) {
        // Mitspieler tanzen mit, wenn sie im Spiel ein Emote machen (Pose 'emote:<id>' aus ihrem Zustand)
        const po = !p.holo && poseOf ? poseOf(p.id) : null, em = po && po.startsWith('emote:') && emoteById(po.slice(6));
        if (em) { if (p.emoteKey !== po) { p.emoteKey = po; p.emoteT0 = t; } } else p.emoteKey = null;
        beleben(p.f, p.id || p.t * 100, dt, em, t - p.emoteT0, 'idle');
        if (!p.holo) { p.seite += ((em?.seite || 0) - p.seite) * Math.min(1, dt * 6); p.f.rotation.y = p.ry + p.seite; }
        if (p.holo) p.f.position.y = 0.06 + Math.sin(t * 2 + p.t) * 0.04;
      }
      p.tag.hidden = !showTags;
      p.tag.style.transform = screenAt(p.f, p.plus ? 1.1 : -0.32, p.plus ? null : p.tag) + (p.plus ? ' translate(-50%,-50%)' : ' translate(-50%,0)');
    }
    myTag.hidden = !showTags || !figure;
    if (figure && showTags) myTag.style.transform = screenAt(stage, -0.3, myTag) + ' translate(-50%,0)';
    party.visible = showTags;
    holoMat.uniforms.t.value = t; if (stage.userData.kontakt) stage.userData.kontakt.visible = !glider;
    buehne.render(t); fotosWeiter();
  }

  // ---------- Kopfzeile: Stufe und EP ----------
  function hudLevel() {
    hudPunkte();
    const st = F.stats();
    $('lbLevel').innerHTML = `<span class="lvl">Stufe ${st.level}</span><i class="ww-balken" title="${st.stufe.rest} von ${st.stufe.noetig} EP"><i style="width:${(st.stufe.rest / st.stufe.noetig * 100).toFixed(1)}%"></i></i>`; $('lbKopf').innerHTML = `<img alt="" src="${bildUrl(lobby.ausweis.bild)}">`;
  }

  // ---------- Spind: Vorschaubilder ----------
  // Ein Bild je Zeichentakt, damit das Öffnen des Spinds nicht stockt. Platzhalter: <img data-foto="kat:id">
  const thumbs = new Map(), offen = [];
  const LEER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  function bildchen(kat, id) {
    if (kat === 'titel') return '';
    if (kat === 'banner' || kat === 'bild') return `<img alt="" data-foto="${kat}:${id}" src="${kat === 'bild' ? bildUrl(id) : bannerUrl(id)}">`; // fertige Bilder
    const k = kat + ':' + id, da = thumbs.get(k); if (!da && !offen.includes(k)) offen.push(k);
    return `<img alt="" data-foto="${k}" src="${da || LEER}">`;
  }
  const imBild = (k) => { const i = intro.querySelector(`img[data-foto="${k}"]`)?.getBoundingClientRect(); return i && i.height > 0 && i.bottom > 0 && i.top < innerHeight; };
  /** Warteschlange leeren, nur das Foto im Reisepass bleibt angemeldet: Er wird nicht mit dem Spind neu gezeichnet */
  function leereOffen() { offen.length = 0; for (const i of $('lbPass').querySelectorAll('img[data-foto]')) if (!thumbs.has(i.dataset.foto)) offen.push(i.dataset.foto); }
  function fotosWeiter() {
    if (!offen.length) return; const k = offen.splice(Math.max(0, offen.findIndex(imBild)), 1)[0]; // was man gerade sieht, zuerst
    const url = thumb(...k.split(':')); thumbs.set(k, url);
    for (const i of intro.querySelectorAll(`img[data-foto="${k}"]`)) i.src = url;
  }
  function thumb(kat, id) {
    let o, blick;
    if (kat === 'kiste') { o = buildShopKiste(ctx(3), kisteById(id)); o.rotation.y = Math.PI + 0.5; const url = buehne.fotografiere(o, { W: 300, H: 220, fov: 26, von: [0, 1.15, 2.7], auf: [0, 0.32, 0] }); weg(o); return url; }
    if (kat === 'gleiter') { o = makeGlider(id); o.position.y = 0; o.rotation.y = Math.PI + 0.5; o.userData.update?.(1.3); blick = { fov: 34, von: [0, 3.2, 9.2], auf: [0, 1.75, 0] }; }
    else if (kat === 'waffe') { o = waffenSchau(id, 1); o.rotation.y = 0.32; const url = buehne.fotografiere(o, { W: 300, H: 200, fov: 20, von: [0, 0.12, 2.35], auf: [0, 0, 0] }); return url; } // Geometrien gehören dem Waffenspeicher
    else if (kat === 'messer') { o = messerSchau(id, 1); o.rotation.y = 0.12; blick = { fov: 20, von: [0, -0.035, 1.02], auf: [0, -0.035, 0] }; }
    else {
      o = buildSkinnedPlayer(ctx(7), skinById(kat === 'skin' ? id : lobby.skinId), JACKE); o.rotation.y = Math.PI + 0.35;
      const sp = kat === 'pose' && poseById(id); if (sp) { ruesten(o, sp, lobby.skinId); sp.pose(o.userData.parts, sp.foto ?? 2); }
      else if (kat === 'emote') { const e = emoteById(id); if (e.seite) { o.rotation.y += e.seite; o.position.x = -0.35; } e.pose(o.userData.parts, e.foto ?? 0.55); } else posePlayer(o.userData.parts, 'idle', 0);
      blick = kat === 'emote' && emoteById(id).tief ? { fov: 24, von: [0, 1.6, 4.4], auf: [0, 0.35, 0] } : kat === 'emote' || sp ? { fov: 30, von: [0, 1.3, 4.4], auf: [0, 1.0, 0] } : { fov: 24, von: [0, 1.3, 4.6], auf: [0, 0.98, 0] };
    }
    const url = buehne.fotografiere(o, { W: 240, H: 300, ...blick }); if (kat !== 'messer') weg(o); return url; // Messer teilen sich ihre Geometrien
  }
  /** Kennung des Skins, den die Waffe des angesehenen Eintrags gerade trägt */
  const hautVon = (id) => { const w = KATEGORIEN.waffe.liste.find(s => s.id === id)?.waffe, s = w && F.getHaut()[w]; return s ? s + '-' + w : null; };
  const getragen = (kat) => (kat === 'waffe' ? hautVon(waffeGezeigt()) : kat === 'skin' ? lobby.skinId : kat === 'gleiter' ? lobby.gliderId : kat === 'pose' ? lobby.poseId : kat === 'messer' ? lobby.messerId : lobby.ausweis[kat] || null);
  const gesperrt = (u) => `Freischalten: ${u.text}${u.ziel > 1 ? ` (${u.wert} von ${u.ziel})` : ''}`;
  const imShop = () => intro.dataset.tab === 'shop';
  /** Spind: alles außer ungekaufter Ware. Shop: nur Ware, Ungekauftes zuerst, dann nach Preis. */
  function regal() {
    const st = F.stats(), alle = KATEGORIEN[lobby.kat].liste.map(s => ({ s, u: F.unlockInfo(s.id, st, lobby.kat) })).filter(x => !x.u.geheim);
    if (lobby.kat === 'waffe' && imShop()) return alle.filter(x => x.u.ware); // bleibt nach Sätzen geordnet
    return imShop() ? alle.filter(x => x.u.ware).sort((a, b) => a.u.frei - b.u.frei || (a.u.preis || 99) - (b.u.preis || 99)) : alle.filter(x => !x.u.ware || x.u.frei);
  }
  /** Filter und Sortierung über den Karten, je Reiter gemerkt, solange die Seite offen ist */
  const FILTER = { spind: { alle: ['Alles', () => true], frei: ['Freigeschaltet', x => x.u.frei], zu: ['Noch gesperrt', x => !x.u.frei] },
    shop: { alle: ['Alles', () => true], kann: ['Kann ich kaufen', x => !x.u.frei && x.u.preis && x.u.preis <= F.punkte()], zu: ['Noch nicht gekauft', x => !x.u.frei] } };
  const rangVon = (x) => Object.keys(RARITIES).indexOf(x.s.rarity), SORT = { normal: ['Standard', null], selten: ['Seltenste zuerst', (a, b) => rangVon(b) - rangVon(a)], name: ['Nach Name', (a, b) => a.s.name.localeCompare(b.s.name, 'de')] };
  const sieb = { spind: { f: 'alle', s: 'normal' }, shop: { f: 'alle', s: 'normal' } }, welches = () => (imShop() ? 'shop' : 'spind');
  function gesiebt(liste) {
    const { f, s } = sieb[welches()], wahl = (el, l, an) => { el.innerHTML = Object.entries(l).map(([id, [name]]) => `<option value="${id}"${id === an ? ' selected' : ''}>${name}</option>`).join(''); };
    wahl($('lbFilter'), FILTER[welches()], f); wahl($('lbSort'), SORT, s); const l = liste.filter(FILTER[welches()][f][1]); return SORT[s][1] ? l.sort(SORT[s][1]) : l;
  }
  for (const [id, k] of [['lbFilter', 'f'], ['lbSort', 's']]) $(id).addEventListener('change', (e) => { sieb[welches()][k] = e.target.value; hudSpind(); $('lbSkins').scrollTop = 0; });
  const gewaehlt = () => (lobby.kat === 'emote' ? lobby.emoteId : lobby.kat === 'waffe' ? waffeGezeigt() : lobby.preview || getragen(lobby.kat));
  let sicher = null, sicherUhr = 0; // Kauf braucht zwei Klicks: Ware, die gerade bestätigt werden muss
  function hudSpind() {
    const werk = !!lobby.werk; $('lbWerkbank').hidden = !werk; $('lbSkins').hidden = $('lbSpindCount').hidden = $('lbEquip').hidden = werk;
    if (werk) { for (const id of ['lbSuche', 'lbFilter', 'lbSort']) $(id).hidden = true; $('lbShopInfo').hidden = true; for (const b of intro.querySelectorAll('[data-kat]')) b.setAttribute('aria-selected', b.dataset.kat === 'werkbank'); leereOffen(); werkbank.neu(); return; }
    const shop = imShop(), liste = regal(), sel = gewaehlt(), punkte = F.punkte();
    for (const b of intro.querySelectorAll('[data-kat]')) b.setAttribute('aria-selected', b.dataset.kat === (lobby.kiste ? 'kiste' : lobby.kat));
    $('lbSpindCount').innerHTML = shop ? `<b>${esc(F.punkteText(punkte))}</b>` : `${liste.filter(x => x.u.frei).length} von ${liste.length} freigeschaltet`;
    $('lbShopInfo').hidden = !shop; $('lbShopInfo').textContent = 'Jeder Sieg bringt einen Siegpunkt, in jeder Spielart. Mehr gibt es für die täglichen Aufgaben unter „Karriere“.' + (kontoName() ? '' : ' Ohne Konto bleiben Käufe nur auf diesem Gerät.');
    $('lbSkins').dataset.art = lobby.kiste ? 'kiste' : lobby.kat; for (const id of ['lbSuche', 'lbFilter', 'lbSort']) $(id).hidden = !!lobby.kiste; leereOffen(); // Bilder anderer Kategorien müssen nicht mehr gemacht werden
    if (lobby.kiste) { hudKisten(); return; }
    const suche = $('lbSuche').value.trim().toLocaleLowerCase('de-DE'), auswahlListe = gesiebt(liste), passt = suche ? auswahlListe.filter(({ s }) => (s.name + ' ' + s.desc).toLocaleLowerCase('de-DE').includes(suche)) : auswahlListe;
    const haut = lobby.kat === 'waffe' ? F.getHaut() : null, st = haut && F.stats(); let satz = null;
    $('lbSkins').innerHTML = passt.map(({ s, u }) => {
      const r = RARITIES[s.rarity], an = haut ? haut[s.waffe] === s.satz : getragen(lobby.kat) === s.id, kopf = haut && s.satz !== satz && sieb[welches()].s === 'normal' ? satzKopf(satz = s.satz, st, haut) : '';
      const oben = an ? '<em>Ausgerüstet</em>' : u.frei ? (shop ? '<em class="hat">Gekauft</em>' : '') : u.kiste ? '<em class="hat">Nur aus Kiste</em>' : u.preis ? `<em class="preis${punkte < u.preis ? ' knapp' : ''}">${u.preis}<small>${u.preis === 1 ? 'Punkt' : 'Punkte'}</small></em>`
        : `<span class="lock">${LOCK_SVG}${esc(u.text)}</span><i class="bar"><i style="width:${(u.anteil * 100).toFixed(0)}%"></i></i>`;
      return kopf + `<button type="button" class="lb-card${u.frei || u.ware ? '' : ' locked'}${s.id === sel ? ' prev' : ''}" data-item="${s.id}" style="--rar:${r.css}">${bildchen(lobby.kat, s.id)}<b>${esc(haut && sieb[welches()].s === 'normal' ? WEAPONS[s.waffe].name : s.name)}</b>${oben}</button>`;
    }).join('') || (suche || liste.length ? `<p class="leer">Nichts gefunden. ${suche ? 'Leere das Suchfeld' : 'Stelle den Filter auf „Alles“'}, dann siehst du wieder ${suche && sieb[welches()].f !== 'alle' ? 'mehr' : 'alles'}.</p>` : '<p class="leer">Hier gibt es gerade nichts zu kaufen.</p>');
    hudKnopf();
  }
  /** Überschrift eines Satzes Waffen-Skins mit Stand und Knopf: im Shop der Rest des Satzes auf einmal, im Spind alle eigenen ausrüsten */
  function satzKopf(id, st, haut) {
    const S = SAETZE.find(s => s.id === id), { habe, von, preis } = F.satzInfo(id, st), eigene = KATEGORIEN.waffe.liste.filter(s => s.satz === id && F.unlockInfo(s.id, st, 'waffe').frei);
    const knopf = imShop() ? (preis ? `<button type="button" data-satz="${id}"${preis > F.punkte() ? ' disabled' : ''}>${sicher === 'satz:' + id ? 'Kauf bestätigen' : habe ? 'Rest für ' + F.punkteText(preis) : 'Ganzes Set für ' + F.punkteText(preis)}</button>` : '')
      : eigene.some(s => haut[s.waffe] !== id) ? `<button type="button" data-satzan="${id}">Alle ausrüsten</button>` : '';
    return `<h3 class="satz" style="--rar:${RARITIES[S.rarity].css}"><b>${esc(S.name)}</b><small>${esc(RARITIES[S.rarity].name)}, ${habe} von ${von}</small>${knopf}</h3>`;
  }
  /** Kisten: oben die Kisten, darunter alles, was drin ist, mit offener Chance. Anklicken zeigt das Ding auf der Bühne. */
  function hudKisten() {
    const k = lobby.kiste, { alle, offen } = F.kistenInhalt(k), c = chancen(offen), sel = gewaehlt(), rang = Object.keys(RARITIES), prozent = (x) => (x * 100).toLocaleString('de-DE', { maximumFractionDigits: x < 0.1 ? 1 : 0 }) + ' %';
    const waren = alle.map(w => ({ ...w, p: c[offen.indexOf(w)] })).sort((a, b) => (a.p == null) - (b.p == null) || rang.indexOf(b.s.rarity) - rang.indexOf(a.s.rarity));
    $('lbSkins').innerHTML = `<div class="kistenreihe">${F.kisten().map(q => { const rest = F.kistenInhalt(q.id).offen.length; return `<button type="button" class="lb-card kiste${q.id === k ? ' prev' : ''}" data-kiste="${q.id}" style="--rar:${RARITIES[q.rarity].css}">${bildchen('kiste', q.id)}<b>${esc(q.name)}</b>${rest ? `<em class="preis${F.punkte() < q.preis ? ' knapp' : ''}">${q.preis}<small>${q.preis === 1 ? 'Punkt' : 'Punkte'}</small></em>` : '<em class="hat">Alles gesammelt</em>'}</button>`; }).join('')}</div>
      <h3>Das steckt drin<small>Doppelte gibt es nicht. Was du schon hast, fällt aus der Ziehung.</small></h3>`
      + waren.map(({ kat, s, p }) => `<button type="button" class="lb-card${s.id === sel && (lobby.preview || lobby.emoteId) && kat === lobby.kat ? ' prev' : ''}${p == null ? ' habich' : ''}" data-item="${s.id}" data-aus="${kat}" style="--rar:${RARITIES[s.rarity].css}">${bildchen(kat, s.id)}<b>${esc(s.name)}</b><em class="hat">${p == null ? 'Hast du' : prozent(p)}</em></button>`).join('');
    hudKnopf();
  }
  const spinner = createSpinner({ sound, bild: bildchen, wirf: () => { const g = F.kisteOeffnen(lobby.kiste); hudPunkte(); return g; },
    kann: () => F.punkte() >= kisteById(lobby.kiste).preis && F.kistenInhalt(lobby.kiste).offen.length > 0, preisText: () => F.punkteText(kisteById(lobby.kiste).preis),
    anziehen: ({ kat, s }) => { lobby.kat = kat; lobby.preview = null; equip(s.id); }, zu: () => { lobby.preview = null; lobby.emoteId = null; rebuild(); hudSpind(); } });
  function hudKnopf() {
    if (lobby.kiste) {
      const k = kisteById(lobby.kiste), leer = !F.kistenInhalt(k.id).offen.length, fehlt = k.preis - F.punkte();
      $('lbEquip').textContent = leer ? 'Du hast schon alles daraus' : fehlt > 0 ? `Dir ${fehlt === 1 ? 'fehlt' : 'fehlen'} ${F.punkteText(fehlt)}` : `Für ${F.punkteText(k.preis)} öffnen`; $('lbEquip').disabled = leer || fehlt > 0; return;
    }
    const btn = $('lbEquip'), sel = gewaehlt(), da = sel && KATEGORIEN[lobby.kat].liste.some(s => s.id === sel), u = da && F.unlockInfo(sel, F.stats(), lobby.kat);
    const [text, an] = !da ? [lobby.kat === 'emote' ? 'Emote zum Ansehen anklicken' : 'Zum Ansehen anklicken', false]
      : !u.frei && u.kiste ? [u.text, false] : !u.frei && u.preis ? (u.wert < u.preis ? [`Dir ${u.preis - u.wert === 1 ? 'fehlt' : 'fehlen'} ${F.punkteText(u.preis - u.wert)}`, false] : [sicher === sel ? `Kauf für ${F.punkteText(u.preis)} bestätigen` : `Für ${F.punkteText(u.preis)} kaufen`, true])
        : !u.frei ? [gesperrt(u), false] : lobby.kat === 'emote' ? ['Im Spiel mit N tanzen', false] : lobby.kat === 'waffe' && hautVon(sel) === sel ? ['Skin ablegen', true] : getragen(lobby.kat) === sel ? ['Ausgerüstet', false] : ['Ausrüsten', true];
    btn.textContent = text; btn.disabled = !an;
  }
  $('lbSkins').addEventListener('click', (e) => {
    const q = e.target.closest('[data-kiste]'); if (q) { waehleKiste(q.dataset.kiste); rebuild(); hudSpind(); return; }
    const sz = e.target.closest('[data-satz]')?.dataset.satz, sa = e.target.closest('[data-satzan]')?.dataset.satzan;
    if (sz) { clearTimeout(sicherUhr); if (sicher !== 'satz:' + sz) { sicher = 'satz:' + sz; sicherUhr = setTimeout(() => { sicher = null; hudSpind(); }, 5000); } else { sicher = null; if (F.satzKaufen(sz)) { rebuild(); hudPunkte(); } } hudSpind(); return; }
    if (sa) { for (const s of KATEGORIEN.waffe.liste) if (s.satz === sa) F.setHaut(s.waffe, sa); rebuild(); hudSpind(); lookMelden(); return; }
    const b = e.target.closest('[data-item]'); if (!b) return;
    if (b.dataset.aus) { lobby.kat = b.dataset.aus; lobby.preview = lobby.emoteId = null; }
    if (lobby.kat === 'emote') lobby.emoteId = b.dataset.item; else lobby.preview = b.dataset.item;
    emoteT0 = (performance.now() - t0) / 1000; sicher = null;
    rebuild(); hudSpind();
  });
  $('lbSkins').addEventListener('dblclick', (e) => { const b = e.target.closest('[data-item]'); if (b && !b.dataset.aus) equip(b.dataset.item); });
  const waehleKiste = (id) => { lobby.kiste = id; lobby.kat = 'skin'; lobby.preview = lobby.emoteId = null; spin = 0.35; };
  $('lbSuche').addEventListener('input', () => hudSpind());
  intro.querySelector('.lb-kats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-kat]'); if (!b) return; werkZu();
    if (b.dataset.kat === 'werkbank') { zeigeWerkbank(); return; }
    if (b.dataset.kat === 'kiste') { sicher = null; waehleKiste(F.kisten()[0].id); rebuild(); hudSpind(); return; }
    $('lbSuche').value = ''; lobby.kiste = null; lobby.kat = b.dataset.kat; lobby.preview = null; lobby.emoteId = null; sicher = null; vorwahl(); rebuild(); hudSpind();
  });
  function zeigeWerkbank(waffe) { lobby.kiste = lobby.preview = lobby.emoteId = null; lobby.kat = 'skin'; sicher = null; spin = 0; $('lbWerkbank').hidden = false; werkbank.zeige($('lbWerkbank'), waffe); hudSpind(); }
  function werkZu() { if (lobby.werk) { lobby.werk = null; werkbank.aus(); rebuild(); } }
  /** Im Shop steht gleich die erste Ware auf der Bühne. */
  function vorwahl() {
    emoteT0 = (performance.now() - t0) / 1000; if (!imShop()) return;
    const id = regal()[0]?.s.id || null; if (lobby.kat === 'emote') lobby.emoteId = id; else lobby.preview = id;
  }
  function equip(id) {
    if (lobby.kat === 'emote' || !F.unlockInfo(id, F.stats(), lobby.kat).frei) return;
    if (lobby.kat === 'waffe') { const s = KATEGORIEN.waffe.liste.find(x => x.id === id); F.setHaut(s.waffe, hautVon(id) === id ? null : s.satz); lobby.preview = id; } else F.setAuswahl(lobby.kat, id);
    if (lobby.kat === 'skin') lobby.skinId = id; else if (lobby.kat === 'gleiter') lobby.gliderId = id; else if (lobby.kat === 'messer') lobby.messerId = id; else if (AUSWEIS.includes(lobby.kat)) { lobby.ausweis = F.getAusweis(); setMyTag(); hudLevel(); }
    lobby.poseId = F.getAuswahl('pose'); // „Eingespielt“ gilt nur, solange Outfit und Waffen zusammenpassen
    if (!imShop() && lobby.kat !== 'waffe') lobby.preview = null; rebuild(); hudSpind(); lookMelden();
  }
  function lookMelden() { lobby.poseId = F.getAuswahl('pose'); onLook && onLook(lobby.skinId, lobby.gliderId, lobby.poseId, lobby.ausweis, F.getHaut()); }
  function kaufe(id) {
    clearTimeout(sicherUhr);
    if (sicher !== id) { sicher = id; sicherUhr = setTimeout(() => { sicher = null; hudKnopf(); }, 5000); hudKnopf(); return; }
    sicher = null; if (F.kaufen(lobby.kat, id)) { rebuild(); hudPunkte(); } hudSpind();
  }
  $('lbEquip').addEventListener('click', () => { if (lobby.kiste) { lobby.preview = lobby.emoteId = null; rebuild(); spinner.start(F.kistenInhalt(lobby.kiste).alle, kisteById(lobby.kiste)); return; } const id = gewaehlt(); if (!id) return; const u = F.unlockInfo(id, F.stats(), lobby.kat); if (u.preis && !u.frei) kaufe(id); else equip(id); });
  lobby.punkteNeu = () => { hudPunkte(); if (auswahl()) hudSpind(); };
  function hudPunkte() { $('lbShopTab').textContent = F.punkte() ? F.punkteZahl() : ''; hudAufgaben(); }
  function hudAufgaben() { $('lbAufTab').textContent = (neueStempel() + (+offeneAufgaben() || 0)) || ''; $('lbHeute').innerHTML = aufgabenKurz(); }

  // ---------- Fortschritt ----------
  function hudFortschritt() {
    $('lbAufgaben').innerHTML = aufgabenListe();
    const st = F.stats();
    const naechste = Object.entries(KATEGORIEN).flatMap(([k, kat]) => kat.liste.map(s => ({ s, k, u: F.unlockInfo(s.id, st, k) })))
      .filter(x => !x.u.frei && !x.u.ware && !x.u.mit && !x.u.geheim).sort((a, b) => b.u.anteil - a.u.anteil).slice(0, 5);
    $('lbNext').innerHTML = naechste.length ? naechste.map(({ s, k, u }) => `<li style="--rar:${RARITIES[s.rarity].css}">${bildchen(k, s.id)}<div><b>${esc(s.name)}</b><small>${esc(ART_NAME[k])}</small><i class="bar"><i style="width:${(u.anteil * 100).toFixed(0)}%"></i></i></div><span class="stand">${esc(u.text)}<br>${u.wert} von ${u.ziel}</span></li>`).join('') : '<li><b>Alles freigeschaltet</b></li>';
    $('lbEpInfo').textContent = `EP pro Minute ${F.EP.minute}, pro Runde ${F.EP.match}, pro Eliminierung ${F.EP.kill}, pro Sieg ${F.EP.sieg}. Jeder Sieg bringt außerdem einen Siegpunkt für den Shop.`;
  }

  const statistik = lobby.statistik = createStatistik({ el: $('lbStatistik'), esc });
  const pass = createReisepass({ el: $('lbPass'), esc, name: meinName, clan: () => lobby.connected && lobby.clan?.kuerzel(lobby.myId), foto: (id) => bildchen('skin', id), ausweis: () => lobby.ausweis });

  // ---------- Reiter ----------
  function tab(name) {
    for (const b of intro.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', b.dataset.tab === name || (b.dataset.tab === 'pass' && !!b.closest('.lb-tabs') && KARRIERE.includes(name)));
    intro.querySelector('.lb-unter').hidden = !KARRIERE.includes(name);
    for (const p of intro.querySelectorAll('[data-pane]')) p.hidden = !p.dataset.pane.split(' ').includes(name);
    intro.dataset.tab = name; werkZu();
    if (lobby.preview || lobby.emoteId || lobby.kat !== 'skin' || lobby.kiste || name === 'shop') { lobby.kiste = null; lobby.preview = null; lobby.emoteId = null; lobby.kat = 'skin'; vorwahl(); rebuild(); }
    sicher = null; if (auswahl()) hudSpind();
    if (name === 'spielen') hudAufgaben();
    if (name === 'pass') { pass.zeigen(); hudAufgaben(); }
    if (name === 'fortschritt') hudFortschritt();
    if (name === 'statistik') statistik.zeigen();
    if (name === 'clan') lobby.clan?.zeigen();
    if (name === 'neues') zeigeNeues($('lbNeues'), esc);
  }
  for (const wo of ['.lb-tabs', '.lb-unter', '.lb-ecke']) intro.querySelector(wo).addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) tab(b.dataset.tab); });
  $('lbLogo').innerHTML = schriftzug(); $('lbLogo').addEventListener('click', () => tab('spielen'));
  intro.querySelector('.lb-ecke [data-tab=neues]').innerHTML = symbol('neuigkeiten'); $('lbEinst').innerHTML = symbol('einstellungen');
  for (const b of intro.querySelectorAll('.lb-kats [data-kat]')) b.insertAdjacentHTML('afterbegin', b.dataset.kat === 'messer' || b.dataset.kat === 'waffe' ? waffenSymbol(b.dataset.kat === 'waffe' ? 'grenzer' : 'messer') : symbol({ skin: 'outfit', pose: 'siegpose', bild: 'profilbild' }[b.dataset.kat] || b.dataset.kat));

  neuestesKarte($('lbNeu'), esc, () => { tab('neues'); zeigeNeues($('lbNeues'), esc, true); });

  hudLevel(); rebuild(); setMyTag();
  const q = new URLSearchParams(location.search);
  tab(['spind', 'shop', 'pass', 'fortschritt', 'clan', 'statistik', 'neues'].includes(q.get('lobby')) ? q.get('lobby') : 'spielen');
  if (q.get('kat') === 'werkbank') zeigeWerkbank(); else if (q.get('kat') === 'kiste') { waehleKiste(F.kisten()[0].id); rebuild(); hudSpind(); } else if (KATEGORIEN[q.get('kat')]) { lobby.kat = q.get('kat'); lobby.preview = null; vorwahl(); rebuild(); hudSpind(); }
  document.body.classList.toggle('lobby-offen', !!buehne); weiter();
  bereit?.then(() => { if (!buehne) return; buehne.neu(); const alt = [...thumbs.keys()]; thumbs.clear(); leereOffen(); for (const k of alt) if (!offen.includes(k)) offen.push(k); if (auswahl()) hudSpind(); });

  /** Werkstatt: ein Stück an der Figur zeigen (ohne Angabe: zurück zur eigenen Auswahl). */
  lobby.probe = (kat, id) => {
    tab('spind'); lobby.kat = kat || 'skin'; lobby.preview = lobby.emoteId = lobby.kiste = null;
    if (kat === 'emote') { lobby.emoteId = id; emoteT0 = (performance.now() - t0) / 1000; } else if (kat) lobby.preview = id;
    thumbs.clear(); leereOffen(); spin = 0.35; rebuild(); hudSpind();
  };
  /** Werkstatt-Stücke sind dazugekommen oder weg: Auswahl und Bilder neu. */
  lobby.neueWare = () => { thumbs.clear(); leereOffen(); lobby.emoteId = null; partyKey = ''; lobby.refreshProfil(); buildParty(); };
  /** Profil wurde gewechselt (anderer Name) oder vom Host übernommen: Auswahl, Stufe und Spind neu zeigen */
  lobby.refreshProfil = () => {
    lobby.skinId = F.getAuswahl('skin'); lobby.gliderId = F.getAuswahl('gleiter'); lobby.poseId = F.getAuswahl('pose'); lobby.messerId = F.getAuswahl('messer'); lobby.ausweis = F.getAusweis(); lobby.preview = null; vorwahl();
    hudLevel(); setMyTag(); rebuild(); hudSpind(); if (intro.dataset.tab === 'fortschritt') hudFortschritt(); if (intro.dataset.tab === 'pass') pass.zeigen(); if (intro.dataset.tab === 'statistik') statistik.zeigen();
  };
  lobby.skin = () => lobby.skinId;
  lobby.glider = () => lobby.gliderId;
  lobby.siegpose = () => lobby.poseId;
  lobby.messer = () => lobby.messerId;
  /** Nach dem Beitreten: Formular weg, Mitspieler-Karte an */
  lobby.setConnected = (name) => { lobby.connected = true; if (name) lobby.myName = name; $('pname').value = lobby.myName; $('pname').readOnly = true; intro.classList.add('connected'); setMyTag(); buildParty(); };
  lobby.show = (tabName = 'spielen') => {
    if (!lobby.active) return;
    lobby.visible = true; intro.style.display = ''; document.body.classList.add('lobby-offen'); hudLevel(); setMyTag(); tab(tabName); last = performance.now(); weiter();
  };
  lobby.hide = () => { lobby.visible = false; closeEmotes(); intro.style.display = 'none'; document.body.classList.remove('lobby-offen'); buehne?.frei(); };
  lobby.close = lobby.hide;
  return lobby;
}
