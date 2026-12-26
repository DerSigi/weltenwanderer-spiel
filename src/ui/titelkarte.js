// Title Card beim Start: Ein Wanderer geht, Portale ziehen über ihn hinweg und tauschen die Welt um ihn aus, zum Schluss wird der letzte Ring zum Logo.
// Rund fünf Sekunden, jede Taste und jeder Klick überspringt. Einmal je Spielstart, nicht nach dem Neuladen durch ein Update und nicht bei „weniger Bewegung“.
// Gezeichnet auf ein 2D-Canvas, die Hintergründe sind die Kartenbilder. Klang: Ereignis „ww-klang“ mit was = titel, logo, titelende.
import { welt } from './welten.js';
import { RING, W_FORM } from './logo.js';

const FOLGE = ['insel', 'himeji', 'luxor', 'wiesn', 'stadt'], JE = 0.64, SPRUNG = 0.42, LOGO = FOLGE.length * JE, ENDE = LOGO + 2.1;
const CSS = `
#titelkarte{position:fixed;inset:0;z-index:120;background:var(--nacht);cursor:pointer;transition:opacity .55s;overflow:hidden}#titelkarte.weg{opacity:0;pointer-events:none}
#titelkarte canvas{position:absolute;inset:0;width:100%;height:100%;transition:opacity .5s}#titelkarte.logo canvas{opacity:0}
#titelkarte .tk{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:3.2vh;background:radial-gradient(circle at 50% 44%,color-mix(in srgb,var(--welt) 24%,var(--nacht)),var(--nacht) 58%);opacity:0}
#titelkarte.logo .tk{opacity:1;transition:opacity .35s}
#titelkarte svg{width:34vh;overflow:visible;filter:drop-shadow(0 0 3vh var(--glut))}#titelkarte .r{fill:none;stroke:var(--welt);stroke-width:6;stroke-dasharray:260;stroke-dashoffset:260}#titelkarte .w{fill:var(--weiss);clip-path:inset(100% 0 0 0)}
#titelkarte.logo .r{animation:tk-ring .45s cubic-bezier(.5,0,.1,1) forwards}#titelkarte.logo .w{animation:tk-w .5s .2s var(--schwung) forwards}@keyframes tk-ring{to{stroke-dashoffset:0}}@keyframes tk-w{to{clip-path:inset(-10% 0 0 0)}}
#titelkarte b{font:800 8.6vh/1 var(--titel);letter-spacing:-.035em;color:var(--weiss);white-space:nowrap;clip-path:inset(-10% 100% -20% 0);transform:translateY(1vh)}#titelkarte.logo b{animation:tk-wort .65s .42s var(--schwung) forwards}@keyframes tk-wort{to{clip-path:inset(-10% -5% -20% 0);transform:none}}
#titelkarte small{position:absolute;right:4vw;bottom:4vh;font:600 clamp(14px,2vh,26px) var(--tech);color:#eef4efb3;text-shadow:0 0 6px #000}
@media(max-aspect-ratio:1/1){#titelkarte b{font-size:9vw}}`;
const klang = (was) => dispatchEvent(new CustomEvent('ww-klang', { detail: { was } }));
const zf = (n) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };

