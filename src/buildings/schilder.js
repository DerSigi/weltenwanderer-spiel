// Schilder und Leuchtreklame der Stadtkarten: Schrift und Bilder auf einer Zeichenfläche, erfundene Namen, keine Marken.
// Nur Optik: ohne document (Server, nurKollision) entsteht nichts.
const fertig = new Map();
const css = (c) => '#' + c.toString(16).padStart(6, '0');

function flaeche(T, key, w, h, malen, leucht) {
  let m = fertig.get(key); if (m) return m;
  const c = document.createElement('canvas'); c.width = w; c.height = h; malen(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  m = new T.MeshStandardMaterial({ map: t, roughness: 0.62, metalness: 0, ...(leucht ? { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: leucht } : {}) });
  fertig.set(key, m); return m;
}
const schmutz = (g, w, h, s) => { let a = s; const z = () => (a = (a * 48271) % 2147483647) / 2147483647; z(); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${z() < 0.5 ? '40,30,20' : '120,110,95'},${0.03 + z() * 0.08})`; const x = z() * w; g.fillRect(x, z() * h * 0.6, 1 + z() * 4, h * (0.2 + z() * 0.8)); } };
function platte(ctx, mat, b, h, pos, ry) { const { THREE: T } = ctx, m = new T.Mesh(new T.PlaneGeometry(b, h).rotateY(ry).translate(...pos), mat); m.receiveShadow = true; m.userData.optik = true; return m; }
const geht = (ctx) => !ctx.nurKollision && typeof document !== 'undefined';

/** Ladenschild: Schrift auf farbigem Brett. Gibt ein Mesh oder null zurück. */
export function ladenschild(ctx, text, b, h, pos, { grund = 0x2b3a35, schrift = 0xd8cdb2, ry = 0, leucht = 0.12 } = {}) {
  if (!geht(ctx)) return null;
  const W = 1024, H = Math.max(64, Math.round(W * h / b));
  return platte(ctx, flaeche(ctx.THREE, ['s', text, b, h, grund].join(), W, H, (g) => {
    g.fillStyle = css(grund); g.fillRect(0, 0, W, H); g.strokeStyle = css(schrift); g.lineWidth = H * 0.03; g.strokeRect(H * 0.1, H * 0.1, W - H * 0.2, H * 0.8);
    let s = H * 0.62; g.font = `bold ${s}px Georgia, serif`; const br = g.measureText(text).width; if (br > W * 0.9) { s *= W * 0.9 / br; g.font = `bold ${s}px Georgia, serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = css(schrift); g.fillText(text, W / 2, H * 0.53); schmutz(g, W, H, text.length * 97 + 5);
  }, leucht), b, h, pos, ry);
}
/** Senkrechtes Leuchtschild quer zur Hauswand, beidseitig lesbar. */
export function fahnenschild(ctx, text, b, h, [x, y, z], { grund = 0x5a1614, schrift = 0xffd9a0 } = {}) {
  if (!geht(ctx)) return [];
  const W = 128, H = Math.round(W * h / b), mat = flaeche(ctx.THREE, ['f', text, b, h].join(), W, H, (g) => {
    g.fillStyle = css(grund); g.fillRect(0, 0, W, H); g.strokeStyle = css(schrift); g.lineWidth = 4; g.strokeRect(8, 8, W - 16, H - 16); const s = Math.min(W * 0.72, (H - 30) / text.length); g.font = `bold ${s}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = css(schrift);
    [...text].forEach((c, i) => g.fillText(c, W / 2, 15 + (H - 30) * (i + 0.53) / text.length)); schmutz(g, W, H, text.length * 31 + 3);
  }, 0.5);
  return [platte(ctx, mat, b, h, [x + 0.081, y, z], Math.PI / 2), platte(ctx, mat, b, h, [x - 0.081, y, z], -Math.PI / 2)];
}

/** Gemalte Schrift ohne Grund, etwa auf Containern und Schiffen. */
export function aufschrift(ctx, text, b, h, pos, { ry = 0, farbe = '#d9d5c6' } = {}) {
  if (!geht(ctx)) return null; const W = 512, H = Math.max(48, Math.round(W * h / b)), key = ['a', text, b, h, farbe].join(), neu = !fertig.has(key);
  const m = flaeche(ctx.THREE, key, W, H, (g) => { let s = H * 0.86; g.font = `bold ${s}px Arial, sans-serif`; const br = g.measureText(text).width; if (br > W * 0.97) { s *= W * 0.97 / br; g.font = `bold ${s}px Arial, sans-serif`; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = farbe; g.fillText(text, W / 2, H * 0.54);
    g.globalCompositeOperation = 'destination-out'; let a = text.length * 131 + 7; const z = () => (a = (a * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(0,0,0,${0.15 + z() * 0.5})`; g.fillRect(z() * W, z() * H, 1 + z() * 5, 1 + z() * 14); } }); // abgeplatzte Farbe
  if (neu) Object.assign(m, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.7 });
  const q = platte(ctx, m, b, h, pos, ry); q.castShadow = false; return q;
}

