import { spawnBots, updateBots, clearBots } from './bots.js';
import { cleanSkin, cleanGlider, cleanSiegpose, cleanAusweis, cleanHaut, darfMesser } from './skinIds.js';
import { siegerehrung, beenden, willZurueck } from './siegerehrung.js';
import { cleanProfil, profilKey } from './profile.js';
import { arenaNetz } from './botsArena.js';
import { modusById, kleineKarte, botsFuer, jeTeam, KLASSEN } from './modi.js';
import { stimme, beendeWahl } from './abstimmung.js';
import { pruefePing, PING_PAUSE } from './markierungen.js';
import { neuerModus } from './bombe.js';
import { createAnmeldung } from './konto.js';
import { able, tryKnock, hurtDowned, teamWipe, clearDown, startRevive, stopHelping, tickDowned } from './revive.js';
import { geschuetzt } from './bordwaffen.js';
import { aufstellen, kartenwechsel, tickFahrzeuge, fahrNachricht, fahrzeugListe, schaden } from './fahrbetrieb.js';
// Spiel-Logik des Servers (Battle Royale). Läuft im LAN-Server (Node) und im Solo-Modus im Browser.
import { nutze, tuerenZu, beuteHoehe } from './interaktiv.js';
import { laerm } from './botKampf.js';
import { hoertPing } from './botTeam.js';
import { lobbyChat } from './chat.js';
import { rawHeight, heightAt, LOBBY, WORLD_SIZE, DEFAULT_MAP, cleanMap, setMap as setTerrainMap, MAPS, ZUFALL, kartenFuer, extraMap } from '../world/terrain.js';
import { randomWeaponId, WEAPONS, AMMO, AMMO_IDS } from '../game/weapons.js';
import { GEAR, GEAR_FX, randomGear, gearItem, gearTier } from '../game/gear.js';
import { damage as hitVitals, applyCare } from '../game/field/vitals.mjs';
import { MEDS } from './heilmittel.js';
import { Geschehen } from './geschehen.js';
import { zufallsAufsatz } from '../game/aufsaetze.js';
import { zufallsRuestung } from '../game/ruestung.js';
import { legeAn, repariere, durchRuestung, ruestungsBeute, gegenstand, waffe, gib } from './ruesten.js';
import { nimm } from './botBeute.js';
export { MEDS };

// Treffpunkt/Übungsplatz der aktiven Karte (aus terrain.js, ändert sich beim Kartenwechsel).
export { LOBBY };
/** Nur Tests dürfen eine andere Bot-Zahl verlangen (tools/probe.mjs, im Browser ?test=1). Im Spiel steht sie fest: teilnehmer() in modi.js. */
const probe = () => !!globalThis.wwProbe || globalThis.process?.env?.WW_PROBE === '1';
const COLORS = [0x3f6fa8, 0xb5533c, 0x5f8f3e, 0xc9a55a, 0x8a4fb0, 0x2f9c9c, 0xd07a2a, 0x555a66, 0xc94a7a, 0x4a8fd6, 0x7a9a2a, 0xa83f3f];
export const TEAM_COLORS = ['#4aa8ff', '#f2c14e', '#5fd35f', '#e8483b', '#b15ef0', '#2fd0c0', '#ff8c3a', '#e05aa8', '#9ad13a', '#c0c0c0', '#6f7cff', '#d8a060'];
// Zonenphasen: Warten (s), Schrumpfen (s), Zielradius, Schaden pro Sekunde
const ZONE_PHASES = [[75, 50, 430, 1], [50, 40, 240, 2], [45, 35, 130, 4], [40, 30, 65, 6], [30, 25, 25, 8], [20, 20, 0, 12]];
const BUS_SPEED = 34, BUS_HEIGHT = 240;
function randomMed() { const r = Math.random(); return r < 0.55 ? 'bandage' : r < 0.8 ? 'tourniquet' : 'medkit'; }

const KARTE_WARTEN = 20000; // ms, so lange wartet der Start höchstens auf den Kartenbau, wenn jemand allein spielt
const FREUNDE_WARTEN = 90000, OHNE_AB = 10000; // ms: so lange wartet der Start höchstens auf Mitspieler, die noch laden; ab dann darf der Anführer ohne sie starten

export class GameServer {
  /**
   * collision: Hinderniswelt für Bots. collisionFor(mapId) (nur Node-Server) baut sie bei einem
   * Kartenwechsel neu; im Browser tauscht main.js die Welt selbst aus (Collision.reset).
   * map: Karte, die im Browser schon steht. profiles: Profilspeicher nach Benutzername (createProfilStore aus profile.js), nur beim Host einer LAN-/Tailscale-Runde.
   */
  constructor(collision = null, { collisionFor = null, profiles = null, map = DEFAULT_MAP } = {}) {
    this.collision = collision; this.collisionFor = collisionFor; this.profiles = profiles; this.anmelden = profiles && createAnmeldung(profiles); this.testBots = null;
    this.vorschau = null; // Auswahl im Menü, bis Übungsplatz oder Runde die Welt wirklich brauchen
    this.map = cleanMap(map); this.spielart = 'royale'; this.royaleMap = DEFAULT_MAP; this.zufall = false; this.gespielt = null; this.surfSeed = 0; this.startWarten = null; this.modus = null; // Spielart (modi.js); modus = laufende Runde darin, null im Battle Royale
    this.players = new Map(); this.items = new Map(); this.opened = new Set();
    this.nextId = 1; this.nextItem = 1; this.timers = [];
    this.phase = 'lobby'; this.teamSize = 2; this.host = null; this.bus = null; this.zone = null; this.startTeams = 0; this.lastZoneTick = 0;
    this.geschehen = null; // Aufträge, Händler und Ereignisse der laufenden Runde im Battle Royale
    this.fz = new Map(); this.plaetze = null; if (collision) aufstellen(this, true); // Fahrzeuge (fahrbetrieb.js)
  }
  now() { return Date.now(); }
  broadcast(msg, except = null) { msg.now = this.now(); this.modus?.mitschneiden?.(msg); const s = JSON.stringify(msg); for (const p of this.players.values()) if (!p.bot && p !== except) p.conn.send(s); }
  sendTo(p, msg) { msg.now = this.now(); p.conn.send(JSON.stringify(msg)); }
  // Nur an menschliche Mitspieler im selben Team (inkl. Absender) – Gegner erfahren nichts.
  sendTeam(p, msg) { msg.now = this.now(); const s = JSON.stringify(msg); for (const o of this.players.values()) if (!o.bot && o.inMatch && o.team === p.team) o.conn.send(s); }
  lobbySpot() { const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * LOBBY.r; return { x: LOBBY.x + Math.cos(a) * r, z: LOBBY.z + Math.sin(a) * r }; }
  menschen() { return [...this.players.values()].filter(p => !p.bot); }
  /** So viele Bots spielen mit: Sie füllen auf die feste Zahl der Spielart auf. Zuweisen kann man nur in Tests. */
  get botCount() {
    const art = modusById(this.spielart), auf = this.collision ? botsFuer(art, this.menschen().length) : 0;
    return this.testBots == null || art.id === 'bombe' ? auf : art.arena && !art.plaetze ? Math.min(this.testBots, auf) : this.testBots;
  }
  set botCount(n) { this.testBots = n; }
  get lobbyKarte() { return this.vorschau || this.map; }
  lobbyInfo() {
    return { t: 'lobby', map: this.lobbyKarte, zufall: this.zufall, spielart: this.spielart, surfSeed: this.surfSeed, botCount: this.botCount, teamSize: this.teamSize, host: this.host, phase: this.phase,
      players: [...this.players.values()].filter(p => !p.zombie).map(p => ({ id: p.id, bot: !!p.bot, name: p.name, color: p.color, skin: p.skin, glider: p.glider, siegpose: p.siegpose, ausweis: p.ausweis, team: p.team, alive: p.alive, inMatch: p.inMatch, kills: p.kills })) };
  }