/** Schattenriss des Wanderers: Hut, Mantel, Rucksack, Stab. x, y = Boden unter ihm, h = Größe, p = Schrittphase (rad) */
function wanderer(c, x, y, h, p, farbe, licht) {
  const e = h / 100, bein = (w) => { const v = Math.sin(w), hx = 0, hy = -46, fx = v * 17, fy = -Math.max(0, Math.cos(w)) * 7, kx = (hx + fx) / 2 + 5 + Math.max(0, Math.cos(w)) * 5, ky = (hy + fy) / 2 - 1; c.lineWidth = 8.5; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(kx, ky - 4, kx, ky); c.lineTo(fx, fy - 3); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(fx - 2, fy - 3); c.lineTo(fx + 7, fy - 2.6); c.stroke(); };
  c.save(); c.translate(x, y - Math.abs(Math.sin(p)) * 1.6 * e); c.scale(e, e); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = farbe;
  const arm = Math.sin(p) * 0.5, stab = Math.sin(p + Math.PI) * 7;
  bein(p + Math.PI); bein(p);
  c.beginPath(); c.moveTo(-9, -76); c.quadraticCurveTo(-14, -52, -15 - Math.sin(p) * 2.5, -31); c.lineTo(11 + Math.sin(p) * 2, -34); c.quadraticCurveTo(10, -60, 7, -76); c.closePath(); c.fill(); // Mantel
  c.beginPath(); c.roundRect(-23, -77, 15, 28, 5); c.fill(); c.beginPath(); c.roundRect(-24, -83, 17, 7, 3.5); c.fill(); // Rucksack mit Rolle
  c.lineWidth = 6; c.beginPath(); c.moveTo(1, -71); c.quadraticCurveTo(8 + arm * 6, -58, 17 + stab * 0.6, -55); c.stroke(); // Arm am Stab
  c.lineWidth = 2.6; c.beginPath(); c.moveTo(17 + stab * 0.3, -84); c.lineTo(19 + stab, 0); c.stroke();
  c.beginPath(); c.arc(1, -84, 6.4, 0, 7); c.fill(); c.beginPath(); c.ellipse(1.5, -87.5, 14, 2.7, 0.06, 0, 7); c.fill(); c.beginPath(); c.moveTo(-6, -88); c.quadraticCurveTo(-5, -97, 1, -96); c.quadraticCurveTo(8, -97, 9, -87.4); c.fill(); // Kopf und Hut
  c.fillStyle = licht; c.shadowColor = licht; c.shadowBlur = 14 * e; c.beginPath(); c.arc(17 + stab * 0.3, -86, 2.6, 0, 7); c.fill(); c.restore(); // Licht am Stab
}

