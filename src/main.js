// Weltenwanderer – Battle Royale (three.js, realistische Grafik, nur Ich-Perspektive, LAN-Multiplayer)
import * as THREE from 'three';
import { createHimmel } from './render/himmel.js';
import { createGrafik } from './render/grafik.js';
import { createTakt } from './render/grafikWerte.js';
import { updateNachricht, updateGetrennt, wiederBeitreten, merkeWieder } from './ui/updateHinweis.js';
import { ladeTexturen } from './render/texturen.js';
import { TEXTUREN } from './render/texturDateien.js';
import { toon, palette, mesh } from './world/materials.js';
import { makeRng } from './world/noise.js';
import { heightAt, roadDist, WORLD_SIZE, WATER_LEVEL, MAPS, ZUFALL, kartenFuer, cleanMap, mapName, extraMap } from './world/terrain.js';
import { buildWorld, detailweite } from './world/world.js';
import { Collision } from './game/collision.js';
import { grundrisse, kartenBild as luftbildBauen } from './game/kartenbild.js';
import { createMinimap, GAS_FARBE } from './game/minimap.js';
import { WEAPONS, RARITIES, AMMO, weaponModel, waffenDef } from './game/weapons.js';
import { AUFSAETZE, PLATZ_NAMEN, waffeMit } from './game/aufsaetze.js';
import { RUESTUNG, TEILE, abgefangen, beschaedigt } from './game/ruestung.js';
import { createInventar } from './game/inventar.js';
import { createInventarFenster } from './ui/inventar.js';
import { aufsatzModell } from './weapons/aufsatzModelle.js';
import { ruestungsModell } from './weapons/ruestungsModelle.js';
import { messerById } from './weapons/messer.js';
import { setzeWelt } from './weapons/haut.js';
import { waffeStufe } from './game/waffeFern.js';
import { posePlayer } from './characters/player.js';
import { Leben } from './characters/animation.js';
import { buildSkinnedPlayer, skinById } from './characters/skins/index.js';
import { createSiegerehrung } from './ui/siegerehrung.js';
import { karteHtml, kopfHtml, titelHtml } from './ui/ausweis.js';
import { createLobby } from './ui/lobby.js';
import { ladeWerkstatt } from './game/werkstatt.js';
import { createWerkstattFenster } from './ui/werkstatt.js';
import { createFreunde, helloZusatz, eingeladen } from './ui/freunde.js';
import { createOnline } from './ui/online.js';
import { KATEGORIEN, EMOTES, gleiterById, emoteById } from './game/kosmetik.js';
import * as Fortschritt from './game/fortschritt.js';
import { createAufgabenEreignisse } from './game/aufgabenEreignisse.js';
import { aufgabenListe, aufgabeGeschafft } from './ui/aufgaben.js';
import { createClan } from './ui/clan.js';
import { buildAirship, buildGlider } from './vehicles/airship.js';
import { createKabine } from './game/kabine.js';
import { zeigeGleiter } from './vehicles/schirm.js';
import * as C from './items/containers.js';
import { beuteAnmelden, beuteZeigen } from './game/beuteSicht.js';
import { kistenModelle } from './game/kistenModelle.js';
import { kistenUmfeld } from './world/kistenRaster.js';
import { createLocalConnection, createWsConnection, LOBBY, TEAM_COLORS, MEDS, MAX_BOTS } from './net/gamelogic.js';
import { hasStarter, setupSpielnetz } from './net/spielnetz.js';
import { Blood } from './game/blood.js';
import { BASE_FOV, AimView, canAim } from './game/aim.js';
import { steige, setzeAuf } from './game/stufen.js';
import { HALTUNG as STANCE, Haltung, Anlauf, tempoBei, rutschTempo, KRIECHEN, MESSER_TEMPO } from './game/bewegung.js';
import { Sichtfeld } from './game/sichtfeld.js';
import { Blickruhe, Abstand } from './game/blickruhe.js';
import { blickFaktor, Aussetzer, fangeMaus, mausfang } from './game/maus.js';
import { createEgoWaffe } from './game/egoWaffe.js';
import { HaltungsBild, hoeheZumAuge } from './game/haltungsbild.js';
import { createEffekte } from './game/effekte.js';
import { egoKoerper, jackenFarbe } from './characters/skins/apply.js';
import { createGrafikSettings } from './ui/grafikSettings.js';
import { Sound } from './game/sound.js';
import { KLAENGE } from './game/klangDateien.js';
import { TUERKLAENGE } from './game/tuerklangDateien.js';
import { Tuerklang } from './game/tuerklang.js';
import { FLUGKLAENGE, TRUHENKLAENGE } from './game/flugTruhenDateien.js';
import { Truhenklang } from './game/truhenklang.js';
import { schussweg } from './game/durchschuss.js';
import { BOMBENKLAENGE } from './game/bombenklangDateien.js';
import { Musik } from './game/musik.js';
import { STUECKE, STIMMEN } from './game/musikDateien.js';
import { Bombenklang } from './game/bombenklang.js';
import { reloadDuration } from './game/reloadAnim.js';
import { createCompass } from './game/compass.js';
import { createSoundViz } from './game/soundViz.js';
import { createAudioSettings } from './ui/audioSettings.js';
import { createMenue } from './ui/menue.js';
import { createFps } from './ui/fps.js';
import { createStartWarten } from './ui/startWarten.js';
import { createLeistung } from './ui/leistung.js';
import { messung } from './game/messung.js';
import { createTrefferanzeige } from './ui/trefferanzeige.js';
import { falle } from './game/sturz.js';
import { createSchadenklang } from './game/schadenklang.js';
import { createBotsMenue } from './ui/botsMenue.js';
import * as Tasten from './game/tasten.js';
import { kbd, kbdLaufen } from './game/tasten.js';
import { createSteuerung, steuerung } from './ui/steuerung.js';
import { anzeige, createAnzeige } from './ui/anzeige.js';
import { toast, verbindungWeg } from './ui/meldungen.js';
import { createHinweise } from './ui/hinweise.js';
import { createKartenwahl } from './ui/kartenwahl.js';
import { artenListe as artenAuswahl } from './ui/spielarten.js';
import { titelkarte, titelFaellig } from './ui/titelkarte.js';
import { createWeltensprung } from './ui/weltensprung.js';
import { zeigeBelohnung } from './ui/belohnung.js';
import { createTastatur } from './ui/tastatur.js';
import { kartenBild } from './ui/kartenBilder.js';
import * as Konto from './game/konto.js';
import { darfMesser } from './net/skinIds.js';
import { profilKey } from './net/profile.js';
import { createKontoUI } from './ui/konto.js';
import { createChat } from './ui/chat.js';
import { GEAR, gearModel, gearRarity, gearItem } from './game/gear.js';
import { GearClient } from './game/gearClient.js';
import { createWiederholung } from './game/wiederholung.js';
import { zuschauZiele, zuschauErlaubt, naechstesZiel } from './game/zuschauen.js';
import { createKillcam } from './game/killcam.js';
import { createModusClient } from './game/modusClient.js';
import { groesseVon } from './game/zombieClient.js';
import { ladeLauf } from './game/surfGeist.js';
import { ausruestung, MODI, modusById, kleineKarte, mitBots, KLASSEN } from './net/modi.js';
import { InteraktivClient, poseSeil } from './game/interaktivClient.js';
import { Stadtleben } from './game/stadtleben.js';
import { GeraeteClient } from './game/geraeteClient.js';
import { Zerstoerung } from './game/zerstoerung.js';
import { NahverkehrClient } from './game/nahverkehrClient.js';
import { RolltreppenClient } from './game/rolltreppen.js';
import { FahrzeugClient } from './game/fahrzeugClient.js';
import { createNahkampf, MESSERPLATZ } from './game/nahkampf.js';
import { TODESART } from './net/fahrbetrieb.js';
import { BORDWAFFEN } from './game/fahrzeugDaten.js';
import { baueStand, createSchiessstand } from './game/schiessstand.js';
import { createTeamMap } from './game/map.js';
import { createGeschehen } from './game/geschehenClient.js'; // Aufträge, Händler, Rückkehr, Loot Drops
import { kleinesModell } from './game/geschehenWelt.js';
import { PINGS, RAD as PING_RAD } from './net/markierungen.js';
import { createRad, createHalten } from './ui/rad.js';
import { empfohlen, heilEintraege } from './game/heilwahl.js';
import { createAutoAufheben } from './game/autoAufheben.js';
import { createZuschauer } from './ui/zuschauer.js';
import { Rundenwerte, rekorde } from './game/rundenwerte.js';
import { auswertungHtml, lohntSich } from './ui/auswertung.js';
import { createAbstimmung } from './ui/abstimmung.js';
import { createAusruestungen } from './ui/ausruestungen.js';
import { createMitspieler } from './ui/mitspieler.js';
import { findDownedMate, updateReviveHud } from './game/revive.js';
import { DOWN_TIME, REVIVE_TIME as REVIVE_MS } from './net/revive.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot'); // Screenshot-/Testmodus
const $ = (id) => document.getElementById(id);
const ctx0 = (seed = 1, extra = {}) => ({ THREE, toon, palette, mesh, rng: makeRng(seed), ...extra });

// ---------- Renderer / Szene ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!SHOT });
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const aimView = new AimView();
const camera = new THREE.PerspectiveCamera(BASE_FOV, innerWidth / innerHeight, 0.05, 6000);
scene.add(camera);
const himmel = createHimmel(); scene.add(himmel);
const grafik = createGrafik(renderer, scene, camera, himmel);
if (params.get('grafik')) grafik.setStufe(params.get('grafik'), false);
let texturWahl = grafik.qualitaet; const texturenBereit = ladeTexturen(TEXTUREN, texturWahl.textur, texturWahl.filter).then(() => grafik.neueWelt(world.terrain));

// ---------- Welt ----------
// Karte: ?karte=<id> für Testbilder, sonst die zuletzt gewählte. Der Server legt sie beim Beitreten fest.
let chosenMap = (id => id === ZUFALL.id ? id : cleanMap(id))(params.get('karte') || (() => { try { return localStorage.getItem('ww-map'); } catch (e) { return null; } })());
let chosenArt = modusById((() => { try { return localStorage.getItem('ww-spielart'); } catch (e) { return null; } })()).id;
// Kleine Karte für die Runden-Modi, getrennt gemerkt
let chosenArena = (() => { const l = MAPS.filter(m => m.arena), id = params.get('karte') || (() => { try { return localStorage.getItem('ww-arena-map'); } catch (e) { return null; } })(); return ([...l, ZUFALL].find(m => m.id === id) || l[0]).id; })();
const kartenWahl = (art) => art.karte ? kartenFuer(art) : [...kartenFuer(art), ZUFALL];
const gemerkteKarte = (art) => { const l = kartenWahl(art); return (l.find(m => m.id === (kleineKarte(art) ? chosenArena : chosenMap)) || l[0]).id; };
// Bei „Zufällige Karte“ steht bis zum Auslosen die erste Karte der Spielart da.
const startKarte = (art) => { const id = gemerkteKarte(art); return id === ZUFALL.id ? kartenFuer(art)[0].id : id; };
// Ist eine Runden-Spielart gemerkt, gleich ihre Karte bauen, sonst lädt das Spiel beim Beitreten ein zweites Mal
// Testbilder (?shot) zeigen genau die gewünschte Karte, auch eine kleine
let world = buildWorld(scene, { lowDetail: !!SHOT, map: SHOT && params.get('karte') ? chosenMap : !SHOT && !params.get('karte') && modusById(chosenArt).arena ? startKarte(modusById(chosenArt)) : startKarte(modusById('royale')) });
setzeWelt(world.map); // Waffen-Skins „Zwischen den Welten“
let maske = grundrisse(world.colliders, world.grundrisse), karte = null; // Luftbild für Minikarte und Inselkarte (kartenbild.js), entsteht beim ersten Zeichnen
const luftbild = () => karte ||= luftbildBauen(world.terrain, maske);
const standBau = baueStand(ctx0(5), scene); world.colliders.push(...standBau.userData.fest); // Schießstand, steht über jeder Karte
const col = new Collision(world.colliders, world.terrain, world.instanzen, world.plan?.netz);
world.colliders.length = 0;
{ const o = new THREE.Vector3(), hoch = new THREE.Vector3(0, 1, 0), runter = new THREE.Vector3(0, -1, 0); // Umgebungslicht nie im Haus aufnehmen (render/grafik.js)
  grafik.dachUeber = (p) => { if (!col.raycast(p, hoch, 120)) return null; const h = col.raycast(o.set(p.x, p.y + 400, p.z), runter, 400); return h ? h.point.y : p.y + 7; }; }
grafik.onStufe(q => { world.gras?.userData.dichte(q.gras, q.grasweite); detailweite.wert = q.detail; });
// Andere Texturgröße oder Filterung gilt sofort. Nicht, wenn nur die Automatik heruntergeht: Das Umladen ruckelt.
grafik.onStufe(q => { if (grafik.wahl === 'auto' && grafik.stufe !== 'hoch' || q.textur === texturWahl.textur && q.filter === texturWahl.filter) return; texturWahl = q; texturenBereit.then(() => ladeTexturen(TEXTUREN, q.textur, q.filter)).catch(e => console.warn('Texturen', e)); });
let vorgewaermt = null; // Shader der neuen Karte, läuft im Hintergrund (geladenMelden)
/** Kartenwechsel: Welt, Kollision, Kisten, Bodenbeute, Minikarte und Inselkarte neu aufbauen. */
function switchWorld(id) {
  id = cleanMap(id); if (id === world.map) return false;
  world.dispose(); world = buildWorld(scene, { lowDetail: !!SHOT, map: id }); setzeWelt(id);
  maske = grundrisse(world.colliders, world.grundrisse); karte = null; world.colliders.push(...standBau.userData.fest); col.reset(world.colliders, world.terrain, world.instanzen, world.plan?.netz); world.colliders.length = 0;
  kistenLeeren(); containers.length = 0; placeContainers();
  for (const iid of [...items.keys()]) removeItem(iid);
  for (const [rid, r] of remotes) if (r.dummy) removeRemote(rid);
  teamMap.refresh(); blood.clear(); interaktiv.neueWelt(); stadtleben.neueWelt(); nahverkehr.neueWelt(); rolltreppen.neueWelt(); geraete.neueWelt(); zerstoerung.neueWelt(); grafik.neueWelt(world.terrain); world.gras?.userData.dichte(grafik.qualitaet.gras, grafik.qualitaet.grasweite);
  vorgewaermt = lobby.visible || zusammen() ? grafik.vorwaermen().catch(e => console.warn('Vorwärmen', e)) : null; // neue Shader übersetzen, solange noch die Lobby zu sehen ist oder andere auch noch laden
  return true;
}
const _bo = new THREE.Vector3(), _bd = new THREE.Vector3(0, -1, 0);
const blood = new Blood(scene, (x, y, z) => { const h = col.raycast(_bo.set(x, Math.max(y, heightAt(x, z) + 0.5), z), _bd, 6); return Math.max(h ? h.point.y : heightAt(x, z), WATER_LEVEL); });

// ---------- Untergrund ----------
const SURFACES = {
  road: { name: 'Weg', mult: 1.1, fric: 1 }, grass: { name: 'Wiese', mult: 1.0, fric: 1 }, sand: { name: 'Sand', mult: 0.82, fric: 1.3 },
  rock: { name: 'Fels', mult: 0.94, fric: 1 }, snow: { name: 'Schnee', mult: 0.7, fric: 0.7 }, shallow: { name: 'Seichtes Wasser', mult: 0.55, fric: 1.6 },
  water: { name: 'Wasser', mult: 0.45, fric: 1 }, floor: { name: 'Holzboden', mult: 1.05, fric: 1 }, asphalt: { name: 'Straße', mult: 1.05, fric: 1 },
};
function terrainGrad(x, z) { const e = 0.8; return [(heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e)]; }
function surfaceAt(x, y, z, onFloor) {
  const h = heightAt(x, z);
  if (onFloor && y > h + 0.2) return SURFACES.floor;
  const S = extraMap(); if (S?.stadt && h > 2.85 && !S.wiese(x, z)) return SURFACES.asphalt;
  if (h < -1.2) return SURFACES.water;
  if (h < 0.2) return SURFACES.shallow;
  if (roadDist(x, z) < 3) return SURFACES.road;
  if (h > 125) return SURFACES.snow;
  if (h < 2.2) return SURFACES.sand;
  const [gx, gz] = terrainGrad(x, z); if (Math.hypot(gx, gz) > 0.55) return SURFACES.rock;
  return SURFACES.grass;
}

// ---------- Spielzustand ----------
const R = 0.35;
const me = {
  id: 0, name: 'Spieler', color: 0x3f6fa8, haut: {}, team: 0, pos: new THREE.Vector3(LOBBY.x, 0, LOBBY.z), vel: new THREE.Vector3(), yaw: Math.PI, pitch: 0,
  stance: 'stand', sliding: false, slideT: 0, grounded: false, onFloor: false, swimming: false, eye: 1.65, slopeF: 1,
  hp: 100, shield: 0, alive: true, inMatch: false, kills: 0, inv: [null, null], slot: 0, ammo: {}, reloadT: 0, fireCd: 0, burst: 0, ads: false, fly: false,
  surface: SURFACES.grass, moving: false, sprint: false, air: null, mantle: null, lastGround: 0, jumpBuf: -1, jumped: false, spectate: null,
  meds: {}, bleed: { light: false, heavy: false }, using: null, deathT: -1, trailT: 0, down: null, helping: null,
  ruest: {}, tasche: [],
};
me.pos.y = heightAt(me.pos.x, me.pos.z);
const haltung = new Haltung(), anlauf = new Anlauf(), sichtfeld = new Sichtfeld(), blickruhe = new Blickruhe(), abstand = new Abstand(); // Ducken, Sprint-Anlauf, Bildwinkel nach Tempo, ruhiger Blick an Kanten
const game = { phase: 'lobby', map: world.map, teamSize: 2, host: 0, bus: null, zone: null, timeOffset: 0, lobby: [], endInfo: null };
const serverNow = () => Date.now() + game.timeOffset;
let myModel = null, myGlider = null;

// ---------- Eingabe ----------
const keys = {}; let firing = false, fireHeld = false, adsHeld = false, dragging = false, started = false;
const isLocked = () => document.pointerLockElement === renderer.domElement;
let dragMode = false;
function useDrag() { dragMode=true; $('paused').style.display='none'; }
// Nach Esc sperrt der Browser die Maus gut eine Sekunde lang nicht wieder: dann einmal später versuchen statt auf Ziehen umzustellen.
let lockFrei = 0, lockUhr = 0, lockSanft = false;
function lockFehler() {
  if (lockSanft) return;
  const rest = lockFrei + 1500 - performance.now(); clearTimeout(lockUhr);
  if (rest > 0) lockUhr = setTimeout(() => { if (!isLocked() && !menue.isOpen() && !lobby.visible) lock(); }, rest); else useDrag();
}
document.addEventListener('pointerlockerror', () => { if (!mausfang.versuch) lockFehler(); });
/** sanft = nur versuchen (z. B. nach Esc, das der Browser nicht als Klick wertet) */
function lock(sanft = false) {
  lockSanft = sanft; $('paused').style.display = 'none';
  try { fangeMaus(renderer.domElement, steuerung.direkt)?.catch(lockFehler); }
  catch { lockFehler(); }
}
// Tasten, Maustasten und Mausrad gehen durch tasten.js: e.code ist hier immer die Standardtaste der Aktion, e.roh die wirklich gedrückte
Tasten.setzeFahrzeug(() => !!me.sitz && me.alive);
addEventListener('keydown', ev => tasteRunter(Tasten.runter(ev)));
function tasteRunter(e) {
  if ($('vpn').open) return;
  if (e.code === 'F1') { e.preventDefault(); if (!e.repeat) steuerungSettings.toggle(); return; }
  if (started && e.code === 'F2') { e.preventDefault(); if (!e.repeat) soundViz.toggle(); return; }
  if (e.code === 'F3') { e.preventDefault(); if (!e.repeat) audioSettings.toggle(); return; }
  if (e.code === 'F4') { e.preventDefault(); if (!e.repeat) grafikSettings.toggle(); return; }
  if (e.code === 'F7') { e.preventDefault(); if (!e.repeat) anzeigeSettings.toggle(); return; }
  if (e.code === 'F6') { e.preventDefault(); if (!e.repeat) leistung.toggle(); return; }
  if (e.target.closest?.(e.code === 'KeyT' ? 'input,select' : 'input,select,button')) return; // T öffnet den Chat auch, wenn zuletzt ein Knopf der Lobby geklickt wurde
  if (started && (e.roh === 'Tab' || (!lobby.visible && (/^(Space|Alt|Arrow|Quote|Slash|Backspace)/.test(e.roh) || (e.ctrlKey && isLocked()))))) e.preventDefault(); // sonst öffnet der Browser Menüs oder lädt neu
  if (!e.code) return;
  const was = keys[e.code]; keys[e.code] = true;
  if (!started || !me.id || was || e.repeat || document.activeElement === $('pname')) return;
  if (lobby.visible) { // Lobby-Bildschirm über dem Spiel
    if (e.code === 'KeyO') partyAction('welt');
    if (e.code === 'KeyT' && $('intro').dataset.tab === 'spielen') { e.preventDefault(); keys.KeyT = false; chat.oeffnen(); }
    if (e.code === 'Enter') { if (!me.alive && game.phase !== 'lobby') zurLobby(); else partyAction('start'); }
    return;
  }
  hinweise.taste(e.code);
  if (wiederholung.taste(e.code)) { e.preventDefault(); return; } // Play of the Game: Leertaste oder Enter überspringt
  if (ehrung.laeuft && e.code !== 'Escape') { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); ehrung.weiter(); } return; }
  if (game.phase === 'end' && abstimmung.taste(e.roh)) return;
  if (e.code === 'Mouse0' || e.code === 'Mouse2') { mausRunter(e.code); return; } // auch wenn Schießen oder Zielen auf einer Taste liegt
  if (geschehen.taste(e.code)) { e.preventDefault(); return; } // Fenster des Händlers
  if (modus.kauf?.taste(e.code)) { e.preventDefault(); return; } // Shop, Legen, Entschärfen, Ablegen
  if (modus.surf?.taste(e.code)) return; // Messer ansehen, zurück zum Kontrollpunkt
  if (e.code === 'KeyO' && (game.phase === 'lobby' || !me.alive)) { if (isLocked()) document.exitPointerLock(); stopEmote(); closeWheel(); lobby.show(); hudParty(); return; }
  if (wheel.classList.contains('open')) {
    const n = /^Digit([1-8])$/.exec(e.roh), em = n && emoteSeite().liste[+n[1] - 1];
    if (em) startEmote(em.id);
    else if (['Tab', 'ArrowRight', 'ArrowLeft'].includes(e.roh)) { e.preventDefault(); emoteBlatt += e.roh === 'ArrowLeft' ? -1 : 1; openWheel(); }
    else if (e.code === 'KeyN' || e.code === 'Escape') closeWheel();
    return;
  }
  if (me.sitz && me.alive && !teamMap.isOpen() && fahrzeuge.taste(e.code)) { e.preventDefault(); return; }
  if (e.code === 'KeyN') { if (me.emote) stopEmote(); else if (canEmote()) openWheel(); return; }
  if (teamMap.isOpen() && (e.code === 'Escape' || e.code === 'KeyM')) { teamMap.close(); return; }
  if (rad.offen) { // Zahlen, Mausrad und Esc gehören dem Rad, laufen geht weiter
    const n = /^Digit([1-9])$/.exec(e.roh); if (n) { halten.abbrechen(); rad.fertig(+n[1] - 1); return; }
    if (e.code === 'Escape') { radZu(); return; } if (e.code === 'WheelDown') { rad.dreh(e.roh === 'WheelUp' ? -1 : 1); return; }
  }
  if (e.code === 'Escape' && inventarFenster.offen) { inventarFenster.schliesse(); return; }
  if (e.code === 'Escape') { menue.open('runde'); return; }
  if (e.code === 'KeyM' && !(game.phase === 'lobby' && me.id === game.host)) { teamMap.open(); return; }
  if (e.code === 'Space') {
    e.preventDefault();
    if (me.air === 'bus') { jumpFromAirship(); return; }
    if (me.air === 'fall') { deployGlider(); return; }
    if (!me.air && me.alive && !me.down) me.jumpBuf = clockT;
  }
  if (modus.aktiv && !me.alive && /^Digit[1-5]$/.test(e.roh)) { modus.waehle(+e.roh[5] - 1); return; } // Ausrüstung für den nächsten Einstieg
  if (e.code === 'Enter' && game.phase !== 'lobby' && (!me.alive || game.phase === 'end')) { zurLobby(); return; }
  if (game.phase === 'lobby') {
    if (e.code === 'KeyB' && me.id === game.host) sendBots(nextBotStep(e.shiftKey ? -1 : 1));
    if (e.code === 'KeyK' && me.id === game.host) sendMap(e.shiftKey ? -1 : 1);
    if (e.code === 'KeyJ' && me.id === game.host) sendArt(stepArt(e.shiftKey ? -1 : 1));
    if (e.code === 'KeyP') { standWechsel(); return; }
    if (e.code === 'KeyU' && mitTeams()) net.send({ t: 'team', team: nextTeam() });
    if (e.code === 'KeyM' && me.id === game.host && !modusById(game.spielart).arena) net.send({ t: 'settings', teamSize: game.teamSize % 4 + 1 });
    if (e.code === 'Enter' && me.id === game.host) { lock(); rundeStarten(); }
  }
  if (e.code === 'KeyT' && !teamMap.isOpen()) { e.preventDefault(); keys.KeyT = false; chat.oeffnen(); return; }
  if (e.code === 'KeyQ' && me.alive && game.phase !== 'lobby' && !teamMap.isOpen()) { markieren(); return; }
  if (!me.alive) { if (e.code === 'Space' || e.code === 'KeyD' || e.code === 'KeyA') cycleSpectate(e.code === 'KeyA' ? -1 : 1); return; }
  if (me.air) return;
  if (me.down) return; // am Boden: nur kriechen
  switch (e.code) {
    case 'KeyC': if (me.air) break; if (me.sprint && me.grounded && me.stance === 'stand' && !me.sliding) startSlide(); else setStance(me.stance === 'crouch' ? 'stand' : 'crouch'); break;
    case 'KeyZ': case 'KeyY': if (!me.air) setStance(me.stance === 'prone' ? 'stand' : 'prone'); break;
    case 'KeyR': { const w = currentWeapon(); if (!w || w.ammo >= w.def.mag) waffeAnsehen(); else startReload(); break; }
    case 'KeyI': waffeAnsehen(); break;
    case 'KeyE': if (!startHelp() && (focus || me.seil || !fahrzeuge.einsteigen())) interact(); break;
    case 'KeyG': dropCurrent(); break;
    case 'KeyX': if (!modus.gesperrt()) gear.useSpecial(); break;
    case 'KeyH': halten.runter({ code: 'KeyH', tippen: useSmartMed, oeffnen: heilrad, los: () => rad.fertig() }); break;
    case 'Digit4': startMed('bandage'); break;
    case 'Digit5': startMed('tourniquet'); break;
    case 'Digit6': startMed('medkit'); break;
    case 'Digit7': startMed('supply'); break;
    case 'Digit8': startMed('flick'); break;
    case 'Tab': if (inventarErlaubt()) inventarFenster.schalte(); break;
    case 'KeyL': if (game.phase === 'lobby' || (net.local && !game.botCount)) spawnPracticeLoot(); break;
    case 'Digit1': switchSlot(0); break;
    case 'Digit2': switchSlot(1); break;
    case 'Digit3': switchSlot(MESSERPLATZ); break;
    case 'WheelDown': if (me.alive) { const n = e.roh === 'WheelUp' ? 2 : 1; let i = me.slot; do i = (i + n) % 3; while (i !== MESSERPLATZ && !me.inv[i]); switchSlot(i); } break; // reihum durch die belegten Plätze und das Messer
    case 'KeyF': if (net && net.local && game.phase === 'lobby') { me.fly = !me.fly; me.vel.set(0, 0, 0); toast(me.fly ? 'Erkundungsflug an' : 'Erkundungsflug aus'); } break;
  }
}
function tasteHoch(code) {
  if (!code) return; keys[code] = false; halten.hoch(code);
  if (code === 'KeyE') { stopHelp(); modus.kauf?.loslassen(); geschehen.loslassen(); }
  if (code === 'Mouse0') fireHeld = false; if (code === 'Mouse2') adsHeld = false;
}
addEventListener('keyup', e => tasteHoch(Tasten.hoch(e.code)));
addEventListener('blur', () => { radZu(); Tasten.alleLos(); for (const k in keys) keys[k] = false; fireHeld = adsHeld = false; stopHelp(); modus.kauf?.loslassen(); geschehen.loslassen(); });
addEventListener('wheel', e => { if (!started || !e.deltaY || menue.isOpen() || lobby.visible || inventarFenster.offen) return; const t = e.deltaY < 0 ? 'WheelUp' : 'WheelDown'; tasteRunter(Tasten.runter(e, t)); tasteHoch(Tasten.hoch(t)); }, { passive: false });
addEventListener('contextmenu', e => e.preventDefault());
/** Schießen (Mouse0) und Zielen (Mouse2), egal auf welcher Taste sie liegen */
function mausRunter(code) {
  if (teamMap.isOpen()) return;
  if (rad.offen) { if (code === 'Mouse0') { halten.abbrechen(); rad.fertig(); } else radZu(); return; }
  if (!me.alive) { if (code === 'Mouse0' && !wiederholung.aktiv) cycleSpectate(1); return; }
  if (code === 'Mouse0') { fireHeld = true; firing = true; } else adsHeld = true;
}
addEventListener('mousedown', e => {
  const imBild = e.target === renderer.domElement;
  if (e.button > 2) e.preventDefault(); // Seitentasten blättern sonst im Browser
  if (!started || menue.isOpen() || lobby.visible || (!imBild && e.button < 3)) return;
  const t = Tasten.runter(e, 'Mouse' + e.button);
  if (imBild) {
    if (teamMap.isOpen()) return;
    if (inventarFenster.offen) { inventarFenster.schliesse(); return; } // Klick in die freie Mitte
    if (e.button === 1) e.preventDefault();
    sound.init();
    dragging = true;
    if (!isLocked() && !dragMode) {
      lock();
      if (t.code !== 'Mouse2') return;
    }
  }
  tasteRunter(t);
});
addEventListener('mouseup', e => { dragging = false; if (e.button > 2) e.preventDefault(); tasteHoch(Tasten.hoch('Mouse' + e.button)); });
const aussetzer = new Aussetzer(); document.addEventListener('pointerlockchange', e => { if (isLocked()) aussetzer.neu(e.timeStamp); });
addEventListener('mousemove', e => {
  if (rad.offen) { rad.maus(e.movementX, e.movementY); return; }
  if (!started || $('vpn').open || (!isLocked() && !dragging)) return;
  if (!aussetzer.gilt(e.movementX, e.movementY, e.timeStamp, innerWidth)) return;
  const sens = blickFaktor(steuerung, aimView.factor, aimView.blend, !!currentWeapon()?.def?.scope);
  me.yaw -= aussetzer.dx * sens; me.pitch = Math.max(-1.5, Math.min(1.45, me.pitch - aussetzer.dy * sens * steuerung.hoch * (steuerung.umkehren ? -1 : 1)));
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

function nextTeam() {
  const max = modusById(game.spielart).arena ? 2 : Math.max(2, Math.ceil(game.lobby.length / Math.max(1, game.teamSize)) + 1);
  return (me.team % max) + 1;
}
function setStance(s) {
  if (me.swimming || me.fly || me.air || me.mantle) return;
  if ((s !== 'prone' && me.stance === 'prone') || (s === 'stand' && me.stance === 'crouch')) {
    const r = col.capsule(me.pos, STANCE[s].h, R * 0.9); if (r.dy < -0.05) { toast('Kein Platz zum Aufstehen'); return; }
  }
  me.sliding = false; me.stance = s;
}
function startSlide() {
  const sp = Math.hypot(me.vel.x, me.vel.z);
  if (sp < 3 || anlauf.anteil < 0.2) { setStance('crouch'); return; } // ohne Anlauf wird nur geduckt
  const k = rutschTempo(sp, anlauf.anteil) / sp; me.vel.x *= k; me.vel.z *= k;
  me.sliding = true; me.slideT = 0; sound.slide();
}

// ---------- Inventar ----------
// Eigenes Inventar mit Aufsätzen und Rüstung (src/game/inventar.js)
const inventar = createInventar({ me, send: m => net.send(m), capMult: () => gear.capMult(), toast: (...a) => toast(...a), klang: () => sound.pickup(), neu: () => { refreshHeldModels(); hudInventory(); }, wurf: vorDieFuesse, fest: () => !!modus.aktiv,
  aufbau: w => meinAufbau(w), gearRaus: slot => gear.raus(slot) });
/** Aufsätze aus der Werkbank. Im Waffenspiel und Surfen haben alle dieselbe Waffe ohne Aufsätze. */
const meinAufbau = (w) => (['gungame', 'surf'].includes(modus.aktiv?.id) ? [] : Fortschritt.getAufbau(w));
/** Ablageort 1,6 m vor den Füßen, vor einer Wand entsprechend näher */
function vorDieFuesse() {
  const f = new THREE.Vector3(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)), h = col.raycast(tmpV.copy(me.pos).setY(me.pos.y + 0.6), f, 1.9), d = h ? Math.max(0, h.distance - 0.3) : 1.6;
  return { x: me.pos.x + f.x * d, z: me.pos.z + f.z * d, y: me.pos.y };
}
const currentWeapon = () => inventar.jetzt();
/** Messer in der Hand: Platz 3 gewählt oder der gewählte Waffenplatz ist leer. Im Fahrzeug bleibt es stecken. */
function haltMesser() { return !me.inv[me.slot] && !me.sitz; }
/** Kennung dessen, was man in der Hand hält: Waffe, 'messer:<skin>' oder null. */
const inHand = () => me.inv[me.slot]?.w ?? (haltMesser() ? 'messer:' + messerSkin() : null);
const messerSkin = () => { const id = params.get('messer'); return id && darfMesser(id, profilKey(Konto.kontoName())) ? id : Fortschritt.getAuswahl('messer'); };
function switchSlot(i) { if (me.slot === i) return; me.slot = i; me.reloadT = 0; me.burst = 0; refreshHeldModels(); hudInventory(); }
/** Waffe oder Messer in Ruhe ansehen (Bewegungen: src/game/ansehen.js) */
function waffeAnsehen() { if (me.reloadT > 0 || me.using || me.helping || me.emote) return; if (haltMesser()) nahkampf.ansehen(); else if (currentWeapon()) egoWaffe.ansehen(); }
function startReload() {
  const w = currentWeapon(); if (!w || me.reloadT > 0 || w.ammo >= w.def.mag) return;
  if (!(me.ammo[w.def.ammo] > 0)) { toast(`Keine ${AMMO[w.def.ammo].name} Munition`, '#e8a03b'); return; }
  me.reloadT = me.reloadDur = reloadDuration(w.def, w.ammo); egoWaffe.nachladen(w.def, w.ammo);
}
function finishReload() {
  const it = me.inv[me.slot]; if (!it) return; const d = inventar.def(it);
  // Schrotflinte mit Röhrenmagazin: Patrone für Patrone, Schießen bricht ab
  const take = Math.min(d.rl === 'shell' ? 1 : d.mag - it.ammo, me.ammo[d.ammo] || 0); it.ammo += take; me.ammo[d.ammo] -= take; hudInventory();
  if (d.rl === 'shell' && it.ammo < d.mag && me.ammo[d.ammo] > 0) { me.reloadT = me.reloadDur = d.reload; egoWaffe.nachladen(d, it.ammo); }
}
// Fenster dazu (src/ui/inventar.js): im Battle Royale und auf dem Übungsplatz. In den anderen Spielarten zeigt Tab wie bisher den Punktestand.
const inventarErlaubt = () => me.alive && !geschehen.offen && !me.down && !me.air && !me.emote && !modus.aktiv && !lobby.visible && !menue.isOpen() && !teamMap.isOpen() && !wiederholung.aktiv && ['match', 'lobby'].includes(game.phase);
const BITTE = { heil: 'Hat jemand Heilmittel für mich?', waffe: 'Ich brauche eine Waffe' };
const inventarFenster = createInventarFenster({ me, inventar, esc, items: () => items.values(), aufheben: id => net.send({ t: 'pickup', id }), liste: () => spielerTabelle(40), heile: kind => startMed(kind), waehle: i => switchSlot(i),
  mitspieler: () => [...remotes.values()].filter(r => r.alive && r.hasPos && !r.down && isMate(r)).map(r => ({ id: r.id, name: r.name, farbe: teamCss(r.team), weit: r.cur.distanceTo(me.pos) })).sort((a, b) => a.weit - b.weit),
  get gear() { return gear; }, bitte: was => { const d = inventar.jetzt()?.def; net.send({ t: 'chat', kanal: 'team', text: was === 'muni' && d ? `Ich brauche Munition: ${AMMO[d.ammo].name}` : BITTE[was] }); toast('Dein Team weiß Bescheid'); },
  maus: frei => { firing = fireHeld = adsHeld = dragging = false; if (frei) { if (isLocked()) document.exitPointerLock(); } else if (!dragMode && !lobby.visible && !menue.isOpen() && !chat.offen) lock(true); } });
function give(item) { if (item.k === 'g') gear.give(item); else inventar.nimm(item); }
function dropCurrent() { if (me.slot < 2) inventar.lege({ k: 'w', platz: me.slot }); } // feste Ausrüstung bleibt, siehe inventar.js
function spawnPracticeLoot() {
  const f = new THREE.Vector3(-Math.sin(me.yaw), 0, -Math.cos(me.yaw));
  net.send({ t: 'spawnLoot', x: me.pos.x + f.x * 3, z: me.pos.z + f.z * 3, y: me.pos.y });
}
function startMed(kind) {
  if (!me.alive || me.down || me.air || me.using || !(me.meds[kind] > 0)) { if (!(me.meds[kind] > 0)) toast(`Kein ${MEDS[kind].name} dabei`, '#e8a03b'); return; }
  if (kind === 'medkit' && me.hp >= 100 && !me.bleed.light) { toast('Du bist nicht verletzt'); return; }
  if (kind === 'flick' && !beschaedigt(me.ruest)) { toast(TEILE.some(n => me.ruest?.[n]) ? 'Deine Rüstung ist heil' : 'Du trägst keine Rüstung'); return; }
  if (kind === 'supply' && me.hp >= 100 && me.shield >= 100) { toast('Leben und Schild sind voll'); return; }
  me.using = { kind, t: 0, dur: MEDS[kind].time * gear.healMult() }; me.reloadT = 0; sound.reload();
}
function useSmartMed() {
  const mittel = empfohlen(me); if (mittel) return startMed(mittel);
  toast(me.bleed.heavy ? 'Du brauchst eine Aderpresse!' : me.bleed.light ? 'Du brauchst einen Verband!' : me.hp < 100 || me.shield < 100 ? 'Kein Versorgungspaket dabei' : 'Nichts zu behandeln');
}
/** Taste H gehalten: Heilmittel aussuchen, eine laufende Behandlung wechseln oder abbrechen */
function heilrad() {
  if (!me.alive || me.down || me.air) return;
  rad.auf({ titel: 'Behandeln', hinweis: 'Loslassen wählt', eintraege: heilEintraege(me, gear.healMult()), waehle: (id) => { me.using = null; if (id !== 'abbrechen') startMed(id); } });
}
function updateMed(dt) {
  const u = me.using; if (!u) return;
  if (!me.alive || me.air || me.swimming) { me.using = null; return; }
  u.t += dt;
  if (u.t >= u.dur) { me.meds[u.kind]--; net.send({ t: 'heal', kind: u.kind }); me.using = null; hudInventory(); sound.pickup(); }
}
function clearInventory() { setTimeout(hudBleed, 0); me.meds = {}; me.bleed = { light: false, heavy: false }; me.using = null; me.inv = [null, null]; me.ammo = {}; me.slot = 0; me.reloadT = 0; inventar.leeren(); gear.reset(); refreshHeldModels(); hudInventory(); }

// Waffe in der Ich-Ansicht: die eigene oder beim Zuschauen die des beobachteten Spielers
let bodyWeapon = null, egoKey = null;
const GEIST = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // unsichtbar, wirft aber Schatten
function refreshHeldModels() {
  egoKey = null; bodyWeapon?.parent?.remove(bodyWeapon); bodyWeapon = null;
  if (me.slot !== MESSERPLATZ) me.waffenplatz = me.slot; const w = inHand(); if (!w || !myModel) return;
  if (haltMesser()) nahkampf.gezogen();
  bodyWeapon = weaponModel(w, me.inv[me.slot]?.auf); /* nur Schatten, darum ohne Waffen-Skin */ bodyWeapon.traverse(o => { if (o.isMesh) { o.material = GEIST; o.castShadow = true; o.userData.fremd = true; } });
  myModel.userData.parts.handR.add(bodyWeapon);
}
/** Waffe mit dem Skin ihres Besitzers, wie egoWaffe.js sie kennt: '<Waffe>@<Satz>'. */
const mitHaut = (id, haut) => (id && haut?.[id] ? id + '@' + haut[id] : id);
function egoWaffeWaehlen(r) {
  const it = me.inv[me.slot], id = r ? r.wid : me.alive ? inHand() : null, auf = r ? r.wx : it?.auf, mit = mitHaut(id, r ? r.haut : me.haut), key = (r ? r.id + ':' + mit + ':' + r.skin : 'ich:' + me.slot + ':' + mit) + ':' + (auf || '');
  if (key === egoKey) return; egoKey = key;
  egoWaffe.setAermel(r ? jackenFarbe(skinById(r.skin), r.color) : jackenFarbe(skinById(me.skin), me.color));
  egoWaffe.setWaffe(mit, id ? waffeMit(id, auf) || waffenDef(id) : null, r ? WEAPONS[id]?.mag : it?.ammo);
}
// Eigener Körper: 'ego' = ohne Kopf und Arme, 'emote' = Arme sichtbar, 'schatten' = nur Schatten, 'aus' = gar nicht
let koerperArt = null, meinLeben = null;
/** Körper so verschieben, dass der Hals hinter und unter dem Auge liegt, egal wie weit sich die Haltung vorbeugt. */
function koerperAnsAuge() {
  myModel.updateMatrixWorld(true); myModel.userData.parts.head.getWorldPosition(mP).sub(me.pos);
  const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), vorn = -mP.x * sn - mP.z * cs, zurueck = vorn + 0.13 + 0.1 * Math.max(0, -me.pitch - 0.6);
  myModel.position.x += sn * zurueck + blickruhe.x; myModel.position.z += cs * zurueck + blickruhe.z; myModel.position.y -= Math.max(0, mP.y - (me.eye - 0.16));
}
function koerper(art) {
  if (!myModel || (koerperArt === art && myModel.userData.koerper)) return;
  koerperArt = art; myModel.userData.koerper = true; geist(false); egoKoerper(myModel, false); myModel.visible = art !== 'aus';
  myModel.userData.parts.head.visible = art !== 'emote';
  if (art === 'ego') egoKoerper(myModel, true); else if (art === 'schatten') geist(true);
}
function geist(an, teil = myModel) {
  teil.traverse(o => {
    if (!o.isMesh || o.userData.fremd) return;
    if (an) { o.userData.echt = o.material; o.material = GEIST; } else if (o.userData.echt) { o.material = o.userData.echt; o.userData.echt = null; }
  });
}
function setMyGlider(farbe, gid) { myGlider = makeGliderFor(farbe, gid); myGlider.visible = false; myGlider.traverse(o => { o.userData.fremd = true; }); myModel.add(myGlider); }

