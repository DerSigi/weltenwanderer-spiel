// Kompassband oben in der Mitte: Himmelsrichtungen, Gradzahlen und Markierungen
// (Team-Pings, Mitspieler, Mitte der nächsten Zone). Norden = -Z (oben auf der Karte).
import * as THREE from 'three';

const SPAN = 150;   // sichtbarer Winkel in Grad
const NAMES = { 0: 'N', 45: 'NO', 90: 'O', 135: 'SO', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
const CSS = `
#compass{position:fixed;left:50%;top:var(--hud-edge,12px);transform:translateX(-50%);width:min(40vw,520px);height:42px;pointer-events:none;
  background:linear-gradient(90deg,transparent,#0a171e70 22%,#0a171e70 78%,transparent)}
#compass canvas{width:100%;height:100%;display:block}
#hud #topbar{top:calc(var(--hud-edge,12px) + 46px)}`;
const FONT = '"Barlow Condensed","Avenir Next Condensed","Roboto Condensed",Bahnschrift,"Arial Narrow","Helvetica Neue",system-ui,sans-serif'; // wie --tech im Template

const wrap = (d) => ((d % 360) + 540) % 360 - 180; // -180..180

/** Erzeugt den Kompass im HUD. markers() liefert [{x, z, color, label?}] in Weltkoordinaten. */
export function createCompass({ hud, camera, getPos, markers = () => [] }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'compass'; el.setAttribute('aria-hidden', 'true');
  const cv = document.createElement('canvas'); el.appendChild(cv); hud.appendChild(el);
  const ctx = cv.getContext('2d'), dir = new THREE.Vector3();
  let last = '';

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

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const px = w / SPAN, cx = w / 2, fade = (x) => Math.max(0, Math.min(1, Math.min(x, w - x) / (w * 0.16)));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineCap = 'round';
    const start = Math.ceil((heading - SPAN / 2) / 5) * 5;
    for (let d = start; d <= heading + SPAN / 2; d += 5) {
      const deg = ((d % 360) + 360) % 360, x = cx + wrap(deg - heading) * px, a = fade(x);
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      const name = NAMES[deg];
      if (name) {
        ctx.fillStyle = deg === 0 ? '#f3c064' : '#fff'; ctx.font = `600 ${name.length > 1 ? 12 : 15}px ${FONT}`; ctx.fillText(name, x, 16);
      } else if (deg % 15 === 0) {
        ctx.fillStyle = '#c4cbcf'; ctx.font = `500 10px ${FONT}`; ctx.fillText(String(deg), x, 16);
      } else {
        ctx.strokeStyle = '#ffffff66'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, 12.5); ctx.lineTo(x, 19.5); ctx.stroke();
      }
    }
    // Markierungen
    for (const m of list) {
      const dx = m.x - pos.x, dz = m.z - pos.z; if (dx * dx + dz * dz < 4) continue;
      const b = THREE.MathUtils.radToDeg(Math.atan2(dx, -dz)), rel = wrap(b - heading);
      const x = cx + Math.max(-SPAN / 2, Math.min(SPAN / 2, rel)) * px, edge = Math.abs(rel) > SPAN / 2;
      ctx.globalAlpha = edge ? 0.6 : 1; ctx.fillStyle = m.color; ctx.strokeStyle = '#000a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, 29); ctx.lineTo(x + 4, 34); ctx.lineTo(x, 39); ctx.lineTo(x - 4, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (m.label && !edge) { ctx.font = `600 9px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(m.label, x + (rel > 0 ? 20 : -20), 35); }
    }
    // Mitte: Zeiger und aktuelle Gradzahl
    ctx.globalAlpha = 1; ctx.fillStyle = '#f3c064';
    ctx.beginPath(); ctx.moveTo(cx - 4, 0); ctx.lineTo(cx + 4, 0); ctx.lineTo(cx, 5); ctx.closePath(); ctx.fill();
    ctx.font = `600 11px ${FONT}`; ctx.fillStyle = '#f3c064'; ctx.fillText(String(Math.round(heading) % 360), cx, 30);
  }
  return { update, el };
}
