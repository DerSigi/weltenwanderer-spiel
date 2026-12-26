// Treffer am eigenen Körper sichtbar machen: Sichel um das Fadenkreuz in Richtung des Schützen (dreht sich mit dem Blick),
// Schein am Bildrand auf der getroffenen Seite, Blutspritzer bei schweren Treffern, verlorenes Stück in der Lebens- und Schildleiste
// mit Zahl, kurzer Ruck der Kamera. Blau = Schild, Rot = Leben. Gas und Blutung haben eigene Anzeigen (#vignette, #bleedind).
const CSS = `
#treffer{position:fixed;inset:0;pointer-events:none;overflow:hidden}
#treffer .rand,#treffer .seite,#treffer .blut{position:absolute;inset:0;opacity:0}
#treffer .rand{box-shadow:inset 0 0 22vmin 2vmin var(--tf)}
#treffer .blut{background-repeat:no-repeat;background-size:54vmin 54vmin}
#treffer svg{position:absolute;left:50%;top:50%;width:max(400px,48vmin);height:max(400px,48vmin);transform:translate(-50%,-50%);overflow:visible;filter:drop-shadow(0 0 2px #000c)}
#treffer path{opacity:0}
#hpwrap .spur,#shwrap .spur{position:absolute;top:0;bottom:0;width:0;background:#ff4a36}#shwrap .spur{background:#e8f6ff}
#hpwrap .spur,#shwrap .spur{border-radius:2px}
#hpwrap .minus{position:absolute;left:calc(100% + .45em);bottom:-.25em;font-size:var(--hud-fs-2);font-weight:700;line-height:1;color:#ff7c69;opacity:0;font-variant-numeric:tabular-nums;white-space:nowrap}#hpwrap .minus.schild{color:#a9dcf8}`;
const ROT = '#ff4530', BLAU = '#7cc8f2', SICHELN = 6, DAUER = 1.9, NS = 'http://www.w3.org/2000/svg';

/** Sichel mit Spitze nach außen, oben am Ring; b = halbe Breite in Grad. */
function sichel(b) {
  const a = b * Math.PI / 180, R = 88, x = Math.sin(a) * R, y = -Math.cos(a) * R, f = (n) => n.toFixed(1), s = 3.4;
  return `M${f(-x)} ${f(y)}A${R} ${R} 0 0 1 ${f(-s)} ${f(-R)}L0 ${f(-R - 5.5)}L${f(s)} ${f(-R)}A${R} ${R} 0 0 1 ${f(x)} ${f(y)}A${R * 1.5} ${R * 1.5} 0 0 0 ${f(-x)} ${f(y)}Z`;
}
/** Blutspritzer als Bild, einmal gemalt: Fläche aus vielen Tropfen, danach gemeinsam eingefärbt, damit keine einzelnen Kreise zu sehen sind. */
function spritzer() {
  const c = document.createElement('canvas'), K = c.width = c.height = 384, x = c.getContext('2d'), M = K / 2, R = Math.random;
  const tropfen = (px, py, r, lang = 1, w = 0) => { x.beginPath(); x.ellipse(px, py, r * lang, r, w, 0, 7); x.fill(); };
  x.filter = 'blur(1px)'; x.fillStyle = '#000';
  for (let n = 0; n < 5; n++) { const w = R() * 6.28, d = R() * K * 0.1, px = M + Math.cos(w) * d, py = M + Math.sin(w) * d; for (let i = 0; i < 16; i++) { const v = R() * 6.28, l = R() * 17; tropfen(px + Math.cos(v) * l, py + Math.sin(v) * l, 3 + R() * 8, 1 + R(), v); } }
  for (let n = 0; n < 95; n++) { const w = R() * 6.28, d = K * (0.07 + R() ** 1.7 * 0.38), r = 0.8 + R() ** 5 * 6; tropfen(M + Math.cos(w) * d, M + Math.sin(w) * d, r, 1 + R() * 2.2, w); }
  x.filter = 'none'; x.globalCompositeOperation = 'source-in'; const g = x.createRadialGradient(M, M, 0, M, M, M); g.addColorStop(0, 'rgba(72,5,4,.86)'); g.addColorStop(0.35, 'rgba(104,9,6,.78)'); g.addColorStop(1, 'rgba(88,7,5,.6)'); x.fillStyle = g; x.fillRect(0, 0, K, K);
  return `url(${c.toDataURL()})`;
}