// ---------- Kisten & Munitionskisten (feste, für alle gleiche Plätze) ----------
const containers = []; // { cid, kind, rot, weit, group, lid, x, y, z, opened }; group und lid erst, wenn die Kiste zum ersten Mal in die Nähe kommt
// clone() kopiert userData über JSON: Ein Verweis auf den Deckel würde je Kiste Geometrie und Texturen als Text mitkopieren (Eisenhafen: 30 s und 2 GB). Der Deckel heißt in beiden Modellen „Deckel“.
let kistenVorlagen = null, kistenSicht;
const bewegteDeckel = new Set();
const kistenVorlage = (g) => { g.userData = {}; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const { zeigen: kisteZeigen, entfernen: kisteEntfernen, zeichnen: kistenZeichnen, leeren: kistenLeeren } = kistenModelle(scene, kind => {
  kistenVorlagen ||= { chest: kistenVorlage(C.buildChest(ctx0(1))), crate: kistenVorlage(C.buildAmmoCrate(ctx0(2))) };
  return kistenVorlagen[kind];
}, bewegteDeckel);
/** Plätze wie auf dem Server (world/kisten.js); in die Szene kommen die Kisten erst in der Nähe. */
function placeContainers() {
  bewegteDeckel.clear();
  for (const k of col.kisten) containers.push({ ...k, group: null, lid: null, opened: false });
  kistenSicht = kistenUmfeld(containers, kisteEntfernen);
}
const myOpens = new Set(); // eigene Truhen (Ton spielt schon beim Öffnen)
function setOpened(cid) {
  const c = kistenSicht.nachId.get(cid); if (!c || c.opened) return;
  c.opened = true; c.openT = 0; if (c.lid) bewegteDeckel.add(c);
  const selbst = myOpens.delete(cid); if (selbst) aufgabe({ was: 'kiste' });
  if (!selbst && game.phase !== 'lobby') truhenklang.oeffne(c.kind, new THREE.Vector3(c.x, c.y + 0.5, c.z), 'kiste' + cid);
}

// ---------- Bodenbeute ----------
const items = new Map();
// Fundmarke: Knicklicht neben der Beute, weicher Lichtschein am Boden, ab „episch“ ein kaum sichtbarer Dunstfaden
const knickGeo = new THREE.CapsuleGeometry(0.008, 0.13, 3, 8).rotateZ(Math.PI / 2), scheinGeo = new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), fadenGeo = new THREE.CylinderGeometry(0.05, 0.03, 1, 8, 1, true).translate(0, 0.5, 0), markenMat = new Map();
function fundmarke(g, stufe) {
  const f = RARITIES[stufe].color; let m = markenMat.get(stufe);
  if (!m) { const leucht = (form, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { f: { value: new THREE.Color(f) } },
      vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: `uniform vec3 f; varying vec2 q; void main(){ gl_FragColor=vec4(f*(${form})*${k.toFixed(2)},1.0); }` });
    markenMat.set(stufe, m = { stab: new THREE.MeshBasicMaterial({ color: new THREE.Color(f).multiplyScalar(2.2) }), schein: leucht('pow(max(1.0-length(q-.5)*2.0,0.0),2.2)', 0.3), faden: leucht('pow(1.0-q.y,1.6)*smoothstep(0.0,.08,q.y)', 0.12) }); }
  const stab = new THREE.Mesh(knickGeo, m.stab); stab.position.set(0.3, 0.02, 0.16); stab.rotation.y = 0.7; const schein = new THREE.Mesh(scheinGeo, m.schein); schein.position.y = 0.03; g.add(stab, schein);
  const h = { epic: 1.8, legendary: 2.6 }[stufe]; if (h) { const o = new THREE.Mesh(fadenGeo, m.faden); o.scale.y = h; g.add(o); }
}
const ammoProtos = {};
function ammoModel(a) { if (!ammoProtos[a]) ammoProtos[a] = C[AMMO[a].build](ctx0(3)); return ammoProtos[a].clone(true); }
const medProtos = {};
function medModel(kind) { const m = (medProtos[kind] ??= C.buildMed(ctx0(4), kind)).clone(true); m.scale.setScalar(1.25); return m; }
function itemGroundY(x, z, hint) {
  const g = heightAt(x, z);
  if (hint != null) { const f = col.floorBelow(x, hint + 1.2, z, 600); return Math.max(f != null ? f : g, g, WATER_LEVEL); }
  const f = col.floorBelow(x, g + 2.4, z, 2.6); return Math.max(f != null ? f : g, WATER_LEVEL);
}
function addItem(item) {
  if (items.has(item.id) || item.k === 'p' && item.team !== me.team) return; // Reisepässe sieht nur das eigene Team
  const y = itemGroundY(item.x, item.z, item.y);
  const g = new THREE.Group(); g.position.set(item.x, y, item.z);
  let model, stufe;
  if (item.k === 'w') {
    const def = WEAPONS[item.w]; if (!def) return; stufe = def.rarity;
    model = weaponModel(item.w, item.auf); model.scale.setScalar(1.15); model.position.y = 0.05; model.rotation.set(0, item.id * 2.4, Math.PI / 2 - 0.06, 'YXZ'); fundmarke(g, def.rarity); // liegt auf der Seite
  } else if (item.k === 'g') {
    const def = GEAR[item.g]; if (!def) return; const rk = stufe = gearRarity(item);
    model = gearModel(item.g, rk); model.scale.setScalar(1.2); model.position.y = 0.02; model.rotation.y = item.id * 2.4; fundmarke(g, rk);
  } else if (item.k === 'u') {
    const def = AUFSAETZE[item.u]; if (!def) return; stufe = def.rarity;
    model = aufsatzModell(item.u, ctx0(3)); model.scale.setScalar(1.35); model.position.y = 0.05; model.rotation.y = item.id * 2.4; fundmarke(g, stufe);
  } else if (item.k === 'r') {
    const def = RUESTUNG[item.r]; if (!def) return; stufe = def.rarity;
    model = ruestungsModell(item.r, ctx0(3)); model.position.y = 0.02; model.rotation.y = item.id * 2.4; fundmarke(g, stufe);
  } else if (item.k === 'm') {
    if (!MEDS[item.m]) return; model = medModel(item.m); model.position.y = 0.015; model.rotation.y = item.id * 2.4;
  } else if (item.k === 'c' || item.k === 'p') { // Wegmünzen, Reisepass (geschehen.js)
    model = kleinesModell(ctx0(item.id), item); model.scale.setScalar(1.3); model.position.y = 0.01; model.rotation.y = item.id * 2.4; if (item.k === 'p') fundmarke(g, 'legendary');
  } else {
    if (!AMMO[item.a]) return;
    model = ammoModel(item.a); model.scale.setScalar(1.2); model.position.y = 0.015; model.rotation.y = item.id * 2.4;
  }
  g.add(model); g.userData = { item, model, phase: Math.random() * 6 }; beuteAnmelden(g, item.k, stufe);
  scene.add(g); items.set(item.id, g);
}
function removeItem(id) { autoAufheben.vergiss(id); const g = items.get(id); if (g) { scene.remove(g); items.delete(id); } }
let focus = null; let pendingPickup = 0;
const eingesteckt = new Set(); // Münzen und Reisepässe: schon angefragt
const autoAufheben = createAutoAufheben({ ich: () => me.id, passt: a => me.inv.some(it => it && WEAPONS[it.w]?.ammo === a), platz: a => Math.round(AMMO[a].max * gear.capMult()) - (me.ammo[a] || 0) });
function interact() {
  if (!focus || !me.alive) return;
  if (focus.type === 'welt') { stopEmote(); focus.tu(); return; }
  if (focus.type === 'item') { if (clockT - pendingPickup > 0.4) { pendingPickup = clockT; net.send({ t: 'pickup', id: focus.obj.userData.item.id }); } }
  else if (focus.type === 'container' && !focus.obj.opened) {
    const c = focus.obj; const f = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), c.rot);
    net.send({ t: 'open', cid: c.cid, kind: c.kind, x: c.x + f.x * 0.9, z: c.z + f.z * 0.9, y: c.y }); truhenklang.oeffne(c.kind); myOpens.add(c.cid);
  }
}

