// Surf-Parcours im Browser: verbindet Strecke, Bewegung, sichtbare Welt, Anzeige und Klang. Server: src/net/surf.js.
// main.js ruft bewege() statt der normalen Bewegung und gibt Tastendrücke an taste(); alles andere läuft über modusClient.js.
import { Strecke, BONUS } from './surfStrecke.js';
import { SurfLauf } from './surfPhysik.js';
import { createSurfWelt } from './surfWelt.js';
import { createSurfHud } from '../ui/surfHud.js';
import { Laeufe } from './surfGeist.js';
import { createSurfFigur } from './surfFigur.js';
import { addWeite, weite } from './fortschritt.js';

const HILFE = 9; // Sekunden, die die Kurzhilfe nach dem Start stehen bleibt

export function createSurfClient({ scene, hud, esc, sound, toast, me, send, serverNow, name, ansehen, figur, kontrollpunkt }) {
  const anzeige = createSurfHud({ hud, esc }); let m = null, strecke = null, lauf = null, welt = null, meldeT = 0, rekordAlt = 0, laeufe = null, geist = null, hilfe = 0, wind = null; const e = { yaw: 0, vor: 0, seite: 0, sprung: false };
  /** Ein Lauf ist vorbei: Rekord ins Profil (Bestenliste), Aufnahme für den Geist behalten. */
  const merken = () => { if (!lauf) return; addWeite('surf', lauf.besteSerie); laeufe.beende(lauf.serie); };
  const marke = (i, weg) => i * 2 + weg; // Startpunkte des Geists: je Kontrollpunkt und Weg
  const beginne = () => laeufe.beginne(marke(lauf.kontrolle, lauf.kontrollWeg), lauf.p, lauf.ort);
  /** Fahrtwind und Schleifen auf der Schräge: ein Rauschen, dessen Lautstärke und Tonhöhe dem Tempo folgen. */
  function klang(an) {
    const c = sound.ctx; if (!c) return;
    if (!wind) { if (!an) return; const q = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); q.buffer = sound.noise; q.loop = true; f.type = 'bandpass'; f.Q.value = 0.5; g.gain.value = 0; q.connect(f).connect(g).connect(sound.groups.world); q.start(); wind = { q, f, g }; }
    const k = an && !sound.stumm ? Math.min(1, lauf.tempo / 45) : 0; wind.g.gain.setTargetAtTime(k * k * 0.16 + (k && lauf.schraeg ? 0.05 : 0), c.currentTime, 0.08); wind.f.frequency.setTargetAtTime(250 + 900 * k + (lauf?.schraeg ? 500 : 0), c.currentTime, 0.08);
  }
  const stille = () => { if (wind) { try { wind.q.stop(); } catch (err) {} wind.g.disconnect(); wind = null; } };
  const blick = () => { me.yaw = lauf.yaw; me.pitch = -0.08; };
  function melden(art, t) {
    if (art === 'tor') { sound.whoosh?.(null, 0.5); sound.beep(330, 0.35, 'triangle', 0.12, 2.2); if (t.ende && t.schwer) toast(`Schwerer Weg geschafft, +${BONUS} m`, '#f5a623'); }
    else if (art === 'kontrolle') { sound.beep(740, 0.2, 'triangle', 0.14, 1.4); laeufe.kontrolle(marke(t.i, lauf.kontrollWeg), lauf.ort); toast(`Kontrollpunkt, Etappe ${t.etappe + 1} geschafft`, '#f5a623'); kontrollpunkt?.(); }
    else if (art === 'landung') sound.land(); else if (art === 'aufsetzen') sound.click(500, 0.12, 0.16, 'lowpass', 0.7);
    else if (art === 'sturz') { if (t) toast('Sperre getroffen', '#ff6b5e'); merken(); sound.beep(220, 0.4, 'triangle', 0.14, 0.5); meldeT = 9; }
  }
  const S = {
    get lauf() { return lauf; }, get strecke() { return strecke; },
    start(info) { S.ende(); m = info; strecke = new Strecke(m.seed); lauf = new SurfLauf(strecke, melden); welt = createSurfWelt(scene, strecke); laeufe = new Laeufe(m.seed); geist = createSurfFigur(scene, figur); welt.update(0, 0, true); hilfe = HILFE; rekordAlt = weite('surf'); },
    ende() { if (!m) return; merken(); stille(); welt.leeren(); geist.leeren(); anzeige.aus(); m = strecke = lauf = welt = laeufe = geist = null; },
    /** Einstieg (respawn): an den Anfang, q = Platz neben der Mitte. */
    eingestiegen(t) { merken(); const n = lauf; lauf = new SurfLauf(strecke, melden); lauf.versatz = t.q || 0; lauf.setze(0); if (n) { lauf.besteSerie = n.besteSerie; } beginne(); blick(); welt.update(0, 0, true); },
    /** Zurück zum letzten Kontrollpunkt. */
    zurueck() { if (!lauf || serverNow() < m.t0) return; merken(); lauf.stuerze++; lauf.setze(lauf.kontrolle); beginne(); blick(); },
    /** true = die Taste gehört dem Parcours oder tut hier nichts. */
    taste(code) {
      if (!me.alive) return false; if (code === 'KeyG') { S.zurueck(); return true; } if (code === 'KeyR' || code === 'KeyI') { ansehen(); return true; }
      return ['KeyC', 'KeyZ', 'KeyY', 'KeyX', 'KeyE', 'KeyH', 'KeyL', 'KeyF', 'KeyN', 'WheelDown'].includes(code) || /^Digit\d$/.test(code);
    },
    /** Ein Bild bewegen: schreibt Ort, Tempo und Bodenkontakt nach `me`. */
    bewege(dt, keys, uhr) {
      const los = serverNow() >= m.t0; e.yaw = me.yaw; e.vor = los ? (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) : 0; e.seite = los ? (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) : 0; e.sprung = los && !!keys.Space;
      const n = lauf.stuerze, k = lauf.update(dt, e), p = lauf.p, a = lauf.alt; me.pos.set(a[0] + (p[0] - a[0]) * k, a[1] + (p[1] - a[1]) * k, a[2] + (p[2] - a[2]) * k); me.vel.fromArray(lauf.v); if (lauf.stuerze !== n) { beginne(); blick(); } else laeufe.nimm(dt, me.pos.toArray(), lauf.ort);
      me.grounded = lauf.boden; me.onFloor = lauf.boden; if (lauf.boden || lauf.schraeg) me.lastGround = uhr; me.moving = lauf.boden && !!(e.vor || e.seite); me.sprint = lauf.boden && lauf.tempo > 6;
      me.stance = 'stand'; me.sliding = me.swimming = false; me.mantle = null; me.eye = 1.65; if (los && keys.KeyI) ansehen(); // Taste halten: das Messer dreht sich immer weiter
    },
    update(dt, t, tab) {
      welt.update(lauf.i, t); const los = me.alive && serverNow() >= m.t0; if (los) hilfe -= dt; klang(me.alive);
      if (me.alive && (meldeT += dt) > 0.7) { meldeT = 0; send({ t: 'surf', w: Math.floor(lauf.weite), s: Math.floor(lauf.besteSerie), n: lauf.stuerze, e: strecke.stueck(lauf.kontrolle).naechste }); if (lauf.besteSerie > rekordAlt && rekordAlt > 0) { rekordAlt = Infinity; toast('Neuer Rekord ohne Sturz', '#f5a623'); } }
      const g = me.alive ? laeufe.ort() : null; geist.update(g, t, me.pos);
      anzeige.update({ lauf, geist: g && laeufe.los ? Math.round(g.weite - lauf.ort) : null, etappe: lauf.stueck(lauf.i).etappe, gabel: lauf.stueck(lauf.i).tore ? lauf.stueck(lauf.i).schwerRechts : null, rekord: Math.max(weite('surf'), lauf.besteSerie), vor: (m.t0 - serverNow()) / 1000, hilfe: hilfe > 0 && !lauf.kontrolle, tab, m, ich: me.id, name });
    },
    tabelle: () => anzeige.tabelle(m, me.id, name),
  };
  return S;
}
