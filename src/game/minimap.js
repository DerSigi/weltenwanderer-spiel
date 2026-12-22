// Minikarte: Ausschnitt um den Spieler, dreht sich mit dem Blick (oben = Blickrichtung). Darunter die Giftgas-Anzeige.
// Weitere Zeichen auf der Karte: in o.extras eine Funktion (ctx, toM) ergänzen, die in Weltkoordinaten über toM(x), toM(z) zeichnet.
import { WORLD_SIZE } from '../world/terrain.js';

const CSS = `
#zoneinfo{position:fixed;top:calc(var(--hud-edge) + var(--hud-mm) + 5px);right:var(--hud-edge);width:var(--hud-mm);box-sizing:border-box;padding:5px 9px 7px;background:var(--hud-bg-strong);font-size:var(--hud-fs-3);line-height:1.3;display:none}
#zoneinfo div{display:flex;justify-content:space-between;gap:8px;white-space:nowrap}
#zoneinfo b{font-weight:700;font-size:1.18em;font-variant-numeric:tabular-nums}#zoneinfo small{display:block;white-space:nowrap;font-size:1em;color:var(--hud-text-dim);overflow:hidden;text-overflow:ellipsis}
#zoneinfo i{display:block;height:3px;margin:3px 0 4px;background:#ffffff26}#zoneinfo i u{display:block;height:100%;width:100%;background:var(--gas);transform-origin:left}
#zoneinfo.rueckt b,#zoneinfo.gas b,#zoneinfo.gas small,#zoneinfo.gas span{color:var(--gas)}
#hud.zone #poiName{top:calc(var(--hud-edge) + var(--hud-mm) + var(--hud-fs-3) * 2.8 + 33px)}
#hud.zone #killfeed{top:calc(var(--hud-edge) + var(--hud-mm) + var(--hud-fs-3) * 3.8 + 49px)}
#hud.zone #pulsar{top:calc(var(--hud-edge) + var(--hud-mm) + var(--hud-fs-3) * 2.8 + 147px)}`;
export const GAS_FARBE = '#b9e233';
const TAU = Math.PI * 2;

/** Kachel mit Gasschwaden, damit das Gas auf der Karte nicht nur eine Farbfläche ist. */
export function gasKachel() {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.fillStyle = 'rgba(112,146,16,.46)'; x.fillRect(0, 0, N, N);
  let z = 7; const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const px = r() * N, py = r() * N, g = 12 + r() * 22, hell = i % 3;
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
      const v = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, g); v.addColorStop(0, hell ? 'rgba(196,232,60,.26)' : 'rgba(30,42,4,.4)'); v.addColorStop(1, hell ? 'rgba(196,232,60,0)' : 'rgba(30,42,4,0)');
      x.fillStyle = v; x.fillRect(px + ox - g, py + oy - g, g * 2, g * 2);
    }
  }
  return c;
}
const uhr = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/**
 * @param o.canvas  #minimap   @param o.hud  #hud
 * @param o.bild    () => Canvas aus kartenbild.js
 * @param o.view    wie bei der Inselkarte (map.js), zusätzlich { luft, klein (Spielarten), plan: game.zone, jetzt }
 * @param o.pings   () => [{x,z,color,label?}]
 * @param o.extras  [(ctx, toM) => void]
 */