// ---------- Andere Spieler ----------
const remotes = new Map();
function makeNameTag(text, color) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), schrift = 'bold 30px -apple-system, sans-serif'; x.font = schrift;
  const b = c.width = Math.max(256, Math.ceil(x.measureText(text).width) + 12); c.height = 64; // lange Namen: Schild wächst mit
  x.font = schrift; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = '#0008'; x.strokeText(text, b / 2, 42);
  x.fillStyle = color; x.fillText(text, b / 2, 42);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); s.scale.set(b / 160, 0.4, 1); s.renderOrder = 10;
  return s;
}
function teamCss(team) { if (modus.aktiv) return modus.farbe(team); return team ? TEAM_COLORS[(team - 1) % TEAM_COLORS.length] : '#ffffff'; }
function refreshTag(r) {
  const key = r.name + '|' + r.team; if (r.tagKey === key) return; r.tagKey = key;
  if (r.tag) { r.root.remove(r.tag); r.tag.material.map?.dispose(); r.tag.material.dispose(); r.tag = null; }
}
/** Das Schild entsteht erst, wenn es zu sehen ist: bei vielen Bots wären es sonst Hunderte Texturen. */
function zeigeTag(r, an) {
  if (!an || !r.tagKey) { if (r.tag) r.tag.visible = false; return; }
  if (r.tag) { r.tag.visible = true; return; }
  r.tag = makeNameTag(r.name, r.dummy ? '#e9dcb0' : teamCss(r.team)); r.tag.position.y = 2.15; r.root.add(r.tag);
}
// ---------- Realistischer Tod: Zusammensacken ----------
const _q = new THREE.Quaternion();
function snapPose(parts) { const o = {}; for (const k in parts) { const p = parts[k]; if (p && p.isObject3D) o[k] = { p: p.position.clone(), q: p.quaternion.clone() }; } return o; }
const poseCache = new WeakMap();
function targetPoses(parts) {
  let c = poseCache.get(parts); if (c) return c;
  posePlayer(parts, 'crouch', 0, 0.3); const crouch = snapPose(parts);
  posePlayer(parts, 'dead', 0, 0); const dead = snapPose(parts);
  c = { crouch, dead }; poseCache.set(parts, c); return c;
}
function blendPose(parts, a, b, k) { for (const n in a) { const p = parts[n]; if (!p || !b[n]) continue; p.position.lerpVectors(a[n].p, b[n].p, k); _q.copy(a[n].q).slerp(b[n].q, k); p.quaternion.copy(_q); } }
// Stufe 1: Knie geben nach (0,35 s) · Stufe 2: Körper kippt mit Schwerkraft nach hinten · kleines Nachfedern
function startCollapse(ent, parts, fromYaw, killerPos, pos) {
  const from = snapPose(parts);
  let yaw = fromYaw;
  if (killerPos) { const dx = killerPos.x - pos.x, dz = killerPos.z - pos.z; if (dx * dx + dz * dz > 0.01) yaw = Math.atan2(-dx, -dz) + (Math.random() - 0.5) * 0.5; }
  ent.collapse = { t: 0, from, yaw, fromYaw, pooled: false, side: (Math.random() - 0.5) * 0.35 };
}
function updateCollapse(ent, parts, root, dt, bleedOut) {
  const c = ent.collapse; if (!c) return false;
  const pos = ent.cur || ent.pos, f = c.fall ||= { liegt: false }; // stirbt jemand in der Luft (Helikopter, Gleiter), fällt der Körper
  if (ent.wurf) { [f.vx, , f.vz] = ent.wurf; f.liegt = false; ent.wurf = null; }
  if (!f.liegt) { const v = falle(f, pos, dt, col); root.position.copy(pos); if (v > 6) { c.t = Math.max(c.t, 1.1); if (f.nass) effekte.treffer(pos.clone(), null, 'wasser'); else blood.spray(pos.clone().setY(pos.y + 0.3), null, 12, 1); } }
  if (c.t > 12) return true; // liegt still, nichts mehr zu rechnen
  c.t += dt; const T = targetPoses(parts);
  const A = 0.35, B = 0.75;
  if (c.t < A) { const k = c.t / A; blendPose(parts, c.from, T.crouch, k * k * (3 - 2 * k) * 0.8); }
  else if (c.t < A + B) {
    const k = (c.t - A) / B; const g = k * k; // Fall mit Schwerkraft
    blendPose(parts, c.from, T.crouch, 0.8); const mid = snapPose(parts);
    blendPose(parts, mid, T.dead, g);
  } else {
    posePlayer(parts, 'dead', 0, 0);
    const s = c.t - A - B; if (s < 0.5) parts.hips.position.y += Math.abs(Math.sin(s * 14)) * 0.06 * (1 - s / 0.5);
    // schwache letzte Atemzüge
    if (c.t < 9) parts.torso.rotation.x += Math.sin(c.t * 2.4) * 0.012 * (1 - c.t / 9);
    if (!c.pooled && f.liegt && c.t > A + B + 0.2) {
      c.pooled = true; if (f.nass) return true; root.updateMatrixWorld(true);
      const tp = new THREE.Vector3(); parts.torso.getWorldPosition(tp);
      blood.pool(tp.x, tp.y + 0.6, tp.z, bleedOut ? 1.1 : 0.9, bleedOut ? 22 : 30);
      for (let i = 0; i < 5; i++) blood.splat(tp.x + (Math.random() - 0.5) * 1.2, tp.y + 0.6, tp.z + (Math.random() - 0.5) * 1.2, 0.1 + Math.random() * 0.2);
    }
  }
  const yk = Math.min(1, c.t / 0.5); let dy = c.yaw - c.fromYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  root.rotation.y = c.fromYaw + dy * yk; root.rotation.z = c.side * Math.min(1, c.t / (A + B));
  return true;
}
function addRemote(info) {
  if (remotes.has(info.id)) return remotes.get(info.id);
  const root = buildSkinnedPlayer(ctx0(Math.abs(info.id) * 31 + 7), skinById(info.skin), info.color);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.visible = false; // in die Szene kommt sie, sobald sie zu sehen ist (update)
  const r = { team: 0, alive: true, inMatch: false, kills: 0, ...info, gliderId: info.glider, root, parts: root.userData.parts, tag: null, weapon: null, wid: null, glider: null,
    cur: new THREE.Vector3(), tgt: new THREE.Vector3(), yaw: 0, pitch: 0, pose: 'idle', hasPos: false };
  r.leben = new Leben(r.parts, info.id); if (r.zombie) { root.scale.setScalar(groesseVon(r.zombie)); r.leben.alsZombie(r.zombie === 'laeufer'); }
  remotes.set(info.id, r); refreshTag(r); if (info.state) applyRemoteState(r, info.state);
  return r;
}
// Gleiter nach Skin-Auswahl (Standard = Schirm in Teamfarbe)
function makeGliderFor(color, gid) { const g = gleiterById(gid); const m = g ? g.build(ctx0(5)) : buildGlider(ctx0(5, { color })); m.position.y = 1.45; return m; }
// Gleiter der Fernspieler: gelandete gehen zurück ins Lager und werden wiederverwendet (beim Absprung vieler Bots wären es sonst Hunderte Modelle)
const gleiterLager = new Map(), gleiterArt = r => r.color + '|' + r.gliderId; let gleiterBau = 0;
function gibGleiter(r) {
  const l = gleiterLager.get(gleiterArt(r)); let g = l?.pop();
  if (!g) { if (gleiterBau <= 0) return; gleiterBau--; g = makeGliderFor(r.color, r.gliderId); } // je Bild nur wenige neue bauen, sonst stockt es
  g.userData.offen = 0; r.gleiterKey = gleiterArt(r); r.glider = g; r.root.add(g);
}
function nimmGleiter(r) {
  if (!r.glider) return; r.glider.removeFromParent(); const l = gleiterLager.get(r.gleiterKey); if (l) l.push(r.glider); else gleiterLager.set(r.gleiterKey, [r.glider]); r.glider = null;
}
// In der Ferne genügt eine schlichte Kappe in der Farbe des Schirms
const kappe = new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(2.1, 0.9, 0.7).translate(0, 2.1, -0.3), kappenStoff = new Map();
function zeigeKappe(r, an) {
  if (r.kappe) r.kappe.visible = an; if (!an || r.kappe) return; let m = kappenStoff.get(r.color); if (!m) kappenStoff.set(r.color, m = new THREE.MeshStandardMaterial({ color: r.color, roughness: 0.9, side: THREE.DoubleSide }));
  r.kappe = new THREE.Mesh(kappe, m); r.root.add(r.kappe);
}
/** Shader aller getragenen Waffen-Skins im Hintergrund übersetzen, sonst stockt das Bild, wenn einer zum ersten Mal auftaucht. */
const hautWarm = new Set(); let hautUhr = 0;
function hautVorwaermen() {
  clearTimeout(hautUhr); hautUhr = setTimeout(() => {
    const lager = new THREE.Group(), nimm = (haut, ich) => { for (const [w, s] of Object.entries(haut || {})) { const k = (ich ? 'ich:' : '') + w + '@' + s; if (hautWarm.has(k)) continue; hautWarm.add(k); const m = ich ? egoWaffe.vorbereiten(w + '@' + s, waffenDef(w)) : weaponModel(w, [], s); if (!m.parent) lager.add(m); } };
    nimm(me.haut, true); for (const r of remotes.values()) nimm(r.haut); if (!lager.children.length) return;
    lager.visible = false; scene.add(lager); grafik.vorwaermen().catch(e => console.warn('Vorwärmen', e)).then(() => lager.removeFromParent());
  }, 400);
}
/** Waffen-Skins eines Mitspielers wechseln: Die Waffe in seiner Hand wird gleich getauscht. */
function neueHaut(r, haut) {
  const vorher = r.haut?.[r.wid]; r.haut = haut; hautVorwaermen(); if (!r.weapon || vorher === haut[r.wid]) return;
  const p = r.weapon.parent; r.weapon.removeFromParent(); r.weapon = weaponModel(r.wid, r.wx, haut[r.wid]); p?.add(r.weapon); if (r.lodShadow === false) setRemoteShadow(r, false);
}
// Skin/Gleiter eines Mitspielers wechseln (Nachricht 'look')
function restyleRemote(r, skin, glider) {
  r.skin = skin; r.gliderId = glider;
  const old = r.root, root = buildSkinnedPlayer(ctx0(Math.abs(r.id) * 31 + 7), skinById(skin), r.color);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; }); r.lodShadow = true;
  root.position.copy(old.position); root.rotation.copy(old.rotation); root.visible = old.visible;
  scene.remove(old); if (old.visible) scene.add(root); r.root = root; r.parts = root.userData.parts; r.leben.neu(r.parts);
  if (r.tag) { old.remove(r.tag); root.add(r.tag); }
  if (r.weapon) { r.weapon.parent?.remove(r.weapon); r.parts.handR.add(r.weapon); }
  r.kappe?.removeFromParent(); r.kappe = null; nimmGleiter(r); figurWeg(old);
}
function restyleMe(skin, glider, siegpose = me.siegpose, ausweis = me.ausweis, haut = me.haut) {
  const gleich = me.skin === skin && me.glider === glider; me.skin = skin; me.glider = glider; me.siegpose = siegpose; me.ausweis = ausweis; me.haut = haut; hautVorwaermen(); if (gleich) return; if (!myModel) return;
  const old = myModel; myModel = buildSkinnedPlayer(ctx0(me.id * 31 + 7), skinById(skin), me.color);
  myModel.traverse(o => { if (o.isMesh) o.castShadow = true; }); myModel.visible = old.visible; bodyWeapon?.parent?.remove(bodyWeapon); figurWeg(old); scene.add(myModel);
  setMyGlider(me.color, glider); refreshHeldModels();
}
// ---------- Emotes (Taste N) ----------
// Getanzt wird über die Pose 'emote:<id>' im normalen Zustand – andere Spieler sehen es ohne neue Nachricht.
const nowS = () => performance.now() / 1000;
const emoteFrei = () => { const st = Fortschritt.stats(); return new Set(EMOTES.filter(e => Fortschritt.unlockInfo(e.id, st, 'emote').frei).map(e => e.id)); };
function playEmote(parts, id, t) { const e = emoteById(id); if (e) e.pose(parts, t); else posePlayer(parts, 'idle', t); }
const canEmote = () => me.alive && !me.sitz && !me.down && !me.air && !me.sliding && !me.mantle && !me.seil && !me.helping;
function startEmote(id) {
  closeWheel(); if (!canEmote() || !emoteFrei().has(id)) return;
  me.emote = { id, t0: nowS() }; me.stance = 'stand';
}
function stopEmote() { if (!me.emote) return; me.emote = null; }
const wheel = document.getElementById('emotewheel'); let emoteBlatt = 0;
const emoteSeite = () => Fortschritt.emoteSeite(emoteBlatt);
wheel.addEventListener('wheel', e => { emoteBlatt += Math.sign(e.deltaY); openWheel(); }, { passive: true });
function openWheel() {
  const { liste, seite, seiten } = emoteSeite();
  wheel.innerHTML = `<h4>Emotes<small>${seiten > 1 ? `Seite ${seite + 1} von ${seiten}, weiter mit Tab. ` : ''}Taste 1 bis ${liste.length}, ${kbd('KeyN')} schließt</small></h4>` + liste.map((e, i) => `<button type="button" data-emote="${e.id}" style="--rar:${RARITIES[e.rarity].css}"><kbd>${i + 1}</kbd>${esc(e.name)}</button>`).join('');
  wheel.classList.add('open');
}
function closeWheel() { wheel.classList.remove('open'); }
wheel.addEventListener('click', e => { const b = e.target.closest('[data-emote]'); if (b && !b.disabled) startEmote(b.dataset.emote); });
function poseRemote(r, pose, t, dt) {
  if (pose && pose.startsWith('emote:')) { if (r.emoteKey !== pose) { r.emoteKey = pose; r.emoteT0 = t; } r.leben.fremd(dt, pose, () => playEmote(r.parts, pose.slice(6), t - r.emoteT0)); }
  else if (pose === 'seil') { r.emoteKey = pose; r.leben.fremd(dt, pose, () => poseSeil(r.parts, posePlayer, t + r.id, r.root)); }
  else { r.emoteKey = null; r.leben.pose(dt, pose); }
  if (r.weapon) r.weapon.visible = !r.emoteKey && pose !== 'glide' && pose !== 'fall';
}
/** Bewegung eines Fernspielers seit dem letzten Bild an seine Figur melden (Gang, Blick, Sprung, Bodenneigung in der Nähe). */
const LAGE = { pose: 'idle', dx: 0, dy: 0, dz: 0, yaw: 0, pitch: 0, laden: false, luft: false, hangX: 0, hangZ: 0 };
function lageVon(l, pos, dx, dy, dz, yaw, neigung) {
  l.dx = dx; l.dy = dy; l.dz = dz; l.yaw = yaw; l.hangX = l.hangZ = 0;
  if (neigung && !l.luft) {
    const h = heightAt(pos.x, pos.z); if (Math.abs(h - pos.y) > 0.12) return l; // steht auf einem Gebäudeboden
    const s = Math.sin(yaw), c = Math.cos(yaw), e = 0.3;
    l.hangX = Math.max(-0.7, Math.min(0.7, (heightAt(pos.x + c * e, pos.z - s * e) - h) / e)); l.hangZ = Math.max(-0.7, Math.min(0.7, (heightAt(pos.x + s * e, pos.z + c * e) - h) / e));
  }
  return l;
}
function applyRemoteState(r, s) {
  r.tgt.set(s.p[0], s.p[1], s.p[2]); nahverkehr.fern(r, s.mi); if (!r.hasPos || (r.alive && r.tgt.distanceTo(r.cur) > 30)) { r.cur.copy(r.tgt); r.hasPos = true; }
  r.yaw = s.y; r.pitch = s.pi; r.pose = s.po; r.luft = !!s.lu;
  const rl = !!s.rl; if (rl !== !!r.rl && r.hasPos && r.alive && !r.dummy) sound.reloadStep(rl ? 'out' : 'in', r.cur, r.id); r.rl = rl;
  if (s.w !== r.wid || String(s.wx || '') !== String(r.wx || '')) {
    if (r.weapon) r.weapon.parent.remove(r.weapon); r.weapon = null; r.wid = s.w; r.wx = s.wx || null;
    if (s.w && waffenDef(s.w)) { r.weapon = weaponModel(s.w, r.wx, r.haut?.[s.w]); r.parts.handR.add(r.weapon); if (r.lodShadow === false) setRemoteShadow(r, false); }
  }
}
// Detailstufe für Fernspieler (viele Bots): Abstand zur Kamera, bei Zoom (Zielfernrohr) entsprechend verkürzt
const LOD_HIDE = 450, LOD_SHADOW = 70, LOD_MID = 150, LOD_WAFFE = 14, LOD_TOTE = 130, LOD_GLEITER = 110; // Meter (effektiv, ohne Zoom)
// Stehen sehr viele in der Nähe, rückt die Grenze für Schatten und volle Bildrate heran, damit höchstens etwa LOD_NAH Figuren teuer sind
const LOD_NAH = 36;
let lodFrame = 0, lodDruck = 1; const blickrichtung = new THREE.Vector3();
function setRemoteShadow(r, on) { r.lodShadow = on; r.root.traverse(o => { if (o.isMesh) o.castShadow = on; }); }
// Schritte anderer Spieler: ein Geräusch, sobald die Figur einen Fuß aufsetzt, nur in Hörweite
const STEP_KIND = { walk: 'walk', run: 'run', aim: 'walk', crouchWalk: 'crouch', downCrawl: 'crouch' };
function remoteSteps(r) {
  const n = r.leben.schritte, neu = n !== r.stepN; r.stepN = n; const kind = r.alive && !r.dummy && r.hasPos && STEP_KIND[r.pose];
  if (neu && kind && r.shown && !r.luft && r.cur.distanceTo(camera.position) < 45 && !isMate(r)) sound.step(r.cur, kind, r.id);
}
/** Grafikspeicher einer Figur freigeben (Materialien und Waffenmodelle sind gemeinsam und bleiben). */
function figurWeg(root, waffe) { waffe?.parent?.remove(waffe); root.removeFromParent(); root.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
function removeRemote(id) { const r = remotes.get(id); if (r) { nimmGleiter(r); r.kappe?.removeFromParent(); r.tag?.material.map?.dispose(); r.tag?.material.dispose(); figurWeg(r.root, r.weapon); remotes.delete(id); } }
const isMate = (r) => !r.dummy && game.phase !== 'lobby' && r.team === me.team && me.team !== 0;
function addDummies() {
  [[12, -16], [-12, -18], [0, -22], [20, -6], [-20, -4]].map(([dx, dz]) => [LOBBY.x + dx, LOBBY.z + dz]).forEach(([x, z], i) => {
    const r = addRemote({ id: -(i + 1), name: 'Übungspuppe', color: 0xc9a55a, hp: 100, alive: true });
    r.dummy = true; r.tagKey = null; refreshTag(r);
    applyRemoteState(r, { p: [x, heightAt(x, z), z], y: Math.PI * 0.4 * i, pi: 0, po: 'idle', w: null });
  });
}

// ---------- Luftschiff, Zone ----------
const airship = buildAirship(ctx0(9)); airship.visible = false; airship.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(airship);
const jumpPoint = airship.userData.jumpPoint ? airship.userData.jumpPoint.clone() : new THREE.Vector3(0, 0, 10);
// Im Luftschiff gilt für Kamera, Schiff und Mitspieler dieselbe Uhrzeit je Bild, sonst zittern sie gegeneinander (34 m/s)
const kabine = createKabine(); let busZeit = 0;
const kabinenTeam = () => { const l = [me.id]; for (const r of remotes.values()) if (r.inMatch && isMate(r)) l.push(r.id); return l; };
const kabinenOrt = (id, team, b, dt, ziel) => ziel.copy(kabine.ort(id, team, dt, !b.started)).applyAxisAngle(HOCH, b.yaw).add(airship.position);
function busState(t = busZeit || serverNow()) {
  const b = game.bus; if (!b) return null;
  const k = Math.max(0, Math.min(1, (t - b.t0) / b.dur));
  const x = b.from[0] + (b.to[0] - b.from[0]) * k, z = b.from[1] + (b.to[1] - b.from[1]) * k;
  return { x, z, y: b.y, yaw: Math.atan2(-(b.to[0] - b.from[0]), -(b.to[1] - b.from[1])), k, started: t >= b.t0, done: k >= 1 };
}
function zoneNow(t = serverNow()) {
  const z = game.zone; if (!z) return null;
  if (t <= z.waitEnd) return { x: z.cx, z: z.cz, r: z.r };
  const k = Math.min(1, (t - z.waitEnd) / Math.max(1, z.shrinkEnd - z.waitEnd));
  return { x: z.cx + (z.ncx - z.cx) * k, z: z.cz + (z.ncz - z.cz) * k, r: z.r + (z.nr - z.r) * k };
}

// ---------- Effekte (src/game/effekte.js) ----------
const effekte = createEffekte({ scene, camera, col });
const UNTERGRUND = { holz: 'holz', rinde: 'holz', metall: 'metall', stoff: 'holz', leder: 'holz', erde: 'erde', gras: 'gras', sand: 'sand', schnee: 'schnee' };
const BODEN = new Map([[SURFACES.asphalt, 'beton'], [SURFACES.road, 'erde'], [SURFACES.grass, 'gras'], [SURFACES.sand, 'sand'], [SURFACES.rock, 'stein'], [SURFACES.snow, 'schnee'], [SURFACES.shallow, 'wasser'], [SURFACES.water, 'wasser'], [SURFACES.floor, 'holz']]);
/** Einschlag an einem Strahltreffer: Material aus der Kollisionswelt, sonst aus dem Gelände. */
function einschlag(h) {
  const p = h.point, wasser = p.y < WATER_LEVEL && heightAt(p.x, p.z) < WATER_LEVEL;
  effekte.treffer(p, h.face ? h.face.normal : null, wasser ? 'wasser' : h.gelaende ? BODEN.get(surfaceAt(p.x, p.y, p.z, false)) || 'erde' : UNTERGRUND[h.oberflaeche] || 'stein');
  zerstoerung.treffer(h);
}
/** Durchschlagenes Türblatt (aus schussweg): Loch und Splitter auf beiden Seiten. */
function durchschlag(h, dir) {
  einschlag(h); einschlag({ ...h, point: h.point.clone().addScaledVector(dir, h.hinten - h.distance), face: { normal: h.face.normal.clone().negate() } });
}

// ---------- Schießen ----------
const sound = new Sound(KLAENGE); sound.unlock(); // Ton beim ersten Klick bzw. Tastendruck freischalten
const egoWaffe = createEgoWaffe({ camera, scene, sound, partikel: () => effekte.partikel });
const nahkampf = createNahkampf({ me, camera, get col() { return col; }, get fahrzeuge() { return fahrzeuge; }, ego: egoWaffe, sound, darf: () => canShoot() && !me.emote,
  strahl: (o, d, weit) => hitRemote(o, d, weit), senden: m => net.send(m), treffer: () => showHitmarker(), wand: h => einschlag(h), funken: p => effekte.treffer(p, null, 'metall'),
  getroffen(r, dmg, ort, dir, hinten) { onHitRemote(r, dmg, hinten, 'messer'); effekte.treffer(ort, null, 'koerper'); blood.spray(ort, dir, hinten ? 18 : 10, 0.9); } });
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), rayDir = new THREE.Vector3();
const mP = new THREE.Vector3(), mR = new THREE.Vector3(); // Mündung/Auswurf und Richtung
/** Mündungsfeuer eines anderen Spielers; beim Zuschauen aus dessen Augen an der Ego-Waffe. */
function fernFeuer(r, def, dir, leise) {
  r.leben.schuss();
  if (r.id === me.zuschau) { egoWaffe.schuss(); egoWaffe.muendung(mP); }
  else if (r.weapon) { r.weapon.updateWorldMatrix(true, false); mP.fromArray(r.weapon.userData.muzzle || [0, 0, -0.5]).applyMatrix4(r.weapon.matrixWorld); }
  else return;
  if (!leise) effekte.feuer(mP, dir, { energie: def?.energy, art: def?.sound, ego: r.id === me.zuschau });
}
function hitRemote(origin, dir, maxDist) {
  let best = null;
  for (const r of remotes.values()) {
    if (!r.alive || !r.hasPos || isMate(r) || ['bus', 'dead'].includes(r.pose)) continue;
    const g = r.zombie ? groesseVon(r.zombie) : 1, prone = r.pose === 'prone' || r.pose === 'fall' || String(r.pose).startsWith('down');
    const h = prone ? 0.5 : (r.pose || '').startsWith('crouch') ? 1.2 : r.pose === 'slide' ? 0.9 : r.pose === 'sitz' ? 0.93 : 1.8 * g;
    const base = r.cur.clone(); if (r.pose === 'fall') base.y += 1;
    const fwd = new THREE.Vector3(-Math.sin(r.yaw), 0, -Math.cos(r.yaw));
    const headC = prone ? base.clone().addScaledVector(fwd, 0.75).setY(base.y + 0.35) : base.clone().setY(base.y + h - 0.15 * g);
    if (r.zombie && r.root.visible) r.parts.head.localToWorld(headC.set(0, 0.14, -0.01)); // Zombies gehen gebeugt und wanken
    const spheres = [{ c: headC, rad: 0.2 * g, head: true }];
    if (prone) for (let s = -0.6; s <= 0.4; s += 0.33) spheres.push({ c: base.clone().addScaledVector(fwd, s).setY(base.y + 0.2), rad: 0.3 });
    else for (let y = 0.25; y < h - 0.3; y += 0.3) spheres.push({ c: base.clone().setY(base.y + y), rad: 0.32 * g });
    for (const s of spheres) {
      const oc = tmpV.copy(origin).sub(s.c); const b = oc.dot(dir); const c = oc.lengthSq() - s.rad * s.rad; const disc = b * b - c;
      if (disc < 0) continue; const t = -b - Math.sqrt(disc);
      if (t > 0 && t < maxDist && (!best || t < best.t - 0.05 || (s.head && Math.abs(t - best.t) < 0.3))) best = { t, r, head: !!s.head };
    }
  }
  return best;
}
const RECOIL = { pistol: 0.012, revolver: 0.04, shotgun: 0.05, smg: 0.006, rifle: 0.009, lmg: 0.008, sniper: 0.07, energy: 0.004 };
function canShoot() { return !modus.gesperrt() && me.alive && !fahrzeuge.belegt && !me.down && !me.helping && !me.swimming && !me.air && !me.mantle && !me.seil && me.reloadT <= 0 && !me.using; }
/** Streuung in Grad vor Bewegung und Haltung, mit Aufsätzen (Visier beim Zielen, Zweibein geduckt und liegend) */
const streuung = (d) => d.spread * (me.ads ? 0.35 * (d.zielStreu || 1) : 1) * (haltung.jetzt !== 'stand' && d.tiefStreu || 1);
function fire() {
  const w = currentWeapon();
  if (w && me.reloadT > 0 && w.def.rl === 'shell' && w.ammo > 0) me.reloadT = 0; // Patronen-Nachladen abbrechen
  if (!w || !canShoot()) return false;
  if (w.ammo <= 0) { startReload(); return false; }
  const d = w.def; me.inv[me.slot].ammo--; if (me.inMatch) runde.werte.schuss(w.w);
  const tief = haltung.jetzt !== 'stand';
  let spread = streuung(d) * (me.ads && d.scope ? 0.01 / 0.35 : 1) * (me.moving ? 1.6 : 1) * (haltung.jetzt === 'crouch' ? 0.75 : haltung.jetzt === 'prone' ? 0.55 : 1) * (me.grounded ? 1 : 2.5);
  spread = THREE.MathUtils.degToRad(spread);
  const camDir = new THREE.Vector3(); camera.getWorldDirection(camDir);
  egoWaffe.anlegen(); const muzzle = egoWaffe.muendung(new THREE.Vector3());
  const eyeP = me.pos.clone().setY(me.pos.y + me.eye);
  const startDist = Math.max(0, tmpV2.copy(eyeP).sub(camera.position).dot(camDir));
  const origin = camera.position.clone().addScaledVector(camDir, startDist);
  let anyHit = false; const up = new THREE.Vector3(0, 1, 0), rgt = new THREE.Vector3(), u2 = new THREE.Vector3();
  for (let i = 0; i < d.pellets; i++) {
    rayDir.copy(camDir);
    if (spread > 0) { const a = Math.random() * Math.PI * 2, s = Math.sqrt(Math.random()) * spread; rgt.crossVectors(rayDir, up).normalize(); u2.crossVectors(rgt, rayDir); rayDir.addScaledVector(rgt, Math.cos(a) * s).addScaledVector(u2, Math.sin(a) * s).normalize(); }
    const { wand: wh, loecher } = schussweg(col, origin, rayDir, d.range, w.w); // Holztüren halten nur die Dienstpistole auf
    let ph = hitRemote(origin, rayDir, wh ? wh.distance : d.range); const fh = fahrzeuge.strahl(origin, rayDir, ph ? ph.t : wh ? wh.distance : d.range);
    const sh = fh ? null : schiessstand.strahl(origin, rayDir, ph ? ph.t : wh ? wh.distance : d.range, d); // Papier wertet er gleich, zurück kommen Stahl und Klappscheiben
    const abfall = (t) => t > d.range * 0.5 ? 1 - 0.5 * (t - d.range * 0.5) / (d.range * 0.5) : 1;
    let end;
    if (sh) { end = origin.clone().addScaledVector(rayDir, sh.t); effekte.treffer(end, null, sh.s ? 'metall' : 'holz'); schiessstand.treffer(sh, Math.max(1, Math.round(d.dmg * abfall(sh.t) * (sh.kopf ? (d.head || 2) : 1))), clockT); anyHit = true; }
    else if (fh) { end = origin.clone().addScaledVector(rayDir, fh.t); effekte.treffer(end, null, 'metall'); fahrzeuge.treffer(fh.f, d.dmg, w.w); anyHit = true; }
    else if (ph) {
      end = origin.clone().addScaledVector(rayDir, ph.t);
      const dmg = Math.max(1, Math.round(d.dmg * abfall(ph.t) * (ph.head ? (d.head || 2) : 1)));
      onHitRemote(ph.r, dmg, ph.head); anyHit = true; effekte.treffer(end, null, 'koerper'); blood.spray(end, rayDir, ph.head ? 18 : 9, ph.head ? 1.2 : 0.9);
    } else if (wh) { end = wh.point.clone(); einschlag(wh); }
    else end = origin.clone().addScaledVector(rayDir, d.range);
    if (loecher.length) { const bis = end.distanceTo(origin); for (const l of loecher) if (l.distance < bis) durchschlag(l, rayDir); }
    zerstoerung.schuss(origin, end);
    if (i < 3) { effekte.leuchtspur(muzzle, end, d.energy); if (i === 0) net.send({ t: 'shot', a: muzzle.toArray().map(v => +v.toFixed(2)), b: end.toArray().map(v => +v.toFixed(2)), w: w.w, ...(d.leise && { l: 1 }) }); }
  }
  schiessstand.abgefeuert(); egoWaffe.schuss(); if (!d.leise) effekte.feuer(muzzle, camDir, { energie: d.energy, art: d.sound, ego: true });
  if (!d.energy && !['revolver', 'break'].includes(d.rl)) { egoWaffe.auswurf(mP, mR); effekte.huelse(mP, mR, d.ammo); }
  sound.shot(d.klang || d.sound, 0, null, null, d.leise); if (!d.leise) { interaktiv.aufscheuchen(me.pos); stadtleben.knall(me.pos); }
  me.pitch = Math.min(1.45, me.pitch + (RECOIL[d.sound] || 0.01) * (d.rueck || 1) * (tief && d.tiefRueck || 1) * (haltung.jetzt === 'prone' ? 0.5 : haltung.jetzt === 'crouch' ? 0.75 : 1));
  if (anyHit) showHitmarker(); hudInventory();
  return true;
}
function onHitRemote(r, dmg, head, w = currentWeapon()?.w) {
  const ab = r.dummy ? 0 : abgefangen(r.ruest, dmg - (r.shield || 0), head); // was die Rüstung schluckt, zählt der Server genauso ab
  damageNumber(r.cur.clone().setY(r.cur.y + 2), dmg - ab, head);
  if (r.dummy) { r.leben.treffer(); r.hp -= dmg; if (r.hp <= 0 && r.alive) { r.killerPos = me.pos.clone(); r.alive = false; addKill(me.name, 'Übungspuppe', w, false, 'k'); showHitmarker(true); setTimeout(() => { r.hp = 100; r.alive = true; }, 8000); } return; }
  if (me.inMatch) runde.werte.kugel(w, head);
  if (!r.down) r.meinTreffer = { w, kopf: head, weit: me.pos.distanceTo(r.cur) }; // für die täglichen Aufgaben: wie die Eliminierung zustande kam
  net.send({ t: 'hit', target: r.id, dmg, head, w });
}

// ---------- HUD ----------
// Nachlade-Anzeige mit Fortschrittsbalken (bei Patronen einzeln: Zähler)
let reloadShown = '', magazinText = '';
/** Unter dem Fadenkreuz: ans Nachladen erinnern, wenn das Magazin fast leer ist */
function hudMagazin(cw) {
  const an = anzeige.magazin && cw && me.alive && !me.down && !me.air && !me.sitz && !(me.reloadT > 0) && !me.using && fuellung(cw, cw.def), rest = an && me.ammo[cw.def.ammo] > 0;
  const text = !an ? '' : rest ? `${kbd('KeyR')} Nachladen` : cw.ammo > 0 ? '' : 'Keine Munition mehr'; if (text === magazinText) return;
  const el = $('magazin'); magazinText = text; el.innerHTML = text; el.style.display = text ? 'block' : 'none'; el.classList.toggle('leer', !rest);
}
function hudReload(cw) {
  const on = me.reloadT > 0 && cw && me.alive, el = $('reload');
  if (!on) { if (reloadShown) { el.style.display = 'none'; reloadShown = ''; } return; }
  const text = cw.def.rl === 'shell' ? `Lädt nach ${cw.ammo}/${cw.def.mag}` : me.reloadDur < cw.def.reload ? 'Schnelles Nachladen' : 'Lädt nach';
  if (text !== reloadShown) { el.innerHTML = `${text}<i><b></b></i>`; el.style.display = 'block'; reloadShown = text; }
  el.querySelector('b').style.width = (cw.def.rl === 'shell' ? cw.ammo / cw.def.mag : 1 - me.reloadT / me.reloadDur) * 100 + '%';
}
const chat = createChat({
  eltern: document.body, senden: (m) => net?.send({ t: 'chat', ...m }), inLobby: () => lobby.visible, leute: chatLeute, team: () => game.phase !== 'lobby' && !!me.inMatch && mitTeams(),
  auf() { radZu(); for (const k in keys) keys[k] = false; firing = fireHeld = adsHeld = false; stopHelp(); modus.kauf?.loslassen(); geschehen.loslassen(); },
  zu() { if (started && !isLocked() && !dragMode && !lobby.visible && !menue.isOpen()) lock(true); },
});
/** Wem man flüstern kann: Mitspieler der Lobby und Freunde, die online sind. Mit „haus“ gilt die Nummer auf dem Server, sonst die Spieler-ID. */
function chatLeute() {
  const h = freunde.stand; if (!h) return game.lobby.filter(p => !p.bot && p.id !== me.id).map(p => ({ an: p.id, name: p.name }));
  return [...h.leute, ...h.freunde.filter(f => f.on && !f.hier)].filter(p => p.c).map(p => ({ an: p.c, name: p.name }));
}
function chatZeigen(m) {
  if (m.kanal === 'info') { chat.zeige(m); return; } const h = freunde.stand, platz = m.id ?? (h ? h.leute.find(p => p.c === (m.von ?? m.an))?.id : m.von ?? m.an);
  const ich = m.kanal !== 'privat' && (m.ich || m.id === me.id), fig = ich ? me : remotes.get(platz), name = m.name ?? nameOf(m.id).replace(/ · Bot$/, ''); if (!ich && mitspieler.stumm(name)) return;
  const nr = m.von ?? m.an ?? (h ? h.leute.find(p => p.id === m.id)?.c : fig?.bot ? null : m.id); chat.zeige(m, name, fig?.color, !ich && nr ? { an: nr, name } : null, m.clan || clan.kuerzel(ich ? me.id : platz));
}
/** kill: größer und rot, ohne den Trefferton */
function showHitmarker(kill) { const h = $('hitmarker'); h.classList.toggle('kill', !!kill); h.classList.remove('show'); void h.offsetWidth; h.classList.add('show'); if (!kill) sound.hit(); }
const dmgNums = [];
function damageNumber(p, dmg, head) { if (!anzeige.schaden) return; const el = document.createElement('div'); el.className = 'dmg' + (head ? ' head' : ''); el.textContent = dmg; $('hud').appendChild(el); dmgNums.push({ el, p, t: 0 }); }
function updateDamageNumbers(dt) {
  for (let i = dmgNums.length - 1; i >= 0; i--) {
    const d = dmgNums[i]; d.t += dt; d.p.y += dt * 0.8;
    if (d.t > 0.9) { d.el.remove(); dmgNums.splice(i, 1); continue; }
    const v = d.p.clone().project(camera);
    if (v.z > 1) { d.el.style.display = 'none'; continue; }
    d.el.style.display = ''; d.el.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; d.el.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; d.el.style.opacity = 1 - d.t / 0.9;
  }
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
/** Magazinstand als Klasse: leer, knapp (höchstens ein Viertel) oder nichts */
const fuellung = (it, d) => (it.ammo <= 0 ? ' leer' : it.ammo <= d.mag / 4 ? ' knapp' : '');
function hudInventory() {
  $('slots').innerHTML = me.inv.map((it, i) => {
    if (!it) return ''; // leerer Platz: nichts anzeigen
    const d = inventar.def(it), r = RARITIES[d.rarity];
    return `<div class="slot${i === me.slot ? ' active' : ''}${fuellung(it, d)}" style="--rc:${r.css}"><span class="key">${i + 1}</span><span class="wn">${esc(d.name)}</span><span class="wr">${AMMO[d.ammo].name}</span><span class="am">${it.ammo}<small>/${me.ammo[d.ammo] || 0}</small></span></div>`;
  }).join('');
  $('slots').innerHTML += `<div class="slot messer${haltMesser() ? ' active' : ''}"><span class="key">3</span><span class="wn">${esc(messerById(messerSkin()).name)}</span></div>`;
  $('ammolist').innerHTML = Object.entries(me.ammo).filter(([a, n]) => n > 0 && !me.inv.some(it => it && WEAPONS[it.w].ammo === a)).map(([a, n]) => `<span>${AMMO[a].name} <b>${n}</b></span>`).join('');
  $('medlist').innerHTML = [['bandage', 'Digit4'], ['tourniquet', 'Digit5'], ['medkit', 'Digit6'], ['supply', 'Digit7'], ['flick', 'Digit8']].map(([m, k]) => `<span class="${me.meds[m] > 0 ? '' : 'none'}">${kbd(k)} ${MEDS[m].name} <b>${me.meds[m] || 0}</b></span>`).join('') + `<span class="hint">${kbd('KeyH')} automatisch behandeln</span>`;
}
function hudHealth() { $('shbar').style.width = (me.shield || 0) + '%'; $('shwrap').style.opacity = me.shield > 0 ? 1 : .45; $('shtext').textContent = Math.ceil(me.shield || 0); $('hpbar').style.width = me.hp + '%'; $('hpbar').style.background = me.hp > 50 ? 'var(--weiss)' : me.hp > 25 ? '#f2c14e' : '#e8483b'; $('hptext').textContent = Math.ceil(me.hp); $('hptext').className = me.hp > 50 ? '' : me.hp > 25 ? 'knapp' : 'leer'; }
/** Eintrag in der Abschussliste. Eigene Abschüsse und der eigene Tod sind hervorgehoben (ich: 'k' oder 'v') */
function addKill(killer, victim, w, zone, ich) {
  const d = w && (waffenDef(w) || GEAR[w] || (TODESART[w] && { name: TODESART[w] })); const el = document.createElement('div');
  el.innerHTML = w === 'aufgabe' ? `<b>${esc(victim)}</b> hat aufgegeben` : zone ? `<b>${esc(victim)}</b> <span style="color:var(--gas)">Giftgas</span>` : `${killer ? `<b>${esc(killer)}</b> ` : ''}<span style="color:${d?.rarity ? RARITIES[d.rarity].css : '#ccc'}">[${d ? esc(d.name) : '?'}]</span> <b>${esc(victim)}</b>`;
  if (ich) { el.className = ich === 'k' ? 'ich' : 'ich tod'; const b = el.querySelectorAll('b'); (ich === 'k' ? b[0] : b[b.length - 1])?.classList.add('du'); }
  $('killfeed').prepend(el); while ($('killfeed').children.length > 6) $('killfeed').lastChild.remove(); setTimeout(() => el.remove(), 6000);
}
// Bots frei wählbar (0 bis maxBots vom Server): eintippen, −/+ ändern um eins, B springt durch grobe Stufen.
const BOT_STEPS = [0, 4, 8, 12, 16, 24, 32, 48, 64, 80, 100, 150, 200, 300, 500];
const maxBots = () => game.maxBots ?? MAX_BOTS;
const clampBots = n => Math.max(0, Math.min(maxBots(), Math.round(n) || 0));
function nextBotStep(dir) {
  const steps = [...new Set(BOT_STEPS.map(clampBots))];
  const i = dir > 0 ? steps.findIndex(v => v > game.botCount) : steps.findLastIndex(v => v < game.botCount);
  return i < 0 ? (dir > 0 ? 0 : steps.at(-1)) : steps[i];
}
function merkeBots(n) { try { localStorage.setItem('ww-bots', n); } catch (e) {} }
function sendBots(n) { n = clampBots(n); merkeBots(n); if (vormerken({ botCount: n })) return; net.send({ t: 'settings', botCount: n }); }
/** Ab dieser Zahl kann es je nach Rechner ruckeln (gemessen mit tools/test-viele-bots.mjs und tools/test-bots-browser.mjs). */
const VIELE_GROSS = 300, VIELE_ARENA = 100;
const vieleBots = (n, arena) => n > (arena ? VIELE_ARENA : VIELE_GROSS) ? `Ab ${(arena ? VIELE_ARENA : VIELE_GROSS) + 1} Bots kann es ruckeln` : '';
// Eingabefeld in der Lobby und am Übungsplatz. Jede Ziffer geht gleich an den Server; seine Antwort baut den Bereich neu auf,
// deshalb setzt mitBotFeld() Text, Fokus und Schreibmarke danach wieder ein.
const botFeld = () => `<input class="botzahl" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="Anzahl der Bots" title="Zahl eintippen, 0 bis ${maxBots()}" value="${lobbyWahl().botCount}">`;
function mitBotFeld(el, bauen) {
  const alt = el.querySelector('.botzahl'), merk = alt && alt === document.activeElement ? [alt.value, alt.selectionStart, alt.selectionEnd] : null;
  bauen(); const neu = merk && el.querySelector('.botzahl'); if (!neu) return;
  neu.value = merk[0]; neu.focus({ preventScroll: true }); neu.setSelectionRange(merk[1], merk[2]);
}
for (const id of ['lbParty', 'lobbypanel']) {
  const el = $(id), feld = e => e.target.closest('.botzahl');
  el.addEventListener('focusin', e => feld(e)?.select());
  el.addEventListener('input', e => {
    const f = feld(e); if (!f) return; const roh = f.value.replace(/\D/g, ''), n = clampBots(+roh);
    f.value = roh === '' ? '' : String(n); if (roh !== '' && n !== lobbyWahl().botCount) sendBots(n);
  });
  el.addEventListener('focusout', e => { const f = feld(e); if (f && f.value === '') f.value = lobbyWahl().botCount; }); // leer gelassen: alte Zahl gilt weiter
  el.addEventListener('keydown', e => {
    const f = feld(e); if (!f) return; const d = { ArrowUp: 1, ArrowDown: -1 }[e.code];
    if (d) { e.preventDefault(); f.value = clampBots((+f.value || 0) + d); sendBots(+f.value); }
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); f.blur(); } // Enter bestätigt nur, erst das nächste startet die Runde
  });
}
// Karte wählen (nur Host, nur in der Lobby). Die Wahl wird für das nächste Spiel gemerkt.
// Battle Royale und die Runden-Modi haben je eigene Karten (kartenFuer), beide Wahlen werden getrennt gemerkt.
const stepMap = (id, dir, art) => { const l = kartenWahl(art), i = l.findIndex(m => m.id === id); return l[(Math.max(0, i) + dir + l.length) % l.length].id; };
/** Was die Lobby anzeigt: die gewählte Karte oder „Zufällige Karte“, solange noch nicht gespielt wird. */
const lobbyKarte = () => game.phase === 'lobby' && game.zufall ? ZUFALL.id : game.map;
/** Karte, die im Portal steht: vor dem Beitreten und während einer Runde die gewählte, bei der Siegerehrung die gespielte. */
const gewaehlteKarte = () => ehrung?.aktiv ? game.map : started ? lobbyWahl().map : gemerkteKarte(modusById(chosenArt));
const kulissenKarte = () => 'lager'; // Hauptmenü und Siegerehrung stehen im Basislager, die Karte zeigt sich im Portal
const wahlBild = (id, art) => kartenBild(id === ZUFALL.id && kleineKarte(art) ? 'zufall-klein' : id);
function rememberMap(id, art) { const klein = kleineKarte(art); if (klein) chosenArena = id; else chosenMap = id; try { localStorage.setItem(klein ? 'ww-arena-map' : 'ww-map', id); } catch (e) {} showMap(); }
// Läuft noch eine Runde, stellt der Anführer im Lobby-Bildschirm schon die nächste ein. Der Server nimmt Einstellungen nur in der
// Lobby an, deshalb merkt sich der Client die Wahl und schickt sie, sobald alle zurück sind (Phase „lobby“).
let vorgemerkt = null;
function vormerken(neu) { if (game.phase === 'lobby') return false; if (me.id === game.host) { vorgemerkt = { ...vorgemerkt, ...neu }; hudParty(); } return true; }
function vorgemerktesSenden() { const v = vorgemerkt; vorgemerkt = null; if (v && me.id === game.host) net.send({ t: 'settings', ...v, vorschau: !!v.spielart && lobby.visible }); }
/** Was in der Lobby gewählt ist: die Einstellungen des Servers, während einer Runde die für die nächste */
const lobbyWahl = () => ({ spielart: game.spielart, map: game.zufall ? ZUFALL.id : game.map, teamSize: game.teamSize, botCount: game.botCount ?? 0, surfSeed: game.surfSeed || 0, ...(game.phase !== 'lobby' && vorgemerkt) });
const sendMap = (dir) => { const w = lobbyWahl(); karteWaehlen(stepMap(w.map, dir, modusById(w.spielart))); };
function karteWaehlen(id) { if (me.id !== game.host) return; const art = modusById(lobbyWahl().spielart);
  if (game.phase !== 'lobby') { rememberMap(id, art); vormerken({ map: id }); return; }
  kartenWunsch = id; game.zufall = id === ZUFALL.id; if (!game.zufall) game.map = id; rememberMap(id, art); hudLobby(); hudParty();
  clearTimeout(kartenTimer); kartenTimer = setTimeout(karteSenden, 700);
}
// Beim Durchblättern zählt nur die letzte Karte: gebaut (und an den Server geschickt) wird erst nach kurzer Pause oder beim Start
let kartenWunsch = null, kartenTimer = 0;
function karteSenden() { clearTimeout(kartenTimer); if (!kartenWunsch) return; const map = kartenWunsch; kartenWunsch = null; net.send({ t: 'settings', map }); }
function rundeStarten() { karteSenden(); net.send(startWarten.laeuft ? { t: 'start', ohne: 1 } : { t: 'start' }); }
/** Spielen noch andere Menschen in dieser Lobby? */
function zusammen(l = game.lobby) { return l.some(p => p.id !== me.id && !p.bot); }
/** Dem Server melden, dass die Karte steht: Er beginnt die Runde erst, wenn das alle getan haben. Zu mehreren zählen auch Texturen und Shader dazu, höchstens LADEN_MAX. */
const LADEN_MAX = 20000;
function geladenMelden(map, mehrere) {
  const fertig = () => net.send({ t: 'karteFertig', map }); if (!mehrere) { fertig(); return; }
  Promise.race([Promise.allSettled([texturenBereit, vorgewaermt]), new Promise(f => setTimeout(f, LADEN_MAX))]).then(fertig);
}
/** Rundenstart durchs Portal (src/ui/weltensprung.js): deckt die ersten Bilder ab, in denen noch Shader übersetzt werden */
const sprung = createWeltensprung({ bild: id => kartenBild(id), name: mapName, esc });
function sprungInRunde() { if (SHOT || document.hidden) return; sprung.rein(game.map, artName(), lobby.visible ? [57, 34] : [50, 45]); let n = 0; const warte = () => { if (++n < 5) requestAnimationFrame(warte); else sprung.raus(game.map); }; requestAnimationFrame(warte); }
const startWarten = createStartWarten({ ich: () => me.id, name: id => game.lobby.find(p => p.id === id)?.name || 'Jemand', leitet: () => me.id === game.host, jetzt: () => Date.now() + (game.timeOffset || 0),
  bereit: () => { if (lobby.visible) lobby.hide(); } }); // wer fertig ist, wartet auf dem Übungsplatz
