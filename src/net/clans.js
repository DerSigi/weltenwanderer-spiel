// Clans: Name, Kürzel, Mitglieder, Einladungen und der Stand der Clan-Challenges. Nur für den Node-Server (lobbys.js), nur für Konten.
// Steht in einer eigenen Datei neben den Profilen: { clans: [{ id, name, tag, leiter, offen, mit, ein, woche, geschafft }] }.
// Client → Server: clan {was, …}. Server → Client: clan {ich, einladungen, belohnt}, clanliste {l}. Beschrieben in AGENTS.md.
import { randomBytes } from 'node:crypto';
import { profilKey } from './profile.js';
import { challengesFuer, challengeById, wochenNr, wochenEnde } from './clanAufgaben.js';

export const MAX_MITGLIEDER = 30, MAX_CLANS = 500, MAX_EINLADUNGEN = 30, NAME_MIN = 3, NAME_MAX = 20;
const TAKT_MS = 1000, LISTE = 50;
const einzeilig = (s) => (typeof s === 'string' ? s : '').normalize('NFKC').replace(/\s+/g, ' ').trim();
/** Clanname: 3 bis 20 Zeichen, Buchstaben, Ziffern, Leerzeichen und . _ ' - ; sonst null */
export function cleanName(s) { s = einzeilig(s); return [...s].length >= NAME_MIN && [...s].length <= NAME_MAX && /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._'-]*$/u.test(s) ? s : null; }
/** Kürzel: 2 bis 4 Buchstaben oder Ziffern, immer groß; sonst null */
export function cleanTag(s) { s = einzeilig(s).toUpperCase(); return /^[A-ZÄÖÜ0-9]{2,4}$/.test(s) ? s : null; }
const zahl = (v) => { v = Math.floor(+v); return Number.isFinite(v) && v > 0 ? Math.min(v, 1e9) : 0; };
const key = (k) => typeof k === 'string' && profilKey(k) === k;

function cleanWoche(w) {
  const a = {}; for (const [id, z] of Object.entries(w?.a || {})) if (challengeById(id)) a[id] = { s: zahl(z?.s), fertig: !!z?.fertig, von: new Map(Object.entries(z?.von || {}).filter(([k]) => key(k)).map(([k, n]) => [k, zahl(n)])) };
  return { w: zahl(w?.w), n: zahl(w?.n), a };
}
function cleanClan(c) {
  const name = cleanName(c?.name), tag = cleanTag(c?.tag); if (!name || !tag || !/^[0-9a-f]{12}$/.test(c.id)) return null;
  const mit = new Map(Object.entries(c.mit || {}).filter(([k]) => key(k)).map(([k, seit]) => [k, zahl(seit)])); if (!mit.size) return null;
  return { id: c.id, name, tag, leiter: mit.has(c.leiter) ? c.leiter : mit.keys().next().value, offen: !!c.offen, mit, ein: new Map(Object.entries(c.ein || {}).filter(([k]) => key(k)).map(([k, von]) => [k, String(von)])), woche: cleanWoche(c.woche), geschafft: zahl(c.geschafft) };
}

/** load() → gespeichertes Objekt oder null, write(obj) speichert alles (gebündelt), kennt(key) = gibt es das Konto?, zeige(key) = Schreibweise des Namens,
 *  belohne(key, { '<Woche>:<Challenge>': Punkte }) schreibt Siegpunkte ins Profil (auch wenn jemand offline ist), belohnt(key) liest sie */
export function createClans({ load = () => null, write = () => {}, kennt = () => true, zeige = (k) => k, belohne = () => {}, belohnt = () => ({}), delay = 1500, uhr = Date.now } = {}) {
  const clans = new Map(), wo = new Map(); // wo: Konto → Clan
  let alt = null; try { alt = load(); } catch (e) { console.log('Clan-Datei ist nicht lesbar: ' + e.message); }
  for (const roh of Array.isArray(alt?.clans) ? alt.clans : []) {
    const c = cleanClan(roh); if (!c) continue; for (const k of [...c.mit.keys()]) if (wo.has(k)) c.mit.delete(k); else wo.set(k, c); // niemand ist in zwei Clans
    if (c.mit.size) { if (!c.mit.has(c.leiter)) c.leiter = c.mit.keys().next().value; clans.set(c.id, c); }
  }
  let timer = null;
  const alsObj = (c) => ({ ...c, mit: Object.fromEntries(c.mit), ein: Object.fromEntries(c.ein), woche: { ...c.woche, a: Object.fromEntries(Object.entries(c.woche.a).map(([id, z]) => [id, { ...z, von: Object.fromEntries(z.von) }])) } });
  const schreiben = () => { timer = null; try { write({ clans: [...clans.values()].map(alsObj) }); } catch (e) { console.log('Clans nicht gespeichert: ' + e.message); } };
  const spaeter = () => { if (!timer) (timer = setTimeout(schreiben, delay)).unref?.(); };
  const nein = (text) => ({ ok: false, text }), ja = (text) => { spaeter(); return { ok: true, text }; };
  const gleich = (a, b) => a.toLocaleLowerCase('de') === b.toLocaleLowerCase('de');
  /** Neue Woche: neue Challenges, das Ziel richtet sich nach der jetzigen Größe */
  function woche(c) { const w = wochenNr(new Date(uhr())); if (c.woche.w !== w) { c.woche = { w, n: c.mit.size, a: {} }; spaeter(); } return c.woche; }
  const challenges = (c) => { const w = woche(c); return challengesFuer(w.w, w.n); };
  function rein(c, k) {
    if (c.mit.size >= MAX_MITGLIEDER) return nein('Dieser Clan ist voll');
    c.mit.set(k, uhr()); wo.set(k, c); for (const o of clans.values()) o.ein.delete(k); return ja(`Du bist jetzt im Clan ${c.name}`);
  }
  function weg(c, k) {
    c.mit.delete(k); wo.delete(k); if (!c.mit.size) clans.delete(c.id); else if (c.leiter === k) c.leiter = [...c.mit].sort((a, b) => a[1] - b[1])[0][0]; // das älteste Mitglied übernimmt
    spaeter();
  }
  /** Name und Kürzel prüfen, auch ob sie frei sind. c = eigener Clan beim Ändern */
  function pruefe(name, tag, c = null) {
    const n = cleanName(name), t = cleanTag(tag);
    if (!n) return nein(`Der Clanname braucht ${NAME_MIN} bis ${NAME_MAX} Zeichen: Buchstaben, Ziffern, Leerzeichen, Punkt oder Strich`); if (!t) return nein('Das Kürzel braucht 2 bis 4 Buchstaben oder Ziffern');
    for (const o of clans.values()) if (o !== c) { if (gleich(o.name, n)) return nein(`Den Clan „${o.name}“ gibt es schon`); if (o.tag === t) return nein(`Das Kürzel ${t} hat schon ein anderer Clan`); }
    return { ok: true, n, t };
  }
  const chef = (k) => { const c = wo.get(k); return c && c.leiter === k ? c : null; };
  const NUR = nein('Das darf nur, wer den Clan leitet');
  return {
    von: (k) => wo.get(k) || null, tag: (k) => wo.get(k)?.tag || '', mitglieder: (c) => [...c.mit.keys()], get size() { return clans.size; },
    gruenden(k, name, tag, offen) {
      if (wo.has(k)) return nein('Du bist schon in einem Clan'); if (clans.size >= MAX_CLANS) return nein('Es gibt schon zu viele Clans');
      const p = pruefe(name, tag); if (!p.ok) return p;
      const c = { id: randomBytes(6).toString('hex'), name: p.n, tag: p.t, leiter: k, offen: !!offen, mit: new Map(), ein: new Map(), woche: cleanWoche(null), geschafft: 0 };
      clans.set(c.id, c); rein(c, k); woche(c); return ja(`Clan ${c.name} gegründet`);
    },
    aendern(k, name, tag) { const c = chef(k); if (!c) return NUR; const p = pruefe(name, tag, c); if (!p.ok) return p; c.name = p.n; c.tag = p.t; return ja('Name und Kürzel geändert'); },
    offen(k, an) { const c = chef(k); if (!c) return NUR; c.offen = !!an; return ja(an ? 'Jeder kann jetzt beitreten' : 'Beitreten geht jetzt nur mit Einladung'); },
    beitreten(k, id) {
      if (wo.has(k)) return nein('Du bist schon in einem Clan'); const c = clans.get(id); if (!c) return nein('Diesen Clan gibt es nicht mehr');
      return c.offen || c.ein.has(k) ? rein(c, k) : nein('In diesen Clan kommst du nur mit Einladung');
    },
    ablehnen(k, id) { clans.get(id)?.ein.delete(k); spaeter(); return { ok: true }; },
    einladen(k, name) {
      const c = wo.get(k), z = profilKey(name); if (!c) return nein('Du bist in keinem Clan'); if (!z || !kennt(z)) return nein(`Es gibt hier kein Konto „${String(name ?? '').slice(0, 16)}“`);
      if (c.mit.has(z)) return nein(`${zeige(z)} ist schon in deinem Clan`); if (c.mit.size >= MAX_MITGLIEDER) return nein('Dein Clan ist voll'); if (c.ein.size >= MAX_EINLADUNGEN && !c.ein.has(z)) return nein('Dein Clan hat zu viele offene Einladungen');
      c.ein.set(z, k); return { ...ja(`${zeige(z)} ist in den Clan eingeladen`), wer: z, clan: c };
    },
    zurueck(k, name) { const c = wo.get(k), z = profilKey(name); if (!c || !z) return nein('Diese Einladung gibt es nicht mehr'); if (c.leiter !== k && c.ein.get(z) !== k) return NUR; c.ein.delete(z); return ja(); },
    verlassen(k) { const c = wo.get(k); if (!c) return nein('Du bist in keinem Clan'); weg(c, k); return { ...ja(c.mit.size ? `Du hast den Clan ${c.name} verlassen` : `Der Clan ${c.name} ist aufgelöst`), clan: c }; },
    raus(k, name) { const c = chef(k), z = profilKey(name); if (!c) return NUR; if (!c.mit.has(z) || z === k) return nein('Dieses Mitglied gibt es nicht'); weg(c, z); return { ...ja(`${zeige(z)} ist nicht mehr im Clan`), wer: z, clan: c }; },
    leitung(k, name) { const c = chef(k), z = profilKey(name); if (!c) return NUR; if (!c.mit.has(z) || z === k) return nein('Dieses Mitglied gibt es nicht'); c.leiter = z; return { ...ja(`${zeige(z)} leitet jetzt den Clan`), wer: z, clan: c }; },
    /** Beitrag eines Mitglieds. w = Woche, zu der er gehört, l = { <Challenge>: Zahl }. → gerade geschaffte Challenges */
    beitrag(k, w, l) {
      const c = wo.get(k), fertig = []; if (!c || !l || typeof l !== 'object') return fertig; const liste = challenges(c), a = c.woche.a; if (w !== c.woche.w) return fertig;
      for (const ch of liste) {
        const n = Math.min(ch.max, zahl(Object.hasOwn(l, ch.id) ? l[ch.id] : 0)); if (!n) continue; const z = a[ch.id] || (a[ch.id] = { s: 0, fertig: false, von: new Map() }); if (z.fertig) continue;
        const mehr = Math.min(n, ch.ziel - z.s); z.s += mehr; z.von.set(k, (z.von.get(k) || 0) + mehr); spaeter(); if (z.s < ch.ziel) continue;
        z.fertig = true; c.geschafft++; fertig.push(ch); for (const m of c.mit.keys()) if (z.von.get(m)) belohne(m, { [`${w}:${ch.id}`]: ch.punkte });
      }
      return fertig;
    },
    /** Alles, was der Spieler über Clans sehen darf. online(key) = ist gerade da? */
    stand(k, online = () => false) {
      const c = wo.get(k), einladungen = c ? [] : [...clans.values()].filter(o => o.ein.has(k)).map(o => ({ id: o.id, name: o.name, tag: o.tag, von: zeige(o.ein.get(k)), n: o.mit.size }));
      if (!c) return { t: 'clan', ich: null, einladungen, belohnt: belohnt(k) };
      const l = challenges(c), a = c.woche.a, anteil = (m) => Math.round(l.reduce((s, ch) => s + (a[ch.id]?.von.get(m) || 0) / ch.ziel, 0) / l.length * 100);
      return { t: 'clan', einladungen, belohnt: belohnt(k), ich: { id: c.id, name: c.name, tag: c.tag, offen: c.offen, leiter: c.leiter === k, geschafft: c.geschafft, max: MAX_MITGLIEDER,
        mitglieder: [...c.mit.keys()].map(m => ({ name: zeige(m), ich: m === k, leiter: m === c.leiter, on: !!online(m), anteil: anteil(m) })).sort((x, y) => y.leiter - x.leiter || y.on - x.on || y.anteil - x.anteil || x.name.localeCompare(y.name)),
        eingeladen: [...c.ein].map(([m, von]) => ({ name: zeige(m), weg: c.leiter === k || von === k })),
        woche: { w: c.woche.w, bis: wochenEnde(c.woche.w), l: l.map(ch => ({ id: ch.id, ziel: ch.ziel, punkte: ch.punkte, stand: a[ch.id]?.s || 0, mein: a[ch.id]?.von.get(k) || 0, fertig: !!a[ch.id]?.fertig })) } } };
    },
    /** Alle Clans, die erfolgreichsten zuerst */
    liste: (k) => ({ t: 'clanliste', l: [...clans.values()].sort((a, b) => b.geschafft - a.geschafft || b.mit.size - a.mit.size || a.name.localeCompare(b.name)).slice(0, LISTE).map(c => ({ id: c.id, name: c.name, tag: c.tag, n: c.mit.size, geschafft: c.geschafft, offen: c.offen && c.mit.size < MAX_MITGLIEDER, ich: c.mit.has(k) })) }),
    flush() { if (timer) { clearTimeout(timer); schreiben(); } },
  };
}

/** Nachricht „clan“ eines Nutzers u im LobbyHaus haus */
export function clanNachricht(haus, u, m) {
  const C = haus.clans, k = u.konto_, senden = (o, n) => o.conn.send(JSON.stringify(n)); if (!C) return;
  if (!k) { haus.sag(u, 'Für Clans brauchst du ein Konto'); return; }
  const online = (z) => [...haus.nutzer.values()].filter(o => o.konto_ === z), anClan = (c, text, ausser) => { for (const z of C.mitglieder(c)) if (z !== ausser) for (const o of online(z)) haus.sag(o, text); };
  if (m.was === 'beitrag') { const jetzt = Date.now(); if (jetzt - (u.clanT || 0) < TAKT_MS) return; u.clanT = jetzt; C.beitrag(k, m.w, m.l); haus.melden(); return; }
  if (m.was === 'liste') { senden(u, C.liste(k)); return; } if (m.was === 'stand') { u.clanSah = ''; haus.melden(); return; }
  let r; const vorher = C.von(k);
  switch (m.was) {
    case 'gruenden': r = C.gruenden(k, m.name, m.tag, m.offen); break;
    case 'aendern': r = C.aendern(k, m.name, m.tag); break;
    case 'offen': r = C.offen(k, m.an); break;
    case 'beitreten': r = C.beitreten(k, m.id); if (r.ok) anClan(C.von(k), `${u.name} ist jetzt in deinem Clan`, k); break;
    case 'ablehnen': r = C.ablehnen(k, m.id); break;
    case 'einladen': r = C.einladen(k, m.name); if (r.ok) for (const o of online(r.wer)) haus.sag(o, `${u.name} lädt dich in den Clan ${r.clan.name} ein`); break;
    case 'zurueck': r = C.zurueck(k, m.name); break;
    case 'verlassen': r = C.verlassen(k); if (r.ok) anClan(r.clan, `${u.name} hat den Clan verlassen`); break;
    case 'raus': r = C.raus(k, m.name); if (r.ok) for (const o of online(r.wer)) haus.sag(o, `Du bist nicht mehr im Clan ${r.clan.name}`); break;
    case 'leitung': r = C.leitung(k, m.name); if (r.ok) for (const o of online(r.wer)) haus.sag(o, `Du leitest jetzt den Clan ${r.clan.name}`); break;
    default: return;
  }
  if (r.text) haus.sag(u, r.text); if (r.ok && (vorher !== C.von(k) || m.was === 'aendern' || m.was === 'offen')) senden(u, C.liste(k)); haus.melden();
}