  /**
   * Beitritt mit Anmeldung (hello). Ohne Profilspeicher (Solo) sofort. Sonst prüft der Host das Konto; lehnt er ab, bekommt der
   * Client 'anmeldung {grund}' und darf auf derselben Verbindung ein neues hello schicken. conn.zu = Verbindung inzwischen getrennt.
   */
  async hello(conn, { name, skin, glider, profil, konto }) {
    if (conn.player || conn.pruefung) return null;
    if (!this.anmelden) return this.join(conn, name, skin, glider, profil);
    name = String(name || '').slice(0, 16); conn.pruefung = true;
    let r; try { r = await this.anmelden(name, konto); } catch (e) { r = { ok: false, grund: 'passwort' }; } finally { conn.pruefung = false; }
    if (conn.zu) return null;
    if (!r.ok) { conn.send(JSON.stringify({ t: 'anmeldung', grund: r.grund, warte: r.warte })); return null; }
    return this.join(conn, name, skin, glider, profil, r.gast ? null : { neu: r.neu });
  }
  /** konto: { neu } bei geprüfter Anmeldung (nur aus hello), sonst Gast ohne gespeicherten Fortschritt */
  join(conn, name, skin, glider, profil, konto = null) {
    const id = this.nextId++;
    const p = { id, conn, name: String(name || 'Spieler ' + id).slice(0, 16), color: COLORS[(id - 1) % COLORS.length], skin: cleanSkin(skin), glider: cleanGlider(glider), siegpose: cleanSiegpose(profil?.siegpose), ausweis: cleanAusweis(profil?.ausweis), haut: cleanHaut(profil?.haut), team: 0, hp: 100, shield: 0, alive: this.phase === 'lobby', inMatch: false, kills: 0, state: null, bleed: { light: false, heavy: false } };
    p.konto = !!(konto && this.profiles);
    // Gespeichertes Profil des Kontos: mit dem Stand des Clients zusammenführen, Skin/Gleiter daraus übernehmen
    const saved = p.konto && this.profiles.update(p.name, { ...cleanProfil(profil), skin: p.skin, glider: p.glider, siegpose: p.siegpose, ausweis: p.ausweis, haut: p.haut, ts: profil?.ts });
    if (saved) { p.skin = saved.skin; p.glider = saved.glider; p.siegpose = saved.siegpose; p.ausweis = saved.ausweis; p.haut = saved.haut; }
    this.players.set(id, p); conn.player = p;
    if (!this.host || !this.players.has(this.host)) this.host = id;
    this.sendTo(p, { t: 'welcome', map: this.map, id, color: p.color, skin: p.skin, glider: p.glider, siegpose: p.siegpose, ausweis: p.ausweis, haut: p.haut, name: p.name, profil: saved || undefined, konto: p.konto ? (konto.neu ? 'neu' : 'ok') : undefined, spawn: this.lobbySpot(), phase: this.phase, teamSize: this.teamSize, host: this.host,
      items: [...this.items.values()], opened: [...this.opened], tueren: this.collision?.tueren?.offene() || [], aufzuege: this.collision?.verkehr?.stand(), dinge: this.collision?.geraete?.stand(), bus: this.bus, zone: this.zone, geschehen: this.geschehen?.liste(p), fahrzeuge: fahrzeugListe(this), spielart: this.spielart, modus: this.modus ? this.modus.info() : undefined,
      players: [...this.players.values()].filter(o => o !== p).map(o => ({ id: o.id, bot: !!o.bot, zombie: o.zombie, name: o.name, color: o.color, skin: o.skin, glider: o.glider, siegpose: o.siegpose, ausweis: o.ausweis, haut: o.haut, team: o.team, hp: o.hp, sh: o.shield || 0, alive: o.alive, inMatch: o.inMatch, kills: o.kills, ruest: o.ruest || undefined, state: o.state, down: o.down ? o.down.until : 0 })) });
    this.broadcast({ t: 'join', id, name: p.name, color: p.color, skin: p.skin, glider: p.glider, siegpose: p.siegpose, ausweis: p.ausweis, haut: p.haut, team: p.team, alive: p.alive }, p);
    if (this.modus && this.phase === 'match') this.modus.beitreten(p); // in den Spielarten steigt man mitten in der Runde ein
    this.broadcast(this.lobbyInfo());
    return p;
  }
  leave(conn) {
    conn.zu = true; const p = conn.player; if (!p) return;
    clearDown(this, p); this.modus?.weg(p); this.geschehen?.verlaesst(p);
    this.players.delete(p.id);
    if (this.host === p.id) this.host = [...this.players.values()].find(o=>!o.bot)?.id ?? null;
    if (!this.host) { this.backToLobby(); return; }
    this.broadcast({ t: 'leave', id: p.id, name: p.name });
    this.broadcast(this.lobbyInfo());
    if (this.modus) { this.menschenWeg(); return; }
    if (this.phase === 'match') teamWipe(this, p.team);
    if (this.phase === 'match' || this.phase === 'bus') this.checkWin();
  }
  addItem(it) { const item = { id: this.nextItem++, ...it }; item.x = +item.x.toFixed(2); item.z = +item.z.toFixed(2); if (item.y != null) item.y = beuteHoehe(this, item.x, item.y, item.z); if (item.y != null) item.y = +(+item.y).toFixed(2); this.items.set(item.id, item); return item; }
  ring(x, z, i, n, r = 0.9) { const a = (i / n) * Math.PI * 2 + 0.4; return { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }; }