// Spielart wählen (nur Host, nur in der Lobby), ebenfalls gemerkt. Der Server wechselt dazu selbst auf die passende Karte.
function rememberArt(id) { chosenArt = id; try { localStorage.setItem('ww-spielart', id); } catch (e) {} }
function sendArt(id) {
  if (me.id !== game.host) return;
  rememberArt(id);
  const wahl = { spielart: id, map: gemerkteKarte(modusById(id)) };
  if (vormerken({ ...wahl, surfSeed: 0 })) return;
  // Die Kartenwahl ist schon gemerkt. Ein alter Pfeilklick darf jetzt keinen Zwischenbau auslösen.
  clearTimeout(kartenTimer); kartenWunsch = null;
  net.send({ t: 'settings', ...wahl, vorschau: lobby.visible });
}
const stepArt = (dir) => MODI[(MODI.findIndex(m => m.id === game.spielart) + dir + MODI.length) % MODI.length].id;
/** „Trios“ im Battle Royale, sonst der Name der Spielart */
const artName = () => { const a = modusById(game.spielart); return a.arena ? a.name : MODUS[game.teamSize] || 'Solo'; };
const artHinweis = (art) => art.id === 'geldraub' ? 'Team 1 raubt die Bank aus, Team 2 bewacht sie' : art.koop ? `Alle in einem Team, Bots füllen auf ${art.koop} auf` : art.ohneBots ? 'Jeder für sich, ohne Schaden und ohne Zeitlimit' : art.plaetze ? 'Fünf gegen fünf, Bots füllen auf' : art.teams ? 'Zwei Teams, Wiedereinstieg' : 'Jeder gegen jeden, Wiedereinstieg';
/** Eigenes Team in der Lobby. leute(t) = Mitspieler dieses Teams, voll(t) = kein Platz mehr */
let wunschTeam = 0; // im Startmenü gewählt, geht beim Beitreten an den Server
const teamReihe = (teams, an, leute = () => [], voll = () => false) => `<div class="lb-team"><span>Dein Team</span><div class="reiter" role="radiogroup" aria-label="Dein Team">${[0, ...teams].map(t =>
  `<button type="button" role="radio" data-act="team${t}" aria-checked="${t === an}" ${t ? `style="--t:${TEAM_COLORS[(t - 1) % TEAM_COLORS.length]}" aria-label="Team ${t}" title="${leute(t).length ? esc(leute(t).map(p => p.name).join(', ')) : 'Noch niemand'}"` : 'title="Das Spiel teilt dich zu"'} ${t !== an && voll(t) ? 'disabled' : ''}>${t ? `Team ${t}` : 'Automatisch'}</button>`).join('')}</div></div>`;
/** Teams zur Wahl: zwei in den Runden-Modi, sonst eines mehr als nötig */
const lobbyTeams = (menschen) => { const n = modusById(game.spielart).arena ? 2 : Math.min(12, Math.max(2, Math.ceil(menschen.length / Math.max(1, game.teamSize)) + 1)); return Array.from({ length: n }, (_, i) => i + 1); };
const mitTeams = () => { const a = modusById(game.spielart); return a.arena ? a.teams > 0 && !a.koop : game.teamSize > 1; };
/** Bots, die beim Start wirklich mitspielen: im Zombie-Modus nur, bis das Team voll ist. */
const botsMit = (art, bots, menschen = 1) => art.ohneBots ? 0 : art.koop ? Math.min(bots, Math.max(0, art.koop - menschen)) : bots;
const artenListe = (an) => artenAuswahl(an, esc);
function hudLobby() {
  const el = $('lobbypanel');
  if (game.phase !== 'lobby') { el.style.display = 'none'; return; }
  el.style.display = 'block';
  const teams = {}; game.lobby.forEach(p => { if (!p.bot) (teams[p.team || 0] ||= []).push(p); });
  const host = game.lobby.find(p => p.id === game.host);
  const modeName = artName(), arena = modusById(game.spielart).arena;
  const own=me.id===game.host, mit = botsMit(modusById(game.spielart), game.botCount, game.lobby.filter(p => !p.bot).length), warnung = mitBots(modusById(game.spielart)) && vieleBots(mit, arena);
  mitBotFeld(el, () => { el.innerHTML = `<h3>${schiessstand.drin() ? 'Schießstand' : 'Übungsplatz'}</h3>
    <p>${modeName}${game.zufall ? ', zufällige Karte' : ` auf ${esc(mapName(game.map))}`}${modusById(game.spielart).ohneBots ? '' : modusById(game.spielart).plaetze ? ', Bots füllen auf' : `, ${mit} ${mit === 1 ? 'Bot' : 'Bots'} beim Start`}</p>` +
    Object.entries(teams).sort((a,b)=>a[0]-b[0]).map(([t,ps]) =>
      `<div class="team">${!mitTeams()?'':`<b style="color:${teamCss(+t)}">${+t?'Team '+t:'Automatische Zuteilung'}</b>`}${ps.map(p=>`<div>${esc(p.name)}${p.id===me.id?' (du)':''}${p.id===game.host&&game.lobby.length>1?', Anführer':''}</div>`).join('')}</div>`).join('') +
    (own ? `<div class="botrow"><button data-action="artPrev" class="secondary step" title="Vorige Spielart">‹</button><button data-action="artNext" class="secondary" title="Nächste Spielart">${esc(modusById(game.spielart).name)} ${kbd('KeyJ')}</button><button data-action="artNext" class="secondary step" title="Nächste Spielart">›</button></div>` + `<div class="botrow"><button data-action="mapPrev" class="secondary step" title="Vorige Karte">‹</button><button data-action="mapNext" class="secondary" title="Nächste Karte">${esc(mapName(lobbyKarte()))} ${kbd('KeyK')}</button><button data-action="mapNext" class="secondary step" title="Nächste Karte">›</button></div>` + (arena ? '' : `
    <button data-action="mode" class="secondary">${modeName} ${kbd('KeyM')}</button>`) + `
    <div class="botrow"><button data-action="botsDown" class="secondary step" title="Ein Bot weniger">−</button><label class="secondary">${botFeld()} Bots <span title="Nächste Stufe, mit Umschalt die vorige">${kbd('KeyB')}</span></label><button data-action="botsUp" class="secondary step" title="Ein Bot mehr">+</button></div>${warnung ? `<p>${warnung}</p>` : ''}` : `<p>Warte auf ${esc(host?.name||'den Anführer')} …</p>`) +
    (mitTeams() ? `<button data-action="team" class="secondary">Team wechseln ${kbd('KeyU')}</button>` : '') +
    (own ? '<button data-action="start">Runde starten <kbd>Enter</kbd></button>' : '') +
    `<button data-action="stand" class="secondary">${schiessstand.drin() ? 'Zum Gelände' : 'Zum Schießstand'} ${kbd('KeyP')}</button>` +
    `<button data-action="lobby" class="secondary">Zur Lobby ${kbd('KeyO')}</button>` +
    `<p>Klick ins Bild zum Üben. ${kbd('KeyL')} gibt dir Beute, <kbd>Esc</kbd> macht die Maus frei.</p>`; });
}
$('lobbypanel').addEventListener('click',e=>{
  const button=e.target.closest('button');
  if (!button || game.phase!=='lobby') return;
  button.blur();
  switch(button.dataset.action) {
    case 'start': lock(); rundeStarten(); break;
    case 'mode': net.send({t:'settings',teamSize:game.teamSize%4+1}); break;
    case 'botsDown': sendBots(game.botCount - 1); break;
    case 'botsUp': sendBots(game.botCount + 1); break;
    case 'artPrev': sendArt(stepArt(-1)); break;
    case 'artNext': sendArt(stepArt(1)); break;
    case 'mapPrev': sendMap(-1); break;
    case 'mapNext': sendMap(1); break;
    case 'team': net.send({t:'team',team:nextTeam()}); break;
    case 'stand': standWechsel(); break;
    case 'lobby': lobby.show(); hudParty(); break;
  }
});
function fmtTime(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

// Minikarte (src/game/minimap.js) und große Inselkarte (src/game/map.js), beide mit demselben Zustand
function kartenZustand() {
  const live = game.phase !== 'lobby', z = live && game.zone, b = live && game.bus ? busState() : null, r = me.zuschau ? remotes.get(me.zuschau) : null; // beim Zuschauen dessen Standort
  return {
    phase: game.phase, me: r ? { x: r.cur.x, z: r.cur.z, yaw: r.yaw } : { x: me.pos.x, z: me.pos.z, yaw: me.yaw }, luft: !r && !!me.air, klein: !!modus.aktiv,
    mates: [...remotes.values()].filter(q => q !== r && isMate(q) && q.alive && q.hasPos).map(q => ({ name: q.name, css: teamCss(q.team), x: q.cur.x, z: q.cur.z, yaw: q.yaw, down: !!q.down })),
    zone: z ? zoneNow() : null, next: z && z.idx >= 0 ? { x: z.ncx, z: z.ncz, r: z.nr } : null, plan: z || null, jetzt: serverNow(),
    bus: b && !b.done ? { from: game.bus.from, to: game.bus.to, x: b.x, z: b.z } : null,
  };
}
const mini = $('minimap');
/** Team-Markierungen und Ziele der Spielart (Flaggen, Zonen, Marken) für Minikarte und Kompass */
const markierungen = () => { const l = teamMap.list(); for (const z of modus.ziele()) l.push({ x: z.p[0], z: z.p[2], color: z.f, label: /^[A-C]$/.test(z.zeichen) ? z.zeichen : '' }); l.push(...geschehen.marken()); return l; };
const minimap = createMinimap({ canvas: mini, hud: $('hud'), bild: luftbild, view: kartenZustand, pings: markierungen, extras: [(c, toM) => gear.drawMini(c, toM, serverNow()), (c, toM) => fahrzeuge.drawMini(c, toM), (c, toM) => geschehen.male(c, toM, toM, 15, -(me.zuschau ? remotes.get(me.zuschau)?.yaw ?? me.yaw : me.yaw))] });
// Große Inselkarte (src/game/map.js): gibt die Maus frei und stellt den Pointer-Lock danach wieder her
let mapRelock = false;
const rayFromCamera = (o, d, far) => col.raycast(o, d, far);
const teamMap = createTeamMap({
  THREE, scene, camera, hud: $('hud'), minimap: mini, pois: () => world.POIS, toast,
  myId: () => me.id, send: msg => net && net.send(msg),
  who: id => { const p = id === me.id ? me : remotes.get(id); return p ? { name: p.name, color: p.color } : null; },
  view: kartenZustand, bild: luftbild, was: beuteName, extras: [(c, toM, u) => geschehen.male(c, toM, toM, 21 * u, 0, true)], legende: () => geschehen.legende(),
  onToggle: open => {
    radZu(); firing = fireHeld = adsHeld = dragging = false;
    if (open) { mapRelock = isLocked() && !dragMode; if (isLocked()) document.exitPointerLock(); }
    else if (mapRelock && started) { mapRelock = false; try { fangeMaus(renderer.domElement, steuerung.direkt)?.catch(() => {}); } catch (err) {} }
    $('paused').style.display = !open && started && game.phase === 'match' && !isLocked() && !dragMode ? 'block' : 'none';
  },
});

// ---------- Auswahlräder: Markieren (Q) und Behandeln (H) ----------
const rad = createRad({ hud: $('hud'), klang: () => sound.click(2600, 0.025, 0.07) }), halten = createHalten();
function radZu() { halten.abbrechen(); rad.zu(); }
/** Name markierter Beute: [Art wie item.k, Kennung] */
function beuteName([k, id]) { return k === 'kiste' ? (id === 'chest' ? 'Truhe' : 'Munitionskiste') : k === 'w' ? WEAPONS[id]?.name : k === 'a' ? AMMO[id] && `${AMMO[id].name} Munition` : k === 'm' ? MEDS[id]?.name : k === 'g' ? GEAR[id]?.name : k === 'p' ? 'Reisepass' : ''; }
/** Was liegt unter dem Fadenkreuz? → { p, art, was } für eine Markierung ohne Umweg über das Rad */
function pingZiel() {
  const p = teamMap.zielpunkt(rayFromCamera); if (!p) return null;
  const o = camera.getWorldPosition(new THREE.Vector3()), d = camera.getWorldDirection(new THREE.Vector3()), feind = hitRemote(o, d, o.distanceTo(p) + 0.3);
  if (feind) return { p: feind.r.cur.clone(), art: 'gegner' };
  let nah = 1.3, was = null, ort = null; const naeher = (q, w) => { const l = Math.hypot(q.x - p.x, (q.y - p.y) * 0.7, q.z - p.z); if (l < nah) { nah = l; was = w; ort = q; } };
  for (const g of items.values()) { const it = g.userData.item, id = it[it.k]; if (typeof id === 'string') naeher(g.position, [it.k, id]); }
  for (const c of containers) if (!c.opened && Math.abs(c.x - p.x) < 2 && Math.abs(c.z - p.z) < 2) naeher(c, ['kiste', c.kind]);
  return was ? { p: new THREE.Vector3(ort.x, ort.y, ort.z), art: 'beute', was } : { p, art: 'hin' };
}
/** Taste Q: kurz = passend zum Ziel (auf eigener Markierung: löschen, auf der eines Mitspielers: „Verstanden“), gehalten = Rad. Es gilt der Punkt vom Drücken. */
function markieren() {
  const blick = teamMap.angeschaut(), ziel = pingZiel();
  const setze = (art, z = ziel) => {
    const selbst = PINGS[art].selbst, p = selbst ? me.pos : z?.p; if (!p) return;
    const muni = art === 'munition' && currentWeapon()?.def.ammo; teamMap.sendPing(p.x, p.y, p.z, art, muni ? ['a', muni] : art === z?.art ? z.was : undefined);
  };
  halten.runter({
    code: 'KeyQ', los: () => rad.fertig(),
    tippen() { if (blick?.eigen) teamMap.clearOwn(); else if (blick) net.send({ t: 'pingja', id: blick.id }); else if (ziel) setze(ziel.art); },
    oeffnen() { if (me.alive && !teamMap.isOpen()) rad.auf({ titel: 'Markieren', hinweis: 'Loslassen wählt', eintraege: PING_RAD.map(id => ({ id, name: PINGS[id].name, symbol: PINGS[id].symbol, rat: id === ziel?.art && id !== 'hin', info: PINGS[id].selbst ? 'an deinem Standort' : '', aus: !PINGS[id].selbst && !ziel })), waehle: setze }); },
  });
}
/** Markierung vom Server: Marke setzen, dazu Ton und Zeile im Teamchat */
function pingKam(m) {
  if (m.id !== me.id && mitspieler.stumm(nameOf(m.id))) return;
  teamMap.setPing(m.id, m); const P = PINGS[m.art] || PINGS.hin, von = m.id === me.id ? me : remotes.get(m.id); if (!von || lobby.visible || von.bot && !P.text) return; // Bots markieren oft, das bleibt still
  sound.melodie(P.farbe ? [880, 660, 880] : P.text ? [660, 990] : [780], 90, 0.07); if (!P.text) return;
  const was = m.was && beuteName(m.was), text = m.art === 'beute' ? `Hier liegt ${was || 'Beute'}` : m.art === 'munition' && was ? `Ich brauche ${was}` : P.text;
  chat.zeige({ kanal: 'team' }, von.name, von.color, null, null, m.id === me.id ? text : `${text}, ${Math.round(Math.hypot(m.x - me.pos.x, m.z - me.pos.z))} m entfernt`);
}
const zuschauer = createZuschauer({ el: $('spectating'), waffe: waffenDef });

// ---------- Netzwerk ----------
let net = null, abgelehnt = false, helloName = '';
function syncTime(m) { if (m.now) { const off = m.now - Date.now(); game.timeOffset = game.timeOffset ? game.timeOffset * 0.9 + off * 0.1 : off; } }
// Der Bau einer Karte hält den Browser an. Davor erst die Ladeanzeige zeichnen lassen; was der Server inzwischen schickt, wartet in kartenbau.
let kartenbau = null;
function onNet(m) { messung.nachricht(m.t, () => { syncTime(m); killcam.hoeren(m); zustellen(m); }); }
/** Im Lobby-Bildschirm läuft die Runde weiter, man hört sie aber nicht (sound.js). */
const still = fn => sound.ohneTon(lobby.visible, fn);
function zustellen(m) {
  if (kartenbau) { kartenbau.push(m); return; }
  const ziel = m.t === 'map' || m.t === 'welcome' && (!istHostWahl(m) || wunschKarte() === cleanMap(m.map)) ? cleanMap(m.map) : null;
  if (!ziel || ziel === world.map || SHOT) { still(() => verarbeiten(m)); return; }
  if (m.t === 'welcome') net.send({ t: 'laedt', map: ziel }); // ein Start wartet auch auf Leute, die gerade erst dazukommen
  kartenbau = []; $('laden').querySelector('b').textContent = mapName(ziel); $('laden').hidden = false;
  let los = () => {
    los = () => {}; const rest = kartenbau; kartenbau = null; messung.ereignis('Karte ' + ziel);
    try { if (m.t !== 'map' || !rest.some(r => r.t === 'map')) still(() => verarbeiten(m)); } // eine neuere Kartenwahl wartet schon: die alte gar nicht erst bauen
    finally { $('laden').hidden = true; for (const r of rest) zustellen(r); }
  };
  requestAnimationFrame(() => setTimeout(() => los(), 0)); setTimeout(() => los(), 250); // im Hintergrund kommt kein Bild
}
/** Der Host bringt seine Kartenwahl mit (settings unten, Antwort „map“); alle anderen übernehmen die des Servers. */
const istHostWahl = (m) => m.phase === 'lobby' && m.host === m.id && !m.fest; // fest: die Lobby lief schon, ihre Einstellungen bleiben
const wunschKarte = () => (SHOT ? chosenMap : gemerkteKarte(modusById(chosenArt)));
/** Wechsel in eine andere Lobby desselben Servers: alles aus der alten wegräumen, dann kommt das neue welcome wie beim ersten Beitritt. */
function lobbyRaeumen(m) {
  clearTimeout(kartenTimer); kartenWunsch = vorgemerkt = null; game.lobby = []; stopHelp();
  verarbeiten({ t: 'phase', phase: 'lobby', spawn: m.spawn });
  for (const rid of [...remotes.keys()]) removeRemote(rid);
  fahrzeuge.leeren(); if (myModel) { figurWeg(myModel, bodyWeapon); myModel = null; }
  me.team = 0; me.kills = 0; game.timeOffset = 0; syncTime(m); chat.neu(true);
}
function verarbeiten(m) {
  if (wiederholung.filtern(m)) return;
  tagwerk.nachricht(m); online.onNet(m); if (clan.onNet(m)) { buehneLeute(); return; } if (freunde.onNet(m)) { chat.neu(); buehneLeute(); clan.neu(); return; } if (lobby.statistik?.onNet(m)) return;
  if (modus.onNet(m) && m.t !== 'stufe') return;
  switch (m.t) {
    case 'anmeldung': abgelehnt = true; kontoUI.abgelehnt(m, helloName); break; // Host lehnt ab: neu anmelden, dann zweites hello
    case 'welcome': {
      if (me.id) lobbyRaeumen(m);
      const hostPick = istHostWahl(m);
      game.map = cleanMap(m.map); if (!hostPick || wunschKarte() === game.map) switchWorld(game.map);
      me.id = m.id; me.color = m.color; me.name = m.name;
      abgelehnt = false; if (m.konto) { Konto.bestaetigt(); if (m.konto === 'neu') toast('Dein Konto ist bei diesem Gastgeber gespeichert'); }
      if (m.profil) { Fortschritt.uebernehmen(m.profil); lobby.refreshProfil?.(); } // Skins/Fortschritt, die der Host in diesem Konto kennt
      myModel = buildSkinnedPlayer(ctx0(m.id * 31 + 7), skinById(m.skin), m.color);
      myModel.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(myModel);
      me.skin = m.skin; me.glider = m.glider; me.siegpose = m.siegpose; me.ausweis = m.ausweis; me.haut = m.haut || {}; hautVorwaermen(); setMyGlider(m.color, m.glider);
      lobby.setConnected(m.name); hudParty();
      m.players.forEach(p => { const r = addRemote(p); if (p.down) r.down = { until: p.down }; }); m.items.forEach(addItem); m.opened.forEach(setOpened); interaktiv.stand(m.tueren); nahverkehr.stand(m.aufzuege); geraete.stand(m.dinge); zerstoerung.zuruecksetzen(); geschehen.stand(m.geschehen);
      if (m.fahrzeuge) fahrzeuge.onNet({ t: 'fahrzeuge', l: m.fahrzeuge });
      game.phase = m.phase === 'match' ? 'match' : m.phase; game.teamSize = m.teamSize; game.host = m.host; game.bus = m.bus; game.zone = m.zone; game.spielart = m.spielart || 'royale'; if (m.modus && m.phase === 'match') modusStart(m.modus);
      if (m.phase === 'lobby') { me.alive = true; aufPlatz(m.spawn); }
      else { me.alive = false; me.inMatch = false; if (!m.modus) toast('Match läuft – du schaust zu bis zur nächsten Runde'); }
      refreshHeldModels(); hudInventory(); hudHealth(); chat.bereit(); if (m.phase==='lobby') addDummies(); else cycleSpectate(1);
      if (hostPick && !SHOT) {
        net.send({t:'settings',teamSize:+$('mode').value,botCount:clampBots(+$('bots').value)});
      }
      if (world.map === game.map) geladenMelden(m.map, zusammen(m.players));
      if (hostPick) net.send({ t: 'settings', map: wunschKarte(), ...(!SHOT && { spielart: chosenArt }) });
      if (hostPick && !SHOT && wunschTeam && modusById(chosenArt).teams) net.send({ t: 'team', team: wunschTeam });
      break;
    }
    case 'map': { // Host hat in der Lobby eine andere Karte gewählt
      fahrzeuge.leeren(); // die neuen Fahrzeuge schickt der Server, sobald die Karte steht
      if (!kartenWunsch || game.zufall) game.map = cleanMap(m.map);
      if (switchWorld(m.map)) toast(`Karte: ${mapName(m.map)}`, '#7fe0ff');
      geladenMelden(m.map, zusammen());
      for (const iid of [...items.keys()]) removeItem(iid);
      if (game.phase === 'lobby') { for (const [rid, r] of remotes) if (r.dummy) removeRemote(rid); if (schiessstand.drin()) platz = m.spawn; else spawnAt(m.spawn); addDummies(); }
      hudLobby(); hudParty(); break;
    }
    case 'lobby': {
      if (!kartenWunsch) game.zufall = !!m.zufall; if (m.map && (!kartenWunsch || game.zufall)) game.map = cleanMap(m.map);
      game.spielart = m.spielart || 'royale'; game.surfSeed = m.surfSeed || 0; game.botCount = m.botCount ?? 0; game.maxBots = m.maxBots; game.lobby = m.players; game.teamSize = m.teamSize; game.host = m.host;
      for (const p of m.players) {
        if (p.id === me.id) { me.team = p.team; me.kills = p.kills; continue; }
        const r = remotes.get(p.id); if (r) { Object.assign(r, { team: p.team, kills: p.kills, inMatch: p.inMatch, alive: p.alive, name: p.name }); refreshTag(r); }
      }
      if (game.phase === 'match' && me.inMatch) partnerMerken();
      hudLobby(); hudParty(); chat.neu(); break;
    }
    case 'look': { const r = remotes.get(m.id); if (r) { r.siegpose = m.siegpose; r.ausweis = m.ausweis; if (m.haut) neueHaut(r, m.haut); if (r.skin !== m.skin || r.gliderId !== m.glider) restyleRemote(r, m.skin, m.glider); } break; }
    case 'join': addRemote({...m, inMatch:!!m.bot}); if (m.haut && !m.bot) hautVorwaermen(); if(!m.bot) toast(`${m.name} ist beigetreten`); break;
    case 'leave': teamMap.delPing(m.id); removeRemote(m.id); if(!m.bot) toast(`${m.name} hat das Spiel verlassen`); break;
    case 'state': { const r = remotes.get(m.id); if (r) applyRemoteState(r, m.s); break; }
    case 'states': for (const [id, st] of m.l) { const r = remotes.get(id); if (r) applyRemoteState(r, st); } break;
    case 'shot': {
      const bord = Object.hasOwn(BORDWAFFEN, m.w) && BORDWAFFEN[m.w], r = remotes.get(m.id); const a = new THREE.Vector3().fromArray(m.a), b = new THREE.Vector3().fromArray(m.b);
      if (m.w === 'messer') { if (r) { r.leben.hieb(m.h); if (r.id === me.zuschau) egoWaffe.hieb(m.h ? 'stich' : 'hieb'); sound.messer(m.h ? 'stich' : 'hieb', a, m.id); } break; }
      const def = bord || WEAPONS[m.w], dir = tmpV.subVectors(b, a), weit = dir.length(); dir.divideScalar(weit || 1);
      if (Math.min(a.distanceTo(camera.position), b.distanceTo(camera.position)) < 400) { effekte.leuchtspur(a, b, def?.energy); if (bord) fahrzeuge.bord.feuer(a, dir); else if (r) fernFeuer(r, def, dir, m.l); }
      if (b.distanceTo(camera.position) < 140) { const h = col.raycast(tmpV2.copy(b).addScaledVector(dir, -0.4), dir, 0.8); if (h) einschlag(h); }
      if (Math.min(a.distanceTo(camera.position), b.distanceTo(camera.position)) < 140) for (const l of schussweg(col, a, dir, Math.max(0, weit - 0.2), m.w).loecher) if (l.point.distanceTo(camera.position) < 140) durchschlag(l, dir); // Löcher in Holztüren
      zerstoerung.schuss(a, b);
      sound.shot(def?.klang || def?.sound || 'rifle', a.distanceTo(me.pos), a, m.id, m.l); if (!m.l) { interaktiv.aufscheuchen(a); stadtleben.knall(a); } break;
    }
    case 'ruest': { const r = m.id === me.id ? me : remotes.get(m.id); if (r) { r.ruest = m.r || {}; if (r === me) hudHealth(); } break; }
    case 'gegeben': { const it = m.item, n = it.k === 'w' ? WEAPONS[it.w].name : it.k === 'g' ? GEAR[it.g].name : it.k === 'r' ? RUESTUNG[it.r].name : it.k === 'u' ? AUFSAETZE[it.u].name : `${it.n}× ${(it.k === 'm' ? MEDS[it.m] : AMMO[it.a]).name}`; toast(`${remotes.get(m.von)?.name || 'Ein Mitspieler'} gibt dir ${n}`, '#9fe3a0'); break; }
    case 'hp': {
      { const v = m.id === me.id ? me : remotes.get(m.id); if (v && me.inMatch && game.phase === 'match') runde.werte.werte({ an: m.id, von: m.by, ich: me.id, vorher: (v.hp ?? 100) + (v.shield || 0), nachher: Math.max(0, m.hp) + (m.sh ?? v.shield ?? 0), name: nameOf(m.id === me.id ? m.by : m.id), heil: m.heal }); }
      if (m.rh) { const r = m.id === me.id ? me : remotes.get(m.id); if (r?.ruest) TEILE.forEach((n, i) => { if (r.ruest[n]) r.ruest[n].h = m.rh[i]; }); }
      if (m.id === me.id) {
        const hp0 = me.hp, sh0 = me.shield || 0; me.hp = m.hp; if (m.sh != null) me.shield = m.sh; hudHealth();
        if (m.br) { toast('Schild gebrochen!', '#69deff'); }
        if (m.rb) toast(`${m.rb === 'helm' ? 'Dein Helm' : 'Deine Weste'} ist zerstört!`, '#86c5f0');
        if (!m.heal && m.dmg > 0) {
          treffer.verlust(hp0, m.hp, sh0, me.shield || 0);
          if (m.gas) { hurtFlash(true); schadenklang.gas(); }
          else if (!m.bl) { const t = { von: m.o ? tmpV.fromArray(m.o) : remotes.get(m.by)?.cur, id: m.o ? null : m.by || null, leben: hp0 - m.hp, schild: sh0 - (me.shield || 0), bruch: !!m.br }; treffer.treffer(t); schadenklang.treffer(t); }
        }
      }
      else { const r = remotes.get(m.id); if (r) { r.hp = m.hp; if (m.sh != null) r.shield = m.sh; if (m.dmg > 0 && !m.heal && !m.bl) r.leben.treffer(); } if (m.br && m.by === me.id) toast('Gegnerschild gebrochen', '#69deff'); if (m.rb && m.by === me.id) toast(m.rb === 'helm' ? 'Gegnerhelm zerstört' : 'Gegnerweste zerstört', '#86c5f0'); if (m.by === me.id && m.dmg > 0 && !m.heal && !m.bl && !remotes.get(m.id)?.zombie) aufgabe({ was: 'schaden', n: m.dmg }); }
      if (m.by && m.dmg > 0 && m.by !== me.id && !m.bl) {
        const tgt = m.id === me.id ? me.pos : remotes.get(m.id)?.cur, src = m.by === me.id ? me.pos : remotes.get(m.by)?.cur;
        if (tgt && m.id !== me.id && m.id !== me.zuschau) { const dir = src ? tgt.clone().sub(src).setY(0).normalize() : null; blood.spray(tgt.clone().setY(tgt.y + (m.head ? 1.65 : 1.2)), dir, m.head ? 18 : 10, 0.9); }
      }
      break;
    }
    case 'respawn': { // Einstieg in den Spielarten der kleinen Karte
      if (m.id !== me.id) { const r = remotes.get(m.id); if (r) { Object.assign(r, { alive: true, inMatch: true, hp: 100, shield: m.sh || 0, ruest: {}, collapse: null, killerPos: null, hasPos: false, dreh: undefined }); r.leben.neu(r.parts); applyRemoteState(r, { p: m.p, y: m.y, pi: 0, po: 'idle', w: m.waffen.find(Boolean) }); } if (m.rueck) geschehen.zurueck(m.id, m); break; }
      if (!me.inMatch) { runde = neueRunde(); Fortschritt.addSpaet(game.spielart, game.map); partnerMerken(); } // Spätbeitritt
      Object.assign(me, { alive: true, inMatch: true, hp: 100, shield: m.sh || 0, collapse: null, deathT: -1, wantSpectate: false, spectate: null, yaw: m.y, pitch: 0, slot: 0 }); modus.wieder = 0;
      spawnAt({ x: m.p[0], y: m.p[1], z: m.p[2] }); clearInventory(); ausruesten(m.waffen, m.gadget); if (m.rueck) rueckkehr(m); modus.kauf?.eingestiegen(m); modus.surf?.eingestiegen(m); hudHealth();
      $('death').style.display = 'none'; zuschauer.aus(); runde.ende = 0; break;
    }
    case 'stufe': if (m.id === me.id && me.alive) { clearInventory(); ausruesten([m.w]); toast(`Nächste Waffe: ${WEAPONS[m.w].name}`, '#7fe0ff'); sound.pickup(); } break;
    case 'kill': {
      const k = m.killer === me.id ? me : remotes.get(m.killer); const v = m.victim === me.id ? me : remotes.get(m.victim);
      if (k) k.kills = m.kills; if (v?.zombie) modus.zombies?.gefallen(v); if (!v?.zombie || v.zombie === 'koloss') addKill(k ? k.name : TODESART[m.w] ? '' : '?', v ? v.name : '?', m.w, m.zone, v === me ? 'v' : k === me ? 'k' : ''); if (k === me && v !== me) showHitmarker(true);
      const kp = k === me ? me.pos.clone() : k && k.cur ? k.cur.clone() : null;
      if (m.victim === me.id && m.wieder) modus.wieder = m.wieder;
      if (m.victim === me.id && me.inMatch) { Fortschritt.addTod(game.spielart); runde.werte.tod(k && k !== me ? m.killer : 0, k?.name); }
      if (m.killer === me.id && m.victim !== me.id && me.inMatch) runde.werte.kill(m.victim, v?.name || '?', m.w, v?.meinTreffer?.w === m.w ? v.meinTreffer.weit : 0);
      if (m.victim === me.id) die(m.zone ? 'dem Giftgas' : k ? k.name : 'jemand', m.w, m.place, kp, m.bleed, k && k !== me && !k.zombie ? k : null);
      else { if (m.killer === me.id && me.inMatch) { musik.tat(); fortschritt(v?.zombie ? Fortschritt.addZombie(game.spielart, me.kills) : Fortschritt.addKill(game.spielart, me.kills, !!v && !v.bot)); tagwerk.kill(v, m.w); if (!v?.zombie && WEAPONS[m.w]) for (const x of Fortschritt.addWaffenKill(m.w)) toast(`${AUFSAETZE[x].name} für ${WEAPONS[m.w].name} freigeschaltet`, RARITIES[AUFSAETZE[x].rarity].css); } const r = remotes.get(m.victim); if (r) { r.meinTreffer = null; r.killerPos = kp; r.bleedOut = m.bleed; r.alive = false; r.bleed = null; r.down = null; r.ruest = {}; } if (me.helping && me.helping.id === m.victim) me.helping = null; if (m.killer === me.id && !v?.zombie) toast(`Du hast ${v ? v.name : 'jemanden'} eliminiert`, '#f5a623'); }
      break;
    }
    case 'wahl': abstimmung.stand(m.s); break; // Stimmen für die nächste Karte
    case 'warten': startWarten.setze(m); break; // Rundenstart wartet auf Leute, die noch laden
    case 'phase': {
      ehrungAus(); startWarten.setze(null); geschehen.phase(m.phase); abstimmung.aus(); if (m.phase === 'lobby' && me.inMatch) rundeAuswerten();
      teamMap.clearPings(); if (m.phase === 'bus' || m.phase === 'arena' || m.phase === 'lobby') { interaktiv.stand(); nahverkehr.stand(); geraete.stand(); zerstoerung.zuruecksetzen(); }
      if (m.phase === 'bus' || m.phase === 'lobby') { gear.clearDeployables(); zuschauer.aus(); blood.clear(); effekte.leeren(); me.collapse = null; me.deathT = -1; me.wantSpectate = false; me.down = null; me.helping = null; for (const r of remotes.values()) { r.collapse = null; r.bleed = null; r.down = null; } }
      if (m.phase === 'bus' || m.phase === 'arena') sprungInRunde();
      if (m.phase === 'bus') {
        $('paused').style.display='none'; runde = neueRunde(); zeigeEinsatz();
        me.jumpBuf=-1; me.mantle=null; me.swimming=false; me.sprint=false; me.vel.set(0,0,0);
        me.yaw=Math.atan2(m.bus.from[0]-m.bus.to[0],m.bus.from[1]-m.bus.to[1]); me.pitch=-.26;
        game.phase = 'match'; game.bus = m.bus; game.zone = m.zone; game.endInfo = null;
        clearInventory(); me.alive = true; me.inMatch = true; me.hp = 100; me.shield = 0; for (const r of remotes.values()) r.ruest = {}; hudHealth(); me.air = 'bus'; kabine.leeren(); me.fly = false; me.stance = 'stand'; me.sliding = false;
        for (const [id, r] of remotes) if (r.dummy) removeRemote(id);
        for (const id of [...items.keys()]) removeItem(id);
        containers.forEach(c => { c.opened = false; c.openT = null; if (c.lid) c.lid.rotation.x = 0; });
        $('death').style.display = 'none'; $('endscreen').style.display = 'none'; me.spectate = null;
        toast(`Abflug! ${Tasten.taste('Space')} zum Abspringen`, '#f2c14e'); hudLobby(); fortschritt(Fortschritt.addMatch(game.spielart, game.map)); stopEmote(); closeWheel(); if (lobby.visible) lobby.hide();
      } else if (m.phase === 'arena') { // Spielart auf der kleinen Karte; die Einstiege folgen als „respawn“
        gear.clearDeployables(); blood.clear(); effekte.leeren(); $('paused').style.display = 'none'; $('help').style.display = 'none';
        game.phase = 'match'; game.bus = null; game.zone = null; game.endInfo = null; me.fly = false; me.air = null; me.inMatch = true; me.kills = 0;
        for (const [id, r] of remotes) if (r.dummy) removeRemote(id);
        for (const id of [...items.keys()]) removeItem(id);
        $('death').style.display = 'none'; $('endscreen').style.display = 'none';
        runde = neueRunde(); modusStart(m.modus); hudLobby(); fortschritt(Fortschritt.addMatch(game.spielart, game.map)); stopEmote(); closeWheel(); if (lobby.visible) lobby.hide();
      } else if (m.phase === 'lobby') {
        partnerBuchen(false);
        modus.ende(); for (const r of remotes.values()) r.tagKey = null; game.phase = 'lobby'; game.bus = null; game.zone = null; me.air = null; me.alive = true; me.inMatch = false; me.hp = 100; me.shield = 0; hudHealth();
        clearInventory(); for (const id of [...items.keys()]) removeItem(id);
        containers.forEach(c => { c.opened = false; c.openT = null; if (c.lid) c.lid.rotation.x = 0; });
        $('death').style.display = 'none'; $('endscreen').style.display = 'none'; me.spectate = null;
        me.yaw=0; me.pitch=-.12; aufPlatz(m.spawn); addDummies(); hudLobby();
        if (isLocked()) document.exitPointerLock();
        vorgemerktesSenden();
        if (!SHOT) { stopEmote(); lobby.show(); hudParty(); } // zurück in die Lobby mit allen Mitspielern
      }
      if (m.phase === 'bus' || m.phase === 'arena') musik.ankunft(game.map, game.spielart);
      if (['bus', 'arena', 'lobby'].includes(m.phase)) chat.phase();
      break;
    }
    case 'zone': game.zone = m.zone; if (lobby.visible) break; if (m.wende) geschehen.hud.ansage('sturm', 'Der Sturm dreht', 'Der nächste sichere Bereich liegt jetzt woanders', GAS_FARBE, 6500); else toast('Neuer sicherer Bereich: Das Giftgas rückt nach', GAS_FARBE); break;
    case 'highlight': menue.close('aktion'); chat.schliessen(); wiederholung.start(m.h); break;
    case 'end': {
      game.phase = 'end'; game.endInfo = m; const won = m.team != null && m.team === me.team && me.inMatch;
      if (me.inMatch && !musik.schluss(won, ![...remotes.values()].some(r => r.inMatch && r.team === me.team)) && won) sound.win();
      if (won) { fortschritt(Fortschritt.addSieg(game.spielart, game.map)); aufgabe({ was: 'sieg', art: game.spielart }); toast(`+1 Siegpunkt, du hast jetzt ${Fortschritt.punkte()} für den Shop`, '#f5a623'); }
      if (me.inMatch) { partnerMerken(); partnerBuchen(won); }
      menue.close('aktion'); chat.schliessen(); rundenEnde(won, m);
      // Team-Modi: erst das Siegerteam mit seinen Posen, dann die Tabelle
      const tabelle = () => { $('endscreen').style.display = 'flex'; belohnen(); }, dabei = me.inMatch;
      if (lobby.visible || !ehrung.start(m, { ort: $('endort').textContent, titel: won ? 'Sieg' : dabei ? 'Niederlage' : 'Runde vorbei', unter: won ? 'Dein Team hat gewonnen' : 'Das Siegerteam', sieg: won }, me.id, tabelle)) tabelle();
      else { document.body.classList.add('ehrung-an'); teamMap.close(); $('death').style.display = 'none'; stopEmote(); closeWheel(); }
      break;
    }
    case 'items': m.items.forEach(addItem); break;
    case 'itemDel': removeItem(m.id); break;
    case 'opened': setOpened(m.cid); break;
    case 'got': give(m.item); break;
    case 'toast': toast(m.text); break;
    case 'update': updateNachricht(m); break;
    case 'chat': chatZeigen(m); break;
    case 'ping': pingKam(m); break;
    case 'pingja': teamMap.bestaetigt(m.id, m.von); if (m.id === me.id) toast(`${nameOf(m.von)}: Verstanden`, '#8fdca6'); break;
    case 'unping': teamMap.delPing(m.id); break;
    case 'down': case 'reviving': case 'revived': onDownMsg(m); break;
    case 'bleed': {
      const b = { light: !!m.light, heavy: !!m.heavy };
      if (m.id === me.id) {
        const neu = (b.heavy && !me.bleed.heavy) ? 'Starke Blutung! Aderpresse (5) benutzen' : (b.light && !me.bleed.light) ? 'Du blutest – Verband (4) benutzen' : null;
        me.bleed = b; if (neu) toast(neu, '#ff6b5b'); hudBleed();
      } else { const r = remotes.get(m.id); if (r) r.bleed = b; }
      break;
    }
    default: if (!geschehen.onNet(m) && !interaktiv.onNet(m) && !nahverkehr.onNet(m) && !geraete.onNet(m) && !fahrzeuge.onNet(m)) gear.onNet(m, serverNow());
  }
}
/** Lobby-Phase: Man beginnt am Schießstand; das Gelände der Karte mit Fahrzeugen liegt hinter seiner Tür (Taste P). */
let platz = null;
function aufPlatz(s) { platz = s; if (SHOT) spawnAt(s); else schiessstand.betreten(); }
function insGelaende() { spawnAt(platz || { x: LOBBY.x, z: LOBBY.z }); me.yaw = 0; me.pitch = -0.12; hudLobby(); }
function standWechsel() { if (game.phase !== 'lobby' || me.sitz || !me.alive) return; stopEmote(); me.reloadT = 0; if (schiessstand.drin()) insGelaende(); else { schiessstand.betreten(); hudLobby(); } }
function spawnAt(s) {
  me.pos.set(s.x, (s.y ?? heightAt(s.x, s.z)) + 0.05, s.z);
  const f = s.y != null ? null : col.floorBelow(s.x, me.pos.y + 3, s.z, 3.2); if (f != null && f > me.pos.y) me.pos.y = f + 0.05;
  me.seil = null; me.jumpBuf=-1; me.lastGround=clockT; me.fly=false; me.swimming=false; me.grounded=false; me.onFloor=false;
  me.vel.set(0, 0, 0); me.stance = 'stand'; me.sliding = false; me.air = null; me.mantle = null; haltung.setze('stand'); anlauf.tempo = 0; blickruhe.null(); me.eye = haltung.auge;
}
function modusStart(m) {
  for (const z of m.stand.l) { const p = z[0] === me.id ? me : remotes.get(z[0]); if (p) { p.team = z[5]; p.inMatch = true; } }
  modus.start(m); for (const r of remotes.values()) { r.tagKey = null; refreshTag(r); }
}
/** Menschen im eigenen Team für die Statistik merken, auch wenn sie vor dem Ende gehen. */
function partnerMerken() { for (const r of remotes.values()) if (!r.bot && !r.dummy && r.inMatch && r.team && r.team === me.team) runde.partner.add(r.name); }
/** Gemeinsame Runde zählen. Sind alle Menschen ausgeschieden, geht es ohne „end“ zurück in die Lobby, deshalb auch dort. */
function partnerBuchen(sieg) { Fortschritt.addPartner([...runde.partner], sieg); runde.partner.clear(); }
/** Feste Ausrüstung der Spielarten: volle Magazine und Vorrat. */
function ausruesten(waffen, gadget) { const a = ausruestung(waffen); me.inv = a.inv; me.ammo = a.am; me.slot = me.inv[0] ? 0 : 1; inventar.ruesteAus(); if (gadget) gear.setze(gadget); refreshHeldModels(); hudInventory(); }
/** Zurück aus dem Rückkehrportal: wenig Munition, Lobby-Bildschirm zu. */
function rueckkehr(m) { for (const w of m.waffen) { const a = WEAPONS[w]?.ammo; if (a) me.ammo[a] = AMMO[a].stack; } hudInventory(); if (lobby.visible) lobby.hide(); runde.platz = 0; me.down = null; me.vel.set(0, 0, 0); geschehen.zurueck(me.id, m); }
/** Magazine und Vorrat der getragenen Waffen wieder voll (Zombies, nach jeder Welle). */
function auffuellen() { const a = ausruestung(me.inv.slice(0, 2).map(s => s && WEAPONS[s.w] ? s.w : null)); me.inv.forEach(it => { if (it) it.ammo = Math.max(it.ammo, inventar.def(it).mag); }); for (const k in a.am) me.ammo[k] = Math.max(me.ammo[k] || 0, a.am[k]); hudInventory(); }
function die(by, w, place, killerPos, bleedOut, gegner = null) {
  treffer.leeren();
  if (myModel && !me.air) { me.bleedOut = bleedOut; startCollapse(me, myModel.userData.parts, me.yaw, killerPos, me.pos); me.collapse.blick = me.pitch; me.collapse.auge = me.eye; }
  me.deathT = 0; me.wantSpectate = true; me.spectate = null;
  radZu(); me.alive = false; me.seil = null; me.down = null; me.helping = null; clearInventory(); firing = false; me.air = null; if (myGlider) myGlider.visible = false;
  $('death').style.display = 'flex';
  runde.ende = serverNow(); runde.platz = place || 0;
  $('deathtitle').textContent = modus.aktiv ? 'Ausgeschaltet' : place ? `Platz ${place}` : 'Eliminiert';
  $('deathtext').textContent = w === 'aufgabe' ? 'Du hast die Runde verlassen' : TODESART[w] ? TODESART[w] + (by && by !== 'jemand' ? ` · ${by}` : '') : bleedOut ? `Verblutet an einer Wunde von ${by}` : `Eliminiert von ${by}${w && (waffenDef(w) || GEAR[w]) ? ' mit ' + (waffenDef(w) || GEAR[w]).name : ''}`;
  $('deathkarte').innerHTML = gegner?.ausweis ? karteHtml(gegner.name, gegner.ausweis, { clan: clan.kuerzel(gegner.id) }) : ''; // Spielerkarte des Gegners
  if (modus.zombies) $('deathtext').textContent += '. Ab der nächsten Welle bist du wieder dabei';
  document.querySelector('#death .deathkey').style.display = modus.aktiv ? 'none' : '';
  if (!me.collapse) { me.wantSpectate = false; cycleSpectate(1); }
}
// Nach dem Tod (oder am Rundenende) mit Enter zurück in die Lobby. Der Server beendet die Runde sofort,
// wenn kein Mensch mehr lebt; sonst wartet man im Lobby-Bildschirm, bis die anderen fertig sind.
function zurLobby(aufgeben = false) {
  net.send({ t: 'returnLobby', ...(aufgeben && { aufgeben: 1 }) });
  if (game.phase === 'end') $('endhinweis').textContent = 'Warte, bis alle bereit sind. Sonst geht es in wenigen Sekunden automatisch weiter.'; // der Server geht zurück, sobald alle gedrückt haben
  if (game.phase === 'end' || SHOT) return;
  if (isLocked()) document.exitPointerLock();
  stopEmote(); closeWheel(); if (!lobby.visible) lobby.show(); hudParty();
}
/** Leiste zum beobachteten Spieler, mehrmals je Sekunde aufgefrischt (update) */
function zuschauerLeiste() {
  const r = !me.alive && me.spectate != null ? remotes.get(me.spectate) : null; if (!r) { zuschauer.aus(); return; }
  const ziele = zuschauZiele([...remotes.values()], isMate, modus.wieder > 0); zuschauer.zeige(r, { n: ziele.length, i: Math.max(0, ziele.indexOf(r)), freund: isMate(r), jetzt: serverNow() });
}
function cycleSpectate(dir) {
  const ziele = zuschauZiele([...remotes.values()], isMate, modus.wieder > 0), r = naechstesZiel(ziele, me.spectate, dir);
  me.spectate = r ? r.id : null;
  zuschauerLeiste();
}
function bleedTrail(ent, pos, dt) {
  ent.trailT = (ent.trailT || 0) - dt; if (ent.trailT > 0) return;
  const heavy = ent.bleed.heavy; ent.trailT = (heavy ? 0.22 : 0.55) * (0.7 + Math.random() * 0.6);
  blood.splat(pos.x + (Math.random() - 0.5) * 0.5, pos.y + 0.5, pos.z + (Math.random() - 0.5) * 0.5, heavy ? 0.1 + Math.random() * 0.12 : 0.05 + Math.random() * 0.07);
}
function hudBleed() {
  $('bleedind').innerHTML = (me.alive && me.bleed.heavy ? '<span class="heavy">Starke Blutung</span>' : '') + (me.alive && me.bleed.light ? '<span>Leichte Blutung</span>' : '');
}
let heartT = 0;
function updateBodyFx(dt, t) {
  // Behandlung: Fortschrittsbalken
  const mb = $('medbar');
  if (me.using) { mb.style.display = 'block'; mb.firstChild.style.width = (100 * me.using.t / me.using.dur) + '%'; mb.lastChild.textContent = `${MEDS[me.using.kind].name} … ${(me.using.dur - me.using.t).toFixed(1)} s`; }
  else mb.style.display = 'none';
  // wenig Leben: Farben verblassen, Ränder dunkel, Herzschlag
  const low = me.alive && game.phase !== 'lobby' ? Math.max(0, (40 - me.hp) / 40) : 0;
  const dead = !me.alive && me.deathT >= 0 && me.deathT < 3.2 ? Math.min(1, me.deathT / 2) : 0;
  const f = Math.max(low, dead);
  renderer.domElement.style.filter = f > 0.01 ? `saturate(${1 - f * 0.85}) brightness(${1 - dead * 0.45})` : '';
  $('lowhp').style.opacity = Math.max(low * (0.55 + 0.25 * Math.sin(t * (4 + low * 4))), dead * 0.9);
  if (low > 0.2 && me.alive) { heartT -= dt; if (heartT <= 0) { heartT = 1.1 - low * 0.45; sound.heartbeat && sound.heartbeat(low); } }
}
function hurtFlash(zone) { const v = $('vignette'); v.classList.toggle('zone', !!zone); v.classList.remove('show'); void v.offsetWidth; v.classList.add('show'); if (!zone) sound.hurt(); }
let sendT = 0;
function sendState(dt) {
  if (wiederholung.aktiv) return; sendT += dt; if (sendT < 1 / 15) return; sendT = 0;
  const w = me.down || fahrzeuge.belegt ? null : inHand(), { inv, xs, wx } = inventar.netz();
  net.send({ t: 'state', s: { p: [+me.pos.x.toFixed(2), +me.pos.y.toFixed(2), +me.pos.z.toFixed(2)], y: +me.yaw.toFixed(3), pi: +me.pitch.toFixed(3), po: currentPose(), w,
    ...(w && wx), inv, xs, am: me.ammo, md: me.meds, gr: gear.stateList(), u: me.using ? 1 : 0, rl: me.reloadT > 0 ? 1 : 0, lu: inLuft() ? 1 : 0, mi: nahverkehr.lage() } });
}
/** Sprung oder Sturz (kurze Aussetzer an Stufen zählen nicht). */
const inLuft = () => me.alive && !me.grounded && !me.air && !me.swimming && !me.mantle && !me.down && clockT - me.lastGround > 0.1;
/** Ab etwa einem Drittel des Anlaufs sieht und hört man Rennen statt Gehen. */
const laeuft = () => me.sprint && anlauf.anteil > 0.35;
function currentPose() {
  if (!me.alive) return 'dead';
  if (me.down) return me.moving ? 'downCrawl' : 'down';
  if (me.sitz) return 'sitz';
  if (me.air) return me.air;
  if (me.seil) return 'seil';
  if (me.emote) return 'emote:' + me.emote.id;
  if (me.helping || modus.kauf?.handelt() || geschehen.handelt()) return 'crouch';
  if (me.mantle) return 'crouch';
  if (me.sliding) return 'slide';
  if (haltung.jetzt === 'prone') return 'prone';
  if (haltung.jetzt === 'crouch') return me.moving ? 'crouchWalk' : 'crouch';
  if (me.ads) return 'aim';
  if (me.moving) return laeuft() ? 'run' : 'walk';
  return 'idle';
}

// ---------- Absprung & Gleiten ----------
function jumpFromAirship() {
  const b = busState(); if (!b || !b.started) return;
  const off = jumpPoint.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), b.yaw);
  me.pos.set(b.x + off.x, b.y - 3, b.z + off.z);
  // Am Ende der Route ohne selbst gewählte Blickrichtung zurück zur Insel.
  if (b.k>.74 && Math.cos(me.yaw-b.yaw)>.99) me.yaw=Math.atan2(b.x,b.z);
  const dir = new THREE.Vector3(-Math.sin(me.yaw), 0, -Math.cos(me.yaw));
  me.vel.set(dir.x * 20, -4, dir.z * 20);
  me.air='fall'; me.grounded=false; me.jumpBuf=-1; me.swimming=false;
  me.pitch=Math.min(-.24,me.pitch);
  sound.whoosh();
}
function deployGlider() {
  if (me.air !== 'fall') return;
  me.air='glide'; me.jumpBuf=-1;
  me.vel.y=Math.max(-13,me.vel.y);
  sound.whoosh();
}
function updateAirborne(dt) {
  const ground = Math.max(heightAt(me.pos.x, me.pos.z), WATER_LEVEL);
  const above = me.pos.y - ground;
  fwd.set(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)); right.set(-fwd.z, 0, fwd.x);
  wish.set(0, 0, 0);
  if (keys.KeyW || keys.ArrowUp) wish.add(fwd); if (keys.KeyS || keys.ArrowDown) wish.sub(fwd); if (keys.KeyD || keys.ArrowRight) wish.add(right); if (keys.KeyA || keys.ArrowLeft) wish.sub(right);
  if (wish.lengthSq()) wish.normalize();
  if (me.air === 'fall') {
    const dive = Math.max(0, -me.pitch - 0.3) / 1.2; // nach unten schauen = schneller fallen
    // Ohne Eingabe in Blickrichtung weiterfliegen, mit WASD seitlich ausbrechen.
    if (!wish.lengthSq()) wish.copy(fwd);
    const vTarget = -(19 + dive * 33), hMax = 29 + dive * 7;
    me.vel.y += (vTarget - me.vel.y) * Math.min(1, 2 * dt);
    me.vel.x += (wish.x * hMax - me.vel.x) * Math.min(1, 1.2 * dt); me.vel.z += (wish.z * hMax - me.vel.z) * Math.min(1, 1.2 * dt);
    const roof=above<85 ? col.floorBelow(me.pos.x,me.pos.y,me.pos.z,48) : null;
    if (above <= 48 || roof!=null) deployGlider();
  } else {
    const fwdSpeed = keys.KeyS ? 7 : keys.KeyW ? 16 : 12;
    const target = fwd.clone().multiplyScalar(fwdSpeed).addScaledVector(right, ((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)) * 6);
    me.vel.x += (target.x - me.vel.x) * Math.min(1, 1.5 * dt); me.vel.z += (target.z - me.vel.z) * Math.min(1, 1.5 * dt);
    me.vel.y += ((keys.KeyS ? -3.5 : keys.KeyW ? -7 : -5) - me.vel.y) * Math.min(1, 3 * dt);
  }
  me.pos.addScaledVector(me.vel, dt);
  const res = col.capsule(me.pos, 1.8, R); me.pos.x += res.dx; me.pos.y += res.dy; me.pos.z += res.dz;
  const g = heightAt(me.pos.x, me.pos.z);
  const landed = res.ground || me.pos.y <= g || (g < WATER_LEVEL - 1.2 && me.pos.y < WATER_LEVEL - 1);
  if (landed) { me.jumpBuf=-1; me.lastGround=clockT; sound.land(); me.pos.y = Math.max(me.pos.y, g); me.air = null; me.vel.y = 0; me.vel.multiplyScalar(0.3); me.grounded = true; }
  const lim = extraMap()?.arena?.grenze || WORLD_SIZE / 2 - 5; me.pos.x = Math.max(-lim, Math.min(lim, me.pos.x)); me.pos.z = Math.max(-lim, Math.min(lim, me.pos.z));
  haltung.setze('stand'); anlauf.halten(Math.hypot(me.vel.x, me.vel.z), true); blickruhe.null(); me.eye = haltung.auge; me.surface = { name: me.air === 'fall' ? `Freier Fall · ${Math.round(above)} m` : me.air === 'glide' ? `Gleiten · ${Math.round(above)} m` : 'Gelandet' };
}

