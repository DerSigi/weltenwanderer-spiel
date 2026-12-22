// Bots im Bombenmodus (bombe.js): einkaufen, gemeinsam einen Platz angreifen, legen, bewachen, umziehen und entschärfen.
// Laufen, Sehen und Schießen kommen aus botsArena.js; hier steht nur, wohin ein Bot will und wann er Hand anlegt.
import { ENTSCHAERFEN_MS, ZANGE_MS, GRIFF } from './bombe.js';
import { WAREN, hindernis } from './shop.js';
import { Vector3 } from 'three';
import { arenaNetz } from './botsArena.js';

const TEMPO = 4.6, VON = new Vector3(), HIN = new Vector3(), zufall = (l) => l[Math.floor(Math.random() * l.length)];
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]) + Math.abs(a[1] - b[1]) * 2;

/** Zu Rundenbeginn: Angriffsziel wählen, Verteidiger auf die Plätze verteilen, Einkauf zeitlich streuen. */
export function planen(modus, now) {
  modus.plan = { platz: Math.floor(Math.random() * modus.plaetze.length), alarm: modus.plaetze.map(() => 0), finte: zufall([0, 0, 1, 1, 2]) }; // finte: so viele Angreifer lenken am anderen Platz ab
  let d = Math.floor(Math.random() * 2), a = 0;
  for (const p of modus.spieler()) if (p.bot) {
    p.ai.kaufT = now + 1000 + Math.random() * 9000; p.ai.wacht = null; p.ai.umzug = 0;
    if (p.team === modus.angriff) p.ai.rolle = a++; else { p.ai.posten = d++ % modus.plaetze.length; p.ai.springer = d === 5 || d === 6 && modus.plan.mitte == null; if (p.ai.springer) modus.plan.mitte = p.id; }
  }
}

/** Einkauf: das Team kauft gemeinsam groß ein oder spart gemeinsam. */
export function einkaufen(modus, bot) {
  const team = modus.spieler().filter(p => p.team === bot.team), schnitt = team.reduce((s, p) => s + p.geld, 0) / team.length, verteidigt = bot.team !== modus.angriff;
  const erste = modus.serie[1] + modus.serie[2] === 0, b = bot.besitz, geht = (id) => !hindernis(b, bot.geld, WAREN[id], verteidigt), kaufe = (...ids) => { for (const id of ids) if (geht(id)) return modus.kaufen(bot, id); return false; };
  if (erste && !b.haupt) { kaufe(Math.random() < 0.7 ? 'weste' : 'donnerhahn'); if (verteidigt && Math.random() < 0.4) kaufe('zange'); return; }
  if (!b.haupt) {
    if (schnitt >= 3300 || bot.geld >= 3800) kaufe(...(Math.random() < 0.15 ? ['falkenauge', 'sternbrecher'] : []), zufall(['grenzer', 'grenzer', 'dreischlag', 'hornisse']), 'grenzer', 'dreischlag', 'wespe');
    else if (schnitt >= 2100 || modus.serie[bot.team] >= 2) kaufe(zufall(['wespe', 'flintbuechse', 'doppelzorn']), 'wespe', 'flintbuechse');
    else { if (bot.geld > 1500) kaufe('weste'); return; } // sparen
  }
  kaufe('platten', 'weste'); if (verteidigt && !b.zange && (bot.geld > 1500 || Math.random() < 0.3)) kaufe('zange');
}

/** Stellungen: Punkte im Wegenetz, von denen aus man p im Blick hat, zwischen vier Metern und r. Je Ort einmal gesucht. */
function stellungen(modus, p, r) {
  const key = p.map(v => Math.round(v * 2)).join() + ':' + r; let l = modus.sichtPunkte.get(key); if (l) return l;
  const netz = arenaNetz(modus.game, modus.arena); if (!netz.fertig) return [];
  l = []; const nah = []; HIN.set(p[0], p[1] + 0.9, p[2]);
  for (let i = 0; i < netz.anzahl; i++) { const d = Math.hypot(netz.x[i] - p[0], netz.z[i] - p[2]); if (d > 4 && d < r && Math.abs(netz.y[i] - p[1]) < 4.5) nah.push(i); }
  for (let k = 0; k < 90 && nah.length; k++) {
    const i = nah.splice(Math.floor(Math.random() * nah.length), 1)[0]; VON.set(netz.x[i], netz.y[i] + 1.4, netz.z[i]); const d = HIN.clone().sub(VON), weit = d.length();
    if (!modus.game.collision.raycast(VON, d.divideScalar(weit), weit - 0.3)) l.push(netz.punkt(i));
  }
  modus.sichtPunkte.set(key, l); return l;
}
/** Eine freie Stellung mit Blick auf p, möglichst nicht direkt neben Mitspielern. */
function stellung(modus, bot, p, r, zeit) {
  const l = stellungen(modus, p, r); if (!l.length) return [p[0], p[1], p[2], r * 0.6, zeit];
  const freunde = modus.lebende(bot.team).filter(o => o !== bot).map(o => o.ai?.platz || o.state.p); let best = null, wert = -1;
  for (let k = 0; k < 5; k++) { const s = zufall(l), w = Math.min(8, ...freunde.map(f => abstand(f, s))); if (w > wert) { wert = w; best = s; } }
  bot.ai.platz = best; return [...best, 0.4, zeit];
}

