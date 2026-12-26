// Anzeigen zum Geschehen im Battle Royale: Auftrag links oben, Balken beim Halten von E, Ansagen in der Bildmitte oben und Wegweiser in der Welt.
// Der Zustand steckt in src/game/geschehenClient.js, hier wird nur gezeichnet.
import { symbol } from './symbole.js';

const CSS = `
#auftrag{position:fixed;left:var(--hud-edge);top:var(--hud-edge);width:clamp(190px,27vmin,340px);padding:.7em .9em .8em;font-size:var(--hud-fs-3);line-height:1.25;border-radius:var(--rund-gross);background:var(--flaeche);text-shadow:none;transition:opacity var(--ruhig),transform var(--ruhig) var(--schwung)}
#auftrag[hidden]{display:block;opacity:0;transform:translateX(-1.2em)}
#auftrag header{display:flex;align-items:center;gap:.5em;font-weight:600;font-size:1.15em}#auftrag header .ww-symbol{width:1.35em;height:1.35em}#auftrag header time{margin-left:auto;font-variant-numeric:tabular-nums}#auftrag header time.knapp{color:var(--rot)}
#auftrag p{margin:.3em 0 .55em;color:var(--hud-text-dim)}#auftrag p b{color:var(--hud-text);font-weight:600}#auftrag .lohn{color:var(--gold);font-weight:600;white-space:nowrap}
#tatbar{position:fixed;left:50%;top:calc(50% + 78px);transform:translateX(-50%);width:clamp(210px,28vmin,400px);text-align:center;font-size:var(--hud-fs-3);font-weight:600}#tatbar[hidden]{display:none}#tatbar i{transition:none}#tatbar span{display:flex;justify-content:space-between;margin-bottom:.35em}
#ansage{position:fixed;left:50%;top:21%;transform:translateX(-50%);display:flex;align-items:center;gap:.8em;max-width:min(90vw,60em);padding:.6em 2.6em .65em;box-sizing:border-box;font-size:var(--hud-fs-3);background:linear-gradient(90deg,#08141a00,#08141ac2 16% 84%,#08141a00);opacity:0;transition:opacity .25s}#ansage.an{opacity:1}
#ansage .ww-symbol{width:2em;height:2em;--symbol-licht:var(--f)}#ansage b{font-size:var(--hud-fs-2);font-weight:600;line-height:1.1;white-space:nowrap}#ansage small{font-size:1em;line-height:1.2;color:var(--hud-text)}#ansage small:empty{display:none}
#muenzen{display:flex;align-items:center;gap:.3em;font-size:var(--hud-fs-2);color:var(--gold);transition:transform var(--ruhig) var(--feder)}#muenzen[hidden]{display:none}#muenzen b{font-weight:600;font-variant-numeric:tabular-nums}#muenzen .ww-symbol{width:1.1em;height:1.1em;--symbol-licht:currentColor}#muenzen.neu{transform:scale(1.18)}
#hud .drin{position:static;transform:none}#auftrag.drin[hidden]{display:none}#auftrag.drin{width:auto}
#wegweiser{position:fixed;inset:0;pointer-events:none}#wegweiser>div{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;font-size:var(--hud-fs-3);font-weight:600;line-height:1.1;white-space:nowrap;text-shadow:var(--hud-outline);will-change:transform}
#wegweiser .ww-symbol{width:1.7em;height:1.7em;filter:drop-shadow(0 0 2px #000);--symbol-licht:var(--c)}#wegweiser .rand{opacity:.8}
@media(max-width:820px){#ansage{padding-inline:1.2em}}`;