// ---------- Bewegung (Quake/Source-artig: Bodenreibung, Luftsteuerung, Bunny-Hopping) ----------
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), wish = new THREE.Vector3();
const JUMP_V = 6.6, GRAVITY = 20, FRICTION = 6, STOP_SPEED = 1.6, GROUND_ACCEL = 11, AIR_ACCEL = 14, AIR_CAP = 0.9, MAX_HSPEED = 16;
function accelerate(wd, wishspeed, accel, dt, cap = Infinity) {
  const cur = me.vel.x * wd.x + me.vel.z * wd.z; const add = Math.min(wishspeed, cap) - cur; if (add <= 0) return;
  const acc = Math.min(accel * dt * wishspeed, add); me.vel.x += acc * wd.x; me.vel.z += acc * wd.z;
}
function friction(dt, k) {
  const sp = Math.hypot(me.vel.x, me.vel.z); if (sp < 1e-4) return;
  const drop = Math.max(sp, STOP_SPEED) * FRICTION * k * dt; const ns = Math.max(0, sp - drop) / sp; me.vel.x *= ns; me.vel.z *= ns;
}
function tryMantle() {
  if (me.stance === 'prone' || me.swimming) return false;
  const f = new THREE.Vector3(-Math.sin(me.yaw), 0, -Math.cos(me.yaw));
  let hit = null; const o = new THREE.Vector3();
  for (const hy of [0.3, 0.55, 0.8, 1.05, 1.3]) for (const sd of [-0.25, 0, 0.25]) {
    o.set(me.pos.x - f.z * sd, me.pos.y + hy, me.pos.z + f.x * sd); const h = col.raycast(o, f, 1.0);
    if (h && (!hit || h.distance < hit.distance)) hit = h;
  }
  if (!hit || hit.tuer != null) { me.mdbg = 'nohit'; return false; } // geschlossene Türen sind keine Kante
  let ax, az, top = null; // hinter der Kante stehen; bei dünnen Wänden (Fensterbank) direkt darauf
  for (const tief of [0.45, 0.16]) { ax = me.pos.x + f.x * (hit.distance + tief); az = me.pos.z + f.z * (hit.distance + tief); top = col.floorBelow(ax, me.pos.y + 2.2, az, 2.2); if (top != null && top - me.pos.y >= 0.45) break; }
  if (top == null) { me.mdbg = 'notop'; return false; }
  const hgt = top - me.pos.y; if (hgt < 0.45 || hgt > 1.95) { me.mdbg = 'h' + hgt.toFixed(2); return false; }
  const tgt = new THREE.Vector3(ax, top + 0.02, az); const r = col.capsule(tgt, 1.2, R * 0.9);
  if (Math.abs(r.dx) + Math.abs(r.dz) > 0.05 || r.dy < -0.02) { me.mdbg = 'blocked'; return false; }
  if (me.stance === 'stand') { const s = col.capsule(tgt, STANCE.stand.h, R * 0.9); if (s.dy < -0.02 || Math.hypot(s.dx, s.dz) > 0.05) me.stance = 'crouch'; } // oben ist kein Platz zum Stehen
  me.mantle = { from: me.pos.clone(), to: tgt, t: 0, dur: 0.22 + hgt * 0.12, hgt }; me.vel.set(0, 0, 0); me.sliding = false;
  sound.mantle(); return true;
}
function updateMovement(dt) {
  fwd.set(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)); right.set(-fwd.z, 0, fwd.x);
  wish.set(0, 0, 0);
  if (me.alive && !me.down?.revive) { // wem gerade aufgeholfen wird, der bleibt liegen
    if (keys.KeyW || keys.ArrowUp) wish.add(fwd); if (keys.KeyS || keys.ArrowDown) wish.sub(fwd);
    if (keys.KeyD || keys.ArrowRight) wish.add(right); if (keys.KeyA || keys.ArrowLeft) wish.sub(right);
  }
  if (wish.lengthSq()) wish.normalize();
  me.moving = wish.lengthSq() > 0;

  if (me.fly) {
    const sp = keys.ShiftLeft ? 160 : 55; me.pos.addScaledVector(wish, sp * dt);
    if (keys.Space) me.pos.y += sp * dt; if (keys.KeyQ) me.pos.y -= sp * dt;
    me.pos.y = Math.max(me.pos.y, heightAt(me.pos.x, me.pos.z)); me.grounded = false; me.surface = { name: 'Erkundungsflug' };
    return;
  }
  if (interaktiv.bewege(dt)) return; // Seilwinde/Seilrutsche
  if (me.mantle) {
    const m = me.mantle; m.t += dt; const k = Math.min(1, m.t / m.dur);
    const weich = (q) => q * q * (3 - 2 * q), up = weich(Math.min(1, k * 1.6)), fw = weich(Math.max(0, (k - 0.35) / 0.65));
    haltung.h = haltung.vorschau(me.stance, dt); // unter niedrigen Decken schon beim Hochziehen ducken
    me.pos.set(m.from.x + (m.to.x - m.from.x) * fw, m.from.y + (m.to.y - m.from.y) * up, m.from.z + (m.to.z - m.from.z) * fw);
    if (k >= 1) { me.mantle = null; me.vel.copy(fwd).multiplyScalar(3); me.grounded = true; }
    return;
  }

  const ground = heightAt(me.pos.x, me.pos.z);
  me.swimming = ground < -1.2 && me.pos.y < WATER_LEVEL - 0.9;
  me.surface = surfaceAt(me.pos.x, me.pos.y, me.pos.z, me.onFloor);
  me.sprint = !!(keys.ShiftLeft || keys.ShiftRight) && me.stance === 'stand' && wish.dot(fwd) > 0.3 && !me.ads && !me.swimming && me.reloadT <= 0 && !me.using && !me.bleed.heavy;

  // Sprung: Puffer (kurz vor der Landung gedrückt) und Coyote-Zeit (kurz nach Verlassen der Kante)
  const wantJump = me.alive && me.jumpBuf > 0 && clockT - me.jumpBuf < 0.15;
  const umgebung = me.surface.mult * (me.ads ? 0.6 : 1) * (me.using ? 0.45 : 1) * (me.hp < 30 && !me.down ? 0.75 : 1) * (haltMesser() && !me.down ? MESSER_TEMPO : 1) * gear.speedMult();
  if (!me.grounded || me.sliding) anlauf.halten(Math.hypot(me.vel.x, me.vel.z), me.sprint || me.sliding);
  const canGroundJump = me.grounded || (clockT - me.lastGround < 0.1 && !me.jumped);
  let jumpedNow = false;
  if (wantJump && !me.swimming) {
    if (me.grounded && me.jumpBuf > 0 && clockT - me.jumpBuf < 0.15 && tryMantle()) { me.jumpBuf = -1; return; }
    if (canGroundJump && me.vel.y <= 0.5) {
      if (me.stance === 'prone') { setStance('crouch'); keys.Space = false; me.jumpBuf = -1; }
      else {
        if (me.stance === 'crouch' && !me.sliding) setStance('stand');
        me.vel.y = JUMP_V; me.grounded = false; me.jumped = true; jumpedNow = true; me.jumpBuf = -1;
        if (me.sliding) { me.sliding = false; me.stance = 'stand'; } // Slide-Hop behält das Tempo
        const hs = Math.hypot(me.vel.x, me.vel.z); if (hs > 7) { me.vel.x *= 0.98; me.vel.z *= 0.98; } // Bunny-Hop: leichter Verlust pro Sprung
      }
    } else if (!me.grounded && me.jumpBuf > 0 && clockT - me.jumpBuf < 0.05) { if (!tryMantle() && gear.tryAirJump()) me.jumpBuf = -1; } // in der Luft: Kante greifen oder Doppelsprung (Federstiefel)
  }

  if (me.sliding) {
    me.slideT += dt;
    const sp = Math.hypot(me.vel.x, me.vel.z) || 1; const sdx = me.vel.x / sp, sdz = me.vel.z / sp;
    const dh = (heightAt(me.pos.x + sdx * 0.6, me.pos.z + sdz * 0.6) - ground) / 0.6;
    const ns = Math.min(22, Math.max(0, sp + (-dh * 14 - 6.5) * dt));
    me.vel.x = sdx * ns; me.vel.z = sdz * ns;
    accelerate(wish, 2, 3, dt); // leicht lenken
    if (ns < 2.5 || (me.slideT > 1.3 && dh > -0.15)) { me.sliding = false; me.stance = 'crouch'; }
  } else if (me.swimming) {
    friction(dt, 0.6); accelerate(wish, 2.6, 6, dt);
  } else if (me.grounded && !jumpedNow) {
    let slopeF = 1;
    if (me.moving && me.surface !== SURFACES.floor) {
      const dh = (heightAt(me.pos.x + wish.x * 0.6, me.pos.z + wish.z * 0.6) - ground) / 0.6;
      slopeF = dh > 0 ? (dh > 1.5 ? 0 : Math.max(0.25, 1 - dh * 0.95)) : 1 + Math.min(-dh, 0.6) * 0.4;
    }
    me.slopeF = slopeF;
    // Sprint baut sich über 0,8 s auf, geduckt und liegend richtet sich das Tempo nach der tatsächlichen Höhe
    const speed = anlauf.update(dt, me.down ? KRIECHEN.tempo : tempoBei(haltung.h), me.sprint && haltung.h > 1.6, me.moving ? Math.hypot(me.vel.x, me.vel.z) / Math.max(0.05, umgebung * slopeF) : 0) * umgebung;
    friction(dt, me.surface.fric);
    accelerate(wish, speed * slopeF, me.down ? KRIECHEN.schub : GROUND_ACCEL, dt);
    if (me.surface !== SURFACES.floor) { // zu steiler Hang: abrutschen
      const [gx, gz] = terrainGrad(me.pos.x, me.pos.z); const sl = Math.hypot(gx, gz);
      if (sl > 1.25) { me.vel.x -= gx / sl * 9 * dt * sl; me.vel.z -= gz / sl * 9 * dt * sl; }
    }
  } else {
    // Luftsteuerung: Strafen + Maus drehen erhöht das Tempo (Bunny-Hopping)
    const wishspeed = STANCE.stand.speed * 1.6;
    accelerate(wish, wishspeed, AIR_ACCEL, dt, AIR_CAP);
    if (Math.hypot(me.vel.x, me.vel.z) < STANCE.stand.speed) accelerate(wish, STANCE.stand.speed, 4, dt); // etwas Luftkontrolle aus dem Stand
  }
  const hs = Math.hypot(me.vel.x, me.vel.z); if (hs > MAX_HSPEED) { me.vel.x *= MAX_HSPEED / hs; me.vel.z *= MAX_HSPEED / hs; }

  if (me.swimming) { me.vel.y += (WATER_LEVEL - 1.2 - me.pos.y) * 6 * dt; me.vel.y *= 0.9; if (keys.Space) me.vel.y = 1.5; me.stance = 'stand'; me.sliding = false; }
  else me.vel.y -= GRAVITY * dt;
  const oldY=me.pos.y, impactSpeed=-me.vel.y;
  me.pos.addScaledVector(me.vel, dt);
  const targetX=me.pos.x, targetZ=me.pos.z;
  const wasGrounded = me.grounded; me.grounded = false;
  const g2 = heightAt(me.pos.x, me.pos.z);
  if (me.pos.y <= g2) { me.pos.y = g2; if (me.vel.y < 0) me.vel.y = 0; me.grounded = true; }
  // Höhe folgt der Haltung. Fehlt beim Aufrichten der Platz nach oben, bleibt man geduckt.
  const hNeu = haltung.vorschau(me.sliding ? 'slide' : me.stance, dt);
  if (hNeu > haltung.h + 1e-5 && haltung.h > 0.59 && !me.sliding && !me.swimming && col.capsule(me.pos, hNeu, R * 0.9).dy < -0.05) {
    if (me.grounded && !me.down) me.stance = haltung.h < 1.15 ? 'prone' : 'crouch';
    haltung.vorschau(me.stance, 0);
  } else haltung.h = hNeu;
  const h = haltung.h;
  const res = col.capsule(me.pos, h, R);
  me.pos.x += res.dx; me.pos.y += res.dy; me.pos.z += res.dz;
  const aufFahrzeug = fahrzeuge.schieben(me.pos, h, me.vel);
  me.onFloor = res.ground || aufFahrzeug;
  if (me.onFloor) { me.grounded = true; if (me.vel.y < 0) me.vel.y = 0; }
  else if (res.dy < -1e-3 && me.vel.y > 0) me.vel.y = 0;
  // Erst prüfen, ob sich eine echte Stufe vor uns befindet. Die Geschwindigkeit
  // erst nach einem fehlgeschlagenen Stufentest an die Wand projizieren.
  const pushH = Math.hypot(res.dx, res.dz);
  let stepped=false;
  if (pushH>1e-4 && wasGrounded && !me.sliding && !me.swimming && !jumpedNow) {
    const st=steige(col,targetX,targetZ,oldY,g2,h,R,res,wish.x,wish.z);
    if (st) {
      me.pos.set(st.x,st.y,st.z); me.onFloor=me.grounded=stepped=true; me.vel.y=0;
      const s=Math.hypot(st.dx,st.dz);
      if (s>1e-4) { const nx=st.dx/s,nz=st.dz/s,into=me.vel.x*nx+me.vel.z*nz; if (into<0) { me.vel.x-=into*nx; me.vel.z-=into*nz; } }
    }
  }
  if (!stepped && pushH>1e-4) {
    const nx=res.dx/pushH,nz=res.dz/pushH,into=me.vel.x*nx+me.vel.z*nz;
    if (into<0) { me.vel.x-=into*nx; me.vel.z-=into*nz; }
  }
  if (pushH>1e-3 && !me.grounded && me.moving && wantJump && tryMantle()) return;
  // Beim Bergabgehen und an Türschwellen den Kontakt halten, ohne Sprünge
  // oder Stürze von Dächern auf den Boden zurückzuziehen.
  if (!me.grounded && wasGrounded && !jumpedNow && !me.swimming && me.vel.y<=0) {
    const st=setzeAuf(col,me.pos.x,me.pos.z,oldY,heightAt(me.pos.x,me.pos.z),h,R);
    if (st) { me.pos.y=st.y; me.vel.y=0; me.grounded=true; me.onFloor=st.gebaut; }
  }
  if (me.grounded) {
    if (!wasGrounded && impactSpeed>3 && clockT-me.lastGround>.14 && !me.swimming) sound.land();
    me.lastGround=clockT; me.jumped=false; gear.landed();
  }
  const lim = extraMap()?.arena?.grenze || WORLD_SIZE / 2 - 5; me.pos.x = Math.max(-lim, Math.min(lim, me.pos.x)); me.pos.z = Math.max(-lim, Math.min(lim, me.pos.z));
  if (me.pos.y < -30) spawnAt({ x: LOBBY.x, z: LOBBY.z });
}
/** Ein Bewegungsschritt samt Auge: Höhe aus der Haltung, dazu gleitet der Blick über Stufen und Stöße hinweg (blickruhe.js). */
function bewegeMitBlick(dt) {
  const { x, y, z } = me.pos, v = Math.hypot(me.vel.x, me.vel.z), auge = me.eye - blickruhe.y; updateMovement(dt);
  if (me.fly) { blickruhe.null(); return; }
  const neu = auge + ((me.swimming ? 1.5 : haltung.auge) - auge) * (1 - Math.exp(-(me.swimming ? 8 : 40) * dt));
  blickruhe.schritt(dt, me.pos.x - x, me.pos.y - y, me.pos.z - z, me.mantle ? Infinity : Math.max(v, Math.hypot(me.vel.x, me.vel.z)), me.grounded && !me.mantle && !me.seil, neu);
  me.eye = neu + blickruhe.y;
}