const dauer = (bot) => bot.besitz.zange ? ZANGE_MS : ENTSCHAERFEN_MS;
/** Reicht die Zeit noch zum Entschärfen? */
const schaffbar = (modus, bot, now) => modus.bombe.bis - now > dauer(bot) + abstand(bot.state.p, modus.bombe.p) / TEMPO * 1000 + 300;

/** Wohin will der Bot? [x, y, z, Umkreis, Bleibedauer in ms?]. Mit Bleibedauer steht er dort und bewacht den Zugang. */
export function ziel(modus, bot, weit) {
  const { bombe: b, plan, plaetze } = modus, ai = bot.ai, now = modus.game.now(), p = bot.state.p;
  if (modus.phase !== 'kampf') return [...p, 3, 3000];
  if (bot.team === modus.angriff) {
    if (b.st === 'gelegt') return modus.spieler().some(o => o.aktion) ? [...b.p, 2] : stellung(modus, bot, b.p, 15, 9000); // Sprengsatz bewachen
    if (b.st === 'liegt') { // der Nächste holt ihn, die anderen bleiben in der Nähe
      const l = modus.lebende(modus.angriff).filter(o => o.bot).sort((x, y) => abstand(x.state.p, b.p) - abstand(y.state.p, b.p)); return l[0] === bot || l[1] === bot ? [...b.p, 0.3] : [...b.p, 7, 3000];
    }
    const t = modus.game.players.get(b.by), z = (i) => plaetze[i].p;
    if (t && !t.bot && t.state?.p) { // ein Mensch trägt: mit ihm gehen, sobald er in der Nähe eines Platzes ist vorausgehen
      const i = plaetze.reduce((m, o, k) => abstand(o.p, t.state.p) < abstand(plaetze[m].p, t.state.p) ? k : m, 0), nahe = abstand(z(i), t.state.p) < 28;
      return nahe || ai.rolle === 0 ? [...z(i).slice(0, 3), z(i)[3] + 1, 3500] : [...t.state.p.slice(0, 3), 6];
    }
    if (b.by === bot.id) return [...z(plan.platz).slice(0, 3), z(plan.platz)[3] * 0.55];
    if (ai.rolle > 0 && ai.rolle <= plan.finte && now < modus.t0 + 28000) { const f = z((plan.platz + 1) % plaetze.length); return [...f.slice(0, 3), f[3] + 3]; }
    return [...z(plan.platz).slice(0, 3), z(plan.platz)[3] + 3, 4000];
  }
  if (b.st === 'gelegt') {
    if (!schaffbar(modus, bot, now) && !modus.spieler().some(o => o.aktion)) return [...zufall(modus.orteB.verteidiger).slice(0, 3), 2];                                                      // in Sicherheit bringen
    // Erst sammeln, dann gemeinsam zurückerobern
    if (!plan.sturm) { const s = plan.sammeln; if (s) return [...s, 3, 1500]; }
    return modus.entschaerfer === bot.id ? [...b.p, 0.6] : stellung(modus, bot, b.p, 11, 5000);
  }
  // Wird der andere Platz angegriffen und der eigene nicht, zieht ein Teil um
  const eigen = ai.posten, andere = plan.alarm.findIndex((t, i) => i !== eigen && now - t < 6000);
  if (andere >= 0 && now - plan.alarm[eigen] > 8000 && ai.umzug < now) { ai.umzug = now + 12000; if (ai.springer || Math.random() < 0.65) ai.posten = andere; }
  return stellung(modus, bot, plaetze[ai.posten].p, 14, 14000 + Math.random() * 9000);
}