const zeit = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function createGeschehenHud({ THREE, hud, camera, esc }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const bau = (id, html = '', platz = '') => { const e = document.createElement('div'), ziel = platz && document.getElementById(platz); e.id = id; e.innerHTML = html; if (ziel) e.classList.add('drin'); (ziel || hud).appendChild(e); return e; }; // Ecken des HUD: feste Behälter, sonst frei gesetzt
  const weg = bau('wegweiser'), auf = bau('auftrag', '<header><span></span><b></b><time></time></header><p></p>', 'hud-auftrag'), tat = bau('tatbar', '<span><b></b><em></em></span><div class="ww-balken"><i></i></div>'), ans = bau('ansage', '<span></span><b></b><small></small>', 'hud-ereignis'), mz = bau('muenzen', symbol('haendler') + '<b></b>', 'hud-muenzen');
  auf.hidden = tat.hidden = mz.hidden = true; if (mz.parentNode === hud) document.getElementById('waffen')?.prepend(mz); ans.setAttribute('role', 'status'); tat.querySelector('em').style.fontStyle = 'normal';
  const schlange = []; let ansBis = 0, aufKey = '', aufZeit = '', tatText = '', tatZeit = ''; const zeiger = new Map(), v = new THREE.Vector3(), auge = new THREE.Vector3();
  const setze = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  return {
    /** Auftrag: { symbol, name, html, bis, lohn } oder null */
    auftrag(a, jetzt) {
      if (!a) { if (!auf.hidden) { auf.hidden = true; aufKey = ''; } return; }
      const key = a.symbol + a.html + a.lohn; if (key !== aufKey) { aufKey = key; const [h, p] = auf.children; h.children[0].innerHTML = symbol(a.symbol); h.children[1].textContent = a.name; p.innerHTML = `${a.html} <span class="lohn">${a.lohn} Münzen</span>`; }
      const z = zeit(a.bis - jetzt), t = auf.querySelector('time'); if (z !== aufZeit) { aufZeit = z; t.textContent = z; t.classList.toggle('knapp', a.bis - jetzt < 20000); if (auf.parentNode === hud) { const u = document.getElementById('teampanel')?.getBoundingClientRect().bottom; auf.style.top = u > 0 ? u + 8 + 'px' : ''; } } auf.hidden = false;
    },
    /** Wegmünzen, null = keine Anzeige */
    muenzen(n, plus = 0) { mz.hidden = n == null; if (n == null) return; mz.lastChild.textContent = n; if (plus > 0) { mz.classList.add('neu'); setTimeout(() => mz.classList.remove('neu'), 260); } },
    /** Balken beim Halten: Text, Anteil 0…1, Restzeit in ms; ohne Text weg */
    tat(text, k = 0, rest = 0) {
      if (!text) { if (!tat.hidden) tat.hidden = true; return; } if (text !== tatText) tat.querySelector('b').textContent = tatText = text; const z = (rest / 1000).toFixed(1).replace('.', ',') + ' s'; if (z !== tatZeit) tat.querySelector('em').textContent = tatZeit = z;
      tat.querySelector('i').style.width = (Math.min(1, k) * 100).toFixed(1) + '%'; tat.hidden = false;
    },
    /** Ansage: Symbol, Titel, Zusatz, Farbe. Mehrere laufen nacheinander. */
    ansage(sym, titel, text = '', farbe = 'var(--welt)', ms = 4200) { schlange.push([sym, titel, text, farbe, ms]); if (schlange.length > 3) schlange.shift(); },
    /** Wegweiser: [{ id, p: [x, y, z], symbol, farbe, text }] */
    zeige(l) {
      const W = innerWidth, H = innerHeight; if (l.length) camera.getWorldPosition(auge);
      for (const [id, z] of zeiger) if (!l.some(m => m.id === id)) { z.el.remove(); zeiger.delete(id); }
      for (const m of l) {
        let z = zeiger.get(m.id); if (!z) { z = { el: document.createElement('div') }; z.el.innerHTML = `${symbol(m.symbol)}<span></span>`; z.el.style.setProperty('--c', m.farbe); weg.appendChild(z.el); zeiger.set(m.id, z); }
        v.set(m.p[0], m.p[1] + (m.h ?? 1.6), m.p[2]); const d = v.distanceTo(auge); v.project(camera); const hinten = v.z > 1; let x = v.x * W / 2, y = -v.y * H / 2; if (hinten) { x = -x; y = -y; }
        const f = Math.max(Math.abs(x) / (W / 2 - 40), Math.abs(y) / (H / 2 - (y > 0 ? 150 : 90))), rand = hinten || f > 1; if (rand) { x /= Math.max(f, 1e-6); y /= Math.max(f, 1e-6); }
        z.el.style.transform = `translate(${(W / 2 + x).toFixed(1)}px,${(H / 2 + y).toFixed(1)}px) translate(-50%,-100%)`; if (rand !== z.rand) z.el.classList.toggle('rand', z.rand = rand); setze(z.el.lastChild, `${m.text ? m.text + ' ' : ''}${Math.round(d)} m`); const s = d < 5 ? 'hidden' : ''; if (z.s !== s) z.el.style.visibility = z.s = s;
      }
    },
    update() {
      const t = performance.now(); if (ansBis && t > ansBis) { ansBis = 0; ans.classList.remove('an'); this.pause = t + 300; }
      if (!ansBis && schlange.length && !(t < this.pause)) { const [sym, titel, text, farbe, ms] = schlange.shift(); ans.children[0].innerHTML = symbol(sym); ans.style.setProperty('--f', farbe); ans.children[1].innerHTML = esc(titel); ans.children[2].textContent = text; ans.classList.add('an'); ansBis = t + ms; }
    },
    leeren() { schlange.length = 0; ansBis = 0; ans.classList.remove('an'); this.auftrag(null); this.tat(''); this.zeige([]); this.muenzen(null); },
  };
}