export function createMinimap(o) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const cv = o.canvas, c = cv.getContext('2d'), info = document.createElement('div'); info.id = 'zoneinfo';
  info.innerHTML = '<div><span></span><b></b></div><i><u></u></i><small></small>'; cv.after(info);
  const [titel, zeit, balken, text] = ['span', 'b', 'u', 'small'].map(q => info.querySelector(q)), kachel = gasKachel(); let muster = null, weite = 150, letzte = 0, groesse = 0, dpr = 1, gemessen = 0;
  const setze = (el, s) => { if (el.textContent !== s) el.textContent = s; };

  function draw() {
    const t = performance.now(), dt = Math.min(0.1, (t - letzte) / 1000); if (dt < 0.03) return; letzte = t; // höchstens 30 Bilder je Sekunde
    if (!groesse || t - gemessen > 500) { gemessen = t; groesse = cv.clientWidth || 200; dpr = Math.min(2, devicePixelRatio || 1); const px = Math.round(groesse * dpr); if (cv.width !== px) { cv.width = cv.height = px; muster = null; } }
    const v = o.view(), S = groesse, H = S / 2, me = v.me, ziel = v.luft ? 420 : v.klein ? 70 : 150; weite += (ziel - weite) * Math.min(1, dt * 2.5); if (Math.abs(ziel - weite) < 0.5) weite = ziel;
    const k = H / weite, cos = Math.cos(me.yaw), sin = Math.sin(me.yaw), toM = (w) => w * k;
    /** Weltpunkt → Kartenpunkt relativ zur Mitte */
    const ort = (x, z) => { const a = (x - me.x) * k, b = (z - me.z) * k; return [a * cos - b * sin, a * sin + b * cos]; };
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#16262f'; c.fillRect(0, 0, S, S); c.translate(H, H);
    // ---- mitgedrehte Ebene in Weltkoordinaten ----
    c.save(); c.rotate(me.yaw); c.translate(-me.x * k, -me.z * k); c.imageSmoothingQuality = 'medium';
    c.drawImage(o.bild(), -WORLD_SIZE / 2 * k, -WORLD_SIZE / 2 * k, WORLD_SIZE * k, WORLD_SIZE * k);
    if (v.bus) { c.strokeStyle = '#fffc'; c.lineWidth = 2; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(toM(v.bus.from[0]), toM(v.bus.from[1])); c.lineTo(toM(v.bus.to[0]), toM(v.bus.to[1])); c.stroke(); c.setLineDash([]); }
    if (v.zone) {
      const x = toM(v.zone.x), z = toM(v.zone.z), r = Math.max(0, v.zone.r * k), w = H * 1.5, mx = me.x * k, mz = me.z * k;
      muster ||= c.createPattern(kachel, 'repeat'); muster.setTransform?.(new DOMMatrix().translate(t * 0.004 % 128, t * 0.0026 % 128));
      c.fillStyle = muster; c.beginPath(); c.rect(mx - w, mz - w, w * 2, w * 2); if (r > 0) { c.moveTo(x + r, z); c.arc(x, z, r, 0, TAU, true); } c.fill('evenodd');
      if (r > 0) { c.beginPath(); c.arc(x, z, r, 0, TAU); c.strokeStyle = '#141a02c0'; c.lineWidth = 6; c.stroke(); c.strokeStyle = GAS_FARBE; c.lineWidth = 3; c.stroke(); }
    }
    if (v.next && v.next.r > 0) { c.beginPath(); c.arc(toM(v.next.x), toM(v.next.z), Math.max(2, v.next.r * k), 0, TAU); c.strokeStyle = '#000a'; c.lineWidth = 4.5; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
    // Weg zum sicheren Bereich, solange man nicht darin steht
    const imGas = v.zone && Math.hypot(me.x - v.zone.x, me.z - v.zone.z) > v.zone.r, zu = v.next && v.zone.r > 0 && Math.hypot(me.x - v.next.x, me.z - v.next.z) - v.next.r;
    if (zu > 0) {
      const d = zu + v.next.r, x = me.x + (v.next.x - me.x) * zu / d, z = me.z + (v.next.z - me.z) * zu / d;
      c.lineCap = 'round'; for (const [f, b] of [['#000a', 4.5], [imGas ? GAS_FARBE : '#fff', 2]]) { c.strokeStyle = f; c.lineWidth = b; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(me.x * k, me.z * k); c.lineTo(toM(x), toM(z)); c.stroke(); } c.setLineDash([]); c.lineCap = 'butt';
    }
    for (const f of o.extras || []) f(c, toM);
    c.restore();
    // ---- aufrechte Zeichen, am Rand festgehalten ----
    const rand = (x, z, r) => { const p = ort(x, z), f = Math.max(Math.abs(p[0]), Math.abs(p[1])) / (H - r); return f > 1 ? [p[0] / f, p[1] / f, true] : [p[0], p[1], false]; };
    c.strokeStyle = '#000c'; c.lineWidth = 1.5;
    if (v.bus) { const [x, y] = rand(v.bus.x, v.bus.z, 9); c.fillStyle = '#f3c064'; c.beginPath(); c.arc(x, y, 5.5, 0, TAU); c.fill(); c.stroke(); }
    for (const p of o.pings()) { const [x, y] = rand(p.x, p.z, 9); c.fillStyle = p.color; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x, y - 6.5); c.lineTo(x + 6.5, y); c.lineTo(x, y + 6.5); c.lineTo(x - 6.5, y); c.closePath(); c.fill(); c.stroke(); if (p.label) { c.font = `700 14px ${getComputedStyle(cv).fontFamily}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3.5; c.strokeStyle = '#000c'; c.strokeText(p.label, x, y + 1); c.fillStyle = '#fff'; c.fillText(p.label, x, y + 1); c.lineWidth = 1.5; } }
    c.strokeStyle = '#000c'; c.lineWidth = 2;
    for (const m of v.mates) {
      const [x, y, fern] = rand(m.x, m.z, 8); c.fillStyle = m.down && Math.sin(t * 0.008) > 0 ? '#ff4b3b' : m.css;
      c.save(); c.translate(x, y); c.rotate(fern ? Math.atan2(y, x) + Math.PI / 2 : me.yaw - (m.yaw || 0)); c.beginPath(); c.moveTo(0, -7.5); c.lineTo(5.5, 5.5); c.lineTo(0, 3); c.lineTo(-5.5, 5.5); c.closePath(); c.stroke(); c.fill(); c.restore();
    }
    // Eigener Pfeil mit Sichtkegel
    const kegel = c.createRadialGradient(0, 0, 0, 0, 0, H * 0.62); kegel.addColorStop(0, '#ffffff66'); kegel.addColorStop(1, '#ffffff00');
    c.fillStyle = kegel; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, H * 0.62, -Math.PI / 2 - 0.62, -Math.PI / 2 + 0.62); c.fill();
    c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 7.5); c.lineTo(0, 4); c.lineTo(-7, 7.5); c.closePath(); c.strokeStyle = '#000'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#fff'; c.fill();
    // Norden
    { const nx = sin * 1e4, ny = -cos * 1e4, f = Math.max(Math.abs(nx), Math.abs(ny)) / (H - 10); c.font = `700 14px ${getComputedStyle(cv).fontFamily}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = '#000c'; c.lineWidth = 3.5; c.strokeText('N', nx / f, ny / f + 1); c.fillStyle = '#f3c064'; c.fillText('N', nx / f, ny / f + 1); }
    anzeige(v, imGas, zu);
  }

  function anzeige(v, imGas, zu) {
    const p = v.plan, an = !!(p && v.zone); info.style.display = an ? 'block' : 'none'; o.hud.classList.toggle('zone', an); if (!an) return;
    const fest = p.waitEnd == null || p.waitEnd === Infinity; // letzter Abschnitt: im LAN kommt Infinity als null an
    const wartet = !fest && v.jetzt < p.waitEnd, rueckt = !fest && !wartet && v.jetzt < p.shrinkEnd, ende = wartet ? p.waitEnd : p.shrinkEnd;
    if (v.jetzt > (info.von || 0) + 3e8 || info.ende !== ende) { info.ende = ende; info.von = v.jetzt; } // Beginn des Abschnitts: für den Balken
    info.className = imGas ? 'gas' : rueckt ? 'rueckt' : '';
    setze(titel, wartet ? 'Gas rückt vor in' : rueckt ? 'Gas rückt vor' : 'Alles im Gas'); setze(zeit, wartet || rueckt ? uhr(ende - v.jetzt) : '');
    const anteil = wartet || rueckt ? Math.max(0, Math.min(1, (ende - v.jetzt) / Math.max(1, rueckt ? ende - p.waitEnd : ende - info.von))) : 1; balken.style.transform = `scaleX(${anteil.toFixed(3)})`;
    const rand = v.zone.r - Math.hypot(v.me.x - v.zone.x, v.me.z - v.zone.z);
    setze(text, v.zone.r <= 0 ? 'Kein sicherer Bereich' : imGas ? `Im Gas, Rand in ${Math.ceil(-rand)} m` : zu > 0 ? `Sicher in ${Math.ceil(zu)} m` : `Sicher, Gas in ${Math.floor(rand)} m`);
  }
  return { draw, sofort() { letzte = groesse = 0; draw(); } };
}
