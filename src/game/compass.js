// Kompassband oben in der Mitte: Himmelsrichtungen, Gradzahlen und Markierungen
// (Team-Pings, Mitspieler, Mitte der nächsten Zone). Norden = -Z (oben auf der Karte).
import * as THREE from 'three';

const SPAN = 150;   // sichtbarer Winkel in Grad
const NAMES = { 0: 'N', 45: 'NO', 90: 'O', 135: 'SO', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
const FONT = '"Barlow Condensed","Avenir Next Condensed","Roboto Condensed",Bahnschrift,"Arial Narrow","Helvetica Neue",system-ui,sans-serif'; // wie --tech im Template

const wrap = (d) => ((d % 360) + 540) % 360 - 180; // -180..180

/** Erzeugt den Kompass im HUD. markers() liefert [{x, z, color, label?}] in Weltkoordinaten. */
export function createCompass({ hud, camera, getPos, markers = () => [] }) {
  const el = document.createElement('div'); el.id = 'compass'; el.setAttribute('aria-hidden', 'true');
  const cv = document.createElement('canvas'); el.appendChild(cv); (document.getElementById('hud-oben') || hud).prepend(el);
  const ctx = cv.getContext('2d'), dir = new THREE.Vector3();
  let last = '', welt = '#6fe0cf', gelesen = 0;
  /** Licht der gespielten Karte, alle zwei Sekunden neu gelesen */
  const weltFarbe = () => { const t = performance.now(); if (t - gelesen > 2000 || !gelesen) { gelesen = t; welt = getComputedStyle(document.documentElement).getPropertyValue('--welt').trim() || welt; } return welt; };

  function update(visible = true) {
    el.style.display = visible ? 'block' : 'none'; if (!visible) return;
    const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (!w) return;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); last = ''; }
    camera.getWorldDirection(dir);
    const heading = (THREE.MathUtils.radToDeg(Math.atan2(dir.x, -dir.z)) + 360) % 360;
    const pos = getPos(), list = markers();
    const key = heading.toFixed(1) + '|' + list.map(m => `${m.x | 0},${m.z | 0},${m.color}`).join(';') + '|' + (pos.x | 0) + ',' + (pos.z | 0);
    if (key === last) return; last = key;

    const u = h / 40; // Entwurf: 40 Einheiten hoch, wächst mit der Größe der Anzeigen
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const px = w / SPAN, cx = w / 2, fade = (x) => Math.max(0, Math.min(1, Math.min(x, w - x) / (w * 0.2)));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    /** Schrift mit dunklem Rand, damit sie ohne Kasten auch vor hellem Himmel zu lesen ist */
    const text = (t, x, y, groesse, farbe, staerke = 600) => { ctx.font = `${staerke} ${groesse * u}px ${FONT}`; ctx.strokeStyle = '#050f14b0'; ctx.lineWidth = 3 * u; ctx.strokeText(t, x, y); ctx.fillStyle = farbe; ctx.fillText(t, x, y); };
    const strich = (x, a, b, farbe, dick) => { for (const [f, d] of [['#050f1499', dick + 2], [farbe, dick]]) { ctx.strokeStyle = f; ctx.lineWidth = d; ctx.beginPath(); ctx.moveTo(x, a * u); ctx.lineTo(x, b * u); ctx.stroke(); } };
    const start = Math.ceil((heading - SPAN / 2) / 15) * 15;
    for (let d = start; d <= heading + SPAN / 2; d += 15) {
      const deg = ((d % 360) + 360) % 360, x = cx + wrap(deg - heading) * px, a = fade(x) * Math.min(1, 0.15 + Math.abs(x - cx) / (18 * u)); // hinter der Gradzahl in der Mitte zurücktreten
      if (a <= 0.02) continue;
      ctx.globalAlpha = a; const name = NAMES[deg];
      if (name) text(name, x, 12 * u, name.length > 1 ? 14 : 18, '#fff', name.length > 1 ? 600 : 700); else strich(x, 9, 15, '#ffffffc0', 1.4 * u);
    }
    // Markierungen
    for (const m of list) {
      const dx = m.x - pos.x, dz = m.z - pos.z; if (dx * dx + dz * dz < 4) continue;
      const b = THREE.MathUtils.radToDeg(Math.atan2(dx, -dz)), rel = wrap(b - heading), rand = SPAN / 2 - 6 * u / px;
      const x = cx + Math.max(-rand, Math.min(rand, rel)) * px, edge = Math.abs(rel) > rand, y = 29 * u, g = 5 * u;
      ctx.globalAlpha = edge ? 0.65 : 1; ctx.fillStyle = m.color; ctx.strokeStyle = '#050f14c0'; ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.moveTo(x, y - g); ctx.lineTo(x + g, y); ctx.lineTo(x, y + g); ctx.lineTo(x - g, y); ctx.closePath(); ctx.stroke(); ctx.fill();
      if (m.label && !edge) text(m.label, x + (rel > 0 ? 1 : -1) * 22 * u, y + u, 13, '#fff');
    }
    // Mitte: eigene Blickrichtung
    ctx.globalAlpha = 1; text(String(Math.round(heading) % 360), cx, 12 * u, 17, '#fff', 700); strich(cx, 21, 24, weltFarbe(), 2 * u);
  }
  return { update, el };
}
