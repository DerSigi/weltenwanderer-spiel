// Killcam: Nach dem Tod sieht man die letzten Sekunden noch einmal aus den Augen des Gegners.
// Läuft ganz im Client: hoeren() schreibt mit, was der Server ohnehin an alle schickt, mitSenden() die eigenen Zustände und Schüsse.
// Abgespielt wird die Szene wie das „Play of the Game“ mit Doppelgängern (wiederholung.js). Die Runde läuft dabei weiter: Was sie an Figuren,
// Türen und Fahrzeugen ändert, wartet in `wartend` und wird am Ende nachgeholt. Der Wiedereinstieg wird nie verzögert, er bricht die Killcam ab.
// Im Bombenmodus gibt es keine: Dort sieht man nach dem Tod nur dem eigenen Team zu.
import { VERSATZ } from './wiederholung.js';
import { LUPE_TEMPO, LUPE_ZEIT } from '../net/highlight.js';
import { packen, entpacken } from './fahrphysik.js';

const GEDAECHTNIS = 14000, VOR = 3600, NACH = 700, MINDESTENS = 900; // ms: Mitschnitt, Szene vor und nach dem Tod, kürzeste sinnvolle Szene
const PAUSE = 1100, LUFT = 150;      // so lange sieht man erst den eigenen Sturz; Abstand zum Wiedereinstieg
const UMKREIS = 70, WEITERE = 8;     // andere Spieler in der Szene: Entfernung in m und Höchstzahl
const MITSCHNITT = new Set(['state', 'states', 'shot', 'hp', 'kill', 'respawn', 'tuer', 'fz', 'sitz']);
const WARTET = new Set(['state', 'states', 'hp', 'kill', 'respawn', 'down', 'reviving', 'revived', 'bleed', 'tuer', 'join', 'leave', 'look', 'lobby', 'fz', 'sitz', 'fzhp', 'fzknall', 'fahrzeuge']);
const KEY = 'ww-killcam';

const zeile = (id, s) => [id, s.p[0], s.p[1], s.p[2], s.y || 0, s.pi || 0, s.po, s.w || null, (s.rl ? 1 : 0) + (s.lu ? 2 : 0), ...(s.wx?.length ? [s.wx] : [])];
const fern = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2], a[3] - b[3]);

