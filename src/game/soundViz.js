// Geräusch-Anzeige (Sound-Visualizer): Ring um das Fadenkreuz, der zeigt, aus welcher Richtung
// welche Geräusche kommen (Schüsse, Schritte, Truhen, Nachladen, Explosionen, Gadgets).
// Eigene Gestaltung: Bogen am Ring in Richtung der Quelle + kleines Symbol, Farbe je Art,
// Deckkraft nach Lautstärke, Pfeil ▲/▼ wenn die Quelle deutlich höher/tiefer liegt. F2 schaltet um.
import * as THREE from 'three';

const KINDS = {
  shot:   { color: '#e8715a', life: 1.6, label: 'Schuss' },
  energy: { color: '#b996e8', life: 1.6, label: 'Energieschuss' },
  step:   { color: '#dfe4e6', life: 0.9, label: 'Schritte' },
  chest:  { color: '#f3c064', life: 2.2, label: 'Truhe' },
  reload: { color: '#8fb7d1', life: 1.4, label: 'Nachladen' },
  boom:   { color: '#e0913f', life: 2.4, label: 'Explosion' },
  gadget: { color: '#93c3a2', life: 1.8, label: 'Gadget' },
  door:   { color: '#c9a97c', life: 1.8, label: 'Tür/Glocke' },
  motor:  { color: '#c9b48a', life: 0.9, label: 'Motor' },
};
const CSS = `
#soundviz{position:fixed;left:50%;top:50%;width:300px;height:300px;margin:-150px 0 0 -150px;pointer-events:none;z-index:4}
#soundviz canvas{width:100%;height:100%;display:block}
#soundvizHint{position:fixed;left:50%;top:calc(50% + 160px);transform:translateX(-50%);pointer-events:none;font:500 var(--hud-fs-3) var(--tech);letter-spacing:.06em;
  color:var(--hud-text);text-shadow:var(--hud-shadow);opacity:0;transition:opacity .3s}
#soundvizHint.show{opacity:1}`;

const wrap = (a) => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