/** bild(id) → Adresse des Kartenbildes · bereit = Promise, auf das der Ablauf höchstens 2 s wartet · fertig() einmal am Ende. Gibt ein Promise zurück */
export function titelkarte({ bild, bereit = null, fertig = () => {} }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'titelkarte'; el.style.setProperty('--welt', '#6fe0cf'); el.style.setProperty('--glut', '#6fe0cf73');
  el.innerHTML = `<canvas></canvas><div class="tk"><svg viewBox="3 0 94 97" aria-hidden="true"><path class="r" d="${RING}"/><path class="w" d="${W_FORM}"/></svg><b>Weltenwanderer</b></div><small>Beliebige Taste zum Überspringen</small>`; document.body.appendChild(el);
  const cv = el.querySelector('canvas'), c = cv.getContext('2d'), bilder = FOLGE.map(id => { const i = new Image(); i.src = bild(id); return i; });
  let start = 0, zu = false, logo = false, W = 0, H = 0, ende; const versprechen = new Promise(f => { ende = f; });
  const mass = () => { W = cv.width = Math.min(1920, innerWidth); H = cv.height = Math.round(W * innerHeight / innerWidth); }; mass();
  function schluss() { if (zu) return; zu = true; klang('titelende'); removeEventListener('keydown', taste, true); el.classList.add('weg'); fertig(); ende(); setTimeout(() => { el.remove(); st.remove(); }, 600); }
  function taste(e) { if (!e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); schluss(); } }
  addEventListener('keydown', taste, true); el.addEventListener('pointerdown', schluss);

  /** Eine Welt: Bild leicht in Fahrt, eingefärbt, davor dunkler Boden */
  function szene(i, t) {
    const b = bilder[i], w = welt(FOLGE[i]), z = 1.16 + t * 0.012, s = Math.max(W / (b.naturalWidth || 16), H / (b.naturalHeight || 9)) * z, bw = (b.naturalWidth || 16) * s, bh = (b.naturalHeight || 9) * s;
    c.fillStyle = '#07141a'; c.fillRect(0, 0, W, H); if (b.naturalWidth) c.drawImage(b, (W - bw) / 2 - (t - i * JE) * W * 0.018, (H - bh) * 0.6, bw, bh);
    c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6f8f9b'); g.addColorStop(0.55, '#d9e6e2'); g.addColorStop(1, '#34505a'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.16; c.fillStyle = w.licht; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    c.fillStyle = '#050f14'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) { const q = (x + t * W * 0.16) / W * 6 + i * 31, n = Math.floor(q), f = q - n; c.lineTo(x, H * (0.845 - (zf(n) + (zf(n + 1) - zf(n)) * f * f * (3 - 2 * f)) * 0.028 - Math.abs(Math.sin(q * 41)) * 0.004)); } c.lineTo(W, H); c.fill();
  }
  function ring(x, y, rx, ry, farbe, a) {
    c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.strokeStyle = farbe; for (const [w, k] of [[0.075, 0.12], [0.034, 0.26], [0.013, 0.9]]) { c.globalAlpha = a * k; c.lineWidth = H * w; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.stroke(); }
    c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineWidth = H * 0.005; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.stroke(); c.restore();
  }
  function male(jetzt) {
    if (zu) return; requestAnimationFrame(male); if (!start) return; const t = Math.max(0, jetzt - start) / 1000; // der Zeitstempel des Bildes kann kurz vor start liegen
    if (t >= ENDE) { schluss(); return; } if (t >= LOGO + 0.6) return;
    const i = Math.min(FOLGE.length - 1, Math.floor(t / JE)), rest = t - i * JE, k = i + 1 < FOLGE.length ? Math.max(0, (rest - (JE - SPRUNG)) / SPRUNG) : 0, y0 = H * 0.845;
    szene(i, t);
    if (k > 0) { const f = k * k * (3 - 2 * k), rx = H * (0.12 + 0.5 * f), x = W * 1.12 - f * (W * 1.12 + rx * 1.4), ry = H * 0.62; // Portal zieht von rechts nach links über den Wanderer
      c.save(); c.beginPath(); c.ellipse(x, H * 0.52, rx, ry, 0, Math.PI * 0.5, Math.PI * 1.5); c.lineTo(W + 9, -9); c.lineTo(W + 9, H + 9); c.closePath(); c.clip(); szene(i + 1, t); c.restore(); ring(x, H * 0.52, rx, ry, welt(FOLGE[i + 1]).licht, 1); }
    let g = 0; if (t > LOGO - 0.5) { g = Math.min(1, (t - LOGO + 0.5) / 0.5); ring(W / 2, H * (0.6 - g * 0.16), H * (1.3 - g * 1.13), H * (1.3 - g * 1.13), '#6fe0cf', g); }
    wanderer(c, W / 2, y0 + H * 0.012, H * 0.44, t * 8.2, '#050f14', welt(FOLGE[i]).licht);
    if (t < 0.4) { c.globalAlpha = 1 - t / 0.4; c.fillStyle = '#07141a'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (g > 0) { c.globalAlpha = Math.max(0, g * 2 - 1); c.fillStyle = '#07141a'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (!logo && t >= LOGO) { logo = true; klang('logo'); el.classList.add('logo'); }
  }
  requestAnimationFrame(male);
  Promise.race([Promise.allSettled([bereit, ...bilder.map(b => b.decode())]), new Promise(f => setTimeout(f, 2000))]).then(() => { if (!zu) { start = performance.now(); klang('titel'); } });
  return versprechen;
}
/** Soll die Title Card jetzt laufen? Einmal je Fenster */
export function titelFaellig() {
  try { if (sessionStorage.getItem('ww-titel') || matchMedia('(prefers-reduced-motion:reduce)').matches) return false; sessionStorage.setItem('ww-titel', '1'); return true; } catch (e) { return false; }
}