/** o: { me, remotes, col, sound, phase(), modus(), wiederholung(), fahrzeuge(), addRemote, removeRemote, verarbeiten(m), waffe(w), verdeckt() } */
export function createKillcam(o) {
  const { me, remotes } = o; let an = true; try { an = localStorage.getItem(KEY) !== '0'; } catch (e) {}
  let log = [], nieder = null, tod = null, bau = null, wartend = [], stand = null;

  const schreib = (t, e, vorher) => { log.push([t, e, vorher]); if (log.length > 400 && log[0][0] < t - GEDAECHTNIS * 1.5) log.splice(0, log.findIndex(x => x[0] >= t - GEDAECHTNIS)); };
  const im = (ab, bis) => log.filter(x => x[0] >= ab && x[0] <= bis);
  /** Letzter direkter Treffer dieses Gegners: Wer verblutet, will die Wunde sehen, nicht das Verbluten. */
  const wunde = (by) => log.findLast(([, e]) => e.t === 'hp' && e.id === me.id && e.by === by && e.dmg > 0 && !e.bl && !e.heal)?.[0];

  /** Zustand eines Spielers zu Beginn der Szene. Wer stillsteht, meldet nichts, dann gilt sein heutiger Stand. */
  function anfang(id, staende) {
    const z = staende.get(id);
    const r = remotes.get(id); return z || (r?.hasPos ? zeile(id, { p: r.tgt.toArray(), y: r.yaw, pi: r.pitch, po: r.pose, w: r.wid, rl: r.rl, lu: r.luft, wx: r.wx }) : null);
  }
  const person = (p) => ({ id: p.id, name: p.name, color: p.color, skin: p.skin, glider: p.gliderId ?? p.glider, ausweis: p.ausweis, haut: p.haut, team: p.team, bot: p.bot });

  /** Szene um den Zeitpunkt t aus dem Mitschnitt schneiden. platz = Zeit auf dem Bildschirm bis zum Wiedereinstieg. */
  function schneiden(t, gegner, w, platz) {
    const r = remotes.get(gegner); if (!r) return null;
    const zusatz = LUPE_ZEIT * (1 / LUPE_TEMPO - 1), lupe = platz > VOR + NACH + zusatz, vor = Math.min(VOR, platz - NACH - (lupe ? zusatz : 0));
    let ab = Math.max(t - vor, log[0]?.[0] ?? t); const bis = t + NACH;
    for (const [z, e] of log) if (e.t === 'respawn' && z > ab && z < t && (e.id === me.id || e.id === gegner)) ab = z + 60; // gerade erst eingestiegen
    if (t - ab < MINDESTENS) return null;
    // Je Spieler der letzte Stand bis zum Stichtag, sonst die erste spätere Meldung.
    // Nur für Schütze und Opfer brauchen wir außerdem die Position beim Treffer.
    const start = new Map(), treffer = new Map();
    for (const [zeit, e] of log) {
      if (!Array.isArray(e)) continue;
      const id = e[0];
      if (zeit <= ab || !start.has(id)) start.set(id, e);
      if ((id === gegner || id === me.id) && (zeit <= t || !treffer.has(id))) treffer.set(id, e);
    }
    const zg = anfang(gegner, start), zi = anfang(me.id, start);
    if (!zg || !zi || zg[6] === 'bus' || zg[6] === 'dead') return null;
    const teil = im(ab, bis), neu = new Set(), opfer = new Set();
    for (const [, e] of teil) {
      if (e.t === 'respawn') neu.add(e.id);
      if (e.t === 'kill') opfer.add(e.victim);
    }
    const lebte = id => opfer.has(id) || id === me.id || !!remotes.get(id)?.alive;
    if (!lebte(gegner)) return null;
    const dabei = [[zg, r], [zi, me]], andere = [];
    for (const p of remotes.values()) {
      if (p === r || p.geist || p.dummy || !p.inMatch || neu.has(p.id) || !lebte(p.id)) continue; const z = anfang(p.id, start); if (!z || z[6] === 'bus' || z[6] === 'dead') continue;
      const d = Math.min(fern(z, zg), fern(z, zi)); if (d < UMKREIS) andere.push([z, p, d]);
    }
    dabei.push(...andere.sort((a, b) => a[2] - b[2]).slice(0, WEITERE)); const ids = new Set(dabei.map(d => d[0][0]));
    // Türen und Sitze zum Szenenbeginn: der heutige Stand, zurückgedreht um alles, was seitdem geschah
    const tueren = new Map(o.col.tueren?.offene() || []), sitze = new Map(), spaeter = log.filter(x => x[0] > ab);
    for (const [, e, v] of spaeter.reverse()) if (e.t === 'tuer') tueren.set(e.id, v); else if (e.t === 'sitz' && v) sitze.set(e.f, v);
    const l = []; for (const [z, e] of teil) {
      if (Array.isArray(e) ? ids.has(e[0]) && e[6] !== 'dead' : e.t === 'tuer' || e.t === 'fz' || e.t === 'sitz' || e.t === 'shot' && ids.has(e.id) || e.t === 'hp' && !e.heal && ids.has(e.id) || e.t === 'kill' && ids.has(e.victim)) l.push([z - ab, e]);
    }
    const fz = new Map(); for (const [z, e] of log) if (e.t === 'fz') for (const [id, ...q] of e.l) if (z <= ab || !fz.has(id)) fz.set(id, q);
    return {
      killcam: true, id: gegner, opfer: me.id, w, weit: Math.round(fern(anfang(gegner, treffer), anfang(me.id, treffer))), spieler: dabei.map(d => person(d[1])),
      abschnitte: [{ dauer: bis - ab, lupe: lupe ? t - ab : null, log: l, stand: { p: dabei.map(([z, p]) => [z, true, p === me ? 100 : p.hp ?? 100, 0]), tueren: [...tueren].filter(x => x[1]), rauch: [], bombe: null } }],
      beginn: () => fahrzeugeHin(fz, sitze), fahrzeug, ende: nachholen,
    };
  }

  // ---------- Fahrzeuge ----------
  const doppel = (s) => s.map(id => id ? id + VERSATZ : 0);
  function fahrzeugeHin(fz, sitze) {
    const F = o.fahrzeuge(); stand = [];
    for (const f of F.liste.values()) {
      stand.push({ f, z: packen(f.z), ziel: packen(f.ziel), s: f.s }); const q = fz.get(f.id); if (q) { entpacken(q, f.ziel); Object.assign(f.z, f.ziel); }
      f.s = doppel(sitze.get(f.id) || f.s); f.wach = F.zeit || 0;
    }
    F.sitzeNeu();
  }
  function fahrzeug(m) { o.fahrzeuge().onNet(m.t === 'sitz' ? { t: 'sitz', f: m.f, s: doppel(m.s), aus: Object.fromEntries(Object.entries(m.aus || {}).map(([id, a]) => [+id + VERSATZ, a])) } : m); }
  /** Zurück in die Gegenwart: Fahrzeuge an ihren Platz, dann alles, was inzwischen geschah, ohne Ton und Blut. */
  function nachholen() {
    const F = o.fahrzeuge(); for (const { f, z, ziel, s } of stand || []) if (F.liste.get(f.id) === f) { entpacken(z, f.z); entpacken(ziel, f.ziel); f.s = s; f.wach = F.zeit || 0; } F.sitzeNeu(); stand = null;
    const l = wartend; wartend = []; o.sound.ohneTon(true, () => { for (const m of l) o.verarbeiten(m.t === 'hp' ? { ...m, bl: 1 } : m); }); o.sound.ohneTon(false, () => {}); // bl: Leben ändern ohne Spritzer und Zucken
  }

  function abbrechen() { if (bau) for (const p of bau.szene.spieler) o.removeRemote(p.id + VERSATZ); bau = tod = null; }
  const K = {
    get an() { return an; }, setze(v) { an = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} },
    /** Jede Nachricht vom Server, bevor sie verarbeitet wird. */
    hoeren(m) {
      if (['phase', 'map', 'welcome', 'end', 'highlight'].includes(m.t)) { if (m.t !== 'end') log = []; nieder = null; abbrechen(); return; }
      if (m.t === 'respawn' && m.id === me.id) { nieder = null; abbrechen(); }
      if (o.phase() !== 'match' || !an) return; const t = performance.now(); // Ankunft statt Serverzeit: serverNow() hinkt nach einem Ruckler nach, dann passten eigene und fremde Bewegungen nicht zusammen
      if (m.t === 'down' && m.id === me.id) { if (!nieder) nieder = { t, by: m.by, w: m.w }; return; }
      if (m.t === 'revived' && m.id === me.id) { nieder = null; return; }
      if (!MITSCHNITT.has(m.t)) return;
      if (m.t === 'state') { if (m.s?.p) schreib(t, zeile(m.id, m.s)); }
      else if (m.t === 'states') { for (const [id, s] of m.l) if (s?.p) schreib(t, zeile(id, s)); }
      else schreib(t, m, m.t === 'tuer' ? o.col.tueren?.zustand[m.id] || 0 : m.t === 'sitz' ? o.fahrzeuge().liste.get(m.f)?.s : undefined);
      // Der Niederschlag kann länger her sein als der Mitschnitt reicht: Szene gleich danach schneiden und aufheben
      if (nieder && !nieder.fertig && t > nieder.t + NACH) { nieder.fertig = true; nieder.szene = nieder.by && nieder.by !== me.id ? schneiden(nieder.t, nieder.by, nieder.w, Infinity) : null; }
      if (m.t !== 'kill' || m.victim !== me.id || !m.killer || m.killer === me.id || o.modus().kauf) return;
      const vom = nieder && nieder.by === m.killer, mitte = vom ? nieder.t : m.bleed ? wunde(m.killer) : t;
      if (mitte != null) tod = { ab: t, t: mitte, by: m.killer, w: m.w, wieder: m.wieder ? t + m.wieder - m.now : 0, szene: vom ? nieder.szene : null };
    },
    /** Eigene Zustände und Schüsse gehen nur zum Server, nicht zurück: beim Senden mitschreiben. */
    mitSenden(netz) {
      const senden = netz.send; netz.send = function (m) {
        if (an && me.alive && o.phase() === 'match') {
          if (m.t === 'state') schreib(performance.now(), zeile(me.id, m.s)); else if (m.t === 'shot') schreib(performance.now(), { ...m, id: me.id }); else if (m.t === 'fahrt') schreib(performance.now(), { t: 'fz', l: [[m.f, ...m.z]] });
        }
        return senden.call(this, m);
      }; return netz;
    },
    /** Während der Killcam: true = gemerkt und später nachgeholt oder verworfen (Schüsse). */
    zurueckhalten(m) { if (WARTET.has(m.t)) wartend.push(m); return m.t === 'shot' || m.t === 'granate' || m.t === 'einschlag' || WARTET.has(m.t); },
    /** Vor jedem Bild: nach dem Tod schneiden, je Bild einen Doppelgänger bauen, dann abspielen. */
    schritt() {
      if (!tod) return; if (me.alive || o.verdeckt() || o.phase() !== 'match') { abbrechen(); return; }
      if (!bau) {
        const jetzt = performance.now(); if (jetzt < tod.ab + NACH) return;
        const szene = tod.szene || schneiden(tod.t, tod.by, tod.w, tod.wieder ? tod.wieder - LUFT - Math.max(jetzt, tod.ab + PAUSE) : Infinity);
        if (!szene) { tod = null; return; } bau = { szene, i: 0 };
      }
      const p = bau.szene.spieler[bau.i]; if (p) { bau.i++; Object.assign(o.addRemote({ ...p, id: p.id + VERSATZ, alive: false, inMatch: false }), { geist: true, versteckt: true }); return; }
      if (performance.now() - tod.ab < PAUSE) return;
      const { szene } = bau; bau = tod = nieder = null; szene.mit = o.waffe(szene.w); o.wiederholung().start(szene);
    },
  };
  return K;
}