  /** Einzelstücke (NUR_FUER) darf nur das angemeldete Konto zeigen, bei allen anderen wird daraus das Feldmesser. Ohne Profilspeicher (Solo) gibt es keine Konten. */
  pruefeMesser(p, s) { if (this.profiles && typeof s?.w === 'string' && s.w.startsWith('messer:') && !darfMesser(s.w.slice(7), p.konto ? profilKey(p.name) : null)) s.w = 'messer:feldmesser'; }
  handle(conn, msg) {
    const p = conn.player; if (!p || fahrNachricht(this, p, msg)) return;
    switch (msg.t) {
      case 'state': if (this.modus && (!p.alive || msg.s?.po === 'dead')) break; this.pruefeMesser(p, msg.s); p.state = msg.s; this.broadcast({ t: 'state', id: p.id, s: msg.s }, p); break;
      case 'shot': p.schutz = p.schonT = 0; if (msg.w !== 'messer') { p.schussT = this.now(); laerm(this, p.state?.p, p, !!msg.l); } this.broadcast({ t: 'shot', id: p.id, a: msg.a, b: msg.b, w: msg.w, ...(msg.h && { h: 1 }), ...(msg.l && { l: 1 }) }, p); break;
      case 'hit': {
        const v = this.players.get(msg.target);
        if (!v || !v.alive || !able(p) || this.phase !== 'match' || !v.inMatch) break;
        if (v.team === p.team && v !== p) break; // kein Teambeschuss
        if (this.modus?.geschuetzt(v, p)) break;
        if (msg.w === 'messer' && p.state?.p && v.state?.p && Math.hypot(...p.state.p.map((c, i) => c - v.state.p[i])) > 4.5) break; // Messer reicht nur auf Armlänge (mit Spielraum für Laufwege)
        const dmg = Math.max(0, Math.min(msg.w === 'messer' ? 200 : 400, +msg.dmg || 0));
        const res = this.damage(v, dmg, p, msg.w, !!msg.head);
        if (!this.modus && v.alive && !v.down && res && res.hp > 0) { // Schild fängt den Treffer ab: keine Blutung // Blutungen wie in Tarkov
          const r = Math.random(); let changed = false;
          if (r < 0.12 + dmg / 400) { if (!v.bleed.heavy) changed = true; v.bleed.heavy = true; }
          else if (r < 0.45) { if (!v.bleed.light) changed = true; v.bleed.light = true; }
          if (changed) { v.bleed.by = p.id; v.bleed.w = msg.w; this.broadcast({ t: 'bleed', id: v.id, light: v.bleed.light, heavy: v.bleed.heavy }); }
        }
        break;
      }
      case 'pickup': {
        const item = this.items.get(msg.id); if (!item || !p.alive || p.down) { this.sendTo(p, { t: 'pickfail', id: msg.id }); break; }
        if (this.geschehen?.nimm(p, item)) break; // Wegmünzen und Reisepässe
        this.items.delete(item.id); this.broadcast({ t: 'itemDel', id: item.id });
        if (item.k === 'r') legeAn(this, p, item);
        this.sendTo(p, { t: 'got', item }); break;
      }
      case 'drop': {
        if (p.down || this.modus) break;
        const it = gegenstand(this, p, msg); if (!it) break;
        const item = this.addItem({ ...it, x: +msg.x, z: +msg.z, y: msg.y, ...(it.k === 'a' && !p.bot && { von: p.id }) }); this.broadcast({ t: 'items', items: [item] }); break;
      }
      case 'gib': gib(this, p, msg, nimm); break; // einem Mitspieler etwas übergeben (ruesten.js)
      case 'open': {
        const cid = String(msg.cid); if (this.opened.has(cid) || !p.alive || p.down || this.modus) break;
        this.opened.add(cid); this.broadcast({ t: 'opened', cid });
        const x = +msg.x, z = +msg.z, y = msg.y, out = [];
        if (msg.kind === 'chest') {
          if (Math.random() < 0.4) { // Gadget statt Waffe
            out.push(randomGear()); const a2 = randomAmmo(); out.push({ k: 'a', a: a2, n: AMMO[a2].stack });
          } else {
            const w = randomWeaponId(); const a = WEAPONS[w].ammo;
            out.push(waffe(w, WEAPONS[w].mag, Math.random() < 0.25 ? [zufallsAufsatz(Math.random, w)] : []), { k: 'a', a, n: AMMO[a].stack }, { k: 'a', a, n: AMMO[a].stack });
            if (Math.random() < 0.35) { const a2 = AMMO_IDS[Math.floor(Math.random() * AMMO_IDS.length)]; out.push({ k: 'a', a: a2, n: AMMO[a2].stack }); }
          }
          if (Math.random() < 0.6) out.push({ k: 'm', m: randomMed(), n: 1 });
          if (Math.random() < 0.55) out.push({ k: 'm', m: 'supply', n: 1 + (Math.random() < 0.4 ? 1 : 0) });
          if (Math.random() < 0.3) out.push({ k: 'u', u: zufallsAufsatz() });
          if (Math.random() < 0.28) out.push(zufallsRuestung());
          if (Math.random() < 0.12) out.push({ k: 'm', m: 'flick', n: 1 });
        } else {
          const n = 2 + (Math.random() < 0.5 ? 1 : 0);
          for (let i = 0; i < n; i++) { const a = randomAmmo(); out.push({ k: 'a', a, n: AMMO[a].stack }); }
          if (Math.random() < 0.35) out.push({ k: 'm', m: 'bandage', n: 2 });
          if (Math.random() < 0.2) out.push({ k: 'm', m: 'supply', n: 1 });
          if (Math.random() < 0.08) out.push(randomGear());
          if (Math.random() < 0.12) out.push({ k: 'u', u: zufallsAufsatz() });
        }
        const geld = this.geschehen?.inKiste(msg.kind); if (geld) out.push(geld);
        const items = out.map((it, i) => this.addItem({ ...it, ...this.ring(x, z, i, out.length, 1.0), y }));
        this.broadcast({ t: 'items', items }); break;
      }
      case 'spawnLoot': {
        if (this.phase !== 'lobby') break; // nur auf dem Übungsplatz
        const w = randomWeaponId(); const a = WEAPONS[w].ammo;
        const items = [{ k: 'w', w, mag: WEAPONS[w].mag }, { k: 'a', a, n: AMMO[a].stack * 2 }, { k: 'm', m: randomMed(), n: 1 }, { k: 'm', m: 'supply', n: 2 }, randomGear(), { k: 'u', u: zufallsAufsatz(Math.random, w) }, { k: 'u', u: zufallsAufsatz() }, zufallsRuestung(), { k: 'm', m: 'flick', n: 1 }].map((it, i, l) => this.addItem({ ...it, ...this.ring(+msg.x, +msg.z, i, l.length, 1.1), y: msg.y }));
        this.broadcast({ t: 'items', items }); break;
      }
      case 'team': {
        if (this.phase !== 'lobby') break;
        const klein = modusById(this.spielart).arena, t = Math.max(0, Math.min(klein ? 2 : 12, msg.team | 0));
        if (t && [...this.players.values()].filter(o => o.team === t && o !== p).length >= (klein ? jeTeam(modusById(this.spielart), this.menschen().length) : this.teamSize)) { this.sendTo(p, { t: 'toast', text: `Team ${t} ist voll` }); break; }
        p.team = p.teamWunsch = t; this.broadcast(this.lobbyInfo()); break;
      }
      case 'settings': {
        if (p.id !== this.host || this.phase !== 'lobby') break;
        if (this.startWarten) { this.sendTo(p, this.lobbyInfo()); break; } // die ausgeloste Karte wird gerade gebaut
        const zufall = msg.map === ZUFALL.id; if (msg.map != null) this.zufall = zufall;
        if (msg.teamSize != null) this.teamSize = Math.max(1, Math.min(4, msg.teamSize | 0));
        if (probe() && this.collision && Number.isInteger(msg.botCount) && msg.botCount >= 0) this.testBots = msg.botCount;
        if (msg.map != null && !zufall) this.merkeKarte(msg.map); // vor der Spielart, damit nicht erst eine falsche Karte gebaut wird
        if (msg.spielart != null) this.setSpielart(msg.spielart, msg.vorschau === true);
        if (Number.isInteger(msg.surfSeed) && msg.surfSeed >= 0 && msg.surfSeed < 0x7fffffff) this.surfSeed = msg.surfSeed; // 0 = jede Runde eine neue Strecke
        if (msg.map != null && !zufall) this.waehleKarte(msg.map, msg.vorschau === true);
        this.broadcast(this.lobbyInfo()); break;
      }
      case 'klasse': if (KLASSEN.some(k => k.id === msg.k)) p.klasse = msg.k; break; // Ausrüstung ab dem nächsten Einstieg
      case 'kauf': case 'aktion': case 'ablegen': case 'weiter': case 'surf': this.modus?.nachricht?.(p, msg); break; // Bombenmodus (bombe.js), Surf (surf.js)
      case 'tat': case 'handel': this.geschehen?.nachricht(p, msg); break; // Taste an einem Ort halten, beim Händler kaufen
      case 'wieder': if (this.modus && p.aus) { p.aus = false; p.wieder = Math.max(this.now() + 1000, Number.isFinite(p.wieder) ? p.wieder : 0); this.modus.nachruecken(); } break; // aus dem Lobby-Bildschirm zurück ins Spiel
      case 'stimme': stimme(this, p, msg.k); break; // nächste Karte (abstimmung.js)
      case 'returnLobby':
        if (this.modus && this.phase === 'match') { if (msg.aufgeben && !p.bot) this.modus.tod(p, p, 'aufgabe'); if (!p.alive) { p.aus = true; this.menschenWeg(); } break; }
        // aufgeben: Runde lebend verlassen (Pausemenü), man scheidet aus
        if (msg.aufgeben && !p.bot && p.alive && p.inMatch && this.phase === 'match') this.eliminate(p, p, 'aufgabe');
        if (!p.bot && !p.alive && p.inMatch && this.phase === 'match') p.aus = true; // wer in den Lobby-Bildschirm geht, kommt nicht mehr zurück
        // Jeder Mensch darf zurück, sobald die Runde vorbei ist oder kein Mensch mehr lebt (sonst nur Lobby-Bildschirm im Client)
        if (!p.bot && ((this.phase==='end' && willZurueck(this, p)) || (this.phase==='match' &&
            ![...this.players.values()].some(o=>!o.bot && o.alive && o.inMatch)))) this.backToLobby();
        break;
      case 'uebungsplatz': // Jeder darf die vom Host gewählte Karte betreten.
        if (this.phase === 'lobby' && !this.startWarten && this.vorschau) this.setMap(this.vorschau);
        break;
      case 'start': if (p.id !== this.host || this.phase !== 'lobby') break;
        if (this.startWarten) { if (msg.ohne && this.now() >= this.ohneAb) this.startWarten = this.now(); break; } // nicht länger auf die Fehlenden warten
        if (this.startSperre) { this.sendTo(p, { t: 'toast', text: 'Gleich kommt ein Update, danach geht es weiter' }); break; } // update.js
        if (this.zufall) this.auslosen(); else this.startAufKarte(this.lobbyKarte);
        break;
      case 'laedt': if (msg.map === this.map) p.baut = this.map; break; // Client baut nach dem Beitritt die Karte aus „welcome“
      case 'karteFertig': if (p.baut === msg.map) p.baut = null; break; // Client hat die Karte aus „map“ oder „welcome“ fertig geladen
      case 'heal': {
        if (!p.alive || p.down || !MEDS[msg.kind]) break;
        if (msg.kind === 'bandage') p.bleed.light = false;
        if (msg.kind === 'tourniquet') p.bleed.heavy = false;
        if (msg.kind === 'flick') { repariere(this, p); break; }
        if (msg.kind === 'supply') applyCare(p);
        else if (msg.kind === 'medkit') { p.bleed.light = false; p.hp = Math.min(100, p.hp + 50); }
        else p.hp = Math.min(100, p.hp + 5);
        this.broadcast({ t: 'hp', id: p.id, hp: p.hp, sh: p.shield, by: 0, dmg: 0, heal: true });
        this.broadcast({ t: 'bleed', id: p.id, light: p.bleed.light, heavy: p.bleed.heavy }); break;
      }
      case 'special': this.special(p, msg); break;
      case 'nutze': nutze(this, p, msg); break; // Türen, Tore, Glocken
      case 'ping': { // Team-Markierung: ein Ping pro Spieler, ersetzt den vorherigen
        if (this.phase !== 'match' || !p.inMatch) break;
        const q = pruefePing(msg), jetzt = this.now(); if (!q || (msg.art && !p.bot && jetzt - (p.pingT ?? -Infinity) < PING_PAUSE)) break;
        p.pingT = jetzt; p.ping = q; p.pingJa = new Set();
        this.sendTeam(p, { t: 'ping', id: p.id, ...p.ping }); hoertPing(this, p, p.ping); break;
      }
      case 'pingja': { // „Verstanden“ zur Markierung eines Mitspielers
        const von = this.players.get(msg.id); if (!von?.ping || von === p || von.team !== p.team || !p.inMatch || von.pingJa?.has(p.id)) break;
        (von.pingJa ||= new Set()).add(p.id); this.sendTeam(p, { t: 'pingja', id: von.id, von: p.id }); break;
      }
      case 'unping': if (p.ping) { p.ping = null; this.sendTeam(p, { t: 'unping', id: p.id }); hoertPing(this, p, null); } break;
      case 'revive': startRevive(this, p, msg.target | 0); break;
      case 'reviveStop': stopHelping(this, p); break;
      case 'look': // Skin/Gleiter wechseln (Spind in der Lobby)
        p.skin = cleanSkin(msg.skin); p.glider = cleanGlider(msg.glider); p.siegpose = cleanSiegpose(msg.siegpose); if (msg.ausweis) p.ausweis = cleanAusweis(msg.ausweis); if (msg.haut) p.haut = cleanHaut(msg.haut);
        this.broadcast({ t: 'look', id: p.id, skin: p.skin, glider: p.glider, siegpose: p.siegpose, ausweis: p.ausweis, haut: p.haut }, p); this.broadcast(this.lobbyInfo()); break;
      case 'profil': // Fortschritt/Auswahl des Spielers in seinem Konto speichern (Werte können nur wachsen)
        if (p.konto && msg.profil) this.profiles.update(p.name, msg.profil); break;
      case 'chat': lobbyChat(this, p, msg); break; // Kanäle: chat.js
    }
  }

