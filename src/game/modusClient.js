// Client-Seite der Spielarten (Server: src/net/modi.js): nimmt die Nachrichten entgegen und führt Anzeige und Weltobjekte nach.
// main.js ruft nur onNet(), update() und taste() auf; `aktiv` ist null im Battle Royale.
import { createModusHud, WIR, GEGNER, NIEMAND } from '../ui/modusHud.js';
import { raubZiele, raubMeldung } from './geldraubClient.js';
import { createModusWelt } from './modusWelt.js';
import { KLASSEN, LEITER, modusById } from '../net/modi.js';
import { waffenDef } from './weapons.js';
import { createBombeClient } from './bombeClient.js';
import { createZombieClient } from './zombieClient.js';
import { createKaufHud } from './kaufHud.js';
import { createSurfClient } from './surfClient.js';

const FLAG_TEXT = {
  genommen: ['Eure Flagge wurde geholt!', 'Ihr habt die Gegnerflagge!'], verloren: ['Eure Flagge liegt am Boden', 'Die Gegnerflagge liegt am Boden'],
  gerettet: ['Eure Flagge ist zurück', 'Der Gegner hat seine Flagge zurück'], zurueck: ['Eure Flagge ist zurück', 'Die Gegnerflagge ist wieder am Platz'], erobert: ['Der Gegner erobert eure Flagge', 'Flagge erobert!'],
};

