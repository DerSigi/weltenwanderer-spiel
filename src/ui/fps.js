// Bildrate als kleine Zahl oben links, in Lobby und Spiel. Schalter im Menü unter „Grafik“ (F4), gemerkt in localStorage `ww-fps`.
const CSS = `#fps{position:fixed;left:var(--hud-edge);top:2px;z-index:58;pointer-events:none;font:600 clamp(12px,1.35vmin,18px)/1.2 var(--tech);font-variant-numeric:tabular-nums;color:var(--weiss);text-shadow:var(--hud-outline);opacity:.85}
#fps[hidden]{display:none}#fps.mittel{color:var(--bern2)}#fps.niedrig{color:var(--rot)}`;
const TAKT = 500; // ms zwischen zwei Anzeigen

/** gezeichnet() = Zähler der gezeichneten Bilder. Mit Bildratengrenze sind das weniger, als der Bildschirm anfordert. */
export function createFps(gezeichnet) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'fps'; el.hidden = true; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el);
  let an = true, lauf = 0, bilder = 0, start = 0, seit = 0; try { an = localStorage.getItem('ww-fps') !== '0'; } catch { /* ohne Speicher */ }
  function messen(t) {
    lauf = requestAnimationFrame(messen); if (!seit) { seit = t; start = gezeichnet(); return; } bilder = gezeichnet() - start;
    const d = t - seit; if (d < TAKT) return;
    if (d < TAKT * 4 || bilder > 2) { const f = Math.round(bilder * 1000 / d); el.textContent = `${f} FPS`; el.className = f < 30 ? 'niedrig' : f < 50 ? 'mittel' : ''; } // sonst war der Tab im Hintergrund
    start = gezeichnet(); seit = t;
  }
  function setze(neu) {
    an = !!neu; el.hidden = !an; seit = 0; cancelAnimationFrame(lauf); lauf = an ? requestAnimationFrame(messen) : 0;
  }
  setze(an);
  return { isOn: () => an, setze(neu) { setze(neu); try { localStorage.setItem('ww-fps', an ? '1' : '0'); } catch { /* ohne Speicher */ } } };
}