  /** Spielart wählen: die Modi laufen auf der zuletzt gewählten kleinen Karte, Battle Royale auf der zuletzt gewählten großen. */
  setSpielart(id, vorschau = false) {
    const m = modusById(id), l = kartenFuer(m); if (!l.length) return;
    if (m.id !== this.spielart) for (const p of this.players.values()) p.team = p.teamWunsch = 0; // Teamwahl gilt nur für die Spielart, in der sie getroffen wurde
    this.spielart = m.id; this.surfSeed = 0;
    const karte = l.find(k => k.id === this.lobbyKarte) || l.find(k => k.id === (kleineKarte(m) ? this.arenaMap : this.royaleMap)) || l[0];
    this.setMap(karte.id, vorschau);
  }
  istArena(id) { return !!MAPS.find(k => k.id === id)?.arena; }
  merkeKarte(id) { id = cleanMap(id); if (this.istArena(id)) this.arenaMap = id; else this.royaleMap = id; return id; }
  /** Kartenwahl des Hosts: Große Karten gehören zum Battle Royale, kleine zu den Modi. */
  waehleKarte(id, vorschau = false) {
    id = this.merkeKarte(id); if (kartenFuer(modusById(this.spielart)).some(k => k.id === id)) this.setMap(id, vorschau);
  }
  /** Spielt kein Mensch mehr mit (alle im Lobby-Bildschirm), endet die Runde. */
  menschenWeg() {
    if (![...this.players.values()].some(o => !o.bot && o.inMatch && !o.aus)) this.backToLobby();
    else { if (this.phase === 'match') this.modus?.nachruecken(); this.broadcast(this.lobbyInfo()); }
  }