/** Symbole, gezeichnet um (0,0), Größe ~10 px. */
function glyph(c, kind) {
  c.beginPath();
  switch (kind) {
    case 'shot': case 'energy': // Mündungsstern
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 4 : 9; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill(); break;
    case 'step': // zwei Fußabdrücke
      c.ellipse(-3, 2, 2.6, 4.2, -0.2, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(3.5, -3, 2.6, 4.2, 0.2, 0, Math.PI * 2); c.fill(); break;
    case 'chest': // Truhe mit Deckel
      c.rect(-7, -1, 14, 7); c.fill(); c.beginPath(); c.moveTo(-7, -2); c.quadraticCurveTo(0, -9, 7, -2); c.closePath(); c.fill();
      c.fillStyle = '#000a'; c.fillRect(-1.2, -1, 2.4, 3); break;
    case 'reload': // Magazin
      c.moveTo(-3, -8); c.lineTo(3, -8); c.lineTo(5, 7); c.lineTo(-1, 7); c.closePath(); c.fill(); break;
    case 'boom': // großer Stern
      for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7, r = i % 2 ? 5 : 11; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill(); break;
    case 'door': // Türblatt im Rahmen
      c.rect(-5, -8, 10, 16); c.fill(); c.fillStyle = '#000a'; c.fillRect(1.5, -1, 2, 2); break;
    case 'motor': // Lenkrad
      c.lineWidth = 2; c.strokeStyle = c.fillStyle; c.arc(0, 0, 7, 0, Math.PI * 2); c.moveTo(-7, 0); c.lineTo(7, 0); c.moveTo(0, 0); c.lineTo(0, 7); c.stroke(); break;
    default: // Gadget: Raute
      c.moveTo(0, -8); c.lineTo(7, 0); c.lineTo(0, 8); c.lineTo(-7, 0); c.closePath(); c.fill();
  }
}

/** Erzeugt die Anzeige im HUD. camera liefert die Blickrichtung, getPos die Hörposition. */
export function createSoundViz({ hud, camera, getPos }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'soundviz'; el.setAttribute('aria-hidden', 'true');
  const cv = document.createElement('canvas'); el.appendChild(cv); hud.appendChild(el);
  const hint = document.createElement('div'); hint.id = 'soundvizHint'; hud.appendChild(hint);
  const ctx = cv.getContext('2d'), dir = new THREE.Vector3();
  const events = new Map(); // Schlüssel: Quelle+Art, damit Schritte eines Spielers ein Zeichen bleiben
  let seq = 0, on = true, hintT = 0;
  try { on = localStorage.getItem('ww-soundviz') !== '0'; } catch (e) { }

  function add(kind, at, loud = 1, src = null) {
    const k = KINDS[kind]; if (!k || !on) return;
    const key = src != null ? `${src}|${kind}` : `n${seq++}`;
    const e = events.get(key);
    if (!e && loud < 0.35 && events.size > 14) return; // viele Bots: ferne Schüsse nicht auch noch anzeigen
    const loudness = Math.max(0.15, Math.min(1, loud));
    if (e) { e.x = at.x; e.y = at.y; e.z = at.z; e.t = 0; e.loud = Math.max(loudness, e.loud * 0.7); e.pulse = 1; }
    else events.set(key, { kind, x: at.x, y: at.y, z: at.z, t: 0, loud: loudness, pulse: 1 });
    if (events.size > 40) events.delete(events.keys().next().value);
  }
  function toggle() {
    on = !on; try { localStorage.setItem('ww-soundviz', on ? '1' : '0'); } catch (e) { }
    if (!on) events.clear();
    hint.textContent = `Geräusch-Anzeige ${on ? 'an' : 'aus'} (F2)`; hint.classList.add('show'); hintT = 1.6;
    return on;
  }
  function update(dt, visible = true) {
    if (hintT > 0 && (hintT -= dt) <= 0) hint.classList.remove('show');
    for (const [key, e] of events) { e.t += dt; e.pulse = Math.max(0, e.pulse - dt * 3); if (e.t > KINDS[e.kind].life) events.delete(key); }
    const show = on && visible && events.size > 0;
    el.style.display = show ? 'block' : 'none'; if (!show) return;
    const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    camera.getWorldDirection(dir);
    const heading = Math.atan2(dir.x, -dir.z), pos = getPos(), cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 22;
    // feiner Grundring, damit man die Anzeige als Kreis lesen kann
    ctx.globalAlpha = 0.14; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    // leise zuerst, laute obendrauf
    const list = [...events.values()].sort((a, b) => a.loud - b.loud);
    for (const e of list) {
      const k = KINDS[e.kind], dx = e.x - pos.x, dz = e.z - pos.z, flat = Math.hypot(dx, dz);
      const rel = flat < 0.5 ? 0 : wrap(Math.atan2(dx, -dz) - heading); // 0 = vorn, + = rechts
      const fade = Math.min(1, (k.life - e.t) / (k.life * 0.45)), alpha = Math.max(0, fade) * (0.35 + 0.65 * e.loud);
      const a = rel - Math.PI / 2, spread = 0.13 + 0.22 * e.loud, ux = Math.cos(a), uy = Math.sin(a);
      ctx.globalAlpha = alpha; ctx.strokeStyle = k.color; ctx.fillStyle = k.color; ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
      ctx.lineCap = 'butt'; ctx.lineWidth = 1.5 + 3 * e.loud + e.pulse * 2;
      ctx.beginPath(); ctx.arc(cx, cy, R, a - spread, a + spread); ctx.stroke();
      // Symbol knapp außerhalb des Bogens
      ctx.save(); ctx.translate(cx + ux * (R + 14), cy + uy * (R + 14)); ctx.scale(0.95, 0.95); glyph(ctx, e.kind); ctx.restore();
      // Höhe: Pfeil innen, wenn deutlich darüber/darunter
      const dy = e.y - pos.y;
      if (Math.abs(dy) > 3.5 && Math.abs(dy) > flat * 0.35) {
        ctx.save(); ctx.translate(cx + ux * (R - 14), cy + uy * (R - 14)); ctx.beginPath();
        if (dy > 0) { ctx.moveTo(0, -5); ctx.lineTo(5, 3); ctx.lineTo(-5, 3); } else { ctx.moveTo(0, 5); ctx.lineTo(5, -3); ctx.lineTo(-5, -3); }
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
  }
  return { add, update, toggle, isOn: () => on, clear: () => events.clear(), kinds: KINDS };
}
