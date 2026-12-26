// Das Geschehen einer Battle-Royale-Runde neben dem Kampf: Wegmünzen, Auftragsbretter, Händler, Rückkehrportale, Lieferungen vom
// Himmel, Beuteportale und der drehende Sturm. Läuft wie gamelogic.js im Node-Server und im Browser. Werte: geschehenWerte.js,
// Aufträge: auftraege.js, Bots: botGeschehen.js, Client: src/game/geschehenClient.js.
// Alles, was in der Welt steht, ist ein „Ort“ { id, art, p: [x, y, z], y: Blick, nur: Team oder 0, …Angaben für den Client }.
import { MUENZEN, RUECKKEHR, LIEFERUNG, BEUTEPORTAL, STURM, HAENDLER, WAREN, PREIS, HALTEN, REICHWEITE, ANZAHL } from './geschehenWerte.js';
import { lieferung, tresorinhalt, portalbeute, selteneWaffe, seltenes, stufeVon } from './sonderbeute.js';
import { freierPlatz } from './freierPlatz.js';
import { nimmAuftrag, tickAuftraege, auftragTod, auftragWeg, paketGenommen, paketDa, tresorAuf } from './auftraege.js';
import { able } from './revive.js';
import { WEAPONS, WEAPON_IDS, AMMO } from '../game/weapons.js';
import { WORLD_SIZE, rawHeight } from '../world/terrain.js';

const weit = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.7, a[2] - b[2]), flach = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const LUFT = new Set(['bus', 'fall', 'glide', 'seil', 'sitz']), zwischen = ([a, b]) => a + Math.random() * (b - a);
const oeffentlich = (o) => { const { intern, ...rest } = o; return rest; };

export class Geschehen {
  constructor(game) { this.game = game; this.orte = new Map(); this.nr = 1; this.auftraege = new Map(); this.idx = -1; this.rueckt = -1; this.wende1 = 1 + Math.floor(Math.random() * 2); this.zweite = Math.random() < STURM.zweites; this.gewendet = new Set(); this.portalIn = new Set(); }
  get klein() { return WORLD_SIZE < 1300 ? 1 : 0; }

  // ---------- Orte ----------
  sichtbar(o, p) { return !o.nur || o.nur === p.team; }
  melde(o) { for (const p of this.game.players.values()) if (!p.bot && this.sichtbar(o, p)) this.game.sendTo(p, { t: 'geschehen', neu: [oeffentlich(o)] }); }
  setze(art, p, angaben = {}) { const o = { id: this.nr++, art, p: p.map(n => +n.toFixed(2)), y: +(Math.random() * 6.28).toFixed(2), nur: 0, ...angaben }; this.orte.set(o.id, o); this.melde(o); return o; }
  entferne(o) { if (!o || !this.orte.delete(o.id)) return; for (const p of this.game.players.values()) if (p.tat?.o === o.id) this.lass(p); this.game.broadcast({ t: 'geschehen', weg: [o.id] }); }
  liste(p) { return [...this.orte.values()].filter(o => this.sichtbar(o, p)).map(oeffentlich); }
  nach(art) { return [...this.orte.values()].filter(o => o.art === art); }
  /** Kurze Ansage an alle oder an ein Team: was = Kennung, der Client kennt den Text. */
  ansage(was, daten = {}, team = 0) { for (const p of this.game.players.values()) if (!p.bot && p.inMatch && (!team || p.team === team)) this.game.sendTo(p, { t: 'ansage', was, ...daten }); }