  /** Zufällige Karte: auslosen (nie zweimal hintereinander dieselbe) und starten, sobald alle Menschen sie gebaut haben. */
  auslosen() {
    const alle = kartenFuer(modusById(this.spielart)), l = alle.length > 1 ? alle.filter(k => k.id !== this.gespielt) : alle;
    this.startAufKarte(l[Math.floor(Math.random() * l.length)].id);
  }
  startAufKarte(id) {
    const menschen = [...this.players.values()].filter(p => !p.bot), zusammen = menschen.length > 1;
    if (id !== this.map) this.setMap(id); // jetzt laden alle
    else { this.vorschau = null; if (!zusammen || !menschen.some(p => p.baut)) { this.startMatch(); return; } }
    const now = this.now(); this.ohneAb = now + OHNE_AB; this.startWarten = now + (zusammen ? FREUNDE_WARTEN : KARTE_WARTEN); this.meldeWarten();
  }
  /**
   * Die Runde beginnt, sobald alle Menschen geladen haben. Wer bis startWarten nicht fertig ist, steigt später ein.
   * Im Browser muss auch die Kollision der Bots schon getauscht sein (fzWarten).
   */
  pruefeStart(now) {
    if (now < this.startWarten && (this.fzWarten || [...this.players.values()].some(p => !p.bot && p.baut))) { this.meldeWarten(); return; }
    this.startWarten = null; this.meldeWarten();
    if (!this.startSperre) this.startMatch(); else this.broadcast({ t: 'toast', text: 'Gleich kommt ein Update, danach geht es weiter' });
  }
  /** Allen sagen, auf wen der Start noch wartet (warten), aber nur wenn sich etwas geändert hat. Allein gibt es nichts zu melden. */
  meldeWarten() {
    const l = this.startWarten ? [...this.players.values()].filter(p => !p.bot) : [], laden = l.filter(p => p.baut).map(p => p.id);
    const stand = l.length > 1 && laden.length ? l.map(p => p.id) + '|' + laden + '|' + this.host : ''; if (stand === (this.warteStand || '')) return;
    this.warteStand = stand; this.broadcast(stand ? { t: 'warten', laden, von: l.length, ohneAb: this.ohneAb } : { t: 'warten' });
  }

  /** Kartenwechsel (nur in der Lobby): Gelände tauschen, alle auf den neuen Übungsplatz setzen. */
  setMap(id, vorschau = false) {
    id = cleanMap(id);
    this.vorschau = vorschau && id !== this.map ? id : null;
    if (vorschau || id === this.map) return;
    this.map = id;
    if (this.collisionFor) this.collision = this.collisionFor(id); else setTerrainMap(id);
    this.items.clear(); this.opened.clear(); tuerenZu(this); kartenwechsel(this);
    for (const p of this.players.values()) { p.state = null; p.baut = p.bot ? null : id; if (!p.bot) this.sendTo(p, { t: 'map', map: id, spawn: this.lobbySpot() }); }
  }