export function createModusClient({ scene, camera, hud, esc, toast, sound, me, remotes, game, send, serverNow, ausruesten, maus, knall, aufraeumen, verdeckt, auffuellen, bombenklang, ansehen, surfFigur, kopf, kontrollpunkt }) {
  const farbe = (team) => !team ? NIEMAND : team === me.team ? WIR : GEGNER;
  const anzeige = createModusHud({ hud, camera, esc, kopf }), welt = createModusWelt(scene, farbe);
  const name = (id) => id === me.id ? me.name : remotes.get(id)?.name || '?', team = (id) => id === me.id ? me.team : remotes.get(id)?.team;
  const kaufHud = createKaufHud(hud), teile = { scene, hud, esc, toast, sound, me, remotes, game, send, serverNow, farbe, name, anlegen: ausruesten, maus, knall, aufraeumen, verdeckt, auffuellen, bombenklang, kaufHud };
  const bombe = createBombeClient(teile), zombies = createZombieClient(teile), istBombe = () => C.aktiv?.id === 'bombe', istZombies = () => C.aktiv?.id === 'zombies';
  const surf = createSurfClient({ scene, hud, esc, sound, toast, me, send, serverNow, name, ansehen, figur: surfFigur, kontrollpunkt }), istSurf = () => C.aktiv?.id === 'surf';
  let klasse = 'sturm'; try { const k = localStorage.getItem('ww-klasse'); if (KLASSEN.some(x => x.id === k)) klasse = k; } catch (e) {}
  const C = {
    aktiv: null, wieder: 0, gebaut: null,
    get klasse() { return klasse; }, farbe,
    /** Rundenbeginn oder Spätbeitritt */
    start(m) { C.aktiv = m; C.wieder = 0; C.gebaut = null; if (m) send({ t: 'klasse', k: klasse }); C.kauf?.start(m); if (istSurf()) surf.start(m); },
    ende() { bombe.ende(); zombies.ende(); surf.ende(); C.aktiv = null; C.wieder = 0; anzeige.ausblenden(); welt.leeren(); },
    waehle(i) { const k = KLASSEN[i]; if (!k || C.kauf || istSurf()) return false; klasse = k.id; try { localStorage.setItem('ww-klasse', klasse); } catch (e) {} send({ t: 'klasse', k: klasse }); return true; },
    /** Bewegen und Schießen sind im Countdown gesperrt. */
    gesperrt() { return !!C.aktiv && (serverNow() < C.aktiv.t0 || !!C.kauf?.handelt()); },
    /** Stillstehen: Countdown der Spielarten, im Bombenmodus nur beim Legen und Entschärfen. */
    still() { return istBombe() ? bombe.handelt() : C.gesperrt(); },
    /** Spielart mit Einkauf und eigenen Tasten: bombeClient.js oder zombieClient.js, sonst null */
    get kauf() { return istBombe() ? bombe : istZombies() ? zombies : null; }, get zombies() { return istZombies() ? zombies : null; },
    /** Surf-Parcours, siehe surfClient.js */
    get surf() { return istSurf() ? surf : null; },
    endtabelle() { return istSurf() ? surf.tabelle() : C.aktiv ? anzeige.tabelle(C.aktiv, me, name, team) : ''; },
    /** Ziele für Kompass und Bildmarken: [{ p, f, text, zeichen }] */
    ziele() {
      const m = C.aktiv, l = []; if (!m) return l; if (C.kauf) return C.kauf.ziele();
      if (m.raub) return raubZiele(m.raub, me, remotes);
      for (const f of m.flaggen || []) {
        const eigen = f.team === me.team; if (f.by === me.id) continue;
        const q = f.st === 'weg' ? remotes.get(f.by)?.cur : null;
        l.push({ p: q ? [q.x, q.y, q.z] : f.p, f: eigen ? WIR : GEGNER, zeichen: '⚑', text: f.st === 'weg' ? (eigen ? 'Zurückholen' : 'Beschützen') : f.st === 'liegt' ? (eigen ? 'Retten' : 'Aufheben') : eigen ? (m.flaggen.some(o => o.by === me.id) ? 'Abgeben' : 'Verteidigen') : 'Holen' });
      }
      if (m.huegel) l.push({ p: m.huegel.p, f: m.huegel.streit ? '#ffffff' : farbe(m.huegel.team), zeichen: '▲', text: m.huegel.team === me.team ? 'Halten' : 'Erobern' });
      for (const o of m.orte || []) l.push({ p: o.p, f: farbe(o.team), zeichen: o.name, text: o.team === me.team ? 'Halten' : 'Erobern' });
      for (const k of m.marken || []) if (Math.hypot(k.p[0] - me.pos.x, k.p[2] - me.pos.z) < 40) l.push({ p: [k.p[0], k.p[1] - 1.2, k.p[2]], f: farbe(k.team), zeichen: '', text: k.team === me.team ? 'Sichern' : 'Marke' });
      return l;
    },
    onNet(t) {
      const m = C.aktiv; if (!m) return false; if (C.kauf?.onNet(t)) return true;
      switch (t.t) {
        case 'stand': m.stand = { p: t.p, l: t.l }; return true;
        case 'raub': if (m.raub) { m.raub = t.r; raubMeldung(t, me, toast, sound); } return true;
        case 'flagge': {
          const f = m.flaggen?.find(x => x.team === t.f.team); if (!f) return true; Object.assign(f, t.f);
          const eigen = f.team === me.team, gut = ['genommen', 'erobert', 'verloren'].includes(t.was) ? !eigen : eigen;
          toast(t.id === me.id && t.was === 'genommen' ? 'Du hast die Flagge! Bring sie zu eurem Platz' : FLAG_TEXT[t.was][eigen ? 0 : 1], gut ? WIR : GEGNER);
          if (t.was === 'erobert' && !eigen) sound.win(); else sound.beep(gut ? 740 : 330, 0.22, 'triangle', 0.16, gut ? 1.3 : 0.75); return true;
        }
        case 'huegel': { const alt = m.huegel; m.huegel = t.h; if (alt && String(alt.p) !== String(t.h.p)) { toast('Der Hügel ist gewandert', '#ffffff'); sound.beep(520, 0.25, 'triangle', 0.15, 1.2); } return true; }
        case 'orte': m.orte = t.o; return true;
        case 'ort': toast(t.team === me.team ? `Punkt ${t.name} gehört euch` : `Punkt ${t.name} verloren`, farbe(t.team)); sound.beep(t.team === me.team ? 740 : 330, 0.22, 'triangle', 0.16, t.team === me.team ? 1.3 : 0.75); return true;
        case 'marke': (m.marken ||= []).push({ id: t.id, team: t.team, p: t.p }); if (C.gebaut === m) welt.marke(t); return true;
        case 'markeWeg': { const k = m.marken?.find(x => x.id === t.id); m.marken = m.marken?.filter(x => x.id !== t.id); welt.markeWeg(t.id); if (k && t.von === me.id) { toast(k.team === me.team ? 'Marke gesichert' : 'Marke eingesammelt', WIR); sound.pickup(); } return true; }
        case 'stufe': if (t.id !== me.id && t.stufe === LEITER.length - 1) toast(`${name(t.id)} hat die letzte Waffe`, GEGNER); return true;
      }
      return false;
    },
    update(t, tab, dt = 0) {
      const m = C.aktiv; if (!m) return; if (istSurf()) { surf.update(dt, t, tab); return; }
      if (C.gebaut !== m) { C.gebaut = m; welt.aufbauen(m); }
      welt.update(t, m, (id) => { const r = id === me.id ? null : remotes.get(id); return r && r.alive ? { x: r.cur.x, y: r.cur.y, z: r.cur.z, yaw: r.yaw } : null; });
      kaufHud.update(); C.kauf?.update(t);
      anzeige.update({ m, kauf: C.kauf, lebt: (id) => id === me.id ? me.alive : !!remotes.get(id)?.alive, ich: me, now: serverNow(), phase: game.phase, namen: name, team, klasse, wieder: C.wieder, tab, marken: C.ziele(), pos: me.pos });
    },
    titel: () => modusById(C.aktiv?.id).name, waffenname: (w) => waffenDef(w)?.name,
  };
  return C;
}
