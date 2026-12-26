// Große Inselkarte (Taste M / Klick auf die Minikarte) und Team-Markierungen („Pings“).
// Orte kommen aus world.POIS, Zone/Luftschiff/Team aus dem Spielzustand von main.js.
import { kbd, taste } from './tasten.js';
import { heightAt, WORLD_SIZE, WATER_LEVEL } from '../world/terrain.js';
import { gasKachel, GAS_FARBE } from './minimap.js';
import { PINGS } from '../net/markierungen.js';
import { symbol } from '../ui/symbole.js';

const CSS = `
#minimap{pointer-events:auto;cursor:pointer}
#bigmap{display:none;position:fixed;inset:0;z-index:6;background:#090c0ff2;font-family:var(--tech);pointer-events:auto;
  flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--hud-text)}
#bigmap.open{display:flex}
#bigmap canvas{cursor:crosshair;border:1px solid #ffffff4d}
#bigmap header{font-size:18px;font-weight:600;letter-spacing:.14em;text-transform:uppercase}
#bigmap footer{font-size:14px;color:var(--hud-text-dim);display:flex;gap:16px;flex-wrap:wrap;justify-content:center;max-width:90vw}
#bigmap .orte{display:contents}#bigmap .orte .ww-symbol{width:1.3em;height:1.3em;margin-right:.35em;color:var(--weiss)}
#bigmap .lg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
#pings{position:fixed;inset:0;pointer-events:none}
#pings .pg{position:absolute;left:0;top:0;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;
  font-size:var(--hud-fs-3);line-height:1.15;font-weight:600;white-space:nowrap;text-shadow:var(--hud-outline);transition:opacity var(--ruhig)}
#pings .pg b{font-size:1.12em;font-weight:700}#pings .pg small{font-size:.92em;font-weight:500}#pings .pg b:empty,#pings .pg em:empty{display:none}
#pings .pg i{display:grid;place-items:center;width:2em;height:2em;margin-top:.25em;border-radius:50%;color:#fff;background:color-mix(in srgb,var(--c) 55%,#07141a);box-shadow:0 0 0 2px var(--c),0 0 4px 2px #000a;--symbol-licht:#fff;text-shadow:none}
#pings .pg i .ww-symbol{width:1.35em;height:1.35em;vertical-align:0}#pings .pg.neu i{animation:pg-neu .7s var(--schwung)}@keyframes pg-neu{from{transform:scale(2.1);opacity:0}}
#pings .pg em{font-style:normal;color:var(--gruen)}#pings .pg.edge{opacity:.8}#pings .pg.edge :is(b,span,em){display:none}#pings .pg.mitte:not(.blick){opacity:.4}
@media(prefers-reduced-motion:reduce){#pings .pg.neu i{animation:none}}
`;
const FONT = '"Barlow Condensed","Avenir Next Condensed","Roboto Condensed",Bahnschrift,"Arial Narrow","Helvetica Neue",system-ui,sans-serif'; // wie --tech im Template

const css = (c) => '#' + ((c >>> 0) & 0xffffff).toString(16).padStart(6, '0');

/**
 * @param o.THREE, o.scene, o.camera
 * @param o.hud        Element, in das die HUD-Marker kommen
 * @param o.minimap    Canvas der Minikarte (Klick öffnet die Karte)
 * @param o.pois       () => world.POIS ([{name,x,z,kind}])
 * @param o.bild       () => Luftbild (kartenbild.js)
 * @param o.view       () => { me:{x,z,yaw}, mates:[{name,css,x,z}], zone, next, bus, phase }
 * @param o.who        (id) => { name, color } | null
 * @param o.myId       () => eigene Spieler-ID
 * @param o.was        ([art, id]) => Name der markierten Beute
 * @param o.send       (msg) => void
 * @param o.extras     [(ctx, toMap, einheit) => void] weitere Zeichen über den Ortsnamen
 * @param o.legende    () => HTML mit der Erklärung dieser Zeichen, beim Öffnen gefragt
 * @param o.onToggle   (open) => void – main.js gibt Maus/Pointer-Lock frei bzw. stellt ihn wieder her
 */
