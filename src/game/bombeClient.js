// Client des Bombenmodus „Sprengsatz“ (Server: src/net/bombe.js): Shop, Sprengsatz und Bombenplätze in der Welt, Legen und Entschärfen,
// Rundenmeldungen und eigenes Geld. Wird von modusClient.js benutzt; Punktestand und Tabelle zeichnet modusHud.js.
import { kbd } from './tasten.js';
import * as THREE from 'three';
import { toon, mesh } from '../world/materials.js';
import { ring } from './modusWelt.js';
import { createShop, sold } from '../ui/shop.js';

const BERN = '#e6a765', GRIFF = 1.9, ZUENDER = 40000;
const CSS = `
#sold{display:none;position:fixed;left:var(--hud-edge);bottom:calc(var(--hud-edge) + 50px + var(--hud-fs-1)*1.1);font-size:var(--hud-fs-3);color:var(--hud-text-dim);line-height:1.2}#sold b{display:block;font-size:var(--hud-fs-2);font-weight:600;color:var(--hud-text);font-variant-numeric:tabular-nums}#sold i{display:block;font-style:normal;font-weight:600;color:var(--bern);margin-bottom:.25em}#sold i:empty{display:none}
#hud.bombe #sold{display:block}#hud.bombe.tot #sold i{display:none}
#handlung{display:none;position:fixed;left:50%;top:calc(50% + 78px);transform:translateX(-50%);width:clamp(210px,28vmin,400px);text-align:center;font-size:var(--hud-fs-2);font-weight:600}#handlung i{display:block;height:5px;margin-top:6px;background:#ece7db40}#handlung i b{display:block;height:100%;width:0;background:var(--bern)}
#rundmeldung{position:fixed;left:50%;top:27%;transform:translateX(-50%);text-align:center;white-space:nowrap;font-size:var(--hud-fs-2);font-weight:500;opacity:0;padding:.5em 4em .6em;background:linear-gradient(90deg,#070a0c00,#070a0cb8 22% 78%,#070a0c00);transition:opacity .25s}#rundmeldung.an{opacity:1}
#rundmeldung b{display:block;font-size:clamp(34px,6.4vmin,84px);line-height:.95;font-weight:700;text-transform:uppercase;letter-spacing:-.01em;color:var(--f)}#hud:has(#rundmeldung.an) #toast{visibility:hidden}`;

/** Sprengsatz: Koffer mit zwei Druckflaschen, Bedienfeld und Warnlicht. */
function sprengsatz() {
  const g = new THREE.Group(), oliv = toon(0x4a4f3c, { roughness: 0.7 }), schwarz = toon(0x1b1d1e, { roughness: 0.55 }), stahl = toon(0x9aa0a2, { metalness: 0.85, roughness: 0.35 }), gelb = toon(0xc9962f, { roughness: 0.6 }), draht = toon(0x8c2a22, { roughness: 0.6 });
  const setze = (geo, mat, x, y, z) => { const m = mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  setze(new THREE.BoxGeometry(0.44, 0.13, 0.3), oliv, 0, 0.075, 0); for (const x of [-0.2, 0.2]) for (const z of [-0.13, 0.13]) setze(new THREE.BoxGeometry(0.05, 0.15, 0.05), schwarz, x, 0.075, z);
  for (const z of [-0.075, 0.03]) { const f = setze(new THREE.CapsuleGeometry(0.047, 0.22, 6, 18).rotateZ(Math.PI / 2), stahl, -0.03, 0.18, z); f.castShadow = true; setze(new THREE.TorusGeometry(0.049, 0.008, 8, 20).rotateY(Math.PI / 2), gelb, -0.09, 0.18, z); setze(new THREE.TorusGeometry(0.049, 0.008, 8, 20).rotateY(Math.PI / 2), schwarz, 0.04, 0.18, z); }
  setze(new THREE.BoxGeometry(0.17, 0.035, 0.09), schwarz, -0.06, 0.155, 0.11); for (let i = 0; i < 8; i++) setze(new THREE.BoxGeometry(0.016, 0.01, 0.014), stahl, -0.12 + (i % 4) * 0.024, 0.176, 0.1 + Math.floor(i / 4) * 0.022);
  for (const [a, b] of [[-0.05, 0.1], [0.02, 0.12]]) setze(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[a, 0.2, -0.02], [a + 0.09, 0.26, 0.03], [b + 0.05, 0.2, 0.08], [b, 0.15, 0.1]].map(p => new THREE.Vector3(...p))), 16, 0.006, 6), draht, 0, 0, 0);
  const an = new THREE.MeshBasicMaterial({ color: 0x300604 }), lampe = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), an); lampe.position.set(0.15, 0.19, 0.08); g.add(lampe); setze(new THREE.CylinderGeometry(0.026, 0.03, 0.05, 14), schwarz, 0.15, 0.16, 0.08);
  const zahl = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.05).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5a0d08 })); zahl.position.set(-0.005, 0.174, 0.11); g.add(zahl);
  g.userData.licht = (hell) => { an.color.setRGB(0.12 + 5 * hell, 0.02 + 0.35 * hell, 0.02 + 0.2 * hell); zahl.material.color.setRGB(0.5 + 1.4 * hell, 0.06, 0.03); };
  g.traverse(o => { if (o.isMesh && o.material !== an) o.castShadow = true; }); return g;
}
/** Buchstabe wie mit Schablone auf den Boden gesprüht. */
function bodenZeichen(text) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '700 236px "Barlow Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 138);
  x.globalCompositeOperation = 'destination-out'; x.fillRect(121, 0, 14, 256); // Steg der Schablone
  for (let i = 0; i < 900; i++) { x.globalAlpha = Math.random() * 0.5; x.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 4, 1 + Math.random() * 3); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc9c2b0, map: t, transparent: true, opacity: 0.82, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.receiveShadow = true; return m;
}