  /** Freier Platz im Kreis (x, z, r), mit Abstand zu allem, was schon steht. */
  platz(x, z, r, abstand = 40, von = 0) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * 6.283, d = von + Math.sqrt(Math.random()) * Math.max(0, r - von), p = freierPlatz(this.game.collision, x + Math.cos(a) * d, z + Math.sin(a) * d, 26);
      if (p && Math.hypot(p[0] - x, p[2] - z) <= r + 12 && ![...this.orte.values()].some(o => flach(o.p, p) < (i > 9 ? 9 : abstand))) return p;
    }
    return null;
  }
  /** Platz bei einer zufälligen Truhe im Kreis: dort sind Häuser und Leute. */
  platzBeiHaus(x, z, r, abstand) {
    const l = (this.game.collision.kisten || []).filter(k => k.kind === 'chest' && Math.hypot(k.x - x, k.z - z) < r);
    for (let i = 0; i < 10 && l.length; i++) { const k = l[Math.floor(Math.random() * l.length)], p = freierPlatz(this.game.collision, k.x, k.z, 30, 5); if (p && ![...this.orte.values()].some(o => flach(o.p, p) < abstand)) return p; }
    return this.platz(x, z, r, abstand);
  }
  fuelle(art, zahl, z, abstand, angaben) { while (zahl-- > 0) { const p = this.platzBeiHaus(z.x, z.z, z.r, abstand); if (p) this.setze(art, p, angaben()); } }

  // ---------- Ablauf ----------
  start() {
    const g = this.game, z = { x: 0, z: 0, r: WORLD_SIZE * 0.42 }, k = this.klein; this.ab = g.now();
    for (const p of g.players.values()) Object.assign(p, { muenzen: 0, paesse: [], zurueck: 0, tat: null, schonT: 0, aus: false });
    const arten = ['kopfgeld', 'lieferung', 'tresor']; let i = Math.floor(Math.random() * 3);
    if (g.teamSize > 1) this.fuelle('station', ANZAHL.station[k], z, 130, () => ({}));
    this.fuelle('brett', ANZAHL.brett[k], z, 90, () => ({ auftrag: arten[i++ % 3] }));
  }
  tick(now) {
    const g = this.game, z = g.zone; if (!z || g.phase !== 'match') return;
    if (z.idx !== this.idx) this.neuerAbschnitt(z, now);
    if (now >= z.waitEnd && now < z.shrinkEnd && this.rueckt !== z.idx) this.gasRueckt(z, now);
    if (!this.haendlerDa && now > g.bus.t0 + HAENDLER.ab) { this.haendlerDa = true; this.haendlerSetzen(); }
    this.sturm(z, now); this.portalTakt(z, now); tickAuftraege(this, now);
    for (const p of g.players.values()) if (p.tat) this.tickTat(p, now);
    for (const o of this.orte.values()) if (o.intern?.weg <= now) this.entferne(o);
    for (const it of g.items.values()) if (it.k === 'p' && now > it.bis) { g.items.delete(it.id); g.broadcast({ t: 'itemDel', id: it.id }); }
  }
  neuerAbschnitt(z, now) {
    const erster = this.idx < 0; this.idx = z.idx; this.beginn = now; if (erster) return;
    const im = (o) => Math.hypot(o.p[0] - z.ncx, o.p[2] - z.ncz) < z.nr, kreis = { x: z.ncx, z: z.ncz, r: z.nr * 0.85 };
    if (z.idx >= RUECKKEHR.ende) { const l = this.nach('station'); if (l.length) { l.forEach(o => this.entferne(o)); this.ansage('erloschen'); } }
    else if (this.game.teamSize > 1 && !this.nach('station').some(im)) this.fuelle('station', 1, kreis, 25, () => ({}));
    if (z.idx <= 3) { const arten = ['kopfgeld', 'tresor', 'lieferung'], n = this.nach('brett').filter(im).length; let i = z.idx; this.fuelle('brett', Math.max(0, 4 - z.idx - n), kreis, 30, () => ({ auftrag: arten[i++ % 3] })); }
    if (this.haendlerDa) this.haendlerSetzen();
  }
  gasRueckt(z, now) {
    this.rueckt = z.idx; const draussen = (o) => Math.hypot(o.p[0] - z.ncx, o.p[2] - z.ncz) > z.nr;
    for (const o of this.nach('haendler')) if (draussen(o)) (o.intern ||= {}).weg = now + HAENDLER.bleibt;
    for (const o of this.nach('brett')) if (draussen(o)) (o.intern ||= {}).weg = z.shrinkEnd;
    if (LIEFERUNG.abschnitte.includes(z.idx)) this.abwurf(now);
  }
  /** Der Sturm dreht: Der nächste sichere Kreis springt an eine andere Stelle, dafür rückt das Gas etwas später vor. */
  sturm(z, now) {
    if (z.idx !== this.wende1 && !(z.idx === 3 && this.zweite) || this.gewendet.has(z.idx) || now >= z.waitEnd || now < this.beginn + (z.waitEnd - this.beginn) * STURM.bei) return;
    this.gewendet.add(z.idx); this.wende(z);
  }
  wende(z) {
    const g = this.game, spiel = Math.max(0, z.r - z.nr); let best = null, bw = -1;
    for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * spiel, x = z.cx + Math.cos(a) * d, zz = z.cz + Math.sin(a) * d, h = rawHeight(x, zz); if (h < 2 || h > 100) continue; const w = Math.hypot(x - z.ncx, zz - z.ncz); if (w > bw) { bw = w; best = [x, zz]; } }
    if (!best || bw < z.nr * 0.3) return false;
    z.ncx = +best[0].toFixed(1); z.ncz = +best[1].toFixed(1); z.waitEnd += STURM.aufschub; z.shrinkEnd += STURM.aufschub;
    for (const b of g.players.values()) if (b.ai) { b.ai.zonenziel = null; b.ai.plan = null; }
    g.broadcast({ t: 'zone', zone: z, wende: 1 }); return true;
  }

  // ---------- Lieferung vom Himmel, Beuteportal ----------
  abwurf(now) {
    const z = this.game.zone, p = this.platz(z.ncx, z.ncz, Math.max(12, z.nr * 0.75), 25); if (!p) return null;
    const ab = now + LIEFERUNG.warnung; this.ansage('lieferung', { p, landet: ab + LIEFERUNG.fall }); return this.setze('abwurf', p, { ab, landet: ab + LIEFERUNG.fall });
  }
  portalTakt(z, now) {
    if (BEUTEPORTAL.abschnitte.includes(z.idx) && !this.portalIn.has(z.idx) && now < z.waitEnd && now > this.beginn + 4000) {
      this.portalIn.add(z.idx); const p = this.platz(z.ncx, z.ncz, Math.max(12, z.nr * 0.7), 25);
      if (p) { const ab = now + BEUTEPORTAL.warnung; this.setze('beuteportal', p, { ab, bis: ab + BEUTEPORTAL.abstand * (BEUTEPORTAL.stuecke + 1), intern: { n: 0, naechst: ab } }); this.ansage('beuteportal', { p, ab }); }
    }
    for (const o of this.nach('beuteportal')) {
      const i = o.intern; if (now >= o.bis) { this.entferne(o); continue; } if (i.n >= BEUTEPORTAL.stuecke || now < i.naechst) continue;
      i.naechst += BEUTEPORTAL.abstand; this.streue(portalbeute(i.n++), o.p, 2.2 + Math.random() * 1.4);
    }
  }
  /** Beute rund um einen Ort ablegen. */
  streue(l, [x, y, z], r = 1.3) {
    const g = this.game, a0 = Math.random() * 6.283, items = l.map((it, i) => { const a = a0 + i / Math.max(l.length, 3) * 6.283; return g.addItem({ ...it, x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: y + 0.3 }); }); g.broadcast({ t: 'items', items });
  }

  // ---------- Münzen ----------
  zahle(p, n, was) { if (!n || !p) return; p.muenzen = Math.max(0, (p.muenzen || 0) + n); if (!p.bot) this.game.sendTo(p, { t: 'muenzen', n: p.muenzen, plus: n, was }); }
  /** Münzen in einer gerade geöffneten Kiste. */
  inKiste(art) { const m = MUENZEN[art === 'chest' ? 'truhe' : 'kiste']; return Math.random() < m.chance ? { k: 'c', n: Math.round(zwischen([m.von, m.bis])) } : null; }
  /** Münzen und Reisepässe führt der Server. true = erledigt, false = normaler Gegenstand. */
  nimm(p, it) {
    if (it.k === 'c') { if (this.weg(it)) this.zahle(p, it.n, 'gefunden'); return true; }
    if (it.k !== 'p') return false; const v = this.game.players.get(it.pid);
    if (it.team !== p.team) { if (!p.bot) this.game.sendTo(p, { t: 'pickfail', id: it.id }); return true; }
    if (this.weg(it) && v) { p.paesse.push(it.pid); this.ansage('pass', { by: p.id, id: it.pid }, p.team); this.meldePaesse(p.team); } return true;
  }
  weg(it) { const da = this.game.items.delete(it.id); if (da) this.game.broadcast({ t: 'itemDel', id: it.id }); return da; }
  /** Wem ein Team gerade zurückhelfen kann: [[Gefallener, Träger des Passes oder 0], …] */
  meldePaesse(team) { const l = []; for (const p of this.game.players.values()) if (p.team === team) for (const id of p.paesse || []) l.push([id, p.id]); for (const p of this.game.players.values()) if (!p.bot && p.team === team) this.game.sendTo(p, { t: 'paesse', l }); }

  // ---------- Zweite Chance ----------
  kann(v) { return !!v && !v.alive && v.inMatch && !v.aus && (v.zurueck || 0) < RUECKKEHR.mal && this.game.teamSize > 1; }
  gefallene(team) { return [...this.game.players.values()].filter(v => v.team === team && this.kann(v)); }
  /** Nach jedem endgültigen Ausscheiden, die Beute liegt schon. */
  tod(v, by, w) {
    const g = this.game, ort = v.state?.p; this.lass(v); auftragTod(this, v, by);
    if (by && by !== v && by.team !== v.team) this.zahle(by, MUENZEN.abschuss, 'abschuss');
    const legen = []; if (v.muenzen > 0) { legen.push({ k: 'c', n: v.muenzen }); v.muenzen = 0; if (!v.bot) g.sendTo(v, { t: 'muenzen', n: 0 }); }
    const da = [...g.players.values()].some(p => p.team === v.team && able(p)), offen = (this.idx < RUECKKEHR.ende);
    const pass = (o) => ({ k: 'p', pid: o.id, name: o.name, team: v.team, bis: g.now() + RUECKKEHR.passZeit });
    if (da && offen) { if (w !== 'aufgabe' && this.kann(v)) legen.push(pass(v)); for (const id of v.paesse || []) { const o = g.players.get(id); if (this.kann(o)) legen.push(pass(o)); } }
    if (v.paesse?.length) { v.paesse = []; this.meldePaesse(v.team); }
    if (legen.length && ort) this.streue(legen, ort, 0.7);
    if (da && offen && this.kann(v)) this.ansage('gefallen', { id: v.id }, v.team);
  }
  /** Ein Ausgeschiedener tritt aus dem Portal o. */
  kehrZurueck(v, o, helfer) {
    const g = this.game; if (!this.kann(v)) return false; const a = Math.random() * 6.283, p = freierPlatz(g.collision, o.p[0] + Math.cos(a) * 2, o.p[2] + Math.sin(a) * 2, 5) || o.p.slice(), y = Math.atan2(o.p[0] - p[0], o.p[2] - p[2]);
    for (const m of g.players.values()) if (m.paesse?.includes(v.id)) m.paesse = m.paesse.filter(i => i !== v.id);
    for (const it of g.items.values()) if (it.k === 'p' && it.pid === v.id) this.weg(it);
    Object.assign(v, { alive: true, hp: RUECKKEHR.hp, shield: 0, down: null, helping: 0, zurueck: (v.zurueck || 0) + 1, schonT: g.now() + RUECKKEHR.schutz, bleed: { light: false, heavy: false }, treffT: 0, tat: null, getarnt: 0 });
    const w = RUECKKEHR.waffe, a9 = WEAPONS[w].ammo;
    if (v.bot) { const s = v.state; Object.assign(s, { p: p.slice(), y, pi: 0, po: 'idle', w, rl: 0, lu: 0, inv: [{ w, m: WEAPONS[w].mag }, null], am: { [a9]: AMMO[a9].stack }, md: { supply: 1 }, gr: [] }); const { typ, mitMensch, turn } = v.ai; v.ai = { typ, mitMensch, turn, w, slot: 0, nextShot: g.now() + 800, dest: p.slice(), k: 0, tempo: 1, heilen: 1, platz: 1, syn: new Set() }; }
    else v.state = { p: p.slice(), y, pi: 0, po: 'idle', w, inv: [{ w, m: WEAPONS[w].mag }, null], am: { [a9]: AMMO[a9].stack }, md: {}, gr: [] };
    g.broadcast({ t: 'respawn', id: v.id, p, y, waffen: [w], rueck: 1, by: helfer?.id || 0, schutz: v.schonT });
    g.broadcast({ t: 'hp', id: v.id, hp: v.hp, sh: 0, by: 0, dmg: 0, heal: true }); if (!v.bot) g.sendTo(v, { t: 'got', item: { k: 'm', m: 'supply', n: 1 } });
    if (g.trupps) g.trupps.delete(v.team); this.meldePaesse(v.team); g.broadcast(g.lobbyInfo()); return true;
  }

  // ---------- Händler ----------
  haendlerSetzen() {
    const z = this.game.zone; if (z.idx > HAENDLER.bisAbschnitt) return; const kreis = { x: z.ncx, z: z.ncz, r: z.nr * 0.8 }, da = this.nach('haendler').filter(o => Math.hypot(o.p[0] - z.ncx, o.p[2] - z.ncz) < z.nr).length, soll = z.idx <= 0 ? ANZAHL.haendler[this.klein] : z.idx < 3 ? 2 : 1;
    this.fuelle('haendler', soll - da, kreis, z.idx < 2 ? 80 : 20, () => ({ waren: this.sortiment() }));
  }
  sortiment() {
    const w = selteneWaffe('uncommon'), s = [w, seltenes('uncommon'), seltenes('rare')].map((it, i) => ({ id: 's' + i, ...it, preis: (it.k === 'w' ? PREIS.waffe : PREIS.sonst)[stufeVon(it)] || 60, uebrig: 1 }));
    return [...WAREN.map(o => ({ ...o })), ...s, ...(this.game.teamSize > 1 ? [{ id: 'rueck', k: 'rueck', preis: PREIS.rueck }] : [])];
  }
  /** Kauf: { id: Händler, ware }. Gibt true zurück, wenn er geklappt hat. */
  handel(p, msg) {
    const g = this.game, o = this.orte.get(msg.id), w = o?.art === 'haendler' && o.waren.find(x => x.id === msg.ware), nein = (text) => { if (!p.bot) g.sendTo(p, { t: 'toast', text }); return false; };
    if (!w || !able(p) || !p.state?.p || LUFT.has(p.state.po)) return false; if (weit(p.state.p, o.p) > REICHWEITE.haendler + 1.2) return nein('Zu weit weg vom Händler');
    if (w.uebrig === 0) return nein('Schon verkauft'); if ((p.muenzen || 0) < w.preis) return nein(`Dafür fehlen dir ${w.preis - (p.muenzen || 0)} Wegmünzen`);
    if (w.k === 'rueck') { const v = this.gefallene(p.team).find(q => !msg.wen || q.id === msg.wen); if (!v) return nein('Aus deinem Team kann gerade niemand zurückkehren'); if (!this.kehrZurueck(v, o, p)) return false; this.zahle(p, -w.preis, 'kauf'); return true; }
    const { id, preis, uebrig, ...it } = w; if (it.k === 'a' && !it.a) { const da = p.state.inv?.filter(Boolean).map(i => i.w), h = WEAPONS[p.state.w] ? p.state.w : da?.[0]; it.a = WEAPONS[h]?.ammo || WEAPONS[WEAPON_IDS[0]].ammo; it.n = AMMO[it.a].stack * 2; }
    this.zahle(p, -preis, 'kauf'); if (uebrig) { w.uebrig--; this.melde(o); }
    const item = g.addItem({ ...it, x: p.state.p[0], z: p.state.p[2], y: p.state.p[1] + 0.3 });
    if (p.bot) return item; g.broadcast({ t: 'items', items: [item] }); g.handle(p.conn, { t: 'pickup', id: item.id }); return true; // Bots nehmen es selbst (botGeschehen.js)
  }

  // ---------- Taste halten ----------
  /** Warum jemand an diesem Ort gerade nichts tun kann: Text, '' = einfach nicht, null = er darf. */
  hindernis(p, o, now) {
    if (o.art === 'brett') return this.auftraege.has(p.team) ? 'Dein Team hat schon einen Auftrag' : null;
    if (o.art === 'abwurf') return now < o.landet || o.offen ? '' : null;
    if (o.art === 'station') return (p.paesse || []).some(id => this.kann(this.game.players.get(id))) ? null : this.gefallene(p.team).length ? 'Du brauchst den Reisepass deines gefallenen Mitspielers' : 'Hier kehren gefallene Mitspieler zurück';
    if (o.art === 'ziel') return p.paket ? null : 'Bring das Paket hierher';
    if (o.art === 'paket') return o.team !== p.team || o.getragen ? '' : null;
    if (o.art === 'tresor') return o.offen || o.team !== p.team ? '' : null;
    return '';
  }
  nachricht(p, msg) {
    if (msg.t === 'handel') { this.handel(p, msg); return; }
    if (msg.id == null) { this.lass(p); return; }
    const o = this.orte.get(msg.id), now = this.game.now(); if (!o || !HALTEN[o.art] || !able(p) || !p.state?.p || LUFT.has(p.state.po) || p.tat?.o === o.id || weit(p.state.p, o.p) > REICHWEITE[o.art] + 0.8) return;
    const h = this.hindernis(p, o, now); if (h != null) { if (h && !p.bot) this.game.sendTo(p, { t: 'toast', text: h }); return; }
    this.lass(p); const ganz = HALTEN[o.art], schon = o.art === 'tresor' ? o.intern.schon : 0; p.tat = { o: o.id, ab: now, schon, bis: now + ganz - schon };
    if (o.art === 'tresor' && o.nur) { o.nur = 0; o.laut = now; this.melde(o); this.ansage('alarm', { p: o.p, team: p.team }); }
    this.game.broadcast({ t: 'tat', id: o.id, by: p.id, art: o.art, ab: now - schon, bis: p.tat.bis });
  }
  lass(p) { const t = p.tat; if (!t) return; p.tat = null; const o = this.orte.get(t.o); if (o?.art === 'tresor') o.intern.schon = Math.min(HALTEN.tresor, t.schon + this.game.now() - t.ab); this.game.broadcast({ t: 'tat', id: t.o, by: p.id, aus: 1 }); }
  tickTat(p, now) {
    const t = p.tat, o = this.orte.get(t.o); if (!o || !able(p) || (p.treffT || 0) > t.ab || weit(p.state.p, o.p) > REICHWEITE[o.art] + 1 || p.bot && now - (p.ai.tatT || 0) > 600 || this.hindernis(p, o, now) != null) { this.lass(p); return; }
    if (now >= t.bis) { p.tat = null; this.game.broadcast({ t: 'tat', id: o.id, by: p.id, aus: 1, fertig: 1 }); this.fertig(p, o, now); }
  }
  fertig(p, o, now) {
    if (o.art === 'brett') { if (nimmAuftrag(this, p, o)) this.entferne(o); }
    else if (o.art === 'abwurf') { o.offen = 1; (o.intern ||= {}).weg = now + LIEFERUNG.bleibt; this.melde(o); this.streue(lieferung(LIEFERUNG.muenzen), o.p, 1.7); this.ansage('geoeffnet', { by: p.id }); }
    else if (o.art === 'station') { for (const id of [...p.paesse]) this.kehrZurueck(this.game.players.get(id), o, p); }
    else if (o.art === 'paket') paketGenommen(this, p, o);
    else if (o.art === 'ziel') paketDa(this, p, o);
    else if (o.art === 'tresor') { o.offen = 1; o.intern.weg = now + 40000; this.melde(o); this.streue(tresorinhalt(), o.p, 1.5); tresorAuf(this, p); }
  }
  /** Verlässt das Spiel oder geht zu Boden. */
  verlaesst(p) { this.lass(p); auftragWeg(this, p); }
  zuBoden(p) { this.lass(p); auftragWeg(this, p); }
}
