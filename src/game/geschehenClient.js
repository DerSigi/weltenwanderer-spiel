// Geschehen einer Battle-Royale-Runde im Spiel: Wegmünzen, Aufträge, Händler, Rückkehrportale, Lieferungen, Beuteportale, drehender Sturm.
// Regeln und Nachrichten: src/net/geschehen.js · Modelle: geschehenWelt.js · Anzeigen: src/ui/geschehenHud.js · Fenster: src/ui/haendler.js
import { baueOrt, PORTALFARBE } from './geschehenWelt.js';
import { createGeschehenHud } from '../ui/geschehenHud.js';
import { createHaendlerFenster } from '../ui/haendler.js';
import { maleSymbol } from '../ui/symbolBild.js';
import { symbol } from '../ui/symbole.js';
import { AUFTRAG, AUFTRAG_NAME, REICHWEITE, RUECKKEHR } from '../net/geschehenWerte.js';

const hex = n => '#' + n.toString(16).padStart(6, '0'), GOLD = '#f3cb6b', ROT = '#ff8f7d', PORTAL = '#6fe0cf', LILA = hex(PORTALFARBE.beuteportal);
/** Zeichen auf der Karte: [Symbol, Farbe des Lichts, Größe] */
const KARTE = { brett: [o => o.auftrag, '#fff', 0.8], station: ['rueckkehr', PORTAL, 1], haendler: ['haendler', GOLD, 1], abwurf: ['lootdrop', '#ff9a5a', 1.15], beuteportal: ['beuteportal', LILA, 1.15], tresor: ['tresor', ROT, 1], paket: ['lieferung', GOLD, 1.05], ziel: ['ping', GOLD, 1.1] };
const ORTE = ['brett', 'haendler', 'abwurf', 'tresor', 'paket', 'ziel', 'station', 'beuteportal'];
const TUT = { brett: '', paket: 'Paket aufnehmen', ziel: 'Paket abliefern', tresor: 'Tresor aufbohren', abwurf: 'Kiste öffnen', station: 'Zurückholen' };
/** Feste Kreise [x, z, r] je Ort, damit man nicht durch Bretter und Tische läuft. */
const FEST = { brett: [[-0.55, 0, 0.5], [0, 0, 0.5], [0.55, 0, 0.5]], haendler: [[-0.5, 1.75, 0.6], [0.5, 1.75, 0.6], [0, 1.1, 0.5]], abwurf: [[-0.4, 0, 0.85], [0.4, 0, 0.85]], tresor: [[0, 0, 0.85]] };
const MUENZTEXT = { auftrag: 'Lohn', ueberlebt: 'Kopfgeld überlebt', abgefangen: 'Boten abgefangen', abschuss: 'Eliminierung' };

