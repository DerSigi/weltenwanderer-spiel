// Große Inselkarte (Taste M / Klick auf die Minikarte).
// Orte kommen aus world.POIS, Zone/Luftschiff/Team aus dem Spielzustand von main.js.
import { heightAt, roadDist, WORLD_SIZE, WATER_LEVEL } from '../world/terrain.js';

const CSS = `
#minimap{pointer-events:auto;cursor:pointer}
#bigmap{display:none;position:fixed;inset:0;z-index:6;background:#06121bf2;pointer-events:auto;
  flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#fff;text-shadow:0 1px 3px #000c}
#bigmap.open{display:flex}
#bigmap canvas{border-radius:10px;border:3px solid #f4ecd8;box-shadow:0 6px 30px #000a}
#bigmap header{font:700 18px system-ui;letter-spacing:.04em}
#bigmap footer{font:13px system-ui;opacity:.92;display:flex;gap:16px;flex-wrap:wrap;justify-content:center;max-width:90vw}
#bigmap kbd{color:#fff;background:#fff2;border:1px solid #fff5;border-radius:4px;padding:0 5px;font:inherit}
#bigmap .lg i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;vertical-align:-1px}
`;

/**
 * @param o.minimap    Canvas der Minikarte (Klick öffnet die Karte)
 * @param o.pois       () => world.POIS ([{name,x,z,kind}])
 * @param o.view       () => { me:{x,z,yaw}, mates:[{name,css,x,z}], zone, next, bus, phase }
 * @param o.onToggle   (open) => void – main.js gibt Maus/Pointer-Lock frei bzw. stellt ihn wieder her
 */