// Große Reklamebilder: je ein eigenes Motiv
const MOTIVE = [
  (g, W, H) => { const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#0b1638'); v.addColorStop(0.55, '#7b2d5b'); v.addColorStop(0.75, '#f08a4b'); v.addColorStop(0.76, '#142034'); v.addColorStop(1, '#0a0f1c'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffd38a'; g.beginPath(); g.arc(W * 0.62, H * 0.66, W * 0.17, Math.PI, 0); g.fill(); g.fillStyle = '#0c1322'; for (let i = 0; i < 16; i++) { const h = 40 + ((i * 67) % 130); g.fillRect(i * W / 16, H * 0.76 - h, W / 17, h); }
    g.fillStyle = '#fff2da'; g.textAlign = 'center'; g.font = `bold ${W * 0.145}px Arial`; g.fillText('NACHTZUG', W / 2, H * 0.17); g.font = `${W * 0.055}px Arial`; g.fillText('DER FILM · AB FREITAG', W / 2, H * 0.24); g.font = `bold ${W * 0.06}px Arial`; g.fillText('LICHTSPIELE NEONPLATZ', W / 2, H * 0.93); },
  (g, W, H) => { g.fillStyle = '#c4202c'; g.fillRect(0, 0, W, H); g.fillStyle = '#e8dcc3'; g.beginPath(); g.ellipse(W / 2, H * 0.47, W * 0.36, W * 0.36, 0, 0, 7); g.fill(); g.fillStyle = '#5b2a16'; g.beginPath(); g.moveTo(W * 0.36, H * 0.36); g.lineTo(W * 0.64, H * 0.36); g.lineTo(W * 0.6, H * 0.6); g.lineTo(W * 0.4, H * 0.6); g.fill(); g.lineWidth = W * 0.03; g.strokeStyle = '#5b2a16'; g.beginPath(); g.arc(W * 0.655, H * 0.45, W * 0.06, -1.4, 1.6); g.stroke();
    g.strokeStyle = '#ab8f77'; g.lineWidth = W * 0.014; for (const x of [0.44, 0.5, 0.56]) { g.beginPath(); g.moveTo(W * x, H * 0.34); g.bezierCurveTo(W * (x - 0.04), H * 0.31, W * (x + 0.04), H * 0.28, W * x, H * 0.24); g.stroke(); }
    g.fillStyle = '#fff4dd'; g.textAlign = 'center'; g.font = `italic bold ${W * 0.15}px Georgia`; g.fillText('Kranich', W / 2, H * 0.15); g.font = `bold ${W * 0.085}px Arial`; g.fillText('KAFFEE', W / 2, H * 0.84); g.font = `${W * 0.05}px Arial`; g.fillText('hält die Stadt wach', W / 2, H * 0.91); },
  (g, W, H) => { const v = g.createLinearGradient(0, 0, W, H); v.addColorStop(0, '#04303a'); v.addColorStop(1, '#0fa39a'); g.fillStyle = v; g.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(190,255,240,${0.7 - i * 0.07})`; g.lineWidth = 7; g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, H * (0.42 + i * 0.045) + Math.sin(x / W * 9 + i * 0.5) * H * 0.045); g.stroke(); }
    g.fillStyle = '#eafffa'; g.font = `bold ${W * 0.2}px Arial`; g.textAlign = 'left'; g.fillText('WELLE', W * 0.07, H * 0.2); g.fillText('97.4', W * 0.07, H * 0.96); g.font = `${W * 0.055}px Arial`; g.fillText('STADTFUNK EISENHAFEN', W * 0.075, H * 0.27); },
  (g, W, H) => { g.fillStyle = '#e3b21c'; g.fillRect(0, 0, W, H); g.fillStyle = '#15161a'; for (let i = -2; i < 9; i++) { g.beginPath(); g.moveTo(i * W / 6, H); g.lineTo((i + 0.5) * W / 6, H); g.lineTo((i + 1.1) * W / 6, H * 0.86); g.lineTo((i + 0.6) * W / 6, H * 0.86); g.fill(); } g.beginPath(); g.roundRect(W * 0.14, H * 0.5, W * 0.72, H * 0.17, 24); g.fill(); g.beginPath(); g.moveTo(W * 0.28, H * 0.5); g.lineTo(W * 0.38, H * 0.39); g.lineTo(W * 0.66, H * 0.39); g.lineTo(W * 0.76, H * 0.5); g.fill(); for (const x of [0.3, 0.7]) { g.fillStyle = '#15161a'; g.beginPath(); g.arc(W * x, H * 0.67, W * 0.085, 0, 7); g.fill(); g.fillStyle = '#e3b21c'; g.beginPath(); g.arc(W * x, H * 0.67, W * 0.04, 0, 7); g.fill(); }
    g.fillStyle = '#15161a'; g.textAlign = 'center'; g.font = `bold ${W * 0.2}px Arial`; g.fillText('TAXI 40', W / 2, H * 0.2); g.font = `bold ${W * 0.062}px Arial`; g.fillText('RUF UNS, SOLANG ES GEHT', W / 2, H * 0.29); },
];
/** Reklamebild; leucht > 0 = Leuchttafel mit sichtbarem Lampenraster. */
export function reklame(ctx, nr, b, h, pos, { leucht = 0, ry = 0 } = {}) {
  if (!geht(ctx)) return null; const W = 640, H = Math.round(W * h / b), n = nr % MOTIVE.length;
  return platte(ctx, flaeche(ctx.THREE, ['r', n, b, h, leucht].join(), W, H, (g) => { MOTIVE[n](g, W, H); if (leucht) { g.fillStyle = 'rgba(0,0,0,.34)'; for (let x = 0; x < W; x += 5) g.fillRect(x, 0, 1.5, H); for (let y = 0; y < H; y += 5) g.fillRect(0, y, W, 1.5); g.fillStyle = 'rgba(0,0,0,.82)'; let s = 7 + n * 13; const z = () => (s = (s * 48271) % 2147483647) / 2147483647; z(); z(); for (let i = 0; i < 6; i++) g.fillRect(Math.floor(z() * 8) * W / 8, Math.floor(z() * 9) * H / 9, W / 8, H / 9); } else schmutz(g, W, H, n * 77 + 9); }, leucht), b, h, pos, ry);
}
