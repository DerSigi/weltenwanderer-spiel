// Debug-Menü „Leistung“ (F6): Aufzeichnung ein- und ausschalten, Zeit je Spielteil, letzte Ruckler, dazu eine kleine Anzeige im Spiel.
// Messung: src/game/messung.js. Auf einem Node-Server geht jeder Abschnitt als `leistung` an den Server, sonst bleibt alles hier und lässt sich speichern.
import { TEILE, ursache, ursacheText } from '../net/leistung.js';
import { schalter } from './menue.js';

const CSS = `#leistung{position:fixed;left:var(--hud-edge);top:calc(var(--hud-edge) + 1.4em);z-index:58;pointer-events:none;width:252px;padding:8px 10px;background:#07090bd9;color:var(--weiss);font:500 14px/1.35 var(--tech);font-variant-numeric:tabular-nums}
#leistung[hidden]{display:none}#leistung canvas{display:block;width:232px;height:44px;margin-bottom:5px}#leistung p{display:flex;justify-content:space-between;gap:8px;margin:0;white-space:nowrap}#leistung p span:first-child{overflow:hidden;text-overflow:ellipsis}#leistung .ruck{display:block;margin-top:4px;color:var(--bern2);white-space:normal}
#leistungSet .le-teile{width:100%;border-collapse:collapse;font-size:1.05em;margin-bottom:1.6em}#leistungSet .le-teile :is(td,th){padding:.32em 0 .32em 1em;border-top:1px solid var(--linie);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}#leistungSet .le-teile th{border:0;font-weight:500;font-size:.88em;color:var(--leise)}#leistungSet .le-teile :is(td,th):first-child{padding-left:0;text-align:left}
#leistungSet .le-ruck{margin:.4em 0 1.4em;padding:0;list-style:none;font-size:1.05em}#leistungSet .le-ruck li{display:grid;grid-template-columns:5em 5em 1fr;gap:1em;padding:.32em 0;border-top:1px solid var(--linie);font-variant-numeric:tabular-nums}#leistungSet .le-ruck small{color:var(--leise);font-size:.92em}#leistungSet .zahlen{margin:1.3em 0 1.4em}`;
const zahl = (v, n = 1) => (+v || 0).toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n });
const merke = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* ohne Speicher */ } }, gemerkt = (k) => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };

/** senden(m) → true, wenn der Server das Protokoll annimmt (Node-Server, beigetreten). */
export function createLeistung({ messung, menue, esc, senden }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const feld = document.createElement('div'); feld.id = 'leistung'; feld.hidden = true; feld.setAttribute('aria-hidden', 'true'); feld.innerHTML = '<canvas width="464" height="88"></canvas><div></div>'; document.body.appendChild(feld);
  const el = document.createElement('section'); el.id = 'leistungSet';
  el.innerHTML = `<h2>Leistung</h2>${schalter('an', 'Leistung aufzeichnen', 'Misst Bildrate, Ruckler und die Zeit je Spielteil. Auf dem Online-Server gehen die Werte mit Name, Grafikkarte und Position an den Server.')}
    ${schalter('feld', 'Messwerte im Spiel anzeigen', 'Verlauf der Bilder, teuerste Teile und der letzte Ruckler, oben links.')}
    <div class="le-inhalt"></div><button type="button" class="knopf">Protokoll speichern</button>`;
  const inhalt = el.querySelector('.le-inhalt'), knopf = el.querySelector('.knopf'), c = feld.querySelector('canvas').getContext('2d'), text = feld.lastElementChild;
  let zeigen = gemerkt('ww-leistung-feld'), uhr = 0, gesendet = 0;

  messung.beiAbschnitt = (f) => { if (senden({ t: 'leistung', sitzung: messung.sitzung, geraet: messung.geraet, f })) gesendet++; };
  function setze(an, neuFeld) { zeigen = neuFeld; messung.schalte(an); feld.hidden = !(an && zeigen); merke('ww-leistung', an); merke('ww-leistung-feld', zeigen); takt(); }
  function takt() { clearInterval(uhr); uhr = messung.an && (zeigen || !el.hidden) ? setInterval(zeichne, 500) : 0; if (uhr) zeichne(); else if (!el.hidden) fuelle(); }
  function zeichne() { if (!feld.hidden) kurz(); if (!el.hidden) fuelle(); }

  /** Laufender Abschnitt, in den ersten Sekunden danach der letzte fertige */
  function stand() {
    const A = messung.A; if (A.dauer < 2000) return messung.verlauf.at(-1) || null;
    const n = A.dts.length, d = [...A.dts].sort((a, b) => a - b), je = (s, m, k) => Object.fromEntries(Object.keys(TEILE).map((t, i) => [t, [s[i + 1] / Math.max(1, k), m[i + 1]]]).filter(x => x[1][1] > 0.05));
    return { fps: Math.round(n * 1000 / A.dauer), p50: d[n >> 1], p99: d[Math.floor(n * 0.99)], teile: je(A.cpu, A.cpuMax, n), gpu: A.gpuN ? je(A.gpu, A.gpuMax, A.gpuN) : {}, ruckler: A.ruckler };
  }
  const summe = (o) => Object.values(o).reduce((s, v) => s + v[0], 0), hatGpu = (s) => Object.keys(s.gpu).length > 0;
  function kurz() {
    c.clearRect(0, 0, 464, 88); const n = Math.min(messung.dtN, 116);
    c.fillStyle = '#ece7db40'; for (const ms of [16.7, 33.3]) c.fillRect(0, 88 - ms * 1.7, 464, 1); // Linien bei 60 und 30 FPS
    for (let i = 0; i < n; i++) { const dt = messung.dts[(messung.dtN - n + i) % 120], h = Math.min(88, dt * 1.7); c.fillStyle = dt > 34 ? '#e8483b' : dt > 20 ? '#e8a33b' : '#ece7db'; c.fillRect(464 - (n - i) * 4, 88 - h, 3, h); }
    const s = stand(); if (!s) { text.innerHTML = '<p>Messung läuft an</p>'; return; }
    const top = Object.entries(TEILE).map(([t, name]) => [name, Math.max(s.teile[t]?.[0] || 0, s.gpu[t]?.[0] || 0)]).sort((a, b) => b[1] - a[1]).slice(0, 3), r = messung.letzte[0];
    text.innerHTML = `<p><span>Bild</span><span>${zahl(s.p50)} ms</span></p><p><span>Prozessor</span><span>${zahl(summe(s.teile))} ms</span></p><p><span>Grafikkarte</span><span>${hatGpu(s) ? `${zahl(summe(s.gpu))} ms` : 'keine Angabe'}</span></p>` +
      top.map(([name, ms]) => `<p><span>${name}</span><span>${zahl(ms)} ms</span></p>`).join('') + (r ? `<span class="ruck">Ruckler vor ${zahl((Date.now() - r.um) / 1000, 0)} s: ${zahl(r.ms, 0)} ms, ${esc(ursacheText(r.grund))}</span>` : '');
  }
  function fuelle() {
    el.querySelector('[data-c=an]').checked = messung.an; el.querySelector('[data-c=feld]').checked = messung.an && zeigen; knopf.hidden = !messung.verlauf.length;
    const s = stand(); if (!s) { inhalt.innerHTML = `<p class="me-text">${messung.an ? 'Messung läuft an, die ersten Werte kommen nach wenigen Sekunden.' : 'Einschalten, eine Runde spielen und hier nachsehen. Die Wahl bleibt gemerkt.'}</p>`; return; }
    const teile = Object.keys(TEILE).filter(t => s.teile[t] || s.gpu[t]).sort((a, b) => Math.max(s.teile[b]?.[0] || 0, s.gpu[b]?.[0] || 0) - Math.max(s.teile[a]?.[0] || 0, s.gpu[a]?.[0] || 0)), ms = (v) => (v ? `${zahl(v[0], 2)} ms` : '–');
    inhalt.innerHTML = `<div class="zahlen"><div><b>${s.fps}</b><small>Bilder pro Sekunde</small></div><div><b>${zahl(1000 / s.p99, 0)}</b><small>in den langsamsten 1 %</small></div><div><b>${messung.letzte.filter(r => Date.now() - r.um < 60000).length}</b><small>Ruckler in der letzten Minute</small></div></div>
      <table class="le-teile"><tr><th>Mittel je Bild</th><th>Prozessor</th><th>Grafikkarte</th></tr>${teile.map(t => `<tr><td>${TEILE[t]}</td><td>${ms(s.teile[t])}</td><td>${ms(s.gpu[t])}</td></tr>`).join('')}</table>
      ${messung.letzte.length ? `<h3>Letzte Ruckler</h3><ul class="le-ruck">${messung.letzte.slice(0, 8).map(r => `<li><span>${new Date(r.um).toLocaleTimeString('de-DE')}</span><b>${zahl(r.ms, 0)} ms</b><span>${esc(ursacheText(ursache(r)))}${r.ereignis ? ` <small>${esc(r.ereignis)}</small>` : ''}</span></li>`).join('')}</ul>` : ''}
      <p class="me-text">${gesendet ? `${gesendet} Abschnitte an den Server geschickt.` : 'Die Werte bleiben auf diesem Gerät, bis du auf dem Online-Server spielst.'}</p>`;
  }
  el.addEventListener('input', (e) => { const k = e.target.dataset.c, v = e.target.checked; if (k === 'an') setze(v, zeigen); if (k === 'feld') setze(messung.an || v, v); });
  knopf.addEventListener('click', () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ geraet: messung.geraet, abschnitte: messung.verlauf }, null, 1)], { type: 'application/json' }));
    a.download = 'weltenwanderer-leistung.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  const bereich = menue.bereich({ id: 'leistung', name: 'Leistung', taste: 'F6', el, auf: takt, zu() { setTimeout(takt); } });
  setze(gemerkt('ww-leistung'), zeigen);
  return bereich;
}