// ---------- Kamera ----------
const zielPerson = { alive: true, air: null, ads: false, sprint: false, vel: { x: 0, z: 0 } }; // Zoom ohne Tempo: das Sichtfeld rechnet sichtfeld.js
const haltungsBild = new HaltungsBild();
const zustand = { liegen: 0, stuetz: 0, rutsch: 0, hub: 0, zielen: 0, tempo: 0, sprint: 0, ducken: 0, boden: true, laden: null, yaw: 0, pitch: 0, phase: 0, sichtbar: false, t: 0 };
const kV = new THREE.Vector3(), HOCH = new THREE.Vector3(0, 1, 0);
const drehTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const AUGE = { prone: STANCE.prone.eye, down: 0.42, downCrawl: 0.42, crouch: STANCE.crouch.eye, crouchWalk: STANCE.crouch.eye, slide: STANCE.slide.eye, sitz: 0.8 };
/** Blick aus den Augen eines anderen Spielers, geglättet. */
function zuschauen(r, dt, neu) {
  const b = r.blick ??= { yaw: r.yaw, pitch: r.pitch, auge: 1.65, tempo: 0, x: r.cur.x, z: r.cur.z };
  const k = neu ? 1 : 1 - Math.exp(-14 * dt), v = Math.hypot(r.cur.x - b.x, r.cur.z - b.z) / Math.max(dt, 1e-3);
  b.yaw = drehTo(b.yaw, r.yaw, k); b.pitch += (r.pitch - b.pitch) * k; b.auge += ((AUGE[r.pose] ?? 1.65) - b.auge) * (neu ? 1 : 1 - Math.exp(-9 * dt));
  b.tempo += ((neu || v > 60 ? 0 : v) - b.tempo) * (neu ? 1 : 1 - Math.exp(-6 * dt)); b.x = r.cur.x; b.z = r.cur.z;
  camera.position.set(r.cur.x, r.cur.y + b.auge, r.cur.z); camera.rotation.set(b.pitch, b.yaw, 0, 'YXZ'); fahrzeuge.zuschauen(r, camera);
}
/** Tod: Der Blick bleibt am Kopf der fallenden Figur, kippt zur Seite und kommt knapp über dem Boden zur Ruhe. */
function sterben() {
  const c = me.collapse, f = Math.max(0, Math.min(1, (c.t - 0.3) / 0.8)), k = 0.12 * Math.min(1, c.t / 0.35) + 0.88 * f * f, n = c.t - 1.1, ruck = n > 0 && n < 0.45 ? Math.sin(n * 26) * (0.45 - n) * 0.12 : 0;
  myModel.updateMatrixWorld(true); myModel.userData.parts.head.getWorldPosition(kV); kV.y += 0.12;
  const start = Math.min(1, c.t / 0.3); camera.position.set(me.pos.x, me.pos.y + (c.auge ?? 1.65), me.pos.z).lerp(kV, start * start * (3 - 2 * start));
  const boden = Math.max(heightAt(camera.position.x, camera.position.z), me.pos.y - 0.3); camera.position.y = Math.max(camera.position.y, boden + 0.16);
  camera.rotation.set((c.blick ?? 0) * (1 - k) + 0.1 * k + ruck, myModel.rotation.y, (c.side < 0 ? -1 : 1) * 1.22 * k + ruck * 0.6, 'YXZ');
}
function updateCamera(dt, t) {
  const lebt = me.alive, def = lebt ? currentWeapon()?.def : null, tempo = Math.hypot(me.vel.x, me.vel.z);
  if (lebt) haltungsBild.update(dt, me.sitz ? STANCE.stand.h : haltung.h, me.sliding);
  const r = !lebt && !(me.collapse && me.deathT >= 0 && me.deathT < 3.2) && me.spectate ? remotes.get(me.spectate) : null, vorher = me.zuschau; me.zuschau = r ? r.id : null;
  // Bildwinkel: Zieloptik × Tempo
  zielPerson.alive = lebt; zielPerson.air = me.air; zielPerson.ads = me.ads;
  const zoomFov = aimView.update(dt, zielPerson, def), { scoped, blend } = aimView;
  if (r) { sichtfeld.update(dt, r.blick?.tempo || 0, 1.8, r.pose === 'fall' ? 'fall' : 'luft'); }
  else if (me.sitz && lebt) sichtfeld.update(dt, fahrzeuge.tempo * 0.5, 1.8, fahrzeuge.tempo > 5 ? 'gleiten' : 'ruhe');
  else sichtfeld.update(dt, me.air === 'fall' ? me.vel.length() : tempo, haltung.h, !lebt || me.fly || me.air === 'bus' || me.mantle || me.swimming ? 'ruhe' : me.air === 'fall' ? 'fall' : me.air ? 'gleiten' : me.sliding ? 'rutschen' : me.grounded ? 'boden' : 'luft');
  camera.fov = sichtfeld.winkel(zoomFov, BASE_FOV, blend); camera.updateProjectionMatrix();
  // Standort: immer im Auge
  const lauf = me.grounded && me.moving && !me.sliding && !me.fly ? Math.min(1, tempo / 5) * (1 - blend * 0.9) : 0, ph = me.stepPhase || 0;
  me.wippen = (me.wippen || 0) + (lauf - (me.wippen || 0)) * (1 - Math.exp(-10 * dt));
  if (r) zuschauen(r, dt, vorher !== r.id);
  else if (!lebt && me.collapse && myModel) sterben();
  else if (me.sitz) fahrzeuge.kamera(camera);
  else if (me.air === 'bus' && game.bus) {
    const b = busState(); airship.position.set(b.x, b.y, b.z); airship.rotation.y = b.yaw; me.pos.set(b.x, b.y, b.z);
    kabinenOrt(me.id, kabinenTeam(), b, dt, camera.position); camera.position.y += airship.userData.augen + Math.sin(t * 0.9) * 0.03; camera.rotation.set(me.pitch, me.yaw, Math.sin(t * 0.7) * 0.006, 'YXZ');
  } else {
    const w = me.wippen * grafik.bildwerte.wippen, sp = 1 + anlauf.anteil * 0.7, wind = me.air === 'fall' ? Math.min(1, me.vel.length() / 50) : 0;
    camera.position.set(me.pos.x + blickruhe.x + Math.cos(me.yaw) * Math.sin(ph) * 0.014 * w * sp, me.pos.y + (me.fly ? 1.7 : me.eye) + Math.cos(ph * 2) * 0.016 * w * sp, me.pos.z + blickruhe.z - Math.sin(me.yaw) * Math.sin(ph) * 0.014 * w * sp);
    if (!me.air && !me.fly && !me.seil && !modus.surf) abstand.halte(dt, camera.position, col, heightAt);
    const seite = me.air === 'glide' ? me.vel.x * Math.cos(me.yaw) - me.vel.z * Math.sin(me.yaw) : 0;
    camera.rotation.set(me.pitch + Math.sin(t * 31) * 0.004 * wind, me.yaw + Math.sin(t * 23) * 0.003 * wind, Math.sin(ph) * 0.004 * w * sp - seite * 0.012 + haltungsBild.roll + Math.sin(t * 17) * 0.005 * wind, 'YXZ');
  }
  // Waffe und eigener Körper
  egoWaffeWaehlen(r);
  const z = zustand; z.t = t; z.zielen = r ? (r.pose === 'aim' ? 1 : 0) : blend; z.tempo = r ? r.blick.tempo : tempo; z.sprint = r ? (r.pose === 'run' ? 1 : 0) : me.reloadT > 0 || !me.sprint || modus.surf ? 0 : anlauf.anteil; // im Surf-Parcours bleibt das Messer oben, damit man es im Lauf ansehen kann
  if (r) haltungsBild.update(dt, r.pose === 'sitz' ? STANCE.stand.h : hoeheZumAuge(r.blick.auge), r.pose === 'slide');
  z.ducken = haltungsBild.ducken; z.liegen = haltungsBild.liegen; z.stuetz = haltungsBild.stuetz; z.rutsch = haltungsBild.rutsch; z.hub = haltungsBild.hub; z.boden = r ? true : me.grounded; z.yaw = r ? r.blick.yaw : me.yaw; z.pitch = r ? r.blick.pitch : me.pitch;
  z.phase = r ? (r.phase = ((r.phase || 0) + r.blick.tempo * dt * 2.2) % (2 * Math.PI)) : ph; z.laden = !r && me.reloadT > 0 && me.reloadDur ? 1 - me.reloadT / me.reloadDur : null;
  z.sichtbar = r ? !!r.wid && r.alive && !r.emoteKey && !['fall', 'glide', 'bus', 'down', 'downCrawl'].includes(r.pose) : lebt && !scoped && !me.down && !me.air && !me.emote && !me.fly && !me.mantle && !me.seil && !me.swimming && !fahrzeuge.belegt;
  if (r && z.zielen !== me.fremdZiel) { me.fremdZiel = (me.fremdZiel ?? 0) + (z.zielen - (me.fremdZiel ?? 0)) * (1 - Math.exp(-14 * dt)); z.zielen = me.fremdZiel; }
  egoWaffe.update(dt, z);
  grafik.ziel = !r && scoped ? 0 : z.zielen; grafik.unterWasser = camera.position.y < WATER_LEVEL && heightAt(camera.position.x, camera.position.z) < WATER_LEVEL;
  koerper(!lebt ? (me.collapse && me.inMatch !== false ? (r ? 'voll' : 'schatten') : 'aus') : me.fly || me.air === 'bus' ? 'aus' : me.sitz ? (fahrzeuge.belegt ? 'emote' : 'ego') : me.emote || me.seil || me.air === 'glide' ? 'emote' : me.down || me.sliding || me.swimming || me.mantle || me.air === 'fall' || haltung.h < 1 ? 'schatten' : 'ego');
  $('scope').style.display = scoped && me.alive ? 'block' : 'none';
  const label = me.ads && def ? String(def.zoom).replace('.', ',') + '×' : '';
  if ($('magnification').textContent !== label) $('magnification').textContent = label;
}

// ---------- Niederschlagen & Wiederbeleben (Teamrunden) ----------
let helpTarget = null;
const nameOf = (id) => id === me.id ? me.name : remotes.get(id)?.name || 'jemand';
function onDownMsg(m) {
  const now = serverNow(), ent = m.id === me.id ? me : remotes.get(m.id); if (!ent) return;
  if (m.t === 'down') {
    const first = !ent.down;
    ent.down = { ...(ent.down || {}), until: m.until, total: DOWN_TIME }; ent.hp = 0; ent.shield = 0;
    if (ent === me && first) {
      hudHealth(); stopHelp(); me.using = null; me.reloadT = 0; me.burst = 0; firing = fireHeld = false;
      me.sliding = false; me.stance = 'prone';
      toast(`Niedergeschlagen von ${nameOf(m.by)} – warte auf Hilfe!`, '#ff6b5b');
    } else if (ent === me) hurtFlash(false);
    else if (first && isMate(ent)) toast(`${ent.name} ist am Boden – ${Tasten.taste('KeyE')} halten zum Wiederbeleben`, '#ff6b5b');
    else if (first && m.by === me.id) toast(`Du hast ${ent.name} niedergeschlagen`, '#f5a623');
  } else if (m.t === 'reviving') {
    if (!ent.down) return;
    ent.down.revive = m.by ? { by: m.by, name: nameOf(m.by), start: m.until - REVIVE_MS, until: m.until } : null;
    if (m.by === me.id) me.helping = { id: m.id, name: ent.name, start: m.until - REVIVE_MS, until: m.until };
    else if (me.helping && me.helping.id === m.id) me.helping = null;
  } else {
    ent.down = null; ent.hp = m.hp;
    if (me.helping && me.helping.id === m.id) { me.helping = null; helpTarget = null; }
    if (ent === me) { hudHealth(); setStance('crouch'); toast(m.by ? `${nameOf(m.by)} hat dich wiederbelebt` : 'Welle überstanden, du bist wieder auf den Beinen', '#7fd88a'); }
    else if (m.by === me.id) { runde.werte.geholfen++; toast(`Du hast ${ent.name} wiederbelebt`, '#7fd88a'); }
  }
}
// E halten neben einem niedergeschlagenen Teammitglied
function startHelp() {
  if (!me.alive || me.down || me.air || me.sitz || game.phase !== 'match') return false;
  const r = findDownedMate(me.pos, remotes, isMate); if (!r) return false;
  helpTarget = r.id; net.send({ t: 'revive', target: r.id }); return true;
}
function stopHelp() {
  if (helpTarget == null && !me.helping) return;
  helpTarget = null; me.helping = null; if (net) net.send({ t: 'reviveStop' });
}
function updateHelp(pr) {
  if (helpTarget != null) {
    const r = remotes.get(helpTarget);
    if (!keys.KeyE || !r || !r.down || !r.alive || !me.alive || me.down || r.cur.distanceTo(me.pos) > 2.6) stopHelp();
  }
  if (me.helping || !me.alive || me.down || me.air || me.sitz || game.phase !== 'match') return;
  const r = findDownedMate(me.pos, remotes, isMate);
  if (r && !r.down.revive) { pr.innerHTML = `${kbd('KeyE')} halten: <b style="color:#7fd88a">${esc(r.name)}</b> wiederbeleben`; pr.style.display = 'block'; }
}
function hudRevive() {
  const team = (modus.zombies || !modus.aktiv && game.teamSize > 1) && game.phase === 'match' && me.inMatch;
  const mates = team ? [...remotes.values()].filter(r => isMate(r) && r.inMatch !== false).map(r => ({ name: r.name, alive: r.alive, down: r.down, hp: r.hp, css: teamCss(r.team) })) : [];
  updateReviveHud(me, serverNow(), mates, mates.length > 0);
}