export function createTeamMap(o) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);

  // ---------- Overlay ----------
  const wrap = document.createElement('div'); wrap.id = 'bigmap';
  wrap.innerHTML = `<header>Inselkarte</header><canvas></canvas><footer>
    <span class="lg"><i style="background:#e8483b"></i>Du</span><span class="lg"><i style="background:#4aa8ff"></i>Team</span>
    <span class="lg"><i style="background:#b07cff"></i>Zone</span><span class="lg"><i style="border:2px solid #fff;width:7px;height:7px"></i>Nächste Zone</span>
    <span class="lg"><i style="background:#f2c14e"></i>Luftschiff</span>
    <span><kbd>M</kbd>/<kbd>Esc</kbd> schließen</span></footer>`;
  document.body.appendChild(wrap);
  const cv = wrap.querySelector('canvas'), cx = cv.getContext('2d');

  let open = false, terrain = null, size = 0;

  // Hochaufgelöstes Geländebild, erst beim ersten Öffnen berechnet
  function terrainImage() {
    if (terrain) return terrain;
    const N = 400; terrain = document.createElement('canvas'); terrain.width = terrain.height = N;
    const c = terrain.getContext('2d'), img = c.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i / N - 0.5) * WORLD_SIZE, z = (j / N - 0.5) * WORLD_SIZE, h = heightAt(x, z);
      let cc = h < WATER_LEVEL ? [70 + h * 0.15, 150 + h * 0.3, 192] : h < 2 ? [227, 211, 160] : h < 60 ? [143 - h * 0.3, 191 - h * 0.4, 90] : h < 130 ? [120, 140, 90] : h < 160 ? [154, 151, 143] : [244, 246, 248];
      if (h > 0 && roadDist(x, z) < 3) cc = [180, 149, 100];
      // einfache Schummerung von Nordwesten
      if (h > 0) { const s = Math.max(-1, Math.min(1, (heightAt(x - 4, z - 4) - h) * 0.12)); cc = cc.map(v => v * (1 + s * 0.35)); }
      img.data.set([...cc.map(v => Math.max(0, Math.min(255, v))), 255], (j * N + i) * 4);
    }
    c.putImageData(img, 0, 0); return terrain;
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const s = Math.floor(Math.max(240, Math.min(innerHeight - 110, innerWidth * 0.92)));
    if (s === size) return; size = s;
    cv.style.width = cv.style.height = s + 'px'; cv.width = cv.height = Math.round(s * dpr);
  }
  const toMap = (v) => (v / WORLD_SIZE + 0.5) * cv.width;
  const fromMap = (px) => (px / cv.width - 0.5) * WORLD_SIZE;

  function draw() {
    if (!open) return;
    resize();
    const W = cv.width, k = W / WORLD_SIZE, u = W / 800, v = o.view();
    cx.drawImage(terrainImage(), 0, 0, W, W);
    // Raster 200 m mit Beschriftung A–H / 1–8
    cx.strokeStyle = '#ffffff22'; cx.lineWidth = 1; cx.font = `${11 * u}px system-ui`; cx.fillStyle = '#ffffffaa'; cx.textAlign = 'left'; cx.textBaseline = 'top';
    for (let i = 0; i < 8; i++) {
      const p = i * W / 8; cx.beginPath(); cx.moveTo(p, 0); cx.lineTo(p, W); cx.moveTo(0, p); cx.lineTo(W, p); cx.stroke();
      cx.fillText('ABCDEFGH'[i], p + 4 * u, 4 * u); if (i) cx.fillText(String(i + 1), 4 * u, p + 4 * u);
    }
    // Zone: außen abdunkeln, aktuelle Grenze lila, nächste weiß
    if (v.zone) {
      cx.save(); cx.fillStyle = '#5a2cb055'; cx.beginPath(); cx.rect(0, 0, W, W); cx.moveTo(toMap(v.zone.x) + v.zone.r * k, toMap(v.zone.z)); cx.arc(toMap(v.zone.x), toMap(v.zone.z), v.zone.r * k, 0, Math.PI * 2, true); cx.fill('evenodd'); cx.restore();
      cx.strokeStyle = '#b07cff'; cx.lineWidth = 3 * u; cx.beginPath(); cx.arc(toMap(v.zone.x), toMap(v.zone.z), v.zone.r * k, 0, 7); cx.stroke();
    }
    if (v.next) {
      cx.strokeStyle = '#fff'; cx.lineWidth = 2 * u; cx.setLineDash([8 * u, 5 * u]);
      cx.beginPath(); cx.arc(toMap(v.next.x), toMap(v.next.z), Math.max(v.next.r * k, 2 * u), 0, 7); cx.stroke(); cx.setLineDash([]);
    }
    // Flugroute des Luftschiffs mit Richtungspfeil
    if (v.bus) {
      const [ax, az] = v.bus.from.map(toMap), [bx, bz] = v.bus.to.map(toMap), ang = Math.atan2(bz - az, bx - ax);
      cx.strokeStyle = '#f2c14ecc'; cx.lineWidth = 2.5 * u; cx.setLineDash([10 * u, 7 * u]);
      cx.beginPath(); cx.moveTo(ax, az); cx.lineTo(bx, bz); cx.stroke(); cx.setLineDash([]);
      cx.fillStyle = '#f2c14e';
      for (const f of [0.3, 0.55, 0.8]) {
        cx.save(); cx.translate(ax + (bx - ax) * f, az + (bz - az) * f); cx.rotate(ang);
        cx.beginPath(); cx.moveTo(9 * u, 0); cx.lineTo(-5 * u, -6 * u); cx.lineTo(-5 * u, 6 * u); cx.fill(); cx.restore();
      }
      if (v.bus.x != null) { cx.strokeStyle = '#000'; cx.lineWidth = 2 * u; cx.beginPath(); cx.arc(toMap(v.bus.x), toMap(v.bus.z), 9 * u, 0, 7); cx.fill(); cx.stroke(); }
    }
    // Orte
    cx.textAlign = 'center'; cx.textBaseline = 'bottom'; cx.font = `600 ${13 * u}px system-ui`; cx.lineJoin = 'round';
    for (const p of o.pois()) {
      const x = toMap(p.x), z = toMap(p.z);
      cx.fillStyle = '#fff'; cx.strokeStyle = '#222'; cx.lineWidth = 1.5 * u; cx.beginPath(); cx.arc(x, z, 4 * u, 0, 7); cx.fill(); cx.stroke();
      cx.lineWidth = 4 * u; cx.strokeStyle = '#000b'; cx.strokeText(p.name, x, z - 6 * u); cx.fillText(p.name, x, z - 6 * u);
    }
    // Teammitglieder und eigene Position mit Blickrichtung
    cx.textAlign = 'center'; cx.textBaseline = 'top'; cx.font = `700 ${11 * u}px system-ui`;
    for (const m of v.mates) {
      const x = toMap(m.x), z = toMap(m.z);
      cx.fillStyle = m.css; cx.strokeStyle = '#000'; cx.lineWidth = 2 * u; cx.beginPath(); cx.arc(x, z, 6 * u, 0, 7); cx.fill(); cx.stroke();
      cx.lineWidth = 3 * u; cx.strokeStyle = '#000b'; cx.strokeText(m.name, x, z + 8 * u); cx.fillStyle = '#fff'; cx.fillText(m.name, x, z + 8 * u);
    }
    cx.save(); cx.translate(toMap(v.me.x), toMap(v.me.z)); cx.rotate(-v.me.yaw);
    cx.fillStyle = '#ffffff33'; cx.beginPath(); cx.moveTo(0, 0); cx.arc(0, 0, 46 * u, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45); cx.fill();
    cx.fillStyle = '#e8483b'; cx.strokeStyle = '#fff'; cx.lineWidth = 2 * u;
    cx.beginPath(); cx.moveTo(0, -12 * u); cx.lineTo(8 * u, 9 * u); cx.lineTo(0, 4 * u); cx.lineTo(-8 * u, 9 * u); cx.closePath(); cx.fill(); cx.stroke(); cx.restore();
  }

  function setOpen(want) {
    if (want === open) return;
    open = want; wrap.classList.toggle('open', open);
    if (open) { size = 0; draw(); }
    o.onToggle && o.onToggle(open);
  }

  wrap.addEventListener('mousedown', e => { if (e.target === wrap) setOpen(false); });
  wrap.addEventListener('contextmenu', e => e.preventDefault());
  o.minimap.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); setOpen(!open); });

  return {
    isOpen: () => open, open: () => setOpen(true), close: () => setOpen(false), toggle: () => setOpen(!open),
    update() { if (open) draw(); },
  };
}