  /** Spezialitems: Späherdrohne (Team sieht Gegner) und Glutregen-Luftschlag. */
  special(p, msg) {
    if (!p.alive || p.down || this.modus?.spezial && !this.modus.spezial(p, msg.s)) return;
    if (msg.s === 'spaeher') {
      const r = Math.max(50, Math.min(GEAR_FX.max.uavRange, +msg.range || 160)), time = Math.max(5000, Math.min(GEAR_FX.max.uavTime, +msg.time || 15000));
      this.broadcast({ t: 'uav', by: p.id, team: p.team, x: +msg.x || 0, z: +msg.z || 0, r, until: this.now() + time });
    } else if (msg.s === 'glutregen') {
      const x = +msg.x || 0, y = +msg.y || 0, z = +msg.z || 0, F = GEAR_FX;
      const t0 = this.now() + F.strikeDelay, a = Math.random() * Math.PI, pts = [], shells = Math.max(3, Math.min(F.max.shells, msg.shells | 0 || 7));
      for (let i = 0; i < shells; i++) { // Einschläge entlang einer Linie über dem Ziel
        const k = (i / (shells - 1) - 0.5) * 2 * F.strikeSpread, j = (Math.random() - 0.5) * 3;
        const px = x + Math.cos(a) * k - Math.sin(a) * j, pz = z + Math.sin(a) * k + Math.cos(a) * j;
        const h = Math.max(rawHeight(px, pz), y - 3);
        pts.push([+px.toFixed(1), +(Math.abs(h - y) < 4 ? y : h).toFixed(1), +pz.toFixed(1), t0 + i * F.strikeGap]);
      }
      this.broadcast({ t: 'strike', by: p.id, x, y, z, pts });
      for (const pt of pts) this.timers.push({ at: pt[3], fn: () => this.strikeHit(p, pt) });
    }
    const x = +msg.x, y = +msg.y, z = +msg.z, ok = [x, y, z].every(Number.isFinite), F = GEAR_FX;
    if (msg.s === 'rauch' && ok) { const jetzt = this.now(); this.rauch = [...(this.rauch || []).filter(r => r.bis > jetzt), { x, y, z, r: Math.max(3, Math.min(F.max.smoke, +msg.r || 6)), ab: jetzt + 900, bis: jetzt + F.smokeTime - 1500 }]; } // Bots sehen nicht hindurch
    if (msg.s === 'rauch' && ok) this.broadcast({ t: 'smoke', by: p.id, x, y, z, r: Math.max(3, Math.min(F.max.smoke, +msg.r || 6)), until: this.now() + F.smokeTime });
    if (msg.s === 'platte' && ok) this.broadcast({ t: 'pad', id: this.nextItem++, by: p.id, x, y, z, r: msg.r, v: Math.max(10, Math.min(26, +msg.v || 16)), until: this.now() + F.padTime });
    if (msg.s === 'tarn') { p.getarnt = this.now() + Math.max(1000, Math.min(F.max.cloak, +msg.time || 6000)); this.broadcast({ t: 'cloak', id: p.id, until: p.getarnt }); }
    if (msg.s === 'quelle' && ok) {
      const hps = Math.max(1, Math.min(F.max.hps, +msg.hps || 3)), until = this.now() + F.springTime, team = p.team;
      this.broadcast({ t: 'totem', by: p.id, team, x, y, z, r: msg.r, until });
      for (let i = 1; i <= F.springTime / 1000; i++) this.timers.push({ at: this.now() + i * 1000, fn: () => {
        for (const v of this.players.values()) {
          if (!v.alive || v.down || v.team !== team || !v.state || !v.state.p || v.hp >= 100) continue;
          if (Math.hypot(v.state.p[0] - x, v.state.p[1] - y, v.state.p[2] - z) > F.springRadius) continue;
          v.hp = Math.min(100, v.hp + hps); this.broadcast({ t: 'hp', id: v.id, hp: v.hp, by: 0, dmg: 0, heal: true });
        }
      } });
    }
  }
  strikeHit(by, pt) {
    if (this.phase !== 'match') return;
    const R = GEAR_FX.strikeRadius;
    for (const f of this.fz.values()) { const d = Math.hypot(f.z.x - pt[0], f.z.y + 0.9 - pt[1], f.z.z - pt[2]); if (d < R + 1.5) schaden(this, f, GEAR_FX.strikeDmg * 3 * (1 - d / (R + 1.5) * 0.7), by, 'glutregen'); }
    for (const v of this.players.values()) {
      if (!v.alive || !v.inMatch || !v.state || !v.state.p || v.state.po === 'bus') continue;
      if (v.team === by.team || geschuetzt(this, v)) continue; // kein Teamschaden, auch nicht für den Rufer; im Panzer ist man sicher
      const d = Math.hypot(v.state.p[0] - pt[0], (v.state.p[1] + 0.9) - pt[1], v.state.p[2] - pt[2]); if (d >= R) continue;
      this.damage(v, Math.round(GEAR_FX.strikeDmg * (1 - d / R * 0.7)), by, 'glutregen', false, pt.slice(0, 3));
    }
  }
  /** ort = Quelle des Schadens, wenn sie nicht beim Verursacher liegt (Explosionen), für die Richtungsanzeige. */
  damage(v, dmg, by, w, head, ort = null) {
    v.kopf = !!head && !!by; // letzter Treffer, für die Abschussliste
    if (this.modus) { if (!v.alive || this.modus.geschuetzt(v, by)) return; v.treffT = this.now(); if (this.modus.rechne) dmg = this.modus.rechne(v, dmg, by); }
    if (!this.modus && by && (v.schonT || 0) > this.now()) return; // gerade erst zurückgekehrt
    if (by && by !== v && !v.bleedTick) { v.treffT = this.now(); v.vonId = by.id; } // Bots merken, wer sie trifft
    if (v.down) { hurtDowned(this, v, dmg, by, w); return; }
    if (v.helping && by && by !== v && !v.bleedTick) stopHelping(this, v); // eigener Treffer bricht die Hilfe ab
    let rm = null; if (v.ruest && !v.bleedTick && (by || w)) ({ dmg, meldung: rm } = durchRuestung(v, dmg, head)); // Rüstung fängt ab, was nach dem Schild ans Leben ginge
    // Schild zuerst (src/game/field/vitals.mjs); Zone und Blutung gehen direkt aufs Leben.
    const res = hitVitals(v, dmg, v.bleedTick ? 'bleed' : !by && !w ? 'storm' : 'hit') || { hp: 0, shield: 0, broken: false };
    this.broadcast({ t: 'hp', id: v.id, hp: v.hp, sh: v.shield, by: by ? by.id : 0, dmg, head, br: res.broken ? 1 : 0, bl: v.bledOut != null && v.bleedTick ? 1 : 0, ...(!by && !w && !v.bleedTick && { gas: 1 }), ...(ort && { o: ort.map(n => +n.toFixed(1)) }), ...rm });
    if (v.hp <= 0 && this.modus) this.modus.tod(v, by, w);
    else if (v.hp <= 0 && !tryKnock(this, v, by, w)) this.eliminate(v, by, w);
    return res;
  }
  eliminate(v, by, w) {
    if (this.modus) { this.modus.tod(v, by, w); return; }
    clearDown(this, v);
    v.alive = false; v.bleed = { light: false, heavy: false }; if (by && by !== v) by.kills++;
    // Ausrüstung fallen lassen
    const st = v.state;
    if (st && st.p) {
      const out = [];
      (st.inv || []).forEach(it => { if (it && WEAPONS[it.w]) out.push(waffe(it.w, it.m, it.x)); });
      (Array.isArray(st.xs) ? st.xs : []).slice(0, 12).forEach(x => { const it = gegenstand(this, v, { k: 'u', u: x }); if (it) out.push(it); });
      out.push(...ruestungsBeute(v)); v.ruest = null;
      Object.entries(st.am || {}).forEach(([a, n]) => { if (AMMO[a] && n > 0) out.push({ k: 'a', a, n: n | 0 }); });
      Object.entries(st.md || {}).forEach(([m, n]) => { if (MEDS[m] && n > 0) out.push({ k: 'm', m, n: n | 0 }); });
      (st.gr || []).forEach(it => { if (it && GEAR[it.g] && it.n > 0) out.push(gearItem(it.g, it.r, it.n | 0)); });
      const items = out.map((it, i) => this.addItem({ ...it, ...this.ring(st.p[0], st.p[2], i, out.length, 1.1), y: st.p[1] }));
      if (items.length) this.broadcast({ t: 'items', items });
    }
    this.geschehen?.tod(v, by, w);
    const teamsAlive = this.aliveTeams();
    const teamOut = !teamsAlive.has(v.team);
    this.broadcast({ t: 'kill', bleed: !!v.bledOut, killer: by && by !== v ? by.id : 0, victim: v.id, w: w || null, ...(v.kopf && by && { kopf: 1 }), kills: by ? by.kills : 0, place: teamOut ? teamsAlive.size + 1 : 0, zone: !by && !w });
    teamWipe(this, v.team);
    this.checkWin();
  }
  aliveTeams() { const s = new Set(); for (const p of this.players.values()) if (able(p)) s.add(p.team); return s; }
  checkWin() {
    if (this.modus) return;
    if (this.phase !== 'match' && this.phase !== 'bus') return;
    const teams = this.aliveTeams();
    if ((this.startTeams >= 2 && teams.size <= 1) || teams.size === 0) {
      const team = teams.size ? [...teams][0] : null;
      const winners = [...this.players.values()].filter(p => p.inMatch && p.team === team).map(p => p.name);
      beenden(this, { team, winners }, team != null && this.teamSize > 1 ? siegerehrung([...this.players.values()].filter(p => p.inMatch && p.team === team)) : null);
    }
  }
  backToLobby() {
    this.timers.length = 0; this.modus = null; this.geschehen = null; this.startWarten = null; this.meldeWarten();
    clearBots(this);
    this.phase = 'lobby'; this.items.clear(); this.opened.clear(); tuerenZu(this); this.bus = null; this.zone = null;
    for (const p of this.players.values()) { p.alive = true; p.hp = 100; p.shield = 0; p.state = null; p.kills = 0; p.inMatch = false; p.ping = null; p.bleed = { light: false, heavy: false }; p.down = null; p.helping = 0; p.aus = false; p.getarnt = 0; p.ruest = null; p.team = p.teamWunsch || 0; }
    for (const p of this.players.values()) this.sendTo(p, { t: 'phase', phase: 'lobby', spawn: this.lobbySpot() });
    beendeWahl(this); aufstellen(this); this.broadcast(this.lobbyInfo());
  }