// ---------- Hauptschleife ----------
const clock = new THREE.Timer(); clock.connect(document); let clockT = 0;
function update(dt, t) {
  busZeit = serverNow();
  messung.teil('bewegung'); clockT = t; killcam.schritt(); dt *= wiederholung.schritt(); /* Zeitlupe im Play of the Game und in der Killcam */ if (ehrung.aktiv) { for (const k in keys) keys[k] = false; firing = fireHeld = adsHeld = false; }
  // Zielen unterbricht einen Sprint, auch bei weiter gedrückter Umschalttaste.
  me.ads = canAim(me, adsHeld && !me.down && !me.seil && !fahrzeuge.belegt, currentWeapon()?.def);
  fahrzeuge.schritt(dt, t); if (!wiederholung.aktiv) { nahverkehr.schritt(); rolltreppen.schritt(dt); }
  if (me.alive && me.id && !me.sitz) {
    if (me.air === 'bus') { const b = busState(); if (b && b.k >= .83) jumpFromAirship(); }
    else if (me.air) {
      const steps=Math.max(1,Math.ceil(dt*120));
      for(let i=0;i<steps && me.air;i++) updateAirborne(dt/steps);
    }
    else {
      const steps=Math.max(1,Math.ceil(dt*90));
      const x=me.pos.x,z=me.pos.z;
      if (modus.surf) { modus.surf.bewege(dt, keys, t); anlauf.tempo = Math.min(modus.surf.lauf.tempo, STANCE.stand.speed * 1.6); wish.set(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)); fwd.copy(wish); } // Surf-Parcours: eigene Bewegung
      else if (!modus.still()) for(let i=0;i<steps;i++) bewegeMitBlick(dt/steps); // Countdown der Spielarten
      modus.kauf?.halten(me.pos); geschehen.halten(me.pos);
      const distance=Math.min(Math.hypot(me.pos.x-x,me.pos.z-z), modus.surf ? 7.7*dt : Infinity);
      me.moving=me.moving && distance>.1*dt;
      if (me.inMatch && game.phase === 'match') runde.werte.strecke(distance);
      if (me.grounded && me.moving) {
        const stride=haltung.jetzt!=='stand'?1.85:2.9+1.7*(me.sprint?anlauf.anteil:0);
        const direction=wish.dot(fwd)<-.5?-1:1;
        const before=me.stepPhase||0;
        me.stepPhase=((me.stepPhase||0)+direction*distance*2*Math.PI/stride)%(2*Math.PI);
        if (Math.floor(before/Math.PI)!==Math.floor(me.stepPhase/Math.PI) && !me.swimming) sound.ownStep(laeuft()?'run':haltung.jetzt==='stand'?'walk':'crouch');
      }
    }
  }
  // Waffe
  const w = currentWeapon();
  if (me.reloadT > 0) { me.reloadT -= dt; if (me.reloadT <= 0) { me.reloadT = 0; finishReload(); } }
  me.ads = canAim(me, adsHeld && !me.down && !me.seil && !fahrzeuge.belegt, w?.def);
  updateCamera(dt, t); wiederholung.kamera(camera); gear.applyShake(dt); camera.updateMatrixWorld(); treffer.update(dt); sound.setListener(camera); truhenklang.schritt(kistenSicht.bei(camera.position.x, camera.position.z), !wiederholung.aktiv);

  // Modelle
  messung.teil('figuren');
  if (myModel) {
    myModel.position.copy(me.pos); myModel.rotation.set(0, me.yaw, 0);
    if (me.emote && (me.moving || !canEmote() || me.stance !== 'stand' || firing || me.ads)) stopEmote();
    const pose = currentPose();
    if (me.collapse) { meinLeben = null; updateCollapse(me, myModel.userData.parts, myModel, dt, me.bleedOut); } else {
      if (meinLeben?.parts !== myModel.userData.parts) meinLeben = new Leben(myModel.userData.parts, me.id, { ruhig: true });
      LAGE.pose = pose; LAGE.pitch = 0; LAGE.laden = me.reloadT > 0; LAGE.luft = inLuft();
      meinLeben.schritt(dt, lageVon(LAGE, me.pos, me.vel.x * dt, me.vel.y * dt, me.vel.z * dt, me.yaw, true));
      if (me.seil) meinLeben.fremd(dt, 'seil', () => poseSeil(myModel.userData.parts, posePlayer, t)); else if (me.emote) meinLeben.fremd(dt, pose, () => playEmote(myModel.userData.parts, me.emote.id, nowS() - me.emote.t0)); else meinLeben.pose(dt, pose);
    }
    if (me.sitz && me.alive) fahrzeuge.meineFigur(myModel, myModel.userData.parts, !!me.inv[me.slot]); else if (me.alive) koerperAnsAuge(); if (me.seil) interaktiv.greifeSelbst(myModel.userData.parts);
    zeigeGleiter(myGlider, pose === 'glide', dt, t);
    if (bodyWeapon) bodyWeapon.visible = !me.down && !(me.sitz && !me.inv[me.slot]) && !fahrzeuge.belegt && !me.emote && !me.air && !me.seil;
  }
  // Schussrichtung und Mündung aus dem aktuellen Bild übernehmen.
  me.fireCd -= dt;
  if (w && me.alive) {
    const d = w.def;
    if (me.burst > 0) { if (me.fireCd <= 0) { if (fire()) { me.burst--; me.fireCd = me.burst ? 0.07 : 1 / d.rps; } else me.burst = 0; } }
    else if ((firing || (fireHeld && d.auto)) && me.fireCd <= 0) { if (d.burst) me.burst = d.burst; else if (fire()) me.fireCd = 1 / d.rps; firing = false; }
  }
  nahkampf.schritt(dt, me.alive && haltMesser(), firing || fireHeld, adsHeld);
  if (!fireHeld) firing = false;

  if (me.alive && (me.bleed.light || me.bleed.heavy)) bleedTrail(me, me.pos, dt);
  if (!me.alive && me.deathT >= 0) { me.deathT += dt; if (me.deathT > 3.2 && me.spectate == null && me.wantSpectate) { me.wantSpectate = false; cycleSpectate(1); } }
  if (!me.alive && (me.leisteT = (me.leisteT || 0) - dt) <= 0) { me.leisteT = 0.2; zuschauerLeiste(); }
  if (rad.offen && !me.alive) radZu();
  if (!me.alive && !me.wantSpectate && game.phase === 'match' && !wiederholung.aktiv) { // beobachteter Spieler gefallen oder ein Mitspieler wieder da: weiterschalten
    if (zuschauErlaubt(remotes.get(me.spectate), [...remotes.values()], isMate, modus.wieder > 0)) me.zuschauT = 0;
    else if ((me.zuschauT = (me.zuschauT || 0) + dt) > 1.5) { me.zuschauT = 0; cycleSpectate(1); }
  }
  updateMed(dt); blood.update(dt); updateBodyFx(dt, t); hudRevive();
  lodFrame++; const lodZoom = Math.tan(camera.fov * Math.PI / 360) / Math.tan(BASE_FOV * Math.PI / 360) / sichtfeld.weite;
  gleiterBau = 2; let nahe = 0; const vorn = camera.getWorldDirection(blickrichtung), auge = camera.position, gross = remotes.size > 40 && !!modus.aktiv; // Spielarten mit vielen Bots: auch das eigene Team ist dann eine Menge
  const schiff = game.bus && game.phase === 'match' ? busState() : null, imSchiff = schiff && !schiff.done ? kabinenTeam() : null; if (imSchiff) { airship.position.set(schiff.x, schiff.y, schiff.z); airship.rotation.y = schiff.yaw; }
  for (const r of remotes.values()) {
    const kab = !!imSchiff && r.pose === 'bus' && r.alive && r.inMatch && isMate(r); // eigenes Team in der Kabine: fester Stehplatz statt gemeldeter Schiffsmitte
    if (kab) { kabinenOrt(r.id, imSchiff, schiff, dt, r.cur); r.tgt.copy(r.cur); if (r.bot) r.yaw = kabine.botBlick(r.id, kabine.ort(r.id, imSchiff, 0), schiff.yaw, t); }
    const ox = r.cur.x, oy = r.cur.y, oz = r.cur.z;
    if (r.alive) r.cur.lerp(r.tgt, Math.min(1, 12 * dt)); r.root.position.copy(r.cur);
    const pose = !r.alive ? 'dead' : kab ? 'idle' : r.pose;
    // Weit außer Sicht: nur mitführen, nichts bewegen
    if (r.fernAb && r.alive && r.wasAlive && !r.collapse && (lodFrame + Math.abs(r.id)) % 10) { r.dreh = r.yaw; continue; }
    // Drehung kommt nur 10–15-mal je Sekunde an und wird geglättet, sonst ruckt die Figur
    r.dreh = r.dreh === undefined ? r.yaw : drehTo(r.dreh, r.yaw, 1 - Math.exp(-16 * dt)); r.root.rotation.set(0, r.dreh, 0);
    LAGE.pose = pose; LAGE.pitch = r.pitch * 0.8; LAGE.laden = !!r.rl; LAGE.luft = r.luft;
    r.leben.schritt(dt, lageVon(LAGE, r.cur, r.cur.x - ox, r.cur.y - oy, r.cur.z - oz, r.dreh, r.lodShadow !== false && r.root.visible)); remoteSteps(r); r.poseDt = (r.poseDt || 0) + dt;
    if (r.wasAlive && !r.alive && r.hasPos && game.phase !== 'end') startCollapse(r, r.parts, r.yaw, r.killerPos, r.cur);
    if (r.alive && r.collapse) { r.collapse = null; r.leben.neu(r.parts); }
    r.wasAlive = r.alive;
    // r.shown = logisch im Spiel sichtbar (Radar/Drohne nutzen das), r.root.visible zusätzlich mit Detailstufe
    r.shown = (r.pose !== 'bus' || !r.alive) && !r.versteckt && !(game.phase !== 'lobby' && !r.inMatch && !r.dummy); const shown = r.shown || kab;
    if (r.alive && r.bleed && (r.bleed.light || r.bleed.heavy) && shown) bleedTrail(r, r.cur, dt);
    const freund = isMate(r), near = game.phase === 'lobby' || r.dummy || (freund && !gross) || r.id === me.spectate;
    const ld = near ? 0 : r.cur.distanceTo(camera.position) * lodZoom;
    // Hinter der Kamera zählt höchstens der Schatten
    const hinten = !near && ld > 12 && (r.cur.x - auge.x) * vorn.x + (r.cur.y - auge.y) * vorn.y + (r.cur.z - auge.z) * vorn.z < 0;
    const wasHidden = !r.root.visible, zeigen = r.root.visible = shown && ld < (hinten ? LOD_SHADOW / lodDruck : r.alive || near ? LOD_HIDE : LOD_TOTE) && r.id !== me.zuschau;
    if (zeigen !== !!r.root.parent) { if (zeigen) scene.add(r.root); else r.root.removeFromParent(); } // nur Sichtbare in der Szene, sonst rechnet three jedes Bild alle Gelenke nach
    r.fernAb = !near && (!shown || ld > LOD_HIDE + 40);
    const eng = ld * lodDruck, mitSchatten = eng < LOD_SHADOW; if (zeigen && mitSchatten) nahe++;
    if (mitSchatten !== (r.lodShadow !== false)) setRemoteShadow(r, mitSchatten);
    if (r.weapon) waffeStufe(r.weapon, r.wid, ld > LOD_WAFFE);
    const every = hinten ? 6 : mitSchatten ? 1 : eng < LOD_MID ? 2 : 4;
    const animate = r.root.visible && (wasHidden || (lodFrame + Math.abs(r.id)) % every === 0);
    // Kollaps läuft immer weiter (Blutlache, Drehung), sonst Pose nur sichtbar und gedrosselt
    if (!(r.collapse && updateCollapse(r, r.parts, r.root, dt, r.bleedOut)) && animate && pose !== 'sitz') { poseRemote(r, pose, t, r.poseDt); r.poseDt = 0; }
    fahrzeuge.figur(r);
    const gleitet = pose === 'glide' && zeigen, schirmNah = gleitet && ld < LOD_GLEITER * (r.glider ? 1.1 : 1); // etwas Spielraum gegen Hin und Her
    if (schirmNah && !r.glider) gibGleiter(r); else if (r.glider && !schirmNah) nimmGleiter(r);
    if (r.glider) zeigeGleiter(r.glider, true, dt, t); zeigeKappe(r, gleitet && !r.glider);
    zeigeTag(r, zeigen && r.alive && !r.zombie && !wiederholung.titel && !wiederholung.killcam && (game.phase === 'lobby' || r.dummy || (freund && !gross) || r.cur.distanceTo(me.pos) < (freund ? 40 : 18))); if (r.tag) r.tag.material.depthTest = !freund;
  }
  if (nahe > LOD_NAH) lodDruck = Math.min(6, lodDruck * 1.04); else if (nahe < LOD_NAH * 0.75) lodDruck = Math.max(1, lodDruck * 0.99);
  // Luftschiff
  const b = game.bus && busState();
  airship.visible = !!b && game.phase === 'match' && !b.done;
  if (airship.visible) { airship.position.set(b.x, b.y, b.z); airship.rotation.y = b.yaw; airship.userData.update && airship.userData.update(t, b.started); }
  // Kisten (nur in der Nähe zeichnen), Beute, Fokus
  messung.teil('beute');
  focus = null; let fd = 2.4;
  const look = new THREE.Vector3(); camera.getWorldDirection(look);
  // Auch außerhalb der Sichtweite zu Ende öffnen, falls man später zurückkehrt.
  for (const c of bewegteDeckel) {
    if (c.openT != null) { c.openT = Math.min(1, c.openT + dt * 3); if (c.lid) c.lid.rotation.x = -1.75 * c.openT; }
    if (c.openT == null || c.openT >= 1) bewegteDeckel.delete(c);
  }
  for (const c of kistenSicht.bei(me.pos.x, me.pos.z)) {
    const d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z); kisteZeigen(c, d, me.pos);
    if (!c.opened && d < fd && Math.abs(c.y - me.pos.y) < 1.6 && me.alive && !me.down && !me.air && !me.sitz) { fd = d; focus = { type: 'container', obj: c }; }
  }
  for (const g of items.values()) {
    const it = g.userData.item;
    const d = Math.hypot(g.position.x - me.pos.x, g.position.z - me.pos.z) + Math.abs(g.position.y - me.pos.y) * 0.5;
    if (!me.alive || me.down || me.air || me.sitz) continue;
    if (autoAufheben.nimm(it, d, clockT * 1000)) net.send({ t: 'pickup', id: it.id });
    if ((it.k === 'c' && d < 1.6 || it.k === 'p' && d < 1.4) && !eingesteckt.has(it.id)) { eingesteckt.add(it.id); net.send({ t: 'pickup', id: it.id }); }
    if (d < fd && it.k !== 'c') { fd = d; focus = { type: 'item', obj: g }; }
  }
  const welt = !me.sitz && interaktiv.fokus(look, focus && (focus.obj.position || focus.obj), fd); if (welt) focus = welt; else { const lift = nahverkehr.fokus(focus); if (lift) focus = lift; }
  const ding = geraete.fokus(look, focus && focus.type !== 'welt'); if (ding) focus = ding;
  const amOrt = geschehen.fokus(focus, fd); if (amOrt) focus = amOrt;
  const amStand = schiessstand.fokus(); if (amStand) focus = amStand;
  const pr = $('prompt');
  if (me.seil) { pr.innerHTML = kbd('Space') + ' loslassen'; pr.style.display = 'block'; }
  else if (focus && focus.type === 'welt') { pr.innerHTML = focus.nur ? focus.text : `${kbd('KeyE')} ${focus.text}`; pr.style.display = focus.still ? 'none' : 'block'; }
  else if (focus && focus.type === 'item') {
    const it = focus.obj.userData.item;
    if (it.k === 'w') { const d = WEAPONS[it.w], r = RARITIES[d.rarity]; pr.innerHTML = `${kbd('KeyE')} <b style="color:${r.css}">${esc(d.name)}</b> aufheben <small>${r.name}, ${AMMO[d.ammo].name}${it.auf?.length ? ', ' + it.auf.map(x => AUFSAETZE[x].name).join(', ') : ''}</small>`; }
    else if (it.k === 'u') { const d = AUFSAETZE[it.u], r = RARITIES[d.rarity]; pr.innerHTML = `${kbd('KeyE')} <b style="color:${r.css}">${d.name}</b> aufheben <small>${PLATZ_NAMEN[d.platz]}, ${me.inv.some(w => w && d.fuer.includes(w.w)) ? 'passt an deine Waffe' : 'passt an keine deiner Waffen'}</small>`; }
    else if (it.k === 'r') { const d = RUESTUNG[it.r], r = RARITIES[d.rarity], b = inventar.besser(it); pr.innerHTML = `${kbd('KeyE')} <b style="color:${r.css}">${d.name}</b> anlegen <small>${Math.round(it.h / d.halt * 100)} %${b < 0 ? ', schlechter als deine' : b > 0 ? '' : ', gleich gut'}</small>`; }
    else if (it.k === 'g') pr.innerHTML = gear.prompt(it);
    else if (it.k === 'm') pr.innerHTML = `${kbd('KeyE')} <b style="color:#9fe3a0">${it.n}× ${MEDS[it.m].name}</b> aufheben`;
    else if (it.k === 'p') pr.innerHTML = `${kbd('KeyE')} <b>Reisepass von ${esc(it.name)}</b> aufheben`;
    else pr.innerHTML = `${kbd('KeyE')} <b>${it.n}× ${AMMO[it.a].name}</b> aufheben`;
    pr.style.display = 'block';
  } else if (focus) { pr.innerHTML = `${kbd('KeyE')} ${focus.obj.kind === 'chest' ? '<b style="color:#f5c542">Truhe</b> öffnen' : '<b>Munitionskiste</b> öffnen'}`; pr.style.display = 'block'; }
  else { const text = fahrzeuge.suchen(); if (text) pr.innerHTML = text; pr.style.display = text ? 'block' : 'none'; }
  updateHelp(pr); modus.kauf?.prompt(pr);

  // Zone
  const zn = zoneNow();
  grafik.setGas(game.phase === 'match' ? zn : null);
  const blick = zn && game.phase === 'match' ? Math.hypot(camera.position.x - zn.x, camera.position.z - zn.z) - zn.r : -1; grafik.imGas = blick > 0; // Kamera: gilt auch beim Zuschauen
  const tief = zn && game.phase === 'match' && me.alive && me.air !== 'bus' ? Math.hypot(me.pos.x - zn.x, me.pos.z - zn.z) - zn.r : -1, og = $('outzone');
  og.style.display = tief > 0 ? 'block' : 'none'; if (tief > 0) { const s = zn.r > 0 ? `Im Giftgas: ${Math.ceil(tief)} m bis zur sauberen Luft` : 'Alles im Giftgas'; if (og.textContent !== s) og.textContent = s; }

  // Welt
  messung.teil('leben');
  for (const u of world.animated) u(t);
  gear.update(dt, t, serverNow()); interaktiv.update(dt, t, lodZoom); stadtleben.update(dt, t); nahverkehr.update(dt, lodZoom); rolltreppen.update(dt); geraete.update(dt); zerstoerung.update(dt); fahrzeuge.update(dt, lodZoom); geschehen.update(dt, t, lodZoom);
  kistenZeichnen(kistenSicht.bei(me.pos.x, me.pos.z), camera, lodZoom); beuteZeigen(items.values(), scene, camera.position, lodZoom / detailweite.wert);
  himmel.position.copy(camera.position); himmel.material.uniforms.time.value = t; himmel.material.uniforms.uHoch.value = modus.surf ? 1 : 0;
  effekte.update(dt); schiessstand.update(dt); updateDamageNumbers(dt);

  // HUD
  messung.teil('anzeige');
  const stanceName = !me.alive ? 'Zuschauer' : me.sitz ? (fahrzeuge.faehrt ? 'Am Steuer' : 'Mitfahrt') : me.down ? 'Am Boden' : me.air === 'bus' ? 'Im Luftschiff' : me.air ? '' : me.mantle ? 'Klettern' : me.swimming ? 'Schwimmen' : me.sliding ? 'Rutschen' : !me.grounded ? 'In der Luft' : { stand: me.moving ? (me.sprint && anlauf.anteil > 0.95 ? 'Sprinten' : '') : Math.hypot(me.vel.x,me.vel.z)>1 ? 'Rutschen' : '', crouch: 'Geduckt', prone: 'Liegend' }[haltung.jetzt];
  $('status').textContent = stanceName;
  const cw = currentWeapon();
  $('crosshair').style.display = me.alive && !me.down && !me.air && !fahrzeuge.belegt && !aimView.scoped ? 'block' : 'none';
  $('crosshair').style.setProperty('--s', (cw ? 6 + Math.min(40, streuung(cw.def) * (me.moving ? 1.6 : 1) * 5) : 6) + 'px');
  hudReload(cw); hudMagazin(cw);
  hinweise.update(dt, game.phase === 'match' && me.alive && !me.down && !me.air && !me.sitz && !lobby.visible && !menue.isOpen() && !teamMap.isOpen() && !keys.Tab && !inventarFenster.offen ? { arena: !!modus.aktiv, surf: !!modus.surf, laeuft: me.moving, sprint: me.sprint, geduckt: haltung.jetzt !== 'stand', hp: me.hp, heilt: Object.values(me.meds).some(n => n > 0), waffen: me.inv.filter(Boolean).length, team: mitTeams() } : null);
  if (inventarFenster.offen && !inventarErlaubt()) inventarFenster.schliesse(!me.alive || lobby.visible || menue.isOpen() || teamMap.isOpen() || wiederholung.aktiv); inventarFenster.update(dt);
  const liste = keys.Tab && !inventarErlaubt(); $('scoreboard').style.display = liste ? 'block' : 'none'; if (liste && !modus.aktiv) hudScoreboard();
  let top = '';
  if (modus.aktiv) modus.update(t, !!keys.Tab, dt);
  else if (game.phase === 'match') {
    const alivePlayers = (me.alive && me.inMatch ? 1 : 0) + [...remotes.values()].filter(r => !r.dummy && r.alive && r.inMatch).length;
    const teams = new Set([...(me.alive && me.inMatch ? [me.team] : []), ...[...remotes.values()].filter(r => !r.dummy && r.alive && r.inMatch).map(r => r.team)]);
    const now = serverNow();
    const bs = busState();
    top = `<span>${alivePlayers} übrig${game.teamSize > 1 ? ` · ${teams.size} Teams` : ''}</span><span>${me.kills} Eliminierung${me.kills === 1 ? '' : 'en'}</span>` +
      (me.air === 'bus' ? `<div class="big">${bs.started ? kbd('Space') + ' Abspringen' : `Abflug in ${fmtTime(game.bus.t0 - now)}`}</div>` : '') +
      (me.air === 'fall' ? `<div class="big">${kbd('Space')} Schirm öffnen · ${kbdLaufen()} lenken · Automatik ab 48 m</div>` : '');
  } else if (game.phase === 'lobby') top = `<span>${schiessstand.drin() ? 'Schießstand' : 'Übungsplatz'}</span>`;
  $('hud').classList.toggle('tot', !me.alive && game.phase !== 'lobby'); $('hud').classList.toggle('schaut', !me.alive && me.spectate != null && (me.deathT < 0 || me.deathT > 6));
  if (top!==game.lastTop) { $('topbar').innerHTML=top; game.lastTop=top; }
  const poi=world.POIS.find(p=>Math.hypot(p.x-me.pos.x,p.z-me.pos.z)<48);
  $('poiName').textContent=poi?.name||'';
  teamMap.update(); compass.update(!teamMap.isOpen()); soundViz.update(dt, !teamMap.isOpen() && !lobby.visible && !keys.Tab);
  if (net && me.id) sendState(dt);
}
function hudScoreboard() {
  $('scoreboard').innerHTML = `<h3>Spieler <small>${spielerZeilen().length}</small></h3>${spielerTabelle(18)}`;
}
// Alle Spieler der Runde: eigenes Team zuerst, dann nach Eliminierungen; Ausgeschiedene am Ende
function spielerZeilen() {
  const rows = [{ ich: true, name: me.name, ausweis: me.ausweis, kills: me.kills, alive: me.alive, down: me.down, team: me.team }, ...[...remotes.values()].filter(r => !r.dummy)];
  return rows.sort((a, b) => ((b.team === me.team) - (a.team === me.team)) || (b.alive - a.alive) || (b.kills - a.kills));
}
function spielerTabelle(max = 99) {
  const rows = spielerZeilen(), teams = game.teamSize > 1;
  return `<table class="spieler"><tr><th>Name</th><th>${teams ? 'Team' : ''}</th><th>Eliminierungen</th><th>Status</th></tr>` + rows.slice(0, max).map(r => `<tr class="${r.ich ? 'ich' : ''}${r.alive ? '' : ' raus'}" style="--c:${teamCss(r.team)}"><td>${kopfHtml(r.ausweis)}${esc(r.name)}</td><td>${teams && r.team ? r.team : ''}</td><td>${r.kills || 0}</td><td>${!r.alive ? 'Ausgeschieden' : r.down ? 'Am Boden' : 'Im Spiel'}</td></tr>`).join('') + '</table>' + (rows.length > max ? `<p>und ${rows.length - max} weitere</p>` : '');
}
// ---------- Pause, Rundenstart und Rundenende ----------
const MODUS = { 1: 'Solo', 2: 'Duos', 3: 'Trios', 4: 'Squads' };
let runde = { start: 0, ende: 0, platz: 0, ep: 0, partner: new Set(), werte: new Rundenwerte() }; // Zahlen der laufenden Runde für Pause und Rundenende
const PFEIL = ['M10 1 2 7l8 6z', 'M2 1l8 6-8 6z'].map(d => `<svg viewBox="0 0 12 14" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`);
const neueRunde = () => ({ start: serverNow(), ende: 0, platz: 0, ep: Fortschritt.stats().ep, orte: { ...Fortschritt.stats().orte?.[game.map] }, partner: new Set(), werte: new Rundenwerte(game.spielart, game.map) });
const zahl = (wert, name, vor = '') => `<div><b${typeof wert === 'number' ? ` data-zahl="${wert}" data-vor="${vor}"` : ''}>${vor}${wert}</b><small>${name}</small></div>`;
const rundenZeit = () => fmtTime(Math.max(0, (runde.ende || serverNow()) - runde.start));
function zeigeEinsatz() {
  const el = $('einsatz'); el.querySelector('b').textContent = mapName(game.map); el.querySelector('span').textContent = `${artName()}, ${game.lobby.length + (game.lobby.some(p => p.bot) ? 0 : botsMit(modusById(game.spielart), game.botCount || 0, game.lobby.length))} Spieler`;
  el.classList.remove('an'); void el.offsetWidth; el.classList.add('an');
}
/** Letzte abgeschlossene Auswertung: { b: Bilanz, r: Rekorde }. Abschließen darf man eine Runde nur einmal, danach zeigt das Menü sie noch bis zur nächsten. */
let letzteRunde = null;
function rundeAuswerten() { const w = runde.werte; if (w.fertig) return; const b = w.bilanz(); if (!lohntSich(b)) return; w.fertig = true; letzteRunde = { b, r: rekorde(b) }; }
const abstimmung = createAbstimmung({ el: $('endwahl'), bild: kartenBild, name: mapName, ich: () => me.id, wer: nameOf, jetzt: serverNow, waehle: (k) => { net.send({ t: 'stimme', k }); sound.click(900, 0.05, 0.14); } });
function rundenEnde(won, m) {
  if (me.inMatch) rundeAuswerten(); $('endwerte').innerHTML = runde.werte.fertig && letzteRunde ? auswertungHtml(letzteRunde.b, letzteRunde.r, waffenDef, true) : ''; abstimmung.zeige(m.wahl, game.map);
  $('endhinweis').innerHTML = '<kbd>Enter</kbd> Zurück in die Lobby, sonst automatisch in wenigen Sekunden';
  const st = Fortschritt.stats(), dabei = me.inMatch, platz = won ? 1 : runde.platz;
  $('endscreen').classList.toggle('sieg', won); $('endort').textContent = `${mapName(game.map)}, ${artName()}`; $('endtabelle').innerHTML = '';
  $('endtitle').textContent = won ? 'Sieg' : m.team == null ? 'Kein Sieger' : dabei && platz ? `Platz ${platz}` : 'Runde vorbei';
  $('endtext').textContent = !won && m.winners?.length ? `Gewonnen: ${m.winners.join(', ')}` : '';
  if (m.modus && modus.aktiv) { // Spielarten: Endstand als Tabelle
    $('death').style.display = 'none'; if (!won) $('endtitle').textContent = m.team == null ? 'Unentschieden' : dabei && modus.aktiv.teams ? 'Niederlage' : 'Runde vorbei';
    $('endtext').textContent = !won && !modus.aktiv.teams && m.winners?.length ? `Gewonnen: ${m.winners[0]}` : ''; $('endtabelle').innerHTML = modus.endtabelle(); runde.ende = 0;
    if (m.wellen != null) { if (!won) $('endtitle').textContent = `Welle ${m.wellen + 1} erreicht`; $('endtext').textContent = m.wellen === 1 ? 'Eine Welle überstanden' : `${m.wellen || 'Keine'} Wellen überstanden`; }
  }
  $('endzahlen').innerHTML = dabei ? zahl(me.kills, me.kills === 1 ? 'Eliminierung' : 'Eliminierungen') + zahl(rundenZeit(), m.modus ? 'Rundenzeit' : 'überlebt') + zahl(Math.max(0, st.ep - runde.ep), 'EP', '+') : '';
  $('endep').innerHTML = ''; // zeigt erst, was es gab, wenn die Tabelle da ist (belohnen)
}
/** Zahlen, Stufe und neue Stempel zählen und schlagen ein, sobald der Endbildschirm sichtbar ist */
function belohnen() {
  if (runde.belohnt || !$('endzahlen').innerHTML) return; runde.belohnt = true;
  const vorher = runde.orte, jetzt = Fortschritt.stats().orte?.[game.map] || [], sieg = !vorher[1] && jetzt[1] > 0, neu = sieg || !vorher[0] && jetzt[0] > 0;
  zeigeBelohnung({ zahlen: $('endzahlen'), ep: $('endep'), von: runde.ep, bis: Fortschritt.stats().ep, stempel: neu ? { karte: game.map, name: mapName(game.map), sieg } : null });
}
const menue = createMenue({
  titel: () => (started && !lobby.visible ? (game.phase === 'lobby' ? 'Übungsplatz' : 'Pause') : 'Einstellungen'),
  imSpiel: () => started && !lobby.visible,
  aktionen() {
    if (!started || lobby.visible) return [];
    if (game.phase === 'lobby') return [{ name: 'Zur Lobby', fn: () => { lobby.show(); hudParty(); } }];
    return me.alive && me.inMatch ? [{ name: 'Runde verlassen', frage: modus.aktiv ? 'Wirklich gehen?' : 'Wirklich ausscheiden?', fn: () => zurLobby(true) }] : [{ name: 'Zur Lobby', fn: () => zurLobby() }];
  },
  auf() { radZu(); for (const k in keys) keys[k] = false; firing = fireHeld = adsHeld = dragging = false; closeWheel(); if (isLocked()) document.exitPointerLock(); },
  zu(wie) {
    if (!started || lobby.visible || wie === 'aktion' || !me.id) return;
    if (dragMode) return;
    lock(wie === true); if (wie === true && game.phase === 'match') $('paused').style.display = 'block'; // verschwindet, sobald die Maus gefangen ist
  },
});
{
  const el = document.createElement('section'); el.id = 'rundeSet'; let uhr = 0;
  const fill = () => {
    const live = game.phase !== 'lobby', n = spielerZeilen().filter(r => r.alive && (r.ich ? me.inMatch : r.inMatch)).length;
    el.innerHTML = `<div class="karte"><img alt="" src="${wahlBild(lobbyKarte(), modusById(game.spielart))}"><div><b>${esc(mapName(lobbyKarte()))}</b><span class="info">${modusById(game.spielart).arena ? '' : 'Battle Royale, '}${artName()}</span></div></div>` +
      (modus.aktiv ? modus.endtabelle() : live ? `<div class="zahlen">${zahl(n, 'übrig')}${zahl(me.kills, me.kills === 1 ? 'Eliminierung' : 'Eliminierungen')}${zahl(rundenZeit(), me.alive ? 'Rundenzeit' : 'überlebt')}</div>` : '<h3>Spieler</h3>') + (modus.aktiv ? '' : spielerTabelle());
  };
  menue.bereich({ id: 'runde', name: 'Runde', el, nur: () => started && !lobby.visible, auf() { fill(); clearInterval(uhr); uhr = setInterval(fill, 1000); }, zu() { clearInterval(uhr); } });
}
{ const el = document.createElement('section'); el.id = 'auswertungSet'; menue.bereich({ id: 'auswertung', name: 'Deine Runde', el, nur: () => started && (letzteRunde || lohntSich(runde.werte.bilanz())), auf() {
  const laeuft = !runde.werte.fertig && me.inMatch && lohntSich(runde.werte.bilanz()), a = laeuft ? { b: runde.werte.bilanz() } : letzteRunde || { b: runde.werte.bilanz() };
  el.innerHTML = `<h2>Deine Runde</h2><p class="ww-leise">${laeuft ? 'Zwischenstand' : 'Letzte Runde'}: ${esc(modusById(a.b.art).name)}, ${esc(mapName(a.b.karte))}</p>` + auswertungHtml(a.b, a.r, waffenDef);
} }); }
{ const el = document.createElement('section'); menue.bereich({ id: 'aufgaben', name: 'Aufgaben', el, nur: () => started && !lobby.visible, auf() { el.innerHTML = aufgabenListe() + clan.pause(); } }); }
createBotsMenue({ menue, game, me, remotes, send: m => net.send(m), aktiv: () => modus.aktiv, imSpiel: () => started && !lobby.visible, maxBots, warnung: n => vieleBots(n, true) });
// Leise Klicks in allen Menüs
{
  let zuletzt = null; const knopf = (e) => e.target.closest?.('#intro button,#menue button,#vpn button,#emotewheel button,#lobbypanel button');
  document.addEventListener('pointerover', (e) => { const k = knopf(e); if (k && k !== zuletzt && !k.disabled) sound.click(3200, 0.02, 0.05); zuletzt = k; });
  document.addEventListener('click', (e) => { const k = knopf(e); if (k && !k.disabled) { sound.init(); sound.click(k.classList.contains('haupt') ? 700 : 1500, 0.06, 0.16); } }, true);
}

// ---------- Kompass (src/game/compass.js) ----------
/** Aufträge, Händler, Rückkehr, Loot Drops (Battle Royale) */
const geschehen = createGeschehen({
  THREE, scene, camera, renderer, hud: $('hud'), esc, me, game, remotes, items, serverNow, toast, sound, isMate, name: nameOf, ctx: ctx0, waffe: weaponModel, figurWeg,
  send: msg => net && net.send(msg),
  figur() { const wurzel = buildSkinnedPlayer(ctx0(91), skinById('kupferfalke'), 0x7a4a2c), teile = wurzel.userData.parts; wurzel.traverse(m => { m.userData.fremd = true; if (m.isMesh) m.castShadow = true; }); return { wurzel, schritt: t => posePlayer(teile, 'idle', t) }; },
  maus(frei) { firing = fireHeld = adsHeld = dragging = false; if (frei) { for (const k in keys) keys[k] = false; if (isLocked()) document.exitPointerLock(); } else if (!dragMode && !lobby.visible && !menue.isOpen()) lock(true); },
});
const compass = createCompass({ hud: $('hud'), camera, getPos: () => camera.position, markers: () => {
  const list = markierungen();
  if (game.phase !== 'lobby') for (const r of remotes.values()) if (isMate(r) && r.alive) list.push({ x: r.cur.x, z: r.cur.z, color: teamCss(r.team) });
  if (game.zone && game.phase === 'match' && game.zone.ncx != null) list.push({ x: game.zone.ncx, z: game.zone.ncz, color: GAS_FARBE, label: 'Sicher' });
  return list;
} });

// ---------- Geräusch-Anzeige (src/game/soundViz.js) ----------
const soundViz = createSoundViz({ hud: $('hud'), camera, getPos: () => camera.position });
// Eigene Geräusche nicht anzeigen, Mitspieler nur bei Schüssen und Explosionen
sound.onEvent = (kind, at, loud, src) => {
  if (kind === 'boom') zerstoerung.explosion(at);
  if (src === me.id || (me.alive && Math.hypot(at.x - me.pos.x, at.y - me.pos.y, at.z - me.pos.z) < 1.2 && kind !== 'boom')) return;
  const r = src != null ? remotes.get(src) : null;
  if (r && isMate(r) && kind !== 'shot' && kind !== 'energy' && kind !== 'boom') return;
  soundViz.add(kind, at, loud, src);
};
let bildNr = 0; // gezeichnete Bilder, für die Anzeige der Bildrate
const treffer = createTrefferanzeige({ hud: $('hud'), camera }), schadenklang = createSchadenklang(sound);
const grafikSettings = createGrafikSettings({ grafik, menue, inLobby: () => lobby.visible, bilder: () => bildNr, fps: createFps(() => bildNr), killcam: { isOn: () => killcam.an, setze: v => killcam.setze(v) } }); // Bereiche im Menü, Reihenfolge = Reihenfolge der Einträge
const hinweise = createHinweise({ hud: $('hud'), an: () => anzeige.tipps }), anzeigeSettings = createAnzeige({ menue, tippsNeu: () => hinweise.neu() }); createTastatur({ einstellungen: () => grafikSettings.open() });
const audioSettings = createAudioSettings({ sound, viz: soundViz, menue });
const mitspieler = createMitspieler({ menue, nur: () => started && remotes.size > 0, leute: () => [...remotes.values()].filter(r => !r.zombie).map(r => ({ id: r.id, name: r.name, bot: !!r.bot, team: me.team != null && r.team === me.team })) });
sound.lauter = (id) => { const r = remotes.get(id); return r && r.team === me.team ? mitspieler.laut(r.name) : 1; };
const steuerungSettings = createSteuerung({ menue });
// Leistungsmessung (src/game/messung.js), Menü mit F6. Protokolle nimmt nur der Node-Server an.
messung.einrichten(renderer, () => ({ map: world.map, art: game.spielart || 'royale', phase: game.phase, lobby: lobby.visible, stufe: grafik.stufe, b: renderer.domElement.width, h: renderer.domElement.height, x: Math.round(camera.position.x), z: Math.round(camera.position.z),
  spieler: remotes.size, sichtbar: [...remotes.values()].filter(r => r.root.visible).length, beute: items.size, sitz: !!me.sitz }), () => `${world.map} ${game.phase} ${lobby.visible} ${grafik.stufe}`);
grafik.onStufe(() => messung.ereignis('Stufe ' + grafik.stufe));
const leistung = createLeistung({ messung, menue, esc, senden: m => { if (!onServer || !net || !me.id) return false; net.send(m); return true; } });
$('lbEinst').addEventListener('click', () => grafikSettings.open());

// ---------- Ausrüstung & Spezialitems ----------
const gear = new GearClient({ scene, camera, me, remotes, isMate, toast, sound, col, heightAt, esc, $, get net() { return net; }, damageDummy: (r, dmg) => onHitRemote(r, dmg, false, 'glutregen') });
const interaktiv = new InteraktivClient({ scene, camera, me, remotes, sound, tuerklang: new Tuerklang(sound, TUERKLAENGE), col, effekte, grafik, boden: heightAt, bauCtx: () => ctx0(11), get net() { return net; }, get world() { return world; } });
const nahverkehr = new NahverkehrClient({ scene, camera, me, remotes, sound, col, effekte, jetzt: serverNow, bauCtx: () => ctx0(11), get net() { return net; }, get world() { return world; } });
const rolltreppen = new RolltreppenClient({ scene, camera, me, get world() { return world; } });
const geraete = new GeraeteClient({ scene, camera, me, sound, col, jetzt: serverNow, get net() { return net; }, get world() { return world; } });
const zerstoerung = new Zerstoerung({ scene, camera, sound, effekte, get world() { return world; } });
const stadtleben = new Stadtleben({ scene, camera, me, remotes, sound, effekte, grafik, boden: heightAt, bauCtx: () => ctx0(11), get world() { return world; } });

grafik.onBild(b => { sichtfeld.basis = b.sichtfeld - BASE_FOV; sichtfeld.staerke = b.tempoSicht; gear.beben = b.beben; });

// ---------- Spielarten der kleinen Karte ----------
const modusAufraeumen = () => { gear.clearDeployables(); blood.clear(); effekte.leeren(); };
const modusKnall = p => { for (let i = 0; i < 6; i++) gear.explode(i ? p.clone().add(new THREE.Vector3(Math.cos(i * 1.26) * 4, 0.3, Math.sin(i * 1.26) * 4)) : p, false, i > 0); };
const musik = new Musik(sound, STUECKE, STIMMEN, () => ({ lobby: lobby.visible, phase: game.phase, karte: game.map, dabei: me.inMatch, me, remotes, modus: modus.aktiv, jetzt: serverNow() }));
const bombenklang = new Bombenklang(sound, BOMBENKLAENGE), truhenklang = new Truhenklang(sound, TRUHENKLAENGE);
const modus = createModusClient({ kopf: id => kopfHtml((id === me.id ? me : remotes.get(id))?.ausweis), bombenklang, scene, camera, hud: $('hud'), esc, toast, sound, me, remotes, game, serverNow, send: m => net.send(m),
  ausruesten: b => { clearInventory(); ausruesten([b.haupt, b.neben], b.gadget); }, auffuellen, verdeckt: () => lobby.visible || menue.isOpen() || teamMap.isOpen(),
  maus: frei => { firing = fireHeld = adsHeld = dragging = false; if (frei) { if (isLocked()) document.exitPointerLock(); } else if (!dragMode && !lobby.visible && !menue.isOpen()) lock(true); },
  aufraeumen: modusAufraeumen, knall: modusKnall, kontrollpunkt: () => aufgabe({ was: 'kontrolle' }), ansehen: () => waffeAnsehen(),
  surfFigur: () => buildSkinnedPlayer(ctx0(7), skinById(Fortschritt.profil().skin), 0x8fd8ff) });

// ---------- Play of the Game (src/game/wiederholung.js) ----------
const killcam = createKillcam({ me, remotes, col, sound, phase: () => game.phase, modus: () => modus, wiederholung: () => wiederholung, fahrzeuge: () => fahrzeuge, addRemote, removeRemote, verarbeiten,
  waffe: w => { const d = waffenDef(w) || GEAR[w]; return d ? `mit ${d.name}` : TODESART[w] || ''; }, verdeckt: () => lobby.visible });
const wiederholung = createWiederholung({ karte: p => karteHtml(p.name, p.ausweis, { clan: clan.kuerzel(p.id) }), bombenklang, me, remotes, col, sound, serverNow, send: m => net.send(m), modus: () => modus, farbe: team => modus.farbe(team), addRemote, removeRemote, applyRemoteState, empfangen: verarbeiten,
  tueren: l => interaktiv.stand(l), tuerenJetzt: () => col.tueren?.offene() || [], aufraeumen: modusAufraeumen, spurenWeg: () => { blood.clear(); effekte.leeren(); }, zurueckhalten: m => killcam.zurueckhalten(m), knall: modusKnall, verdeckt: () => lobby.visible,
  loslassen: () => { firing = fireHeld = adsHeld = false; for (const k in keys) keys[k] = false; me.using = null; me.reloadT = 0; me.ads = false; stopEmote(); closeWheel(); teamMap.close(); } });

// ---------- Fahrzeuge (src/game/fahrzeugClient.js) ----------
const fahrzeuge = new FahrzeugClient({ scene, camera, me, remotes, keys, col, sound, flugklaenge: FLUGKLAENGE, effekte, ctx0, esc, isMate, get net() { return net; }, phase: () => game.phase, melden: () => sendState(1), uhr: () => clockT, gesperrt: () => lobby.visible, pause: () => teamMap.isOpen() || menue.isOpen(),
  trefferPerson: (o, r, weit) => hitRemote(o, r, weit), trefferZeigen: () => showHitmarker(), einschlag: h => einschlag(h), aufscheuchen: p => interaktiv.aufscheuchen(p),
  personGetroffen: (r, dmg, kopf, w, ort, dir) => { onHitRemote(r, dmg, kopf, w); effekte.treffer(ort, null, 'koerper'); blood.spray(ort, dir, 9, 0.9); },
  beben: k => { gear.shake = Math.max(gear.shake || 0, k); }, beimAussteigen: () => { haltung.setze('stand'); anlauf.tempo = 0; } });

// ---------- Schießstand (src/game/schiessstand.js) ----------
const schiessstand = createSchiessstand({ bau: standBau, ctx: ctx0(6), me, camera, hud: $('hud'), sound, toast, esc, aufbau: w => Fortschritt.getAufbau(w), lobbyPhase: () => game.phase === 'lobby', waffeNeu: () => { refreshHeldModels(); hudInventory(); },
  hudWaffe: hudInventory, zahl: damageNumber, spawn: spawnAt, gelaende: standWechsel });

// ---------- Start ----------
placeContainers();
const intro = $('intro');
const neuerLook = (skin, glider, siegpose, ausweis, haut) => { refreshHeldModels(); if (net && me.id) { net.send({ t: 'look', skin, glider, siegpose, ausweis, haut }); restyleMe(skin, glider, siegpose, ausweis, haut); } };
const lobby = SHOT && !params.get('lobby') ? { active: false, visible: false, skin: () => params.get('skin') || 'wanderer', glider: () => params.get('glider') || 'standard', siegpose: () => 'stolz', close() {}, show() {}, hide() {}, setConnected() {}, setParty() {} }
  : createLobby({ renderer, grafik, sound, bereit: texturenBereit, karte: kulissenKarte, welt: gewaehlteKarte, weltBild: id => wahlBild(id, modusById(started ? lobbyWahl().spielart : chosenArt)), onLook: neuerLook,
    // Emote in der Lobby: läuft als Pose 'emote:<id>' im normalen Zustand, Mitspieler sehen es auf ihrer Lobby-Bühne
    onEmote: (id) => { if (!net || !me.id) return; if (id) startEmote(id); else stopEmote(); },
    poseOf: (id) => remotes.get(id)?.pose });
