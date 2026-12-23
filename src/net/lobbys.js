// Mehrere Lobbys auf einem Server: Anmeldung, Lobbyliste, Freunde, Einladungen und Anführer. Jede Lobby läuft als eigener Prozess (raum.js).
// Wer beitritt, bekommt eine eigene Lobby und leitet sie, außer er kommt mit einem Lobbycode (Einladungslink, Neuladen der Seite).
// Client → Server: haus {was, …}. Server → Client: haus {…} mit allem für die Freundesliste, einladung {code, von}. Beschrieben in AGENTS.md.
import { createAnmeldung } from './konto.js';
import { profilKey } from './profile.js';
import { hausChat } from './chat.js';
import { clanNachricht } from './clans.js';
import { cleanAnfrage, sortiere, seite } from './rangliste.js';

const ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ', CODE_LEN = 5, EINLADUNG_MS = 3 * 60000, WELT_MS = 250, WELT_FRISCH_MS = 3000;
export const cleanCode = (c) => { c = String(c ?? '').toUpperCase().replace(/[^A-Z]/g, ''); return c.length === CODE_LEN ? c : null; };

export class LobbyHaus {
  /** raumBauen() → Kindprozess (fork), profiles = Profilspeicher, freunde = createFreunde(), clans = createClans(), max = höchste Zahl gleichzeitiger Lobbys */
  constructor({ raumBauen, profiles, freunde, clans = null, max = 8, log = () => {} }) {
    Object.assign(this, { raumBauen, profiles, freunde, clans, max, log }); this.anmelden = createAnmeldung(profiles);
    this.nutzer = new Map(); this.lobbys = new Map(); this.reserve = null; this.naechste = 1; this.sperre = false; this.meldung = 0; this.weltListen = new Map();
  }
  // ---------- Räume ----------
  /** Ein leerer Raum steht immer bereit, damit eine neue Lobby nicht auf den Bau der Karte wartet. */
  vorrat() {
    if (this.reserve || this.lobbys.size >= this.max || this.zu) return this.reserve?.bereit || Promise.resolve();
    return (this.reserve = this.raum()).bereit;
  }
  raum() {
    const w = this.raumBauen(), r = { w, lobby: null, an: (n) => { if (w.connected) w.send(n, () => {}); } }; let da; r.bereit = new Promise(f => { da = f; });
    w.on('message', (n) => {
      if (n.bereit) { da(); return; } if (n.profil) { this.profiles.update(...n.profil); return; }
      const l = r.lobby; if (!l) return;
      if (n.post) { for (const [c, s] of n.post) { const u = this.nutzer.get(c); if (u && u.lobby === l) u.conn.send(s); } }
      else if (n.stand) { l.stand = n.stand; this.merken(l); this.melden(); }
      else if (n.da) { const u = this.nutzer.get(n.da[0]); if (u && u.lobby === l) { u.id = n.da[1]; this.melden(); } }
    });
    w.on('error', (e) => this.log('Fehler in einer Lobby: ' + (e?.stack || e)));
    w.on('exit', () => { da(); this.ausgefallen(r); });
    return r;
  }
  /** Ein Raum ist abgestürzt: seine Spieler bekommen eine neue Lobby, die anderen merken nichts. */
  ausgefallen(r) {
    if (this.reserve === r) this.reserve = null; const l = r.lobby; if (!l || this.zu) return;
    this.lobbys.delete(l.code); const leute = this.leute(l); for (const u of leute) u.lobby = null;
    if (!leute.length) return; const neu = this.neueLobby(leute.find(u => u.key === l.besitzer) || leute[0], l.code); 
    for (const u of leute) { this.einsetzen(u, neu || this.ausweich(u)); this.sag(u, 'Die Lobby ist abgestürzt und neu gestartet'); }
  }
  code() { let c; do { c = Array.from({ length: CODE_LEN }, () => ZEICHEN[Math.floor(Math.random() * ZEICHEN.length)]).join(''); } while (this.lobbys.has(c) || this.freunde.gemerkt(c)); return c; }
  /** Neue Lobby für u. alt = Code einer gemerkten Lobby, die wieder aufmacht. null, wenn alle Plätze belegt sind. */
  neueLobby(u, code = null) {
    if (this.lobbys.size >= this.max) return null;
    const alt = code && this.freunde.gemerkt(code), r = this.reserve || this.raum(); this.reserve = null;
    const l = { code: alt ? code : this.code(), raum: r, besitzer: alt ? alt.besitzer : u.key, offen: alt ? !!alt.offen : true, stand: null }; r.lobby = l; this.lobbys.set(l.code, l);
    r.an({ neu: alt?.einst || null }); r.an({ sperre: this.sperre }); setTimeout(() => this.vorrat(), 3000).unref?.(); return l;
  }
  merken(l) { const s = l.stand; if (s && this.leute(l).length) this.freunde.merkeLobby(l.code, { besitzer: l.besitzer, offen: l.offen, einst: { map: s.map, spielart: s.spielart, botCount: s.botCount, teamSize: s.teamSize } }); }
  /** Alles belegt: in die leerste offene Lobby */
  ausweich(u) { const l = [...this.lobbys.values()].filter(x => x.offen).sort((a, b) => this.leute(a).length - this.leute(b).length)[0]; if (l) this.sag(u, 'Alle Lobbys sind belegt, du spielst in einer offenen mit'); return l || null; }
  /** Leute auf dem ganzen Server. Ein Konto in zwei Fenstern zählt einmal. */
  get online() { return new Set([...this.nutzer.values()].map(u => u.key)).size; }
  leute(l) { return [...this.nutzer.values()].filter(u => u.lobby === l); }