  /**
   * Battle Royale: Menschen aus einer Lobby spielen zusammen. Es zählt nur die eigene Teamwahl aus der Lobby, nie das Team der letzten Runde.
   * Wer nichts gewählt hat, kommt in das vollste Team mit freiem Platz; passen nicht alle in eines, füllt sich in Beitrittsreihenfolge das nächste.
   */
  teamsBilden(list) {
    if (this.teamSize === 1) { list.forEach(p => p.team = p.id); return; }
    const zahl = new Map(), rein = (p, t) => { p.team = t; zahl.set(t, (zahl.get(t) || 0) + 1); }, offen = [];
    for (const p of list) if (p.teamWunsch && (zahl.get(p.teamWunsch) || 0) < this.teamSize) rein(p, p.teamWunsch); else offen.push(p);
    for (const p of offen) {
      let t = [...zahl].filter(([, n]) => n < this.teamSize).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
      if (!t) for (t = 1; zahl.has(t);) t++;
      rein(p, t);
    }
  }
  startMatch() {
    const list = [...this.players.values()];
    if (!list.length) return;
    this.botTakt = null; this.gespielt = this.map; for (const p of list) p.ruest = null;
    if (modusById(this.spielart).arena) {
      this.items.clear(); this.opened.clear(); tuerenZu(this); this.bus = null; this.zone = null; this.phase = 'match'; this.lastBotTick = this.now();
      this.modus = neuerModus(this, this.spielart, extraMap()?.arena); this.modus.start(); return;
    }
    this.teamsBilden(list);
    list.forEach(p => { p.inMatch = true; p.alive = true; p.hp = 100; p.shield = 0; p.kills = 0; p.ping = null; p.bleed = { light: false, heavy: false }; p.down = null; p.helping = 0; });
    for (const p of list) p.state = null;
    this.items.clear(); this.opened.clear(); tuerenZu(this);
    // Flugroute quer über die Insel (Länge und Versatz passen sich der Kartengröße an)
    const sc = WORLD_SIZE / 1600, L = WORLD_SIZE / 2 + 20;
    const a = Math.random() * Math.PI * 2, off = (Math.random() - 0.5) * 300 * sc;
    const nx = -Math.sin(a), nz = Math.cos(a);
    const from = [Math.cos(a) * -L + nx * off, Math.sin(a) * -L + nz * off], to = [Math.cos(a) * L + nx * off, Math.sin(a) * L + nz * off];
    const dur = Math.hypot(to[0] - from[0], to[1] - from[1]) / BUS_SPEED * 1000;
    const t0 = this.now() + 4000;
    // Auch über dem Nordmassiv bleibt genügend Höhe für den freien Fall.
    let y = BUS_HEIGHT;
    for (let i=0; i<=410; i++) {
      const k=i/410;
      y=Math.max(y,110+heightAt(from[0]+(to[0]-from[0])*k,from[1]+(to[1]-from[1])*k));
    }
    this.bus = { from, to, y: Math.ceil(y), t0, dur };
    this.zoneScale = sc;
    this.zone = { idx: -1, cx: 0, cz: 0, r: Math.round(900 * sc), ncx: 0, ncz: 0, nr: Math.round(900 * sc), waitEnd: t0, shrinkEnd: t0, dmg: 1 };
    this.nextZone();
    this.phase = 'match';
    this.lastBotTick = this.now();
    this.trupps = null; this.vergeben = null; this.laerm = null; this.rauch = null; this.gadgets = null; this.collision?.kisten; // Kistenplätze festlegen, solange alle Türen zu sind
    aufstellen(this); spawnBots(this,COLORS);
    this.startTeams = this.aliveTeams().size;
    this.broadcast({ t: 'phase', phase: 'bus', bus: this.bus, zone: this.zone, teamSize: this.teamSize });
    this.broadcast(this.lobbyInfo());
    if (this.collision) { this.geschehen = new Geschehen(this); this.geschehen.start(); }
  }
  nextZone() {
    const z = this.zone; z.idx++;
    if (z.idx >= ZONE_PHASES.length) { z.cx = z.ncx; z.cz = z.ncz; z.r = z.nr; z.waitEnd = z.shrinkEnd = Infinity; return; }
    const [wait, shrink, nr0, dmg] = ZONE_PHASES[z.idx], nr = Math.round(nr0 * (this.zoneScale || 1));
    z.cx = z.ncx; z.cz = z.ncz; z.r = z.nr;
    // neuer Mittelpunkt innerhalb der aktuellen Zone, bevorzugt auf Land
    let best = null;
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * Math.max(0, z.r - nr) * (z.idx === 0 ? 0.6 : 1);
      const x = z.cx + Math.cos(a) * d, zz = z.cz + Math.sin(a) * d; const h = rawHeight(x, zz);
      if (h > 2 && h < 100) { best = [x, zz]; break; } if (!best) best = [x, zz];
    }
    z.ncx = +best[0].toFixed(1); z.ncz = +best[1].toFixed(1); z.nr = nr; z.dmg = dmg;
    const base = Math.max(this.now(), z.shrinkEnd === Infinity ? this.now() : z.shrinkEnd);
    z.waitEnd = base + wait * 1000; z.shrinkEnd = z.waitEnd + shrink * 1000;
  }
  zoneNow(t = this.now()) {
    const z = this.zone; if (!z) return null;
    if (t <= z.waitEnd) return { x: z.cx, z: z.cz, r: z.r };
    const k = Math.min(1, (t - z.waitEnd) / (z.shrinkEnd - z.waitEnd));
    return { x: z.cx + (z.ncx - z.cx) * k, z: z.cz + (z.ncz - z.cz) * k, r: z.r + (z.nr - z.r) * k };
  }
  /** teil > 0: Zwischentakt, nur ein Teil der Bots ist dran (taktgeber). */
  tick(teil = 0, teile = 1) {
    const now = this.now();
    if (teil) { if (this.phase === 'match') { if (this.modus) this.modus.tick(now, teil, teile); else updateBots(this, now, teil, teile); } return; }
    for (let i; (i = this.timers.findIndex(t => t.at <= now)) >= 0;) this.timers.splice(i, 1)[0].fn(); // fn darf selbst Timer anlegen oder alle löschen
    if ((this.phase === 'lobby' || this.modus && !this.botCount) && this.istArena(this.map) && this.collision) arenaNetz(this, extraMap().arena).bauen(12); // Wege der Bots vorbereiten, auch ohne Bots: sie rücken nach, wenn ein Mensch geht
    if (this.modus) { if (this.phase === 'match') this.modus.tick(now, teil, teile); return; }
    if (this.phase === 'match' && this.botCount) updateBots(this,now,teil,teile);
    tickFahrzeuge(this, now);
    if (this.startWarten) this.pruefeStart(now);
    tickDowned(this, now); this.geschehen?.tick(now);
    if (this.phase === 'match' && now - (this.lastBleed || 0) >= 1000) {
      this.lastBleed = now;
      for (const p of this.players.values()) {
        if (!p.alive || !p.inMatch || !(p.bleed.light || p.bleed.heavy)) continue;
        const dmg = (p.bleed.light ? 1 : 0) + (p.bleed.heavy ? 3 : 0);
        p.bledOut = p.hp - dmg <= 0; p.bleedTick = true;
        this.damage(p, dmg, this.players.get(p.bleed.by) || null, p.bleed.w, false);
        p.bledOut = false; p.bleedTick = false;
      }
    }
    if (this.phase === 'match' && this.zone) {
      if (now >= this.zone.shrinkEnd && this.zone.shrinkEnd !== Infinity) { this.nextZone(); this.broadcast({ t: 'zone', zone: this.zone }); }
      if (now - this.lastZoneTick >= 1000 && now > this.bus.t0 + this.bus.dur * 0.3) {
        this.lastZoneTick = now; const zn = this.zoneNow(now);
        for (const p of this.players.values()) {
          if (!p.inMatch || !p.alive || !p.state || !p.state.p || p.state.po === 'bus') continue;
          if (Math.hypot(p.state.p[0] - zn.x, p.state.p[2] - zn.z) > zn.r) this.damage(p, this.zone.dmg, null, null, false);
        }
      }
    }
  }
}
function randomAmmo() {
  const w = { '9mm': 5, '12g': 3, '556': 5, '762': 3, '44': 2, '300': 1, 'cell': 1 }; let r = Math.random() * 20;
  for (const [a, n] of Object.entries(w)) { r -= n; if (r <= 0) return a; } return '9mm';
}