/** o: { THREE, scene, camera, renderer, hud, esc, taste, me, game, remotes, items, col, serverNow, send, toast, sound, isMate, name(id), ctx(n), waffe(id), figur(), figurWeg(f), maus(frei) } */
export function createGeschehen(o) {
  const { me, game, sound, serverNow, toast } = o, hud = createGeschehenHud(o), orte = new Map(), taten = new Map(), einmal = new Set();
  let auftrag = null, tat = null, laden = null, seit = 0, ton = 0, takt = 0, haelt = 0, versuche = 0, frageAb = 0, vorrat = null; const paesse = new Map();
  const fenster = createHaendlerFenster({ esc: o.esc, kaufen: (ware, wen) => { if (laden) o.send({ t: 'handel', id: laden.o.id, ware, wen }); }, zu: () => schliessen() });
  const freund = team => team === me.team, weit = (p, q = me.pos) => Math.hypot(p[0] - q.x, (p[1] - q.y) * 0.7, p[2] - q.z), aktiv = () => game.phase === 'match' && me.alive && !me.down && !me.air && !me.sitz && !me.swimming;
  const gefallene = () => [...o.remotes.values()].filter(r => o.isMate(r) && !r.alive && r.inMatch !== false && !einmal.has(r.id)).map(r => ({ id: r.id, name: r.name }));
  const richtung = p => { const w = (Math.atan2(p[0] - me.pos.x, -(p[2] - me.pos.z)) * 180 / Math.PI + 382.5) % 360, d = Math.round(Math.hypot(p[0] - me.pos.x, p[2] - me.pos.z) / 10) * 10; return `${d} m ${['nördlich', 'nordöstlich', 'östlich', 'südöstlich', 'südlich', 'südwestlich', 'westlich', 'nordwestlich'][Math.floor(w / 45) % 8]} von dir`; };

  // ---------- Modelle ----------
  const werk = { waffe: id => id && o.waffe(id), haendler: () => o.figur() };
  function wegModell(z) {
    const g = z.modell; if (!g) return; z.modell = null; g.removeFromParent(); const f = g.userData.figur; if (f) { f.wurzel.removeFromParent(); o.figurWeg(f.wurzel); }
    g.traverse(m => { if (m.userData.fremd) return; if (m.isMesh || m.isPoints || m.isLineSegments) { m.geometry.dispose(); if (m.material.isShaderMaterial) m.material.dispose(); } });
  }
  const FERN = new Set(['abwurf', 'beuteportal']);
  function modelle(zoom) {
    let gebaut = false; for (const z of orte.values()) {
      const d = weit(z.o.p, o.camera.position) * zoom, grenze = FERN.has(z.o.art) ? 1200 : z.o.art === 'tresor' && z.o.laut || z.o.art === 'ziel' ? 320 : 150;
      if (!z.modell && d < grenze && !gebaut) { gebaut = true; z.modell = baueOrt(o.ctx(z.o.id), z.o, werk); z.modell.traverse(m => { if (m.isMesh && !m.material.transparent && !m.userData.fremd) m.receiveShadow = true; }); z.lage = z.o.p.join(); o.scene.add(z.modell); }
      else if (z.modell && d > grenze * 1.15) wegModell(z);
    }
  }
  /** Je Ort ein Modell zum Vorzeichnen beim Laden. Bleibt bestehen: Wird das letzte Portal weggeräumt, wäre sonst auch sein Shader weg. */
  function muster() {
    return vorrat ||= ORTE.map(art => { const g = baueOrt(o.ctx(1), { id: 0, art, p: [0, 0, 0], y: 0, ab: 0, bis: 0, landet: 1, team: 0 }, werk); g.traverse(m => { m.visible = true; }); return g; });
  }

  function setze(l) {
    for (const n of l) {
      const z = orte.get(n.id); if (!z) { orte.set(n.id, { o: n, modell: null }); continue; } const alt = z.o; z.o = n; n.bohrt = alt.bohrt;
      if (z.modell && alt.p.join() !== n.p.join()) z.modell.position.set(...n.p); if (n.art === 'abwurf' && n.offen && !alt.offen) sound.open(); if (laden?.o.id === n.id) laden.o = n;
    }
  }
  function loesche(ids) { for (const id of ids) { const z = orte.get(id); if (!z) continue; wegModell(z); orte.delete(id); if (laden?.o.id === id) { schliessen(); toast('Der Händler ist weitergezogen'); } } }
  function leeren() { loesche([...orte.keys()]); taten.clear(); einmal.clear(); paesse.clear(); auftrag = tat = null; me.muenzen = 0; hud.leeren(); schliessen(true); }

  // ---------- Händler ----------
  function oeffne(z) { laden = z; seit = performance.now(); fenster.stand(z.o.waren, me.muenzen || 0, gefallene()); fenster.zeigen(true); o.maus(true); sound.click?.(1500, 0.08, 0.3); }
  function schliessen(leise) { if (!laden) return; laden = null; fenster.zeigen(false); if (!leise) o.maus(false); }

  // ---------- Taste halten ----------
  function lass() { haelt = 0; if (!tat) return; tat = null; o.send({ t: 'tat' }); }
  function tu(z) { if (z.o.art === 'haendler') { oeffne(z); return; } haelt = z.o.id; versuche = 5; frageAb = performance.now() + 500; o.send({ t: 'tat', id: z.o.id }); }
  /** Der Server kennt beim Drücken manchmal noch die alte Stelle und lehnt ab: noch ein paar Mal fragen, solange E gehalten wird. */
  function frageNach() { const z = orte.get(haelt); if (tat || !z || versuche <= 0 || performance.now() < frageAb) return; versuche--; frageAb = performance.now() + 500; const a = angebot(z, serverNow()); if (a && !a.nur && aktiv() && weit(z.o.p) <= REICHWEITE[z.o.art]) o.send({ t: 'tat', id: haelt }); }
  /** Text am Ort, { nur: 1 } ohne Taste, null = nichts zu tun */
  function angebot(z, jetzt) {
    const q = z.o; if (q.art === 'haendler') return { text: '<b style="color:var(--gold)">Händler</b> ansehen' };
    if (q.art === 'brett') return auftrag ? { nur: 1, text: 'Dein Team hat schon einen Auftrag' } : { text: `Auftrag annehmen: <b>${AUFTRAG_NAME[q.auftrag]}</b> <small>${AUFTRAG.lohn[q.auftrag]} Münzen für jeden im Team</small>` };
    if (q.art === 'abwurf') return jetzt < q.landet || q.offen ? null : { text: 'halten: <b>Kiste vom Himmel</b> öffnen' };
    if (q.art === 'paket') return freund(q.team) && !q.getragen ? { text: 'halten: <b>Paket</b> aufnehmen' } : null;
    if (q.art === 'ziel') return auftrag?.st === 'tragen' ? paket()?.getragen === me.id ? { text: 'halten: <b>Paket</b> abliefern' } : { nur: 1, text: 'Hierher muss das Paket' } : { nur: 1, text: 'Hierher muss das Paket' };
    if (q.art === 'tresor') return q.offen || !freund(q.team) ? null : { text: 'halten: <b>Tresor</b> aufbohren <small>Das hören alle</small>' };
    if (q.art === 'station') { const l = [...paesse].filter(([id, by]) => by === me.id && !einmal.has(id)).map(([id]) => o.name(id)); return l.length ? { text: `halten: <b style="color:var(--gruen)">${o.esc(l.join(' und '))}</b> zurückholen` } : gefallene().length ? { nur: 1, text: 'Rückkehrportal: Es fehlt der Reisepass deines Mitspielers' } : null; }
    return null;
  }
  const paket = () => auftrag?.orte && [...orte.values()].find(z => z.o.art === 'paket' && auftrag.orte.includes(z.o.id))?.o;

  // ---------- Nachrichten ----------
  const ANSAGE = {
    lieferung: m => { hud.ansage('lootdrop', 'Loot Drop im Anflug', richtung(m.p), '#ff9a5a', 6000); sound.melodie([392, 494, 587], 130, 0.12); },
    beuteportal: m => { hud.ansage('beuteportal', 'Ein Beuteportal öffnet sich', richtung(m.p), LILA, 6000); sound.melodie([330, 415, 554, 659], 120, 0.11); },
    geoeffnet: m => { if (m.by !== me.id) toast(`${o.name(m.by)} hat den Loot Drop geöffnet`, '#ff9a5a'); },
    alarm: m => { if (freund(m.team)) toast('Alarm! Jetzt wissen alle, wo der Tresor steht', ROT); else hud.ansage('tresor', 'Tresor wird aufgebohrt', richtung(m.p), ROT); },
    bote: m => { if (freund(m.team)) toast('Das Paket ist unterwegs. Alle sehen ab und zu, wo es ist', GOLD); else hud.ansage('lieferung', `${o.name(m.by)} trägt ein Paket`, 'Wer den Boten ausschaltet, bekommt Münzen', GOLD); },
    gejagt: m => { if (m.id === me.id) { hud.ansage('kopfgeld', 'Auf dich ist ein Kopfgeld ausgesetzt', `Ein Team weiß ungefähr, wo du bist. Überlebst du, bekommst du ${AUFTRAG.ueberlebt} Münzen`, ROT, 6500); sound.melodie([220, 208, 196], 170, 0.16); } else toast(`Auf ${o.name(m.id)} ist ein Kopfgeld ausgesetzt`, ROT); },
    entkommen: m => { if (m.id === me.id) hud.ansage('kopfgeld', 'Dem Kopfgeld entkommen', '', '#8fdca6'); },
    pass: m => { if (m.by === me.id) hud.ansage('pass', `Reisepass von ${o.name(m.id)}`, 'Bring ihn zu einem Rückkehrportal', PORTAL, 5500); else toast(`${o.name(m.by)} hat den Reisepass von ${o.name(m.id)}`, PORTAL); },
    gefallen: m => { if (m.id !== me.id) hud.ansage('pass', `${o.name(m.id)} ist gefallen`, `Der Reisepass liegt ${RUECKKEHR.passZeit / 1000} Sekunden`, PORTAL, 5500); },
    erloschen: () => hud.ansage('rueckkehr', 'Die Rückkehrportale sind erloschen', 'Ab jetzt kommt niemand mehr zurück', PORTAL),
  };
  const ENDE = { vorbei: ['Auftrag abgelaufen', ''], verloren: ['Auftrag verloren', ''], andere: ['Jemand war schneller', 'Einen Teil des Lohns bekommt ihr trotzdem'] };
  function onNet(m) {
    switch (m.t) {
      case 'geschehen': if (m.neu) { setze(m.neu); } if (m.weg) loesche(m.weg); return true;
      case 'tat': {
        const z = orte.get(m.id); if (m.aus) { taten.delete(m.by); if (z) z.o.bohrt = [...taten.values()].some(t => t.id === m.id); if (m.by === me.id && tat) { tat = null; haelt = 0; if (m.fertig) sound.open(); } return true; }
        taten.set(m.by, m); if (z) z.o.bohrt = m.art === 'tresor'; if (m.by === me.id) { if (haelt === m.id) tat = m; else o.send({ t: 'tat' }); } return true;
      }
      case 'auftrag': {
        if (m.a) { if (!auftrag) { hud.ansage(m.a.art, `Auftrag: ${AUFTRAG_NAME[m.a.art]}`, { kopfgeld: 'Schalte die Zielperson aus', lieferung: 'Hol das Paket und bring es ans Ziel', tresor: 'Such den Tresor und bohr ihn auf' }[m.a.art]); sound.melodie([523, 659], 110, 0.13); } auftrag = m.a; return true; }
        auftrag = null; if (m.ende === 'geschafft') { hud.ansage(m.art, 'Auftrag geschafft', `${m.lohn} Münzen für jeden im Team`, GOLD); sound.melodie([523, 659, 784], 120, 0.16); } else if (ENDE[m.ende]) hud.ansage(m.art, ...ENDE[m.ende], ROT); return true;
      }
      case 'muenzen': me.muenzen = m.n; hud.muenzen(m.n, m.plus); if (m.plus > 0) { sound.beep(1320, 0.07, 'triangle', 0.09, 1.25); toast(`+${m.plus} Wegmünzen${MUENZTEXT[m.was] ? `, ${MUENZTEXT[m.was]}` : ''}`, GOLD); } else if (m.plus < 0) sound.pickup(); return true;
      case 'paesse': paesse.clear(); for (const [id, by] of m.l) paesse.set(id, by); return true;
      case 'ansage': ANSAGE[m.was]?.(m); return true;
    }
    return false;
  }

  // ---------- je Bild ----------
  function klang(t) { // Alarm und Bohrer am Tresor, Aufprall der Kiste
    const jetzt = serverNow(); for (const { o: q } of orte.values()) {
      if (q.art === 'abwurf' && !q.gelandet && jetzt >= q.landet) { q.gelandet = true; const d = weit(q.p); if (d < 160 && jetzt - q.landet < 1500) sound.beep(62, 0.4, 'sine', 0.5, 0.55, new o.THREE.Vector3(...q.p)); }
      if (q.art !== 'tresor' || q.offen || !q.laut || weit(q.p) > 170) continue; const at = new o.THREE.Vector3(...q.p); if (ton % 2 === 0) sound.beep(880, 0.22, 'square', 0.12, 0.72, at); if (q.bohrt) sound.beep(170 + Math.random() * 40, 0.34, 'sawtooth', 0.1, 1.1, at);
    } ton++;
  }
  /** Ziele des Auftrags, Reisepässe und Lieferungen: [{ id, p, symbol, farbe, text }] */
  function wegweiser() {
    const l = [], jetzt = serverNow(); if (game.phase !== 'match') return l;
    if (auftrag?.art === 'kopfgeld' && auftrag.p) l.push({ id: 'kopf', p: auftrag.p, symbol: 'kopfgeld', farbe: ROT, text: 'ungefähr', h: 6 });
    for (const id of auftrag?.orte || []) { const q = orte.get(id)?.o; if (!q || q.offen || q.art === 'paket' && q.getragen === me.id || q.art === 'ziel' && auftrag.st !== 'tragen') continue; l.push({ id, p: q.p, symbol: KARTE[q.art][0], farbe: GOLD, h: q.art === 'ziel' ? 3 : 1.7 }); }
    for (const g of o.items.values()) { const it = g.userData.item; if (it.k === 'p' && freund(it.team)) l.push({ id: 'p' + it.id, p: [g.position.x, g.position.y, g.position.z], symbol: 'pass', farbe: PORTAL, h: 0.7, text: `noch ${Math.max(0, Math.ceil((it.bis - jetzt) / 1000))} s,` }); }
    if ([...paesse.values()].includes(me.id)) { let best = null; for (const { o: q } of orte.values()) if (q.art === 'station' && (!best || weit(q.p) < weit(best.p))) best = q; if (best) l.push({ id: 'st', p: best.p, symbol: 'rueckkehr', farbe: PORTAL, h: 3.2 }); }
    for (const { o: q } of orte.values()) if (q.art === 'abwurf' && !q.offen && weit(q.p) < 260 || q.art === 'beuteportal' && weit(q.p) < 260) l.push({ id: q.id, p: q.p, symbol: KARTE[q.art][0], farbe: KARTE[q.art][1], h: 3.4 });
    return l;
  }
  function auftragText() {
    const a = auftrag; if (!a) return null; const q = paket(); return { symbol: a.art, name: AUFTRAG_NAME[a.art], bis: a.bis, lohn: AUFTRAG.lohn[a.art],
      html: a.art === 'kopfgeld' ? `Schalte <b>${o.esc(o.name(a.ziel))}</b> aus.` : a.art === 'tresor' ? 'Bohr den Tresor auf.' : a.st === 'tragen' ? q?.getragen === me.id ? 'Bring das Paket ans Ziel.' : `${o.esc(o.name(q?.getragen))} trägt das Paket.` : 'Hol das Paket.' };
  }
  let zuletzt = [];
  return {
    get muenzen() { return me.muenzen || 0; }, orte, taten, get auftrag() { return auftrag; }, get offen() { return !!laden; }, hud, onNet, leeren, schliessen, muster,
    /** Stand aus dem welcome (Beitritt mitten in der Runde) */
    stand(l) { leeren(); setze(l || []); },
    /** Rundenbeginn und -ende: alles weg, der Server schickt danach die Orte der neuen Runde */
    phase(p) { leeren(); if (p === 'bus') { me.muenzen = 0; hud.muenzen(0); } },
    zurueck(id, m) { einmal.add(id); paesse.delete(id); if (id === me.id) { hud.muenzen(me.muenzen = 0); hud.ansage('rueckkehr', 'Du bist zurück', m.by ? `${o.name(m.by)} hat dich zurückgeholt` : '', PORTAL, 5000); sound.melodie([392, 523, 659, 784], 120, 0.16); } else if (o.isMate(o.remotes.get(id) || {})) hud.ansage('rueckkehr', `${o.name(id)} ist zurück`, '', PORTAL); },
    /** Maus gefangen, obwohl das Fenster offen ist (Klick ins Bild) */
    mausGefangen() { if (!laden) return; if (performance.now() - seit < 1200) o.maus(true); else schliessen(true); },
    taste(code) { if (!laden) return false; if (code === 'Escape' || code === 'KeyE' || code === 'Tab') schliessen(); return code !== 'KeyT'; },
    loslassen: lass, handelt: () => !!tat && tat.art !== 'brett',
    /** Ort in Reichweite als Ziel für E, wenn nichts Näheres da ist (d = Abstand des bisherigen Ziels) */
    fokus(schon, d) {
      if (!aktiv() || laden) return null; if (tat) return { type: 'welt', nur: 1, still: 1, text: '', tu() {} }; const jetzt = serverNow(); let best = null, bd = schon ? d : 99;
      for (const z of orte.values()) { const r = z.o.art === 'haendler' ? REICHWEITE.haendler : REICHWEITE[z.o.art]; if (!r) continue; const w = weit(z.o.p); if (w > r || w * 0.6 > bd) continue; const a = angebot(z, jetzt); if (!a || a.nur && schon) continue; bd = w * 0.6; best = { type: 'welt', d: w, x: z.o.p[0], z: z.o.p[2], ...a, tu: a.nur ? () => {} : () => tu(z) }; }
      return best;
    },
    /** Nicht durch Bretter, Tische und Kisten laufen */
    halten(pos) {
      for (const { o: q } of orte.values()) { const l = FEST[q.art]; if (!l || Math.abs(q.p[0] - pos.x) > 3.5 || Math.abs(q.p[2] - pos.z) > 3.5 || pos.y > q.p[1] + 1.1 || pos.y < q.p[1] - 1.5 || q.art === 'abwurf' && serverNow() < q.landet) continue;
        const c = Math.cos(q.y), s = Math.sin(q.y); for (const [x, z, r] of l) { const dx = pos.x - (q.p[0] + x * c + z * s), dz = pos.z - (q.p[2] - x * s + z * c), d = Math.hypot(dx, dz), R = r + 0.25; if (d < R && d > 0.01) { pos.x += dx / d * (R - d); pos.z += dz / d * (R - d); } } }
    },
    update(dt, t, zoom = 1) {
      const jetzt = serverNow(); modelle(zoom); for (const z of orte.values()) { const m = z.modell; if (!m) continue; if (z.o.art === 'station') z.o.bereit = [...paesse.values()].includes(me.id) || [...taten.values()].some(q => q.id === z.o.id); m.userData.schritt?.(t, dt, z.o, jetzt); }
      if ((takt += dt) > 0.34) { takt = 0; if (game.phase === 'match') klang(t); if (laden) fenster.stand(laden.o.waren, me.muenzen || 0, gefallene()); }
      if (laden && (!aktiv() || weit(laden.o.p) > REICHWEITE.haendler + 1)) schliessen(); if (haelt) frageNach(); if (tat && (!aktiv() || jetzt > tat.bis + 1500)) lass();
      hud.auftrag(me.inMatch && game.phase === 'match' ? auftragText() : null, jetzt); hud.tat(tat ? tat.art === 'brett' ? 'Auftrag annehmen' : TUT[tat.art] : '', tat ? (jetzt - tat.ab) / (tat.bis - tat.ab) : 0, tat ? tat.bis - jetzt : 0); hud.zeige(zuletzt = me.alive ? wegweiser() : []); hud.update();
    },
    /** Marken für Kompass */
    marken: () => zuletzt.map(m => ({ x: m.p[0], z: m.p[2], color: m.farbe })),
    /** Erklärung der Zeichen unter der großen Karte, nur was gerade auf der Karte ist */
    legende() { const da = new Set([...orte.values()].map(z => z.o.art)); return [['brett', 'kopfgeld', 'Auftrag'], ['haendler', 'haendler', 'Händler'], ['station', 'rueckkehr', 'Rückkehrportal'], ['abwurf', 'lootdrop', 'Loot Drop'], ['beuteportal', 'beuteportal', 'Beuteportal']].filter(([a]) => da.has(a)).map(([, s, t]) => `<span>${symbol(s)}${t}</span>`).join(''); },
    /** Zeichen auf Minikarte und großer Karte: c, toM(x), Größe in Bildpunkten, gross = Karte M, dreh = Minikarte dreht sich mit */
    male(c, toX, toY, gr, dreh = 0, gross = false) {
      const jetzt = serverNow(), im = (x, z) => gross || Math.hypot(x - me.pos.x, z - me.pos.z) < 260;
      if (auftrag?.art === 'kopfgeld' && auftrag.p) { const x = toX(auftrag.p[0]), y = toY(auftrag.p[2]), r = Math.abs(toX(auftrag.r) - toX(0)); c.beginPath(); c.arc(x, y, Math.max(r, gr * 0.5), 0, 7); c.fillStyle = '#ff8f7d3a'; c.fill(); c.strokeStyle = ROT; c.lineWidth = gr * 0.1; c.stroke(); }
      for (const { o: q } of orte.values()) {
        const k = KARTE[q.art]; if (!k || q.offen || !im(q.p[0], q.p[2]) || q.art === 'brett' && !gross && weit(q.p) > 200) continue; const sym = typeof k[0] === 'function' ? k[0](q) : k[0], g = gr * k[2]; c.save(); c.translate(toX(q.p[0]), toY(q.p[2])); c.rotate(dreh);
        if (q.art === 'beuteportal' && jetzt < q.ab || q.art === 'abwurf' && jetzt < q.landet) c.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 160); c.beginPath(); c.arc(0, 0, g * 0.72, 0, 7); c.fillStyle = '#07141acc'; c.fill(); maleSymbol(c, sym, 0, 0, g, '#eef4ef', q.art === 'brett' ? PORTAL : k[1], 2); c.restore();
      }
    },
  };
}