/** o: { scene, hud, esc, toast, sound, me, remotes, game, send, serverNow, farbe, name, anlegen(besitz, erstmals), maus(frei), knall(p), aufraeumen(), bombenklang } */
export function createBombeClient(o) {
  const { scene, hud, esc, toast, sound, me, remotes, game, send, serverNow, bombenklang: klang } = o;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const bau = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; hud.appendChild(e); return e; };
  const geldEl = bau('sold', '<i></i><b></b>Sold'), handEl = bau('handlung', '<span></span><i><b></b></i>'), meldEl = bau('rundmeldung', '<b></b><span></span>');
  const shop = createShop({ esc, kaufen: (k) => send({ t: 'kauf', k }), zu: () => oeffnen(false) });
  const welt = new THREE.Group(); welt.name = 'Sprengsatz'; scene.add(welt);
  let m = null, besitz = null, modell = null, plaetze = [], schranke = null, fertig = null, hand = null, fremd = null, piep = 0, meldBis = 0, trage = '', getragen = '', offenSeit = 0, will = false, fragT = 0;
  const angreift = (team = me.team) => m?.runde.angriff === team, kauf = () => !!m && m.runde.phase === 'kauf' && game.phase === 'match', traegt = () => !!m && m.bombe.st === 'getragen' && m.bombe.by === me.id;
  const platzHier = () => m.plaetze.find(z => Math.hypot(me.pos.x - z.p[0], me.pos.z - z.p[2]) <= z.p[3] && Math.abs(me.pos.y - z.p[1]) <= 2);
  const schluessel = (b) => JSON.stringify([b.haupt, b.neben, b.gadget]);
  const rolle = () => angreift() ? 'ihr greift an' : 'ihr verteidigt';

  function oeffnen(an) {
    if (an === shop.offen || an && (!kauf() || !me.alive)) return;
    if (an) { offenSeit = performance.now(); shopStand(); } shop.zeigen(an); o.maus(an);
  }
  function shopStand() { if (besitz && m) { shop.stand(besitz, !angreift(), `Runde ${m.runde.nr}, ${rolle()}`, o.name); shop.uhr(m.t0 - serverNow()); } }
  function melde(titel, text, farbe, ms = 4500) { meldEl.style.setProperty('--f', farbe); meldEl.firstChild.textContent = titel; meldEl.lastChild.textContent = text; meldEl.classList.add('an'); meldBis = performance.now() + ms; }
  function leeren() { welt.traverse(x => { if (x.isMesh) { x.geometry.dispose(); x.material.map?.dispose(); } }); welt.clear(); modell = schranke = null; plaetze = []; fertig = null; }
  function aufbauen() {
    leeren(); fertig = m;
    for (const z of m.plaetze) { const r = ring(z.p[3]), b = bodenZeichen(z.name); r.position.set(z.p[0], z.p[1], z.p[2]); b.position.set(z.p[0], z.p[1] + 0.03, z.p[2]); welt.add(r, b); plaetze.push(r); }
    modell = sprengsatz(); modell.visible = false; welt.add(modell);
  }
  /** Neue Runde: Kreis der Kaufphase, Shop öffnen. */
  function kaufphase() {
    hand = fremd = null; if (schranke) { welt.remove(schranke); schranke.traverse(x => x.geometry?.dispose()); schranke = null; }
    if (!kauf()) return; const k = m.kreise[angreift() ? 'angreifer' : 'verteidiger']; m.kreis = k;
  }
  const C = {
    get offen() { return shop.offen; }, get angriff() { return m?.runde.angriff; }, get geld() { return besitz?.team ? new Map(besitz.team) : new Map(); },
    start(modus) { m = modus; m.t0 = m.runde.t0; m.bis = m.runde.bis; besitz = null; hud.classList.add('bombe'); if (kauf()) m.wartetShop = true; kaufphase(); },
    ende() { if (!m) return; klang.stopp(); if (shop.offen) { shop.zeigen(false); } m = null; hand = fremd = null; leeren(); hud.classList.remove('bombe'); meldEl.classList.remove('an'); handEl.style.display = 'none'; },
    oeffnen,
    /** Die Maus wurde wieder gefangen: Klick ins Bild schließt den Shop. Eine Sperre vom Rundenstart wird gleich wieder gelöst. */
    mausGefangen() { if (!shop.offen) return; if (performance.now() - offenSeit < 1200) o.maus(true); else shop.zeigen(false); },
    handelt: () => !!hand, kaufphase: kauf,
    /** In der Kaufphase nicht aus dem Startbereich laufen. */
    halten(p) { if (!kauf() || !m.kreis) return; const [x, z, r] = m.kreis, d = Math.hypot(p.x - x, p.z - z); if (d > r) { p.x = x + (p.x - x) * r / d; p.z = z + (p.z - z) * r / d; } },
    taste(code) {
      if (!m || game.phase !== 'match') return false;
      if (shop.offen && (code === 'KeyB' || code === 'Escape')) { oeffnen(false); return true; }
      if (!me.alive) return false;
      if (code === 'KeyB') { if (kauf()) oeffnen(true); else toast('Einkaufen geht nur vor der Runde'); return true; }
      if (code === 'KeyE' && C.angebot()) { will = true; fragT = 0; return true; } // gesendet wird in update()
      if (code === 'KeyG' && traegt()) { send({ t: 'ablegen' }); return true; }
      return false;
    },
    loslassen() { if (will || hand) send({ t: 'aktion', an: 0 }); will = false; },
    /** Was E hier täte: Legen, Entschärfen oder nichts. */
    angebot() {
      if (!m || m.runde.phase !== 'kampf' || !me.alive || !me.grounded) return null; const b = m.bombe;
      if (traegt() && platzHier()) return 'legen';
      if (b.st === 'gelegt' && !angreift() && Math.hypot(me.pos.x - b.p[0], me.pos.z - b.p[2]) < GRIFF && Math.abs(me.pos.y - b.p[1]) < 2) return 'entschaerfen';
      return null;
    },
    prompt(pr) {
      if (!m) return; if (hand) { pr.style.display = 'none'; return; } const a = C.angebot();
      if (a) { pr.innerHTML = `${kbd('KeyE')} halten: ${a === 'legen' ? 'Sprengsatz legen' : 'Entschärfen'}`; pr.style.display = 'block'; }
      else if (kauf() && me.alive && !shop.offen) { pr.innerHTML = kbd('KeyB') + ' einkaufen'; pr.style.display = 'block'; }
    },
    ziele() {
      const l = [], b = m.bombe, eigen = angreift(), nah = (p) => Math.hypot(me.pos.x - p[0], me.pos.z - p[2]) < 4; if (m.runde.phase === 'nach' || !me.alive && b.st !== 'gelegt') return l;
      if (b.st === 'gelegt') { if (!me.alive || !nah(b.p)) l.push({ p: b.p, f: eigen ? o.farbe(me.team) : o.farbe(3 - me.team), zeichen: b.platz, text: eigen ? 'Beschützen' : 'Entschärfen' }); return l; }
      for (const z of m.plaetze) if (!nah(z.p)) l.push({ p: z.p, f: BERN, zeichen: z.name, text: eigen ? (traegt() ? 'Legen' : 'Angreifen') : 'Verteidigen' });
      if (eigen && b.st === 'liegt') l.push({ p: [b.p[0], b.p[1] - 1.2, b.p[2]], f: '#ffffff', zeichen: '', text: 'Sprengsatz aufheben' });
      const t = eigen && b.st === 'getragen' && b.by !== me.id && remotes.get(b.by); if (t && t.alive) l.push({ p: [t.cur.x, t.cur.y, t.cur.z], f: o.farbe(me.team), zeichen: '', text: 'Sprengsatz' });
      return l;
    },
    onNet(t) {
      if (!m) return false;
      switch (t.t) {
        case 'runde': {
          const r = t.r, eigen = r.letzte?.team === me.team; if (r.phase !== 'kampf') klang.stopp(); m.runde = r; m.t0 = r.t0; m.bis = r.bis; m.stand.p = r.punkte;
          if (r.phase === 'kauf') { o.aufraeumen(); m.wartetShop = true; kaufphase(); if (r.nr === 7) toast('Seitenwechsel: ' + rolle(), BERN); else if (r.nr === 13) toast('Entscheidungsrunde', BERN); }
          else if (r.phase === 'kampf') { oeffnen(false); kaufphase(); melde(angreift() ? 'Angriff' : 'Verteidigung', angreift() ? (traegt() ? `Du trägst den Sprengsatz. Leg ihn an Platz ${m.plaetze.map(z => z.name).join(' oder ')}` : 'Bringt den Sprengsatz zu einem der Plätze') : 'Lasst niemanden den Sprengsatz zünden', '#ece7db', 3200); sound.beep(620, 0.3, 'triangle', 0.18, 1.4); }
          else {
            hand = null; const g = r.letzte.grund, text = g === 'entschaerft' ? 'Sprengsatz entschärft' : g === 'explodiert' ? 'Der Sprengsatz ist explodiert' : g === 'zeit' ? 'Die Zeit ist abgelaufen' : eigen ? 'Alle Gegner ausgeschaltet' : 'Euer Team ist ausgeschaltet';
            melde(eigen ? 'Runde gewonnen' : 'Runde verloren', `${text}, ${sold(r.sold[me.team])} Sold`, eigen ? o.farbe(me.team) : o.farbe(3 - me.team), 5000); if (eigen) sound.melodie([523, 784], 150, 0.18); else sound.beep(300, 0.5, 'triangle', 0.16, 0.7);
          } return true;
        }
        case 'bombe': {
          const eigen = angreift(), b = m.bombe = t.b; if (t.was === 'gelegt') { m.bis = b.bis; piep = 0; melde('Sprengsatz gelegt', `Platz ${b.platz}, noch 40 Sekunden`, eigen ? o.farbe(me.team) : o.farbe(3 - me.team), 3000); sound.beep(880, 0.5, 'sawtooth', 0.14, 0.6); }
          if (t.was === 'verloren' && eigen) toast(t.id === me.id ? 'Sprengsatz abgelegt' : 'Der Sprengsatz liegt am Boden', '#ffffff');
          if (t.was === 'genommen' && eigen) { toast(t.id === me.id ? 'Du trägst den Sprengsatz' : `${o.name(t.id)} trägt den Sprengsatz`, BERN); if (t.id === me.id) sound.pickup(); }
          if (t.was === 'entschaerft') klang.fertig(t.id === me.id ? null : new THREE.Vector3(...b.p)); if (t.was === 'explodiert') { klang.stopp(); o.knall(new THREE.Vector3(...b.p)); } return true;
        }
        case 'aktion': {
          const h = t.art ? { art: t.art, start: t.start, bis: t.bis } : null; if (!h) klang.ende(t.id); else if (h.art === 'entschaerfen') klang.start(t.id, h.bis - h.start, serverNow() - h.start, t.id === me.id || !m.bombe.p ? null : new THREE.Vector3(...m.bombe.p));
          if (t.id === me.id) { hand = h; if (h) { me.vel.set(0, 0, 0); me.sliding = false; } } else if (h) fremd = { ...h, id: t.id }; else if (fremd?.id === t.id) fremd = null; return true;
        }
        case 'besitz': {
          const vorher = besitz; besitz = t; if (kauf() && me.alive && getragen && schluessel(t.besitz) !== getragen) { getragen = schluessel(t.besitz); o.anlegen(t.besitz); if (vorher && t.geld < vorher.geld) sound.pickup(); }
          else if (kauf() && vorher && t.geld < vorher.geld) sound.pickup();
          geldEl.children[1].textContent = sold(t.geld); if (shop.offen) shopStand(); return true;
        }
      }
      return false;
    },
    /** Einstieg zu Rundenbeginn: Gadget anlegen, merken, was man trägt. */
    eingestiegen(t) { getragen = schluessel({ haupt: t.waffen[0], neben: t.waffen[1], gadget: t.gadget }); },
    update(zeit) {
      if (!m) return; const now = serverNow(), b = m.bombe; if (fertig !== m) aufbauen();
      if (m.wartetShop && kauf() && me.alive && besitz && !o.verdeckt()) { m.wartetShop = false; oeffnen(true); }
      if (shop.offen) { if (!kauf() || !me.alive || o.verdeckt()) oeffnen(false); else shop.uhr(m.t0 - now); }
      if (kauf() && !schranke && m.kreis) { schranke = ring(m.kreis[2]); schranke.position.set(m.kreis[0], me.pos.y, m.kreis[1]); schranke.userData.u.f.value.set(BERN); welt.add(schranke); }
      if (schranke) { schranke.userData.u.t.value = zeit; schranke.position.y = me.pos.y; }
      plaetze.forEach((r, i) => { const u = r.userData.u, hier = b.st === 'gelegt' && b.platz === m.plaetze[i].name; u.t.value = zeit; u.f.value.set(hier ? (Math.sin(zeit * 6) > 0 ? '#e8604c' : '#7a2c22') : BERN); });
      // Sprengsatz: blinkt und piept immer schneller
      const daliegt = b.st === 'liegt' || b.st === 'gelegt' || b.st === 'entschaerft'; modell.visible = daliegt; if (daliegt) modell.position.set(b.p[0], b.p[1], b.p[2]);
      if (b.st === 'gelegt' && m.runde.phase === 'kampf') {
        const rest = Math.max(0, b.bis - now), takt = 0.09 + 0.95 * Math.pow(rest / ZUENDER, 0.8); if (now >= piep) { piep = now + takt * 1000; C.blitz = zeit; const d = sound.dist(modell.position); sound.beep(1180, 0.07, 'square', 0.22 / (1 + d / 14), 1, modell.position); }
        modell.userData.licht(Math.max(0, 1 - (zeit - (C.blitz || 0)) / 0.12));
      } else modell.userData.licht(b.st === 'liegt' ? 0.35 + 0.35 * Math.sin(zeit * 4) : 0);
      // Solange E gehalten wird, neu fragen: der Server kennt die eigene Position kurz später, oder ein Mitspieler war noch dran
      if (will && !hand && performance.now() > fragT) { if (C.angebot()) { fragT = performance.now() + 200; send({ t: 'aktion', an: 1 }); } else will = false; }
      klang.schritt(); const tut = hand || fremd; if (tut?.art === 'legen' && m.runde.phase === 'kampf' && now > (C.klick || 0)) { C.klick = now + 260 + Math.random() * 240; const p = hand ? null : remotes.get(fremd.id)?.cur, k = p ? 0.8 / (1 + sound.dist(p) / 7) : 0.6; if (k > 0.04) sound.click(1700 + Math.random() * 1400, 0.045, 0.32 * k, 'bandpass', 1.4, 0, p); }
      handEl.style.display = hand ? 'block' : 'none'; if (hand) { handEl.firstChild.textContent = hand.art === 'legen' ? 'Sprengsatz wird gelegt' : 'Wird entschärft'; handEl.querySelector('b').style.width = Math.min(100, (now - hand.start) / (hand.bis - hand.start) * 100) + '%'; if (!me.alive) hand = null; }
      const s = traegt() ? 'Du trägst den Sprengsatz' : besitz?.besitz.zange && !angreift() ? 'Entschärfzange dabei' : ''; if (s !== trage) geldEl.firstChild.textContent = trage = s;
      if (meldBis && performance.now() > meldBis) { meldBis = 0; meldEl.classList.remove('an'); }
    },
  };
  return C;
}