export function createTeamMap(o) {
  const { THREE, scene, camera } = o;
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);

  // ---------- Overlay ----------
  const wrap = document.createElement('div'); wrap.id = 'bigmap';
  wrap.innerHTML = `<header>Karte</header><canvas></canvas><footer>
    <span class="lg"><i style="background:#e8483b"></i>Du</span><span class="lg"><i style="background:#4aa8ff"></i>Team</span>
    <span class="lg"><i style="background:${GAS_FARBE}"></i>Giftgas</span><span class="lg"><i style="border:2px solid #fff;width:7px;height:7px"></i>Nächster sicherer Bereich</span>
    <span class="lg"><i style="background:#e2a33b"></i>Luftschiff</span>
    <span class="orte"></span>
    <span><kbd>Linksklick</kbd> markieren · <kbd>Rechtsklick</kbd> Markierung löschen · ${kbd('KeyM')}/<kbd>Esc</kbd> schließen</span></footer>`;
  document.body.appendChild(wrap);
  const cv = wrap.querySelector('canvas'), cx = cv.getContext('2d');
  const pingLayer = document.createElement('div'); pingLayer.id = 'pings'; o.hud.appendChild(pingLayer);

  let open = false, muster = null, size = 0;
  const pings = new Map(); // Spieler-ID -> { x, y, z, el, beam }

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
    cx.imageSmoothingQuality = 'high'; cx.drawImage(o.bild(), 0, 0, W, W);
    // Raster 200 m mit Beschriftung A–H / 1–8
    cx.strokeStyle = '#ffffff22'; cx.lineWidth = 1; cx.font = `${11 * u}px ${FONT}`; cx.fillStyle = '#ffffffaa'; cx.textAlign = 'left'; cx.textBaseline = 'top';
    for (let i = 0; i < 8; i++) {
      const p = i * W / 8; cx.beginPath(); cx.moveTo(p, 0); cx.lineTo(p, W); cx.moveTo(0, p); cx.lineTo(W, p); cx.stroke();
      cx.fillText('ABCDEFGH'[i], p + 4 * u, 4 * u); if (i) cx.fillText(String(i + 1), 4 * u, p + 4 * u);
    }
    // Giftgas außerhalb des sicheren Kreises, nächster Kreis weiß
    if (v.zone) {
      const x = toMap(v.zone.x), z = toMap(v.zone.z), r = Math.max(0, v.zone.r * k), t = performance.now();
      muster ||= cx.createPattern(gasKachel(), 'repeat'); muster.setTransform?.(new DOMMatrix().translate(t * 0.004 % (384 * u), t * 0.0026 % (384 * u)).scale(3 * u));
      cx.fillStyle = muster; cx.beginPath(); cx.rect(0, 0, W, W); if (r > 0) { cx.moveTo(x + r, z); cx.arc(x, z, r, 0, Math.PI * 2, true); } cx.fill('evenodd');
      if (r > 0) { cx.beginPath(); cx.arc(x, z, r, 0, 7); cx.strokeStyle = '#141a02c0'; cx.lineWidth = 7 * u; cx.stroke(); cx.strokeStyle = GAS_FARBE; cx.lineWidth = 3.5 * u; cx.stroke(); }
    }
    if (v.next) {
      cx.strokeStyle = '#fff'; cx.lineWidth = 2 * u; cx.setLineDash([8 * u, 5 * u]);
      cx.beginPath(); cx.arc(toMap(v.next.x), toMap(v.next.z), Math.max(v.next.r * k, 2 * u), 0, 7); cx.stroke(); cx.setLineDash([]);
    }
    // Flugroute des Luftschiffs mit Richtungspfeil
    if (v.bus) {
      const [ax, az] = v.bus.from.map(toMap), [bx, bz] = v.bus.to.map(toMap), ang = Math.atan2(bz - az, bx - ax);
      cx.strokeStyle = '#e2a33bcc'; cx.lineWidth = 2.5 * u; cx.setLineDash([10 * u, 7 * u]);
      cx.beginPath(); cx.moveTo(ax, az); cx.lineTo(bx, bz); cx.stroke(); cx.setLineDash([]);
      cx.fillStyle = '#e2a33b';
      for (const f of [0.3, 0.55, 0.8]) {
        cx.save(); cx.translate(ax + (bx - ax) * f, az + (bz - az) * f); cx.rotate(ang);
        cx.beginPath(); cx.moveTo(9 * u, 0); cx.lineTo(-5 * u, -6 * u); cx.lineTo(-5 * u, 6 * u); cx.fill(); cx.restore();
      }
      if (v.bus.x != null) { cx.strokeStyle = '#000'; cx.lineWidth = 2 * u; cx.beginPath(); cx.arc(toMap(v.bus.x), toMap(v.bus.z), 9 * u, 0, 7); cx.fill(); cx.stroke(); }
    }
    // Orte
    cx.textAlign = 'center'; cx.textBaseline = 'bottom'; cx.font = `600 ${13 * u}px ${FONT}`; cx.lineJoin = 'round';
    for (const p of o.pois()) {
      const x = toMap(p.x), z = toMap(p.z);
      cx.fillStyle = '#fff'; cx.strokeStyle = '#222'; cx.lineWidth = 1.5 * u; cx.beginPath(); cx.arc(x, z, 4 * u, 0, 7); cx.fill(); cx.stroke();
      cx.lineWidth = 4 * u; cx.strokeStyle = '#000b'; cx.strokeText(p.name, x, z - 6 * u); cx.fillText(p.name, x, z - 6 * u);
    }
    for (const f of o.extras || []) f(cx, toMap, u);
    // Team-Markierungen
    for (const [id, p] of pings) {
      const x = toMap(p.x), z = toMap(p.z), w = o.who(id);
      cx.save(); cx.translate(x, z); cx.fillStyle = p.css; cx.strokeStyle = '#fff'; cx.lineWidth = 2 * u;
      cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(-7 * u, -11 * u); cx.arc(0, -14 * u, 8 * u, Math.PI * 0.8, Math.PI * 0.2); cx.closePath(); cx.fill(); cx.stroke();
      cx.font = `700 ${12.5 * u}px ${FONT}`; cx.textBaseline = 'middle'; cx.textAlign = 'left'; cx.lineWidth = 3 * u; cx.strokeStyle = '#000b';
      const label = `${p.titel ? p.titel + ', ' : ''}${w ? w.name : '?'} · ${Math.round(Math.hypot(p.x - v.me.x, p.z - v.me.z))} m`;
      cx.strokeText(label, 11 * u, -14 * u); cx.fillStyle = '#fff'; cx.fillText(label, 11 * u, -14 * u); cx.restore();
    }
    // Teammitglieder und eigene Position mit Blickrichtung
    cx.textAlign = 'center'; cx.textBaseline = 'top'; cx.font = `700 ${11 * u}px ${FONT}`;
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
    if (open) { wrap.querySelector('.orte').innerHTML = o.legende?.() || ''; size = 0; draw(); }
    o.onToggle && o.onToggle(open);
  }

  // Bedienung der großen Karte
  const mapPos = (e) => { const r = cv.getBoundingClientRect(); return { x: fromMap((e.clientX - r.left) / r.width * cv.width), z: fromMap((e.clientY - r.top) / r.height * cv.height) }; };
  cv.addEventListener('mousedown', e => {
    e.preventDefault(); e.stopPropagation();
    if (e.button === 2) { clearOwn(); return; }
    if (e.button !== 0) return;
    const p = mapPos(e); if (Math.abs(p.x) > WORLD_SIZE / 2 || Math.abs(p.z) > WORLD_SIZE / 2) return;
    sendPing(p.x, Math.max(heightAt(p.x, p.z), WATER_LEVEL), p.z);
  });
  wrap.addEventListener('mousedown', e => { if (e.target === wrap) setOpen(false); });
  wrap.addEventListener('contextmenu', e => e.preventDefault());
  o.minimap.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); setOpen(!open); });

  // ---------- Pings ----------
  function sendPing(x, y, z, art, was) {
    if (o.view().phase !== 'match') { o.toast && o.toast('Markierungen gibt es nur im Match'); return; }
    o.send({ t: 'ping', x: +x.toFixed(1), y: +y.toFixed(1), z: +z.toFixed(1), ...(art && { art }), ...(was && { was }) });
  }
  function clearOwn() { if (pings.has(o.myId())) o.send({ t: 'unping' }); }
  const beamGeo = new THREE.CylinderGeometry(0.18, 0.18, 1, 6, 1, true); beamGeo.translate(0, 0.5, 0);
  /** m = Nachricht `ping`: { x, y, z, art?, was? }. Farbe der Marke: die der Bedeutung (Gegner, Vorsicht, Hilfe), sonst die des Spielers. */
  function setPing(id, { x, y, z, art = 'hin', was = null }) {
    delPing(id);
    const w = o.who(id), P = PINGS[art] || PINGS.hin, c = P.farbe ? parseInt(P.farbe.slice(1), 16) : w ? w.color : 0xffffff, titel = was && art === 'beute' ? o.was?.(was) || P.name : art === 'hin' ? '' : P.name;
    const el = document.createElement('div'); el.className = 'pg neu'; el.style.setProperty('--c', css(c));
    el.innerHTML = `<em></em><b></b><span></span><small></small><i>${symbol(P.symbol)}</i>`; el.children[1].textContent = titel; el.children[2].textContent = w ? w.name : '?'; pingLayer.appendChild(el);
    const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
    beam.position.set(x, y, z); beam.scale.y = 80; beam.renderOrder = 6; scene.add(beam);
    pings.set(id, { x, y, z, art, was, titel, el, beam, name: w ? w.name : '?', css: css(c), ja: [], bis: P.dauer ? performance.now() + P.dauer : Infinity });
    if (open) draw();
  }
  function delPing(id) {
    const p = pings.get(id); if (!p) return;
    p.el.remove(); scene.remove(p.beam); p.beam.material.dispose(); pings.delete(id);
  }
  // Ping per Fadenkreuz: Strahl aus der Kamera; erneut auf die eigene Markierung = löschen
  const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
  /** Winkel zur Markierung, wenn man auf sie schaut, sonst 0. Die Obergrenze braucht es für Marken am eigenen Standort. */
  const imBlick = (p) => { _p.set(p.x, p.y + 1, p.z).sub(_o); const w = _d.angleTo(_p); return w < Math.min(0.2, Math.max(0.035, 2.5 / Math.max(1, _p.length()))) ? w || 1e-6 : 0; };
  /** Markierung, auf die man gerade schaut: { id, eigen } oder null */
  function angeschaut() {
    if (!pings.size) return null; camera.getWorldPosition(_o); camera.getWorldDirection(_d);
    let best = null, eng = Infinity; for (const [id, p] of pings) { const w = imBlick(p); if (w && w < eng) { eng = w; best = { id, eigen: id === o.myId() }; } }
    return best;
  }
  /** Punkt unter dem Fadenkreuz: Vector3 oder null */
  function zielpunkt(raycast) {
    camera.getWorldPosition(_o); camera.getWorldDirection(_d);
    const hit = raycast(_o, _d, 900);
    if (hit) _p.copy(hit.point);
    else { // kein Treffer: entlang des Strahls bis zum Gelände/Wasser suchen
      let t = 0; for (; t < 1500; t += 6) { _p.copy(_o).addScaledVector(_d, t); if (_p.y <= Math.max(heightAt(_p.x, _p.z), WATER_LEVEL)) break; }
      if (t >= 1500) return null;
      _p.y = Math.max(heightAt(_p.x, _p.z), WATER_LEVEL);
    }
    return _p.clone();
  }
  /** von hat zur Markierung von id „Verstanden“ gesagt */
  function bestaetigt(id, von) {
    const p = pings.get(id), w = o.who(von); if (!p || !w) return;
    if (!p.ja.includes(w.name)) p.ja.push(w.name); p.el.firstChild.textContent = p.ja.length > 2 ? `Verstanden: ${p.ja.length}` : `Verstanden: ${p.ja.join(', ')}`;
  }

  // HUD-Marker mit Entfernung, am Bildrand festgehalten wenn außerhalb
  const _v = new THREE.Vector3();
  function update() {
    if (open) draw();
    if (!pings.size) return;
    const W = innerWidth, H = innerHeight, jetzt = performance.now(); camera.getWorldPosition(_o); camera.getWorldDirection(_d);
    for (const [id, p] of pings) {
      if (jetzt > p.bis) { delPing(id); continue; }
      const blick = !!imBlick(p); if (blick !== p.blick) { p.blick = blick; p.el.classList.toggle('blick', blick); }
      _v.set(p.x, p.y + 1.2, p.z);
      const dist = Math.hypot(p.x - _o.x, p.y - _o.y, p.z - _o.z);
      _v.project(camera);
      const behind = _v.z > 1, m = 34;
      let px = _v.x * W / 2, py = -_v.y * H / 2; if (behind) { px = -px; py = -py; }
      const f = Math.max(Math.abs(px) / (W / 2 - m), Math.abs(py) / (H / 2 - (py > 0 ? 140 : 60))), edge = behind || f > 1; // unten Platz für Waffenleiste
      if (edge) { px /= Math.max(f, 1e-6); py /= Math.max(f, 1e-6); }
      const sx = W / 2 + px, sy = H / 2 + py;
      p.el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-100%)`;
      p.el.classList.toggle('edge', edge); p.el.classList.toggle('mitte', !edge && Math.hypot(px, py) < H * 0.09); // im Fadenkreuz durchscheinend, außer man schaut die Marke selbst an
      const txt = `${Math.round(dist)} m${blick && id !== o.myId() && !p.ja.includes(o.who(o.myId())?.name) ? `, ${taste('KeyQ')}: Verstanden` : ''}`; if (p.el.dataset.d !== txt) { p.el.dataset.d = txt; p.el.children[3].textContent = txt; }
      p.beam.material.opacity = Math.min(0.6, 0.2 + dist / 300); p.beam.scale.x = p.beam.scale.z = Math.max(1, dist / 70);
    }
  }

  return {
    isOpen: () => open, open: () => setOpen(true), close: () => setOpen(false), toggle: () => setOpen(!open),
    update, zielpunkt, angeschaut, bestaetigt, setPing, delPing, clearOwn, sendPing,
    clearPings() { for (const id of [...pings.keys()]) delPing(id); },
    refresh() { draw(); }, // nach Kartenwechsel
    hasOwn: () => pings.has(o.myId()),
    list: () => [...pings.values()].map(p => ({ x: p.x, z: p.z, color: p.css })), // für den Kompass
  };
}