/** hud = #hud, camera = Spielkamera (für die Richtung). */
export function createTrefferanzeige({ hud, camera }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'treffer'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="blut"></div><div class="seite"></div><div class="rand"></div><svg viewBox="-100 -100 200 200"></svg>'; hud.prepend(el);
  const rand = el.querySelector('.rand'), seite = el.querySelector('.seite'), blut = el.querySelector('.blut'), svg = el.querySelector('svg');
  const sicheln = Array.from({ length: SICHELN }, () => { const p = document.createElementNS(NS, 'path'); svg.appendChild(p); return { p, t: 0, staerke: 0, von: null, id: null }; });
  const leiste = (id) => { const w = document.getElementById(id), s = document.createElement('i'); s.className = 'spur'; w.appendChild(s); return { s, bis: 0, wert: 0, warte: 0 }; };
  const leben = leiste('hpwrap'), schild = leiste('shwrap'), minus = document.createElement('span'); minus.className = 'minus'; document.getElementById('hpwrap').appendChild(minus);
  let bild = null, randA = 0, seiteA = 0, blutA = 0, minusT = 0, summe = 0, ruck = 0, ruckZiel = 0;

  /** Winkel zur Quelle im Bild: 0 = vorn, positiv = rechts. */
  function winkel(von) {
    const e = camera.matrixWorld.elements, dx = von.x - camera.position.x, dz = von.z - camera.position.z; // Blickrichtung = -Z der Kamera, rechts = +X
    return Math.atan2(dx * e[0] + dz * e[2], -(dx * e[8] + dz * e[10]));
  }
  function spur(l, vorher, jetzt) { l.bis = Math.max(l.wert > l.bis ? l.wert : 0, vorher); l.wert = l.bis; l.bis = jetzt; l.warte = 0.4; }

  return {
    /** Verlust in den Leisten zeigen (auch bei Gas und Blutung). */
    verlust(lebenVorher, lebenJetzt, schildVorher, schildJetzt) {
      const a = Math.max(0, lebenVorher - lebenJetzt), b = Math.max(0, schildVorher - schildJetzt); if (a > 0) spur(leben, lebenVorher, lebenJetzt); if (b > 0) spur(schild, schildVorher, schildJetzt);
      if (a + b < 0.5) return; summe = (minusT > 0.5 ? summe : 0) + a + b; minusT = 1.5; minus.textContent = '−' + Math.round(summe); minus.classList.toggle('schild', !a);
    },
    /** o: { von: Ort der Quelle oder null, id: Schütze, leben, schild: verlorene Punkte, bruch: Schild zerbrochen } */
    treffer({ von = null, id = null, leben: a = 0, schild: b = 0, bruch = false }) { // Schaden, den die Rüstung ganz abfängt, zeigt dieselbe Farbe wie der Schild
      const k = Math.min(1, 0.35 + (a + b) / 55), farbe = a > 0 ? ROT : BLAU; el.style.setProperty('--tf', a > 0 ? '#a3150ccc' : '#2f8fc4b0');
      randA = Math.max(randA, (von ? 0.3 : 0.65) * k + (bruch ? 0.45 : 0)); let w = null;
      if (von && Math.hypot(von.x - camera.position.x, von.z - camera.position.z) > 0.4) {
        w = winkel(von); const z = sicheln.find(s => s.t > 0 && id != null && s.id === id) || sicheln.reduce((x, y) => (y.t < x.t ? y : x));
        z.staerke = Math.min(1, (z.t > 0 && z.id === id ? z.staerke * 0.6 : 0) + k); z.id = id; z.t = DAUER; z.von = { x: von.x, z: von.z };
        z.p.setAttribute('d', sichel(13 + 15 * z.staerke)); z.p.setAttribute('fill', farbe);
        const px = 50 + Math.sin(w) * 62, py = 50 - Math.cos(w) * 62; seite.style.background = `radial-gradient(ellipse 58% 62% at ${px.toFixed(0)}% ${py.toFixed(0)}%,var(--tf),transparent)`; seiteA = Math.max(seiteA, k * 0.8);
      }
      if (a >= 18) { // schwerer Treffer: Spritzer am Rand auf der getroffenen Seite
        bild ||= [spritzer(), spritzer()]; const r = w ?? Math.random() * 6.28, q = () => (Math.random() - 0.5) * 16;
        blut.style.backgroundImage = bild.join(); const ort = (d) => `${(50 + Math.sin(r + d) * 74 + q()).toFixed(0)}% ${(50 - Math.cos(r + d) * 74 + q()).toFixed(0)}%`; blut.style.backgroundPosition = `${ort(0.3)},${ort(-0.5)}`; blutA = Math.min(1, 0.45 + a / 90);
      }
      ruckZiel = (w == null ? (Math.random() < 0.5 ? -1 : 1) * 0.6 : Math.abs(Math.sin(w)) < 0.2 ? 0.5 : Math.sin(w)) * 0.034 * k;
    },
    /** Jedes Bild nach der Kamera. Neigt die Kamera nur um die Blickachse, das Ziel bleibt in der Bildmitte. */
    update(dt) {
      ruckZiel *= Math.exp(-9 * dt); ruck += (ruckZiel - ruck) * (1 - Math.exp(-30 * dt)); if (Math.abs(ruck) > 1e-4) { camera.rotation.z += ruck; camera.updateMatrixWorld(); }
      for (const s of sicheln) {
        if (s.t <= 0) continue; s.t -= dt; const t = Math.max(0, s.t); s.p.style.opacity = Math.min(1, t / (DAUER * 0.55)) * (0.55 + 0.45 * s.staerke);
        const neu = Math.max(0, 1 - (DAUER - t) / 0.12); s.p.setAttribute('transform', `rotate(${(winkel(s.von) * 180 / Math.PI).toFixed(1)}) scale(${(1 + neu * 0.12).toFixed(3)})`);
      }
      const weg = (e, v, tempo) => { const n = v > 0.004 ? v * Math.exp(-tempo * dt) : 0; if (v > 0) e.style.opacity = n.toFixed(3); return n; };
      randA = weg(rand, randA, 3.6); seiteA = weg(seite, seiteA, 2.4); blutA = weg(blut, blutA, blutA > 0.4 ? 0.35 : 1.3);
      for (const l of [leben, schild]) { if (l.wert <= l.bis) continue; if (l.warte > 0) l.warte -= dt; else l.wert = Math.max(l.bis, l.wert - Math.max(12, (l.wert - l.bis) * 5) * dt); l.s.style.left = l.bis + '%'; l.s.style.width = (l.wert - l.bis) + '%'; }
      if (minusT > 0) { minusT -= dt; minus.style.opacity = Math.max(0, Math.min(1, minusT / 0.5)); }
    },
    leeren() {
      for (const s of sicheln) { s.t = 0; s.id = null; s.p.style.opacity = 0; } for (const e of [rand, seite, blut, minus]) e.style.opacity = 0; randA = seiteA = blutA = minusT = summe = ruck = ruckZiel = 0;
      for (const l of [leben, schild]) { l.wert = l.bis = 0; l.s.style.width = 0; }
    },
  };
}