  // ---------- Beitreten, wechseln, gehen ----------
  async hello(conn, msg) {
    if (conn.nutzer || conn.pruefung) return null;
    const name = String(msg.name || '').slice(0, 16); conn.pruefung = true;
    let r; try { r = await this.anmelden(name, msg.konto); } catch (e) { r = { ok: false, grund: 'passwort' }; } finally { conn.pruefung = false; }
    if (conn.zu) return null;
    if (!r.ok) { conn.send(JSON.stringify({ t: 'anmeldung', grund: r.grund, warte: r.warte })); return null; }
    const c = this.naechste++, konto = r.gast ? null : { neu: r.neu }, sitz = /^[0-9a-f]{16,64}$/.test(msg.sitz) ? msg.sitz : c + ':' + Math.random();
    const u = conn.nutzer = { c, conn, konto, name: name || 'Spieler ' + c, konto_: konto ? profilKey(name) : null, id: 0, lobby: null, einladungen: new Map(), versuche: [], sah: '',
      hello: { name: name || 'Spieler ' + c, skin: msg.skin, glider: msg.glider, profil: msg.profil } };
    u.key = u.konto_ || 'sitz:' + sitz; // der Sitz eines Gasts ist geheim und geht nie an andere
    if (u.konto_) this.freunde.merkeName(u.konto_, name);
    this.nutzer.set(c, u);
    const code = cleanCode(msg.lobby), l = code && (this.lobbys.get(code) || (this.freunde.gemerkt(code) && this.neueLobby(u, code)));
    if (msg.lobby && !l) this.sag(u, 'Diese Lobby gibt es nicht mehr, du bekommst eine eigene');
    const ziel = l || this.neueLobby(u) || this.ausweich(u);
    if (!ziel) { this.nutzer.delete(c); conn.nutzer = null; conn.send(JSON.stringify({ t: 'toast', text: 'Der Server ist voll, bitte versuche es später noch einmal' })); conn.zumachen?.(); return null; }
    this.einsetzen(u, ziel); return u;
  }
  einsetzen(u, l) {
    if (!l) { u.conn.zumachen?.(); return; }
    u.lobby = l; u.id = 0; u.einladungen.delete(l.code);
    l.raum.an({ rein: u.c, hello: u.hello, konto: u.konto, stand: u.konto_ ? this.profiles.get(u.name) : null, leiter: u.key === l.besitzer });
    if (u.konto) u.konto = { neu: false }; this.merken(l); this.melden();
  }
  /** Lobby verlassen. absicht = selbst gewechselt (dann geht die Leitung weg), sonst nur Verbindung verloren: Wer wiederkommt, leitet wieder. */
  austreten(u, absicht) {
    const l = u.lobby; if (!l) return; u.lobby = null; l.raum.an({ raus: u.c });
    const rest = this.leute(l);
    if (!rest.length) { this.lobbys.delete(l.code); l.raum.lobby = null; if (this.reserve || this.zu) l.raum.w.kill('SIGKILL'); else this.reserve = l.raum; }
    else if (absicht && l.besitzer === u.key) { l.besitzer = rest[0].key; l.raum.an({ leiter: rest[0].c }); this.merken(l); }
    this.melden();
  }
  wechseln(u, l) {
    if (l && l === u.lobby) return; const alt = u.lobby;
    if (!l && this.lobbys.size >= this.max && !(this.leute(alt).length === 1)) { this.sag(u, 'Gerade sind alle Lobbys belegt'); return; }
    this.austreten(u, true); this.einsetzen(u, l || this.neueLobby(u) || this.ausweich(u));
  }
  leave(conn) { conn.zu = true; const u = conn.nutzer; if (!u) return; this.austreten(u, false); this.nutzer.delete(u.c); this.melden(); }