if (!SHOT && lobby.active && (params.has('titel') || !params.has('test') && !params.get('lobby') && titelFaellig())) { lobby.ruht = true; titelkarte({ bild: kartenBild, bereit: lobby.ersteBilder, fertig: () => { lobby.ruht = false; } }); }
// Gespeicherte Ausrüstungen: neue Teile hier anmelden (ausruestungen.js)
const KOSMETIK_TEILE = { skin: 'Outfit', gleiter: 'Gleiter', messer: 'Messer', pose: 'Siegespose', banner: 'Banner', bild: 'Profilbild', titel: 'Titel' };
createAusruestungen({ menue, F: Fortschritt, toast, nur: () => lobby.visible, teile: [
  ...Object.entries(KOSMETIK_TEILE).map(([id, name]) => ({ id, name, leer: ['banner', 'bild', 'titel'].includes(id), lies: () => Fortschritt.getAuswahl(id), setze(v) { Fortschritt.setAuswahl(id, v); return Fortschritt.getAuswahl(id) === v; }, text: (v) => KATEGORIEN[id].liste.find(x => x.id === v)?.name })),
  { id: 'klasse', name: 'Klasse', lies: () => modus.klasse, setze: (v) => modus.waehle(KLASSEN.findIndex(k => k.id === v)), text: (v) => { const k = KLASSEN.find(x => x.id === v); return k && `Klasse ${k.name}`; } },
  { id: 'aufsaetze', name: 'Aufsätze', lies: Fortschritt.getAufbauAlle, setze(v) { Fortschritt.setAufbauAlle(v); return Object.keys(v).every(w => Fortschritt.getAufbau(w).length === v[w].length); }, text: (v) => { const n = Object.keys(v).length; return n ? `Aufsätze an ${n} ${n === 1 ? 'Waffe' : 'Waffen'}` : ''; } },
  { id: 'haut', name: 'Waffen-Skins', lies: Fortschritt.getHaut, setze(v) { const alt = Fortschritt.getHaut(); for (const w of new Set([...Object.keys(alt), ...Object.keys(v)])) if (alt[w] !== v[w]) Fortschritt.setHaut(w, v[w] || null); const da = Fortschritt.getHaut(); return Object.keys(v).every(w => da[w] === v[w]); }, text: (v) => { const n = Object.keys(v).length; return n ? `${n} ${n === 1 ? 'Waffen-Skin' : 'Waffen-Skins'}` : ''; } },
], fertig() { lobby.refreshProfil(); neuerLook(lobby.skin(), lobby.glider(), lobby.siegpose(), Fortschritt.getAusweis(), Fortschritt.getHaut()); } });
// Werkstatt (WERKSTATT.md): hochgeladene Kosmetik kommt ohne Neuladen dazu, Figuren damit werden neu gebaut
async function werkstattAbgleich(erzwingen) {
  if (!(await ladeWerkstatt(erzwingen))) return;
  lobby.neueWare?.();
  for (const k of gleiterLager.keys()) if (k.includes('|w-')) gleiterLager.delete(k);
  for (const r of remotes.values()) if (r.skin?.startsWith('w-') || r.gliderId?.startsWith('w-')) restyleRemote(r, r.skin, r.gliderId);
  if (me.skin?.startsWith('w-') || me.glider?.startsWith('w-')) { const s = me.skin; me.skin = null; restyleMe(s, me.glider); }
}
if (location.pathname === '/werkstatt' && lobby.probe) createWerkstattFenster({ lobby, abgleich: werkstattAbgleich, esc });
else if (!SHOT) { werkstattAbgleich(); setInterval(werkstattAbgleich, 20000); }
if (lobby.active) texturenBereit.then(() => new Promise(f => setTimeout(f, 400))).then(() => { if (lobby.visible) return grafik.vorwaermen(); }).catch(e => console.warn('Vorwärmen', e));
lobby.statistik?.verbinden((mehr) => { if (!freunde.stand?.konto) return false; net.send({ t: 'haus', was: 'rangliste', ...mehr }); return true; });
// Siegerehrung nach Team-Modi (src/ui/siegerehrung.js), steht auf der Bühne der Lobby
const ehrung = createSiegerehrung({ buehne: () => lobby.buehne, portal: (offen) => lobby.portalZeigt?.(game.map, offen), esc, kopf: kopfHtml, titel: titelHtml });
function ehrungAus() { ehrung.stopp(); document.body.classList.remove('ehrung-an'); }
/** Surf: neue Strecke oder die des eigenen besten Laufs, auf der sein Geist mitsurft */
function surfWahl(seed) {
  const l = ladeLauf(); if (!l) return ''; const knopf = (act, an, text) => `<button type="button" role="radio" data-act="${act}" aria-checked="${an}">${text}</button>`;
  return `<div class="reiter" role="radiogroup" aria-label="Strecke">${knopf('surfNeu', seed !== l.seed, 'Neue Strecke')}${knopf('surfRekord', seed === l.seed, `Rekordstrecke, ${l.w.toLocaleString('de-DE')} m`)}</div>`;
}
const freunde = createFreunde({ esc, toast, send: m => net.send(m), leitet: () => !!me.id && me.id === game.host, inRunde: () => game.phase !== 'lobby' && !lobby.visible });
const clan = lobby.clan = createClan({ el: $('lbClan'), badge: $('lbClanTab'), esc, send: m => net?.send(m), haus: () => freunde.stand, ich: () => me.id, gewonnen: () => lobby.punkteNeu?.() });
/** Mitspieler auf der Bühne der Lobby, mit Clan-Kürzel */
function buehneLeute() { if (lobby.active && me.id) lobby.setParty(game.lobby.filter(p => p.id !== me.id && !p.bot).map(p => ({ id: p.id, name: p.name, skin: p.skin, color: p.color, ausweis: p.ausweis, host: p.id === game.host, clan: clan.kuerzel(p.id) })), me.id); }
// Mitspieler-Karte in der Lobby (rechts) und Mitspieler auf der Bühne
function hudParty() {
  if (!lobby.active || !me.id) return;
  freunde.neu();
  buehneLeute(); const others = game.lobby.filter(p => p.id !== me.id && !p.bot);
  const own = me.id === game.host, live = game.phase !== 'lobby', w = lobbyWahl(), art = modusById(own ? w.spielart : game.spielart), karteId = own ? w.map : lobbyKarte();
  const skinName = (id) => (KATEGORIEN.skin.liste.find(s => s.id === id) || KATEGORIEN.skin.liste[0]).name;
  const menschen = game.lobby.filter(p => !p.bot), warnung = own && mitBots(art) && vieleBots(botsMit(art, w.botCount, menschen.length), art.arena);
  const teams = !live && mitTeams() ? lobbyTeams(menschen) : [], imTeam = t => menschen.filter(p => p.team === t), platz = art.arena ? 12 : game.teamSize;
  const info = art.arena ? `${own ? '' : art.name + '. '}${art.kurz}` : `${MODUS[w.teamSize] || 'Solo'} mit ${w.botCount} Bots`;
  mitBotFeld($('lbParty'), () => { $('lbParty').innerHTML = (live ? `<p class="warten">${me.alive ? 'Die Runde läuft' : 'Die Runde läuft noch'}</p><p class="sub">${own ? 'Hier stellst du schon die nächste ein. Sie gilt, sobald alle zurück sind.' : me.alive ? '' : 'Danach kommst du mit allen zurück.'}</p>` : '') +
    `<div class="karte"><img alt="" src="${wahlBild(karteId, art)}">${own ? `<button type="button" class="alle" data-act="karten">Reisekarte</button><div class="schritt"><button type="button" data-act="mapPrev" aria-label="Vorige Karte">${PFEIL[0]}</button><button type="button" data-act="mapNext" aria-label="Nächste Karte">${PFEIL[1]}</button></div>` : ''}<div><b>${esc(mapName(karteId))}</b><span class="info sub">${esc(info)}</span></div></div>
    ${own ? artenListe(art.id) + `<div class="lb-wahl">${art.id === 'surf' && surfWahl(w.surfSeed) || (art.arena ? `<span class="sub">${artHinweis(art)}</span>` : '')}<div class="reiter" ${art.arena ? 'hidden' : ''} role="radiogroup" aria-label="Teamgröße">${Object.entries(MODUS).map(([n, t]) => `<button type="button" role="radio" data-act="modus${n}" aria-checked="${+n === w.teamSize}">${t}</button>`).join('')}</div><div class="schritt" ${mitBots(art) ? '' : 'hidden'}><label>Bots</label><button type="button" data-act="botsDown" aria-label="Ein Bot weniger">−</button>${botFeld()}<button type="button" data-act="botsUp" aria-label="Ein Bot mehr">+</button></div></div>${warnung ? `<p class="sub botwarnung">${warnung}</p>` : ''}` : ''}
    ${teams.length ? teamReihe(teams, teams.includes(me.team) ? me.team : 0, imTeam, t => imTeam(t).length >= platz) : ''}
    <ul>${menschen.map(p => `<li><b>${esc(p.name)}</b>${p.id === game.host && menschen.length > 1 ? '<em>Anführer</em>' : ''}<small>${teams.includes(p.team) ? `<i style="color:${TEAM_COLORS[(p.team - 1) % TEAM_COLORS.length]}">Team ${p.team}</i>` : esc(skinName(p.skin))}</small></li>`).join('')}</ul>
    ${live ? '' : own ? '<button type="button" class="haupt" data-act="start"><b>Runde starten</b><span>Oder mit Enter</span></button>' : `<p class="warten">Warte auf ${esc(game.lobby.find(p => p.id === game.host)?.name || 'den Anführer')}</p><p class="sub">Nur der Anführer wählt Modus und Karte und startet die Runde.</p>`}
    ${letzteRunde && !live ? '<button type="button" class="zeile" data-act="auswertung">Letzte Runde ansehen</button>' : ''}
    <button type="button" class="zeile" data-act="welt">${live ? 'Zum Spiel' : 'Zum Übungsplatz'}${kbd('KeyO')}</button>`; });
}
function partyAction(act) {
  if (act === 'start' && me.id === game.host && game.phase === 'lobby') { lobby.hide(); lock(); rundeStarten(); }
  if (act === 'welt') {
    lobby.hide(); lock();
    if (game.phase === 'lobby') { karteSenden(); net.send({ t: 'uebungsplatz' }); }
    else if (modus.aktiv && !me.alive) net.send({ t: 'wieder' });
  }
  if (act === 'auswertung') { menue.open('auswertung'); return; }
  if (act === 'karten') { const w = lobbyWahl(); alleKarten(modusById(w.spielart), w.map, karteWaehlen); return; }
  if (act === 'mapPrev' || act === 'mapNext') { sendMap(act === 'mapNext' ? 1 : -1); return; }
  if (act === 'botsDown' || act === 'botsUp') { sendBots(lobbyWahl().botCount + (act === 'botsUp' ? 1 : -1)); return; }
  if (act === 'surfNeu' || act === 'surfRekord') { const surfSeed = act === 'surfRekord' && ladeLauf()?.seed || 0; if (!vormerken({ surfSeed })) net.send({ t: 'settings', surfSeed }); return; }
  if (act.startsWith('team')) { net.send({ t: 'team', team: +act.slice(4) }); return; }
  if (act.startsWith('modus')) { if (!vormerken({ teamSize: +act.slice(5) })) net.send({ t: 'settings', teamSize: +act.slice(5) }); return; }
  if (me.emote) stopEmote(); if (lobby.danceId) lobby.dance(null, true);
}
/** Übersicht aller Karten der Spielart (src/ui/kartenwahl.js) */
const kartenwahl = createKartenwahl({ eltern: intro, esc });
const alleKarten = (art, gewaehlt, fn) => kartenwahl.open({ titel: art.name, karten: kartenWahl(art), gewaehlt, bild: id => wahlBild(id, art), fn });
document.getElementById('lbParty').addEventListener('click', e => { if (e.target.matches('.karte>img') && me.id === game.host) { partyAction('karten'); return; } const a = e.target.closest('[data-art]'), b = e.target.closest('[data-act]'); if (a) sendArt(a.dataset.art); else if (b) partyAction(b.dataset.act); });
// Fortschritt: Meldung bei Aufstieg und neuen Skins
function fortschritt(r) {
  if (r.aufstieg) toast(`Stufe ${r.aufstieg} erreicht`, '#ffd34d');
  for (const s of r.neu) toast(`Freigeschaltet: ${s.name}`, "#9dff7a");
}
// Spielzeit zählt, solange eine Runde oder der Übungsplatz läuft und das Fenster sichtbar ist
setInterval(() => { if (started && !document.hidden) { fortschritt(Fortschritt.addZeit(15)); if (game.phase === 'match' && !lobby.visible) aufgabe({ was: 'zeit', n: 15 }); } }, 15000);
/** Tägliche Aufgaben zählen nur in einer Runde, an der man teilnimmt. */
function aufgabe(e) { if (!me.inMatch) return; clan.melde(e); const fertig = Fortschritt.aufgabe(e); if (fertig.length) { aufgabeGeschafft(fertig); sound.melodie([659, 880], 120, 0.16); } }
const tagwerk = createAufgabenEreignisse({ me, melde: aufgabe });
const onServer = !hasStarter && location.protocol.startsWith('http') && params.get('solo') == null && (location.port !== '' || /^(\d+\.){3}\d+$/.test(location.hostname) || location.hostname === 'localhost' || location.hostname.endsWith('.local'));
const online = createOnline({ server: onServer });
$('mode').value=onServer?'2':'1';
$('mpinfo').textContent = onServer ? 'Spiel im WLAN. Du bekommst eine eigene Lobby und leitest sie. Freunde lädst du danach ein.' : '';
if (onServer && eingeladen()) $('mpinfo').textContent = `Du bist in die Lobby ${eingeladen()} eingeladen. Klicke auf Spielen, um beizutreten.`;
try { $('pname').value = localStorage.getItem('ww-name') || ''; } catch (e) {}
// Konto (Benutzername + Passwort): gilt für den eigenen Stand auf diesem Gerät und wird beim Beitreten vom Host geprüft
const kontoUI = createKontoUI({
  amHost: () => onServer || abgelehnt, onGast: name => melden(name),
  onWechsel: () => { Tasten.lade(); $('pname').dispatchEvent(new Event('input')); if (abgelehnt && Konto.kontoName()) melden(); },
});
$('pname').dispatchEvent(new Event('input')); // Namensschild in der Lobby
$('vpnButton').hidden=onServer;
const spielnetz = setupSpielnetz(factory=>start(null,factory),()=>started,info=>lobby.setFriends?.(info));
if (spielnetz) lobby.setTailscale?.(spielnetz);
// Modus und Bots im Startmenü mit Pfeilen / −+ umschalten
const showMode = () => {
  for (const b of $('lbModi').children) b.setAttribute('aria-checked', String(b.dataset.mode === $('mode').value));
  const art = modusById(chosenArt); $('lbArten').innerHTML = artenListe(art.id); $('lbModi').hidden = !!art.arena; $('lbKlein').hidden = !art.arena;
  $('lbKlein').textContent = artHinweis(art); $('lbTeam').innerHTML = art.teams && !art.koop ? teamReihe([1, 2], wunschTeam) : ''; $('bots').parentElement.hidden = !mitBots(art);
  $('startInfo').textContent = `${art.arena ? art.name : MODUS[$('mode').value] || 'Solo'} ${art.ohneBots ? 'allein oder mit Freunden' : art.plaetze ? 'gegen Bots und Freunde' : `mit ${botsMit(art, clampBots(+$('bots').value))} Bots`}`;
  $('lbBotWarnung').textContent = !mitBots(art) ? '' : vieleBots(botsMit(art, clampBots(+$('bots').value)), art.arena);
};
$('lbModi').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) { $('mode').value = b.dataset.mode; showMode(); } });
$('lbArten').addEventListener('click', e => { const b = e.target.closest('[data-art]'); if (!b) return; rememberArt(b.dataset.art); showMode(); showMap(); $('lbArten').querySelector(`[data-art=${b.dataset.art}]`).focus({ focusVisible: false }); });
try { const n = localStorage.getItem('ww-bots'); if (n !== null) $('bots').value = clampBots(+n); } catch (e) {}
$('bots').max = MAX_BOTS; $('bots').title = `Zahl eintippen, 0 bis ${MAX_BOTS}`;
$('bots').addEventListener('focus', () => $('bots').select());
$('bots').addEventListener('input', () => { if (+$('bots').value > MAX_BOTS) $('bots').value = MAX_BOTS; showMode(); });
$('bots').addEventListener('change', () => { $('bots').value = clampBots(+$('bots').value); merkeBots($('bots').value); showMode(); });
$('lbTeam').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) { wunschTeam = +b.dataset.act.slice(4); showMode(); } });
$('mode').addEventListener('change', showMode); showMode();
function showMap() {
  const art = modusById(chosenArt), l = kartenWahl(art), m = l.find(x => x.id === (started ? lobbyKarte() : gemerkteKarte(art))) || l[0];
  $('lbMapName').textContent = m.name; $('lbMapPick').textContent = `${l.indexOf(m) + 1} / ${l.length}`;
  $('lbMapInfo').textContent = art.arena ? `${art.kurz} ${m.description}` : m.description; $('lbMapImg').src = wahlBild(m.id, art);
}
showMap();
$('join').addEventListener('click', e => {
  const b = e.target.closest('[data-step]') || (e.target === $('lbMapImg') && $('join').querySelector('[data-step=karten]')); if (!b) return;
  if (b.dataset.step === 'karten') { const art = modusById(chosenArt); alleKarten(art, gemerkteKarte(art), id => rememberMap(id, art)); return; }
  const d = +b.dataset.dir;
  if (b.dataset.step === 'map') { const art = modusById(chosenArt); rememberMap(stepMap(gemerkteKarte(art), d, art), art); } // gebaut wird beim Beitreten
  else { $('bots').value = clampBots((+$('bots').value || 0) + d); merkeBots($('bots').value); showMode(); }
});
$('vpn').addEventListener('close',()=>document.activeElement?.blur());
$('vpn').addEventListener('toggle',()=>{
  if ($('vpn').open) {for (const k in keys) keys[k]=false; firing=fireHeld=adsHeld=dragging=false;}
});
function start(e,networkFactory) {
  e?.preventDefault();
  if (started && abgelehnt) { kontoUI.open(); return; }
  if (started || (!networkFactory && $('startbtn').hidden)) return;
  document.activeElement?.blur();
  started = true; if (!lobby.active) intro.style.display = 'none'; $('hud').style.display = 'block'; sound.init();
  me.yaw=0; me.pitch=-.12;
  net = networkFactory ? networkFactory(onNet,col) : onServer ? createWsConnection(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`, onNet, () => { online.getrennt(); if (!updateGetrennt()) verbindungWeg(merkeWieder); }) : createLocalConnection(onNet,col);
  if (net.server) { const tick = net.server.tick; net.server.tick = function (...a) { return messung.misst('bots', () => tick.apply(this, a)); }; }
  killcam.mitSenden(net); melden();
}
/** Beim Host melden. gast = Name ohne Konto (nach einer Ablehnung), sonst das angemeldete Konto bzw. der Name aus der Lobby */
function melden(gast) {
  const konto = gast ? null : Konto.kontoName(), name = helloName = gast || konto || $('pname').value.trim() || 'Spieler';
  if (!gast) try { localStorage.setItem('ww-name', name); } catch (err) {}
  if (Fortschritt.setName(name)) lobby.refreshProfil?.();
  net.hello(name, lobby.skin(), lobby.glider(), Fortschritt.profil(), konto ? Konto.anmeldung() : undefined, onServer ? helloZusatz() : undefined);
}
// Jede Änderung am Profil (EP, Freischaltung, Skinwahl) geht gebündelt an den Host, der sie im Konto speichert
let profilTimer = 0;
Fortschritt.onChange(() => { if (!profilTimer) profilTimer = setTimeout(() => { profilTimer = 0; if (net && me.id && !net.local) net.send({ t: 'profil', profil: Fortschritt.profil() }); }, 1000); });
$('join').addEventListener('submit',start);
if (onServer && wiederBeitreten()) setTimeout(start); // Seite hat sich nach einem Update selbst neu geladen
document.addEventListener('pointerlockchange', () => {
  if (isLocked()) { dragMode=false; $('paused').style.display='none'; modus.kauf?.mausGefangen(); geschehen.mausGefangen(); } else lockFrei=performance.now();
  // Maus frei mitten in der Runde (Esc oder Fensterwechsel): Pausemenü
  if (!isLocked() && started && game.phase==='match' && !teamMap.isOpen() && !lobby.visible && !menue.isOpen() && !modus.kauf?.offen && !geschehen.offen && !inventarFenster.offen && !chat.offen && !$('vpn').open) menue.open('runde');
  fireHeld=firing=false;
  if (!isLocked()) adsHeld=false;
});

// Testmodus: auf die Texturen warten, dann mehrere Bilder zeichnen (Umgebungskarte, Spiegelungen und Belichtung brauchen Vorlauf)
async function testBild() {
  for (const c of kistenSicht.bei(camera.position.x, camera.position.z)) kisteZeigen(c, Math.hypot(c.x - camera.position.x, c.z - camera.position.z), camera.position);
  kistenZeichnen(kistenSicht.bei(camera.position.x, camera.position.z), camera);
  await texturenBereit; await new Promise(f => setTimeout(f, 60));
  for (let i = 0; i < 3; i++) grafik.render(0.0001, i === 0);
}
function finishShot() {
  if (document.body.dataset.sim) { const q = document.createElement('pre'); q.id = 'simlog'; q.textContent = document.body.dataset.sim; document.body.appendChild(q); }
  const pre = document.createElement('pre'); pre.id = 'shotdata'; pre.textContent = renderer.domElement.toDataURL('image/jpeg', 0.9); document.body.appendChild(pre); document.title = `done ${containers.length} · ${renderer.info.render.calls} Aufrufe · ${(renderer.info.render.triangles / 1e6).toFixed(2)} Mio. Dreiecke`;
  if (params.has('dom')) { // Test: 3D-Bild als <img> hinter das HUD legen, damit Chrome --screenshot es mitnimmt
    const img = new Image(); img.src = pre.textContent; img.style.cssText = 'position:fixed;inset:0;width:100%;height:100%';
    document.body.prepend(img); renderer.domElement.style.visibility = 'hidden';
  }
}
if (params.has('test')) window.__ww = { get runde() { return runde; }, Fortschritt, geschehen, musik, inventar, inventarFenster, truhenklang, rolltreppen, nahverkehr, geraete, zerstoerung, aufgabe, messung, schiessstand, sound, bombenklang, schadenklang, onNet, egoWaffe, nahkampf, switchSlot, currentWeapon, schritt: (n) => { for (let i = 0; i < n; i++) update(1 / 30, 5 + i / 30); minimap.sofort(); }, karte: () => teamMap.open(), me, get modus() { return modus; }, game, remotes, grafik, renderer, scene, camera, fahrzeuge, lobby, ehrung, wiederholung, killcam, items, containers, heightAt, keys, update, interaktiv, get world() { return world; }, get net() { return net; }, get col() { return col; } }; // für tools/test-durchlauf.mjs
if (SHOT) {
  // Testmodus: ?shot=x,z,yaw,pitch,höhe[&demo=fp|bus|fall|glide][&sim=Tasten:Frames:yaw]
  const [x, z, yw, pt, hh] = SHOT.split(',').map(Number);
  me.pos.set(x, heightAt(x, z) + (hh || 1.7) - 1.65, z); me.yaw = yw; me.pitch = pt; me.fly = true; me.eye = 1.65;
  intro.style.display = 'none';
  const demo = params.get('demo');
  if (demo) {
    started = true; net = createLocalConnection(onNet); net.hello('Kai', lobby.skin(), lobby.glider());
    setTimeout(() => {
      $('hud').style.display = 'block';
      if (['bus', 'glide', 'fall'].includes(demo)) net.send({ t: 'start' });
      setTimeout(async () => {
        me.yaw = yw; me.pitch = pt;
        if (demo === 'bus') { game.bus.t0 = serverNow() - 15000; }
        else if (demo === 'glide' || demo === 'fall') { me.air = demo; me.pos.set(x, heightAt(x, z) + (hh || 40), z); me.vel.set(0, demo === 'fall' ? -40 : -5, -12); }
        else {
          me.pos.set(x, heightAt(x, z), z); me.fly = false;
          me.inv = [{ w: params.get('w') || 'grenzer', ammo: 30 }, { w: 'sternbrecher', ammo: 30 }]; me.ammo = { '556': 90, 'cell': 40 }; if (params.has('messer')) me.slot = MESSERPLATZ; refreshHeldModels(); hudInventory();
          ['9mm', '12g', '556', '762', '44', '300', 'cell'].forEach((a, i) => addItem({ id: 9100 + i, k: 'a', a, n: AMMO[a].stack, x: x - 3 + i, z: z - 3.5 }));
          ['bandage', 'tourniquet', 'medkit', 'supply'].forEach((m, i) => addItem({ id: 9150 + i, k: 'm', m, n: 1, x: x - 1.5 + i, z: z - 2.6 })); addItem({ id: 9200, k: 'w', w: 'falkenauge', x: x + 2, z: z - 5 });
          if (params.get('sounds')) { // Test: &sounds=1 zeigt Beispielgeräusche in der Geräusch-Anzeige (Blick nach Norden)
            const P = (dx, dy, dz) => me.pos.clone().add(new THREE.Vector3(dx, dy, dz));
            soundViz.add('shot', P(25, 0, -30), 0.9, 1); soundViz.add('step', P(-2, 0, 7), 0.7, 2); soundViz.add('chest', P(-9, 0, -2), 0.6, 'k');
            soundViz.add('reload', P(8, 0, 4), 0.5, 3); soundViz.add('boom', P(-60, 0, -70), 1, 'b'); soundViz.add('energy', P(5, 12, -6), 0.6, 4);
            window.__audio = { sound, soundViz, audioSettings };
          }
          const gt = params.get('gear'); // Test: &gear=federstiefel,pulsorter legt Ausrüstung an und alle Teile auf den Boden
          if (gt) { window.__gear = gear; window.__cont = containers; window.__pois = world.POIS; window.__step = (n, t0) => { for (let i = 0; i < n; i++) update(1 / 30, t0 + i / 30); minimap.sofort(); grafik.render(1 / 30); }; gt.split(',').forEach(g => { const [id, r] = g.split(':'); if (GEAR[id]) gear.give(gearItem(id, r || 'legendary')); }); Object.keys(GEAR).forEach((g, i) => addItem({ id: 9300 + i, ...gearItem(g, GEAR[g].rarity), x: x - 5.5 + i, z: z - 6 })); }
        }
        adsHeld = params.has('ads');
        for (let i = 0; i < (adsHeld ? 10 : 4); i++) update(0.05, 1 + i * 0.05);
        if (params.get('sim')) {
          const [ks, frames, yawT] = params.get('sim').split(':'); if (yawT) me.yaw = +yawT;
          const log = [];
          ks.split(',').forEach(k => { if (!k.startsWith('tap') && k !== 'Fire') keys[k] = true; if (k === 'Fire') { fireHeld = true; firing = true; } });
          for (let i = 0; i < +frames; i++) {
            if (i === 20) ks.split(',').filter(k => k.startsWith('tap')).forEach(k => dispatchEvent(new KeyboardEvent('keydown', { code: k.slice(3) })));
            if (params.get('tap2') && i === +params.get('tap2').split(':')[1]) { const c = params.get('tap2').split(':')[0]; dispatchEvent(new KeyboardEvent('keyup', { code: c })); dispatchEvent(new KeyboardEvent('keydown', { code: c })); }
            if (params.get('strafe')) { const s = Math.sin(i / 12) > 0; keys.KeyA = s; keys.KeyD = !s; me.yaw += (s ? 1 : -1) * 0.035; }
            update(1 / 60, 2 + i / 60);
            if (i % 30 === 0) log.push(`${i}:${me.pos.x.toFixed(1)},${me.pos.y.toFixed(2)},${me.pos.z.toFixed(1)} ${me.air || me.stance}${me.sliding ? '/slide' : ''}${me.mantle ? '/mantle' : ''} ${me.mdbg || ''} v=${Math.hypot(me.vel.x, me.vel.z).toFixed(1)} ${me.surface.name}`);
          }
          document.body.dataset.sim = log.join(' | ');
        }
        if (params.get('killdummy') || params.get('selfdie')) {
          const T = +(params.get('kt') || 3);
          if (params.get('killdummy')) {
            let best = null; for (const r of remotes.values()) if (r.dummy && (!best || r.cur.distanceTo(me.pos) < best.cur.distanceTo(me.pos))) best = r;
            if (best) { const dir = best.cur.clone().sub(me.pos).setY(0).normalize(); blood.spray(best.cur.clone().setY(best.cur.y + 1.3), dir, 14, 1); best.hp = 1; best.bleed = { light: true, heavy: true }; onHitRemote(best, 40, false); }
          } else { me.inMatch = true; onNet({ t: 'bleed', id: me.id, light: true, heavy: true }); me.hp = 20; for (let i = 0; i < 60; i++) update(1 / 30, 2 + i / 30); die('Testgegner', 'grenzer', 0, me.pos.clone().add(new THREE.Vector3(0, 0, -8)), true); }
          for (let i = 0; i < T * 30; i++) update(1 / 30, 4 + i / 30);
          if (params.get('setdead')) me.deathT = +params.get('setdead');
          updateCamera(1 / 30, 9); document.body.dataset.sim = blood.decals.filter(d => d.geometry.attributes.position.count > 100).map(d => { d.geometry.computeBoundingBox(); const b = d.geometry.boundingBox; return [d.position.x, b.min.x, b.max.x, b.min.y, b.max.y, d.visible, d.parent ? 1 : 0].map(v => +(+v).toFixed(2)).join(','); }).join(' / ');
        }
        if (params.has('zuschauen')) { // Test: aus den Augen der ersten Übungspuppe schauen
          const r = [...remotes.values()].find(q => q.dummy); applyRemoteState(r, { p: r.cur.toArray(), y: yw, pi: pt, po: params.get('zuschauen') || 'aim', w: params.get('w') || 'grenzer' });
          me.alive = false; me.deathT = -1; me.spectate = r.id; for (let i = 0; i < 20; i++) update(1 / 30, 8 + i / 30);
          onNet({ t: 'shot', id: r.id, w: 'grenzer', a: r.cur.toArray(), b: [r.cur.x - Math.sin(yw) * 20, r.cur.y, r.cur.z - Math.cos(yw) * 20] }); update(1 / 30, 9);
        }
        if (params.get('ping')) params.get('ping').split(';').forEach((q, i) => { // Test: &ping=x,z;x2,z2 (weitere als Übungspuppen)
          const [px, pz] = q.split(',').map(Number); onNet({ t: 'ping', id: i ? -i : me.id, x: px, y: heightAt(px, pz), z: pz });
        });
        if (params.get('map')) teamMap.open();
        teamMap.update();
        if (params.get('knock')) {
          // Testbild Niederschlagen: knock=1 selbst am Boden · knock=2 Teammitglied wiederbeleben
          game.phase = 'match'; game.teamSize = 3; me.team = 1; me.inMatch = true;
          const now = serverNow(), gy = (px, pz) => heightAt(px, pz);
          const mila = addRemote({ id: 900, name: 'Mila', color: 0x5f8f3e, team: 1, alive: true, inMatch: true, hp: 64 });
          const tobi = addRemote({ id: 901, name: 'Tobi', color: 0x2f9c9c, team: 1, alive: true, inMatch: true, hp: 100 });
          addRemote({ id: 902, name: 'Gegner', color: 0xb5533c, team: 2, alive: true, inMatch: true });
          applyRemoteState(tobi, { p: [x + 40, gy(x + 40, z), z], y: 0, pi: 0, po: 'idle', w: 'grenzer' });
          if (params.get('knock') === '1') {
            applyRemoteState(mila, { p: [x - 2.5, gy(x - 2.5, z - 4), z - 4], y: -0.6, pi: 0, po: 'run', w: 'grenzer' });
            onNet({ t: 'bleed', id: me.id, light: false, heavy: true });
            onNet({ t: 'down', id: me.id, by: 902, w: 'grenzer', until: now + 27400 });
            tobi.alive = false;
          } else {
            const fx = x - Math.sin(me.yaw) * 1.6, fz = z - Math.cos(me.yaw) * 1.6;
            applyRemoteState(mila, { p: [fx, gy(fx, fz), fz], y: me.yaw + 2.4, pi: 0, po: 'down', w: null });
            onNet({ t: 'down', id: 900, by: 902, w: 'grenzer', until: now + 21000 });
            onNet({ t: 'reviving', id: 900, by: me.id, until: now + 2100 });
            tobi.hp = 82;
          }
          for (let i = 0; i < 30; i++) update(1 / 30, 3 + i / 30);
        }
        minimap.sofort(); await testBild(); finishShot();
        if (params.get('knock')) { renderer.domElement.style.opacity = 0; document.body.style.background = `url(${$('shotdata').textContent}) 0 0/100% 100%`; $('lobbypanel').style.display = 'none'; }
      }, 120);
    }, 60);
  } else {
    updateCamera(1, 1.3); himmel.position.copy(camera.position);
    minimap.sofort(); testBild().then(finishShot);
  }
  // Der Testmodus zeichnet nur ein Bild. Größenänderung, Tabwechsel oder ein
  // verlorener WebGL-Kontext (Safari) leeren die Leinwand, daher neu zeichnen.
  const redraw = () => { if (!document.hidden) requestAnimationFrame(() => grafik.render(0.016)); };
  addEventListener('resize', redraw); document.addEventListener('visibilitychange', redraw);
  renderer.domElement.addEventListener('webglcontextrestored', redraw);
} else {
  const zeichneBild = () => {
    clock.update();
    const dt = Math.min(clock.getDelta(), 0.08);
    // Lobby-Bühne zeichnet selbst; die Welt dahinter läuft nur logisch weiter (Netz, Zustand)
    if (lobby.visible) { if (started) still(() => update(dt, clock.getElapsed())); return; }
    if (ehrung.aktiv) { update(dt, clock.getElapsed()); ehrung.bild(dt); return; } // Siegerteam auf der Bühne
    if (started) update(dt, clock.getElapsed());
    else {
      const t=clock.getElapsed(), ground=heightAt(150,120);
      camera.position.set(164+Math.sin(t*.046)*4,ground+12,137);
      camera.lookAt(139,ground+3,103);
      himmel.position.copy(camera.position); himmel.material.uniforms.time.value=t;
      for(const u of world.animated) u(t);
    }
    messung.teil('anzeige'); minimap.draw(); grafik.render(dt);
  };
  const bildFrei = createTakt(); // Bildratengrenze aus den Einstellungen
  renderer.setAnimationLoop(t => { const { grenze, lobbySparen } = grafik.bildwerte; if (!bildFrei(t, lobbySparen && lobby.visible ? Math.min(grenze || 60, 60) : grenze)) return; bildNr++; messung.bild(t); zeichneBild(); musik.schritt(); messung.ende(); });
}