/**
 * Lässt den Server laufen: zehn Takte je Sekunde. Bei vielen Bots wird jeder Takt in vier Teile zerlegt, in jedem ist ein Viertel der
 * Bots dran. Sonst stünde das Bild im Browser (Solo, Gastgeber) alle 100 ms kurz still. Gibt den Timer für clearInterval zurück.
 */
export function taktgeber(server) {
  let n = 0, teile = 1, zuletzt = performance.now();
  return setInterval(() => {
    const t = performance.now(), pause = t - zuletzt > 300; zuletzt = t;
    if (pause) { n = 0; server.tick(); return; } // Tab im Hintergrund: der Browser weckt nur noch selten, dann alle auf einmal
    const k = n++ % 4; if (!k) teile = server.botCount > (server.modus ? 40 : 8) ? 4 : 1; if (k < teile) server.tick(k, teile);
  }, 25);
}

/** Solo-Modus: gleicher Server, aber im Browser. */
export function createLocalConnection(onMessage, collision, map) {
  const server = new GameServer(collision, { map }); server.teamSize = 1;
  const conn = { local: true, send: (s) => setTimeout(() => onMessage(JSON.parse(s)), 0) };
  taktgeber(server);
  return { local: true, server, hello(name, skin, glider, profil) { server.join(conn, name, skin, glider, profil); }, send(msg) { server.handle(conn, msg); } };
}

export function createWsConnection(url, onMessage, onClose) {
  const ws = new WebSocket(url); const queue = [];
  ws.onmessage = (e) => onMessage(JSON.parse(e.data));
  ws.onclose = () => onClose && onClose();
  ws.onopen = () => { queue.forEach(m => ws.send(m)); queue.length = 0; };
  const send = (msg) => { const s = JSON.stringify(msg); ws.readyState === 1 ? ws.send(s) : queue.push(s); };
  return { local: false, hello(name, skin, glider, profil, konto, zusatz) { send({ t: 'hello', name, skin, glider, profil, konto, ...zusatz }); }, send }; // zusatz: Lobbycode und Sitz (ui/freunde.js)
}