  // ---------- Nachrichten ----------
  handle(conn, m) {
    const u = conn.nutzer; if (!u) return;
    if (m.t === 'haus') { this.haus(u, m); return; }
    if (m.t === 'clan') { clanNachricht(this, u, m); return; }
    if (m.t === 'chat' && hausChat(this, u, m)) return; // an alle Lobbys oder geflüstert
    // Aussehen und Stand merken, damit sie beim Lobbywechsel mitkommen
    if (m.t === 'look') { const { t, ...look } = m; Object.assign(u.hello, { skin: look.skin, glider: look.glider, profil: { ...u.hello.profil, ...look } }); }
    if (m.t === 'profil' && m.profil && typeof m.profil === 'object') u.hello.profil = m.profil;
    u.lobby?.raum.an({ von: u.c, m });
  }
  leitet(u) { return !!u.lobby && u.id > 0 && u.lobby.stand?.host === u.id; }
  /** Globale Rangliste: höchstens alle WELT_MS eine Antwort je Spieler, immer auf die letzte Anfrage */
  weltRangliste(u, m) {
    if (!u.konto_) return; u.weltFrage = cleanAnfrage(m); if (u.weltUhr) return;
    u.weltUhr = setTimeout(() => {
      u.weltUhr = 0; u.weltT = Date.now(); if (this.nutzer.get(u.c) !== u) return;
      const a = u.weltFrage, id = `${a.art}|${a.nach}`; let s = this.weltListen.get(id);
      if (!s || Date.now() - s.t > WELT_FRISCH_MS) this.weltListen.set(id, s = { t: Date.now(), l: sortiere(this.profiles.alle(), a.art, a.nach) }); // alle Spieler teilen sich die sortierte Liste
      u.conn.send(JSON.stringify({ t: 'rangliste', welt: seite(s.l, a, u.konto_, { zeige: this.freunde.zeige, tag: (k) => this.clans?.tag(k) }) }));
    }, Math.max(0, (u.weltT || 0) + WELT_MS - Date.now()));
  }
  haus(u, m) {
    if (m.was === 'rangliste' && m.welt) { this.weltRangliste(u, m); return; }
    const F = this.freunde, k = u.konto_, l = u.lobby;
    const online = (key) => [...this.nutzer.values()].filter(o => o.konto_ === key);
    if (m.was === 'rangliste') { // Zahlen der Freunde, nur auf Anfrage und höchstens einmal je Sekunde. Partner bleiben privat.
      const jetzt = Date.now(); if (!k || jetzt - (u.rangT || 0) < 1000) return; u.rangT = jetzt;
      u.conn.send(JSON.stringify({ t: 'rangliste', l: [k, ...F.freunde(k)].map(f => { const d = this.profiles.get(f)?.d; return { name: F.zeige(f), ich: f === k, n: d?.matches || 0, s: d?.siege || 0, k: d?.kills || 0, m: d?.stat.m || {} }; }) })); return;
    }
    const mitglied = () => this.leute(l).find(o => o.id === m.id && o !== u);
    switch (m.was) {
      case 'anfrage': case 'annehmen': {
        if (!k) { this.sag(u, 'Für Freunde brauchst du ein Konto'); break; }
        const r = m.was === 'anfrage' ? F.anfragenAn(k, m.name) : F.annehmen(k, m.name); this.sag(u, r.text);
        if (r.ok) for (const o of online(r.wer)) this.sag(o, r.art === 'freund' ? `${u.name} ist jetzt dein Freund` : `${u.name} möchte dein Freund sein`); break;
      }
      case 'entfernen': if (k) F.entfernen(k, m.name); break;
      case 'einladen': {
        const z = profilKey(m.name); if (!k || !z || !F.sind(k, z)) break; const da = online(z).filter(o => o.lobby !== l);
        if (!da.length) { this.sag(u, `${F.zeige(z)} ist nicht online oder schon hier`); break; }
        for (const o of da) { o.einladungen.set(l.code, { von: u.name, bis: Date.now() + EINLADUNG_MS }); o.conn.send(JSON.stringify({ t: 'einladung', code: l.code, von: u.name })); }
        setTimeout(() => this.melden(), EINLADUNG_MS + 100).unref?.(); this.sag(u, `${F.zeige(z)} ist eingeladen`); break;
      }
      case 'ablehnen': u.einladungen.delete(cleanCode(m.code)); break;
      case 'wechsel': {
        const t = Date.now(); u.versuche = u.versuche.filter(x => t - x < 60000); if (u.versuche.length >= 15) { this.sag(u, 'Zu viele Versuche, warte kurz'); break; } u.versuche.push(t);
        const code = cleanCode(m.code), ziel = code && this.lobbys.get(code); u.einladungen.delete(code);
        if (ziel) this.wechseln(u, ziel); else this.sag(u, 'Diese Lobby gibt es nicht'); break;
      }
      case 'neu': if (this.leute(l).length > 1) this.wechseln(u, null); break; // allein ist man schon in der eigenen
      case 'offen': if (this.leitet(u)) { l.offen = !!m.an; this.merken(l); } break;
      case 'leitung': { const o = this.leitet(u) && mitglied(); if (o) { l.besitzer = o.key; l.raum.an({ leiter: o.c }); this.merken(l); this.sag(o, 'Du leitest jetzt die Lobby'); } break; }
      case 'raus': { const o = this.leitet(u) && mitglied(); if (!o) break; const ziel = this.lobbys.size < this.max; if (!ziel) { this.sag(u, 'Gerade sind alle Lobbys belegt, das geht jetzt nicht'); break; } this.wechseln(o, null); this.sag(o, 'Du bist nicht mehr in der Lobby und hast jetzt eine eigene'); break; }
    }
    this.melden();
  }
  sag(u, text) { u.conn.send(JSON.stringify({ t: 'toast', text })); }

