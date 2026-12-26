// „Play of the Game“: spielt die beste Szene des Bombenmodus nach dem Spielende ab (Aufnahme und Auswahl: src/net/highlight.js).
// Alle Beteiligten, auch man selbst, treten als Doppelgänger auf (eigene Fernspieler mit Kennung + VERSATZ). Die echten Figuren sind so lange
// versteckt, der eigene Zustand wird gemerkt und danach unverändert zurückgegeben. Erst zeigt die Kamera den Spieler von vorn, dann sieht man
// die Szene aus seinen Augen, die letzte Tat in Zeitlupe. Die Killcam (killcam.js) spielt ihre Szene ebenfalls hier ab: `h.killcam`, ohne Titel
// und während die Runde weiterläuft. main.js ruft start(), filtern(), schritt(), kamera() und taste() auf.
import * as THREE from 'three';
import { kbd } from './tasten.js';
import { VORSPANN_MS, LUPE_TEMPO, spielDauer, aufnahmeZeit, grund } from '../net/highlight.js';

export const VERSATZ = 1e6; const VORLAUF = 80; // ms: gleicht die Glättung der Fernspieler aus, damit Blick und Schüsse zusammenpassen
// Ausgeblendet wird mit opacity: Kompass und Geräusch-Anzeige messen beim Zeichnen ihre Größe und brauchen sie weiter.
const CSS = `
body.wiederholung #hud>:not(#hud-ro){opacity:0!important}body.wiederholung #hud-ro{top:calc(7vh + var(--hud-edge,12px))}body.wiederholung #hud-ro>:not(#killfeed){position:absolute;opacity:0!important}
#potg{position:fixed;inset:0;z-index:4;display:none;pointer-events:none;font-family:var(--tech);color:var(--weiss);--rand:clamp(20px,4.4vw,84px)}#potg.an{display:block}
#potg::before,#potg::after{content:"";position:absolute;left:0;right:0;height:7vh;background:#050708;transition:height .5s ease}#potg::before{top:0}#potg::after{bottom:0}
#potg .titel{position:absolute;left:0;top:0;bottom:0;width:64%;display:flex;flex-direction:column;justify-content:center;padding-left:var(--rand);background:linear-gradient(90deg,#050708e6,#05070899 55%,#05070800);transition:opacity .3s}
#potg .titel h2{margin:0;font-size:clamp(44px,10.4vmin,136px);line-height:.86;font-weight:700;text-transform:uppercase;letter-spacing:-.015em}
#potg .titel b{margin-top:.55em;font-size:clamp(24px,4.6vmin,60px);line-height:1;font-weight:600;color:var(--f)}#potg .titel span{margin-top:.35em;font-size:clamp(17px,2.7vmin,34px);font-weight:500}
#potg .leiste{position:absolute;left:var(--rand);bottom:calc(7vh + 22px);font-size:clamp(15px,2.1vmin,26px);line-height:1.15;font-weight:500;text-shadow:0 1px 6px #000b;opacity:0;transition:opacity .3s}#potg .leiste b{display:block;font-size:clamp(22px,3.7vmin,46px);font-weight:600;color:var(--f)}#potg .mitkarte>b{display:none}#potg.killcam .leiste.mitkarte{bottom:auto;top:calc(7vh + 22px)}#potg .wer:not(:empty){margin-bottom:.4em}
#potg .weiter{position:absolute;right:var(--rand);bottom:0;height:7vh;display:flex;align-items:center;gap:.6em;z-index:1;font-size:clamp(14px,1.9vmin,22px);color:var(--leise)}
#potg .tat{position:absolute;left:50%;top:19%;transform:translateX(-50%);text-align:center;white-space:nowrap;font-size:clamp(16px,2.2vmin,28px);font-weight:500;text-shadow:0 1px 6px #000c;opacity:0}#potg .tat b{display:block;font-size:clamp(26px,4.6vmin,56px);line-height:1;font-weight:700;color:var(--bern)}
#potg .tat.an{animation:potgtat 1.7s ease-out}@keyframes potgtat{0%{opacity:0}8%{opacity:1}75%{opacity:1}100%{opacity:0}}
#potg .punkt{position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;background:#fff;box-shadow:0 0 3px #000;opacity:0}
#potg .hand{position:absolute;left:50%;top:calc(50% + 62px);transform:translateX(-50%);width:clamp(190px,24vmin,340px);text-align:center;font-size:clamp(15px,2vmin,24px);font-weight:600;text-shadow:0 1px 6px #000c;display:none}#potg .hand i{display:block;height:4px;margin-top:6px;background:#e6f1ec40}#potg .hand i i{margin:0;width:0;background:var(--bern)}
#potg .schwarz{position:absolute;inset:0;background:#050708;opacity:0;transition:opacity .16s}
#potg .du{position:absolute;left:0;top:0;display:none;font-size:clamp(15px,2vmin,24px);line-height:1;font-weight:600;color:var(--bern);text-shadow:0 1px 5px #000d}#potg .du::after{content:"";display:block;width:0;margin:4px auto 0;border:5px solid transparent;border-top-color:var(--bern);border-bottom:0}
#potg .marke{position:absolute;left:var(--rand);top:0;height:7vh;display:none;align-items:center;z-index:1;font-size:clamp(18px,3vmin,36px);font-weight:700;text-transform:uppercase}#potg.killcam .marke{display:flex}#potg.killcam .titel{display:none}
body.wiederholung.killcam #hud>#hud-ro{opacity:0!important}body.wiederholung.killcam #hud>#einstieg{opacity:1!important;bottom:calc(7vh + 18px)}
#potg.szene .titel{opacity:0}#potg.szene :is(.leiste,.punkt){opacity:1}#potg.dunkel .schwarz{opacity:1}`;
const TAT = ['', 'Abschuss', 'Doppelabschuss', 'Dreifachabschuss', 'Vierfachabschuss', 'Fünffachabschuss'];
const winkel = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** o: { karte(spieler), bombenklang, me, remotes, game, modus(), col, sound, esc, serverNow, send, addRemote, removeRemote, applyRemoteState, empfangen(m), tueren(liste), aufraeumen(), knall(p), loslassen(), verdeckt() } */
export function createWiederholung(o) {
  const { me, remotes, sound, bombenklang: klang } = o, st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'potg'; document.body.appendChild(el);
  el.innerHTML = '<div class="titel"><h2>Play of<br>the Game</h2><b></b><span></span></div><div class="leiste"><b></b><div class="wer"></div><span></span></div><div class="punkt"></div><div class="hand"><span></span><i><i></i></i></div><div class="tat"><b></b><span></span></div><div class="du">Du</div><div class="schwarz"></div><div class="marke">Killcam</div><div class="weiter"></div>';
  const q = (s) => el.querySelector(s), von = new THREE.Vector3(), zu = new THREE.Vector3(), seite = new THREE.Vector3();
  let h = null, vorher = null, t0 = 0, nr = -1, ab = 0, jetzt = 0, zeiger = 0, spuren = null, wartend = [], kills = 0, gestimmt = false, fertigSeit = 0, sicht = null, hand = null, tempo = 1;
  const held = () => remotes.get(h.id + VERSATZ), name = (id) => h.spieler.find(p => p.id === id)?.name || '?', id = (n) => n ? n + VERSATZ : 0;
  const uhr = (rel) => rel ? o.serverNow() + rel - jetzt : 0; // Zeit aus der Aufnahme → Serverzeit
  const zustand = (z) => ({ p: [z[1], z[2], z[3]], y: z[4], pi: z[5], po: z[6], w: z[7], rl: z[8] & 1, lu: z[8] & 2 ? 1 : 0, wx: z[9] });

  /** Spielerkarte statt des bloßen Namens; ältere Gastgeber schicken keine */
  function wer(p) { const an = !!(o.karte && p.ausweis); q('.leiste').classList.toggle('mitkarte', an); q('.wer').innerHTML = an ? o.karte(p) : ''; }
  function hinweis(n = 0, alle = 1) { q('.weiter').innerHTML = gestimmt && alle > 1 ? `Überspringen: ${n} von ${alle}` : `${kbd('Space')} überspringen${alle > 1 && n ? ` (${n} von ${alle})` : ''}`; }
  function geist(p) { const r = o.addRemote({ ...p, id: p.id + VERSATZ, inMatch: true, alive: true }); r.geist = true; return r; }
  function meldung(titel, text) { const e = q('.tat'); e.firstChild.textContent = titel; e.lastChild.textContent = text; e.classList.remove('an'); void e.offsetWidth; e.classList.add('an'); }

  /** Alle Figuren an ihren Platz zu Beginn eines Abschnitts. */
  function aufstellen(a) {
    klang.stopp(); aufraeumen(); o.tueren(a.stand.tueren); h.beginn?.(); hand = null; zeiger = 0; jetzt = 0; const da = new Set(a.stand.p.map(p => p[0][0]));
    for (const p of h.spieler) { const r = remotes.get(p.id + VERSATZ); if (r && !da.has(p.id)) r.inMatch = false; }
    spuren = new Map(a.stand.p.map(([z]) => [z[0], { l: [[0, z]], i: 0 }])); for (const [t, e] of a.log) if (Array.isArray(e)) spuren.get(e[0])?.l.push([t, e]);
    for (const [z, lebt, hp, sh] of a.stand.p) {
      const r = remotes.get(z[0] + VERSATZ); if (!r) continue;
      Object.assign(r, { inMatch: true, alive: !!lebt, wasAlive: !!lebt, hp, shield: sh, collapse: null, killerPos: null, hasPos: false, dreh: undefined, blick: null, rl: false }); r.leben.neu(r.parts); o.applyRemoteState(r, zustand(z)); r.rl = !!(z[8] & 1);
    }
    bombe(a.stand.bombe); for (const m of a.stand.rauch) empfangen(m);
  }
  const aufraeumen = () => h?.killcam ? o.spurenWeg() : o.aufraeumen(); // Killcam: Rauch, Platten und Quellen der laufenden Runde bleiben stehen
  function bombe(b) { const m = o.modus().aktiv; if (m && b) { m.bombe = { ...b, by: id(b.by), bis: uhr(b.bis) }; if (b.st === 'gelegt') m.bis = m.bombe.bis; } }
  function empfangen(m) {
    if (m.t === 'bombe') {
      bombe(m.b); if (m.was === 'entschaerft') klang.fertig(m.id === h.id ? null : new THREE.Vector3(...m.b.p)); if (m.was === 'explodiert') { klang.stopp(); o.knall(new THREE.Vector3(...m.b.p)); }
      if (m.id === h.id && m.was === 'gelegt') meldung('Sprengsatz gelegt', `Platz ${m.b.platz}`); if (m.id === h.id && m.was === 'entschaerft') meldung('Entschärft', m.b.bis - jetzt < 5000 ? `noch ${Math.max(0.1, (m.b.bis - jetzt) / 1000).toFixed(1).replace('.', ',')} Sekunden` : ''); return;
    }
    if (m.t === 'aktion') {
      if (!m.art) klang.ende(m.id); else if (m.art === 'entschaerfen') { const p = o.modus().aktiv?.bombe?.p; klang.start(m.id, m.bis - m.start, jetzt - m.start, m.id === h.id || !p ? null : new THREE.Vector3(...p)); }
      if (m.id === h.id) hand = m.art ? m : null; return;
    }
    if (m.t === 'leave') { const r = remotes.get(m.id + VERSATZ); if (r) r.inMatch = false; return; }
    if (h.killcam) {
      if (m.t === 'fz' || m.t === 'sitz') { h.fahrzeug(m); return; }
      if (m.t === 'kill') { const v = remotes.get(id(m.victim)); if (v) { v.killerPos = remotes.get(id(m.killer))?.cur.clone() || null; v.bleedOut = m.bleed; v.alive = false; } return; } // steht schon in der Meldungsliste
    }
    const k = { ...m, wiederholung: true }; for (const f of ['killer', 'victim', 'by']) if (k[f]) k[f] = id(k[f]);
    if (k.t === 'shot' || k.t === 'hp') k.id = id(k.id); if (k.until) k.until = uhr(k.until); if (k.t === 'kill') delete k.wieder;
    o.empfangen(k);
    if (m.t === 'hp' && m.by === h.id && m.dmg > 0) (o.trefferton || (() => sound.hit()))(m);
    if (m.t === 'kill' && m.killer === h.id) { kills++; meldung(TAT[Math.min(5, kills)], name(m.victim)); }
  }
  /** Figuren zwischen zwei Zuständen führen. Wer stillsteht, meldet nichts: Dann beginnt die Bewegung erst kurz vor dem nächsten Zustand. */
  function fuehren(t) {
    for (const [pid, s] of spuren) {
      const r = remotes.get(pid + VERSATZ); if (!r || !r.alive) continue; const vorn = t + VORLAUF, alt = s.i;
      while (s.i + 1 < s.l.length && s.l[s.i + 1][0] <= vorn) s.i++;
      const a = s.l[s.i], b = s.l[s.i + 1]; if (s.i !== alt) o.applyRemoteState(r, zustand(a[1]));
      const ta = b ? Math.max(a[0], b[0] - 160) : 0, k = b ? Math.max(0, Math.min(1, (vorn - ta) / Math.max(1, b[0] - ta))) : 0, z = a[1], n = b ? b[1] : z;
      r.tgt.set(z[1] + (n[1] - z[1]) * k, z[2] + (n[2] - z[2]) * k, z[3] + (n[3] - z[3]) * k); r.yaw = winkel(z[4], n[4], k); r.pitch = z[5] + (n[5] - z[5]) * k;
    }
  }
  /** Freier Standort für das Titelbild: vor der Figur, notfalls seitlich oder näher. */
  function titelplatz(r) {
    let best = null; von.set(r.tgt.x, r.tgt.y + 1.35, r.tgt.z);
    for (const w of [0.45, -0.45, 0.9, -0.9, 0.05, 1.5, -1.5, 2.2, -2.2]) {
      const y = r.yaw + w; zu.set(-Math.sin(y), 0.04, -Math.cos(y)).normalize(); const t = o.col.raycast(von, zu, 3.4), frei = Math.min(3, (t ? t.distance : 3.4) - 0.35);
      if (!best || frei > best.d + 0.4) best = { w, d: frei }; if (frei >= 2.9) break;
    }
    best.d = Math.max(0.9, best.d); return best;
  }

  /** Killcam: „Du“ über der eigenen Figur, damit man sich im Bild findet. */
  function duZeigen(camera) {
    const r = remotes.get(h.opfer + VERSATZ), e = q('.du'); if (!r || nr < 0) { e.style.display = 'none'; return; }
    camera.updateMatrixWorld(); zu.set(r.cur.x, r.cur.y + (r.alive && !['down', 'downCrawl', 'prone'].includes(r.pose) ? 2.05 : 0.9), r.cur.z).project(camera); const da = zu.z < 1 && Math.abs(zu.x) < 1 && Math.abs(zu.y) < 0.86;
    e.style.display = da ? 'block' : 'none'; if (da) e.style.transform = `translate(${Math.round((zu.x + 1) * innerWidth / 2)}px,${Math.round((1 - zu.y) * innerHeight / 2)}px) translate(-50%,-100%)`;
  }

  const W = {
    get aktiv() { return !!h; }, get titel() { return !!h && nr < 0; }, get killcam() { return !!h?.killcam; },
    start(szene) {
      if (h || o.verdeckt() || !szene?.abschnitte?.length || !szene.killcam && !o.modus().aktiv) return; const m = o.modus().aktiv;
      if (!szene.killcam) o.loslassen(); h = szene; nr = -1; kills = 0; gestimmt = false; fertigSeit = 0; sicht = null; tempo = 1; t0 = performance.now();
      vorher = { m, bombe: m?.bombe, runde: m?.runde, bis: m?.bis, pos: me.pos.clone(), tueren: o.tuerenJetzt() };
      for (const k of ['alive', 'deathT', 'wantSpectate', 'spectate', 'collapse', 'hp']) vorher[k] = me[k];
      Object.assign(me, { alive: false, deathT: -1, wantSpectate: false, spectate: null, collapse: null }); me.vel.set(0, 0, 0);
      for (const r of remotes.values()) r.versteckt = true;
      if (h.killcam) {
        const g = h.spieler.find(p => p.id === h.id), l = q('.leiste'); wer(g); l.style.setProperty('--f', 'var(--bern)'); l.firstChild.textContent = g.name; l.lastChild.textContent = [h.mit, h.weit > 0 && `${h.weit} m`].filter(Boolean).join(', ');
        wartend = []; for (const p of h.spieler) geist(p).versteckt = false; q('.weiter').innerHTML = `${kbd('Space')} überspringen`; document.body.classList.add('wiederholung', 'killcam'); el.className = 'an killcam dunkel'; return;
      }
      m.runde = { ...m.runde, phase: 'kampf', angriff: h.angriff };
      const s = h.spieler.find(p => p.id === h.id); wer(s); for (const e of [q('.titel'), q('.leiste')]) { e.style.setProperty('--f', o.farbe(s.team)); e.querySelector('b').textContent = s.name; e.querySelector('span').textContent = grund(h); }
      wartend = h.spieler.filter(p => p !== s); geist(s); aufstellen(h.abschnitte[0]); // die übrigen Figuren entstehen einzeln während des Titels
      hinweis(0, h.menschen || 1); document.body.classList.add('wiederholung'); el.className = 'an'; sound.beep(392, 0.5, 'triangle', 0.14, 1.5); setTimeout(() => h && sound.beep(588, 0.7, 'triangle', 0.14, 1), 260);
    },
    ende() {
      if (!h) return; klang.stopp(); klang.tempo = 1; for (const p of h.spieler) o.removeRemote(p.id + VERSATZ); for (const r of remotes.values()) r.versteckt = false;
      aufraeumen(); const alt = h; h = null; el.className = ''; document.body.classList.remove('wiederholung', 'killcam'); q('.du').style.display = 'none'; o.tueren(vorher.tueren); q('.hand').style.display = 'none'; q('.tat').classList.remove('an');
      const v = vorher; if (v.m && !alt.killcam) Object.assign(v.m, { bombe: v.bombe, runde: v.runde, bis: v.bis }); me.pos.copy(v.pos); for (const k of ['alive', 'deathT', 'wantSpectate', 'spectate', 'collapse', 'hp']) me[k] = v[k]; vorher = null;
      if (alt.killcam) { me.deathT = Math.max(me.deathT, 3.3); alt.ende(); } // der eigene Sturz ist vorbei, weiter mit Zuschauen
    },
    /** Nachrichten während der Wiederholung. true = nicht weiterreichen. */
    filtern(m) {
      if (!h || m.wiederholung) return false;
      if (h.killcam) { if (['end', 'phase', 'map', 'welcome', 'highlight'].includes(m.t) || m.t === 'respawn' && m.id === me.id) { W.ende(); return false; } return o.zurueckhalten(m); }
      if (['end', 'phase', 'map', 'welcome'].includes(m.t)) { W.ende(); return false; }
      if (m.t === 'weiter') { hinweis(m.n, m.von); return true; }
      return ['bombe', 'aktion', 'runde', 'respawn', 'hp', 'kill', 'shot', 'tuer'].includes(m.t);
    },
    ueberspringen() { if (!h || gestimmt) return; if (h.killcam) { if (performance.now() - t0 > 400) W.ende(); return; } // kurz gesperrt: Wer im Sprung stirbt, drückt die Taste noch
      gestimmt = true; o.send({ t: 'weiter' }); },
    /** Vor jedem Bild. Gibt das Tempo zurück, mit dem die Welt laufen soll (Zeitlupe). */
    schritt() {
      if (!h) return 1; if (o.verdeckt()) { if (!h.killcam) W.ueberspringen(); W.ende(); return 1; } // über das Pausemenü in die Lobby gegangen
      let t = performance.now() - t0; const s = held(), vorspann = h.killcam ? 0 : VORSPANN_MS;
      if (wartend.length) { const p = wartend.shift(), r = geist(p); r.versteckt = true; if (!wartend.length) { aufstellen(h.abschnitte[0]); for (const x of h.spieler) remotes.get(x.id + VERSATZ).versteckt = false; } }
      if (t < vorspann || wartend.length) { el.classList.toggle('dunkel', t > VORSPANN_MS - 170); if (s) { s.pose = 'idle'; me.pos.copy(s.tgt); } return 1; }
      t -= vorspann; let i = 0; while (i < h.abschnitte.length && t >= spielDauer(h.abschnitte[i])) t -= spielDauer(h.abschnitte[i++]);
      if (i >= h.abschnitte.length && h.killcam) { W.ende(); return 1; }
      if (i >= h.abschnitte.length) { // vorbei: dunkel, bis der Server `end` schickt
        el.classList.add('dunkel'); fertigSeit ||= performance.now(); if (performance.now() - fertigSeit > 6000) W.ende(); return LUPE_TEMPO;
      }
      const a = h.abschnitte[i]; if (nr < 0) { me.spectate = s.id; el.classList.add('szene'); }
      if (i !== nr) { nr = i; ab = performance.now(); aufstellen(a); }
      el.classList.toggle('dunkel', performance.now() - ab < 110 || (h.killcam || i + 1 < h.abschnitte.length) && spielDauer(a) - t < 170);
      jetzt = aufnahmeZeit(a, t); tempo = aufnahmeZeit(a, t + 1) - jetzt < 0.9 && jetzt < a.dauer - 1 ? LUPE_TEMPO : 1; klang.tempo = tempo;
      for (; zeiger < a.log.length && a.log[zeiger][0] <= jetzt; zeiger++) if (!Array.isArray(a.log[zeiger][1])) empfangen(a.log[zeiger][1]);
      fuehren(jetzt); me.pos.copy(s.cur);
      const e = q('.hand'); e.style.display = hand ? 'block' : 'none'; if (hand) { e.firstChild.textContent = hand.art === 'legen' ? 'Legt den Sprengsatz' : 'Entschärft'; e.lastChild.firstChild.style.width = Math.min(100, 100 * (jetzt - hand.start) / (hand.bis - hand.start)) + '%'; }
      return tempo;
    },
    /** Titelbild: Die Kamera fährt langsam vor der Figur vorbei. */
    kamera(camera) {
      if (h?.killcam) { duZeigen(camera); return; } if (!h || nr >= 0) return; const s = held(); if (!s) return; sicht ??= titelplatz(s); const k = Math.min(1, (performance.now() - t0) / VORSPANN_MS), y = s.yaw + sicht.w * (1 - 0.35 * k), d = sicht.d * (1 - 0.1 * k);
      von.set(s.tgt.x - Math.sin(y) * d, s.tgt.y + 1.4, s.tgt.z - Math.cos(y) * d); seite.set(Math.cos(y), 0, -Math.sin(y)); // Figur ins rechte Bilddrittel
      camera.fov = 46; camera.updateProjectionMatrix(); zu.set(s.tgt.x, s.tgt.y + 1.22, s.tgt.z).addScaledVector(seite, d * 0.3 * Math.min(1.8, camera.aspect) / 1.8); camera.position.copy(von); camera.lookAt(zu);
    },
    /** true = Taste verbraucht. Esc bleibt für das Pausemenü. */
    taste(code) {
      if (h?.killcam) { if (code === 'Space') W.ueberspringen(); return ['Space', 'KeyA', 'KeyD', 'KeyM'].includes(code); } // Enter (Lobby), Chat und Ausrüstungswahl gehen weiter
      if (!h || code === 'Escape') return false; if (code === 'Space' || code === 'Enter') W.ueberspringen(); return true; },
  };
  return W;
}