/** Jeden Takt: Alarm melden, Entschärfer bestimmen, legen und entschärfen. */
export function handeln(modus, now) {
  const { bombe: b, plan } = modus, bots = modus.spieler().filter(p => p.bot && p.alive);
  if (b.st !== modus.botStand) { modus.botStand = b.st; for (const p of bots) p.ai.zielT = now + Math.random() * 500; } // neue Lage: neu entscheiden
  if (b.st === 'gelegt' && !plan.sturm) { // Treffpunkt: auf dem Weg vom eigenen Start zum Sprengsatz, gut 20 m davor
    const l = modus.lebende(3 - modus.angriff).filter(p => p.bot);
    if (!plan.sammeln) { const n = arenaNetz(modus.game, modus.arena), w = n.fertig && n.weg(n.naechster(modus.orteB.verteidiger[0]), n.naechster(b.p)); if (w) { let i = w.length - 1; while (i > 0 && Math.hypot(n.x[w[i]] - b.p[0], n.z[w[i]] - b.p[2]) < 22) i--; plan.sammeln = n.punkt(w[i] ?? w[0]); } }
    const da = l.filter(p => plan.sammeln && abstand(p.state.p, plan.sammeln) < 7).length;
    if (!plan.sammeln || da >= l.length || b.bis - now < ENTSCHAERFEN_MS + 13000) { plan.sturm = true; for (const p of l) p.ai.zielT = now + Math.random() * 300; }
  }
  if (b.st === 'gelegt') {
    const l = modus.lebende(3 - modus.angriff), alt = l.find(p => p.id === modus.entschaerfer);
    if (!l.some(p => !p.bot && p.aktion) && !(alt && (alt.aktion || schaffbar(modus, alt, now)))) {
      const neu = l.filter(p => p.bot && schaffbar(modus, p, now)).sort((x, y) => abstand(x.state.p, b.p) - abstand(y.state.p, b.p))[0]; modus.entschaerfer = neu?.id || 0; if (neu) neu.ai.zielT = 0;
    }
  } else modus.entschaerfer = 0;
  const hand = modus.spieler().some(p => p.aktion?.art === 'entschaerfen');
  if (hand && !modus.gehoert) for (const p of bots) if (p.team === modus.angriff && abstand(p.state.p, b.p) < 30) p.ai.zielT = now + 300 + Math.random() * 900; // Angreifer hören das Entschärfen
  modus.gehoert = hand;
  if (b.st !== 'gelegt') plan.alarm.forEach((t, i) => { // frischer Alarm: wer woanders steht, entscheidet sofort neu
    if (now - t > 1000 || now < (plan.gerufen || 0)) return; plan.gerufen = now + 5000; for (const p of bots) if (p.team !== modus.angriff && p.ai.posten !== i && !p.ai.sicht) p.ai.zielT = Math.min(p.ai.zielT, now + 300 + Math.random() * 700); });
  for (const bot of bots) {
    const ai = bot.ai, sieht = !!ai.sicht?.o.alive, p = bot.state.p;
    if (sieht && bot.team !== modus.angriff) modus.plaetze.forEach((z, i) => { if (abstand(ai.sicht.o.state.p, z.p) < z.p[3] + 24) plan.alarm[i] = now; });
    if (bot.team === modus.angriff) {
      if (b.by !== bot.id) continue; const z = modus.platzBei(p);
      if (bot.aktion) { if (sieht && ai.sicht.d < 12 && bot.aktion.bis - now > 1200) modus.abbrechen(bot); }
      else if (z && Math.hypot(p[0] - z.p[0], p[2] - z.p[2]) < z.p[3] * 0.75 && (!sieht || modus.bis - now < 9000)) modus.handanlegen(bot, true);
    } else if (b.st === 'gelegt') {
      const luft = b.bis - now - dauer(bot);
      if (bot.aktion) { if (sieht && ai.sicht.d < 25 && luft > 3000 && bot.aktion.bis - now > 1500) modus.abbrechen(bot); }
      else if (modus.entschaerfer === bot.id && Math.hypot(p[0] - b.p[0], p[2] - b.p[2]) < GRIFF - 0.4 && Math.abs(p[1] - b.p[1]) < 1 && (!sieht && now - (ai.gesehen || 0) > 900 || luft < 2500)) modus.handanlegen(bot, true);
    }
  }
}