  // ---------- Stand an alle ----------
  melden() { if (!this.meldung) this.meldung = setTimeout(() => { this.meldung = 0; this.verteilen(); }, 80); }
  verteilen() {
    const F = this.freunde, t = Date.now(), alle = this.online, belegung = new Map(), online = new Map();
    for (const u of this.nutzer.values()) { if (u.lobby) belegung.set(u.lobby, [...belegung.get(u.lobby) || [], u]); if (u.konto_) online.set(u.konto_, u); }
    const kopf = new Map([...belegung].map(([l, leute]) => [l, { code: l.code, n: leute.length, leiter: (leute.find(u => u.id && u.id === l.stand?.host) || leute[0]).name, laeuft: !!l.stand && l.stand.phase !== 'lobby', art: l.stand?.spielart || 'royale', map: l.stand?.map || 'insel' }]));
    for (const u of this.nutzer.values()) {
      const l = u.lobby, k = u.konto_; if (!l) continue;
      for (const [c, e] of u.einladungen) if (e.bis < t || !this.lobbys.has(c)) u.einladungen.delete(c);
      const s = JSON.stringify({ t: 'haus', online: alle, konto: !!k, lobby: { code: l.code, offen: l.offen },
        leute: (belegung.get(l) || []).filter(o => o !== u && o.id).map(o => ({ id: o.id, c: o.c, name: o.name, clan: this.clans?.tag(o.konto_) || undefined, freund: !k || !o.konto_ ? null : F.sind(k, o.konto_) ? 'ja' : F.wartet(o.konto_, k) ? 'angefragt' : 'nein' })),
        freunde: k ? F.freunde(k).map(f => { const o = online.get(f), h = o?.lobby && kopf.get(o.lobby); return { name: F.zeige(f), clan: this.clans?.tag(f) || undefined, on: !!o, c: o?.c, hier: !!o && o.lobby === l, laeuft: !!h?.laeuft, code: h && o.lobby.offen && o.lobby !== l ? h.code : null }; }).sort((a, b) => b.on - a.on || a.name.localeCompare(b.name)) : [],
        anfragen: k ? F.anfragen(k).map(F.zeige) : [], gesendet: k ? F.gesendet(k).map(F.zeige) : [],
        einladungen: [...u.einladungen].map(([code, e]) => ({ code, von: e.von })), lobbys: [...kopf].filter(([x]) => x.offen && x !== l).map(([, h]) => h) });
      if (s !== u.sah) { u.sah = s; u.conn.send(s); }
      if (k && this.clans) { const c = JSON.stringify(this.clans.stand(k, z => online.has(z))); if (c !== u.clanSah) { u.clanSah = c; u.conn.send(c); } }
    }
  }

  // ---------- Für den Update-Wächter (update.js): alle Lobbys zusammen ----------
  get players() { return this.nutzer; }
  /** 'lobby' nur, wenn in keiner Lobby eine Runde läuft */
  get phase() { return [...this.lobbys.values()].every(l => !l.stand || l.stand.phase === 'lobby') ? 'lobby' : 'match'; }
  get startSperre() { return this.sperre; }
  set startSperre(v) { v = !!v; if (v === this.sperre) return; this.sperre = v; for (const l of this.lobbys.values()) l.raum.an({ sperre: v }); }
  broadcast(m) { m.now = Date.now(); const s = JSON.stringify(m); for (const u of this.nutzer.values()) u.conn.send(s); }
  schliessen() { this.zu = true; for (const l of this.lobbys.values()) this.merken(l); this.freunde.flush(); this.clans?.flush(); this.profiles.flush(); }
}
