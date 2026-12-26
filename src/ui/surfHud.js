// Anzeige im Surf-Parcours: Weite, Tempo, Etappe, Kurzhilfe und Tabelle. Nutzt die HUD-Variablen aus index.template.html.
import { kbd } from '../game/tasten.js';
import { BONUS } from '../game/surfStrecke.js';
const CSS = `
#surf{display:none}#surf.an{display:block}#surf .oben{position:fixed;left:50%;top:calc(var(--hud-edge,12px) + var(--hud-fs-3)*2.35 + .55em);transform:translateX(-50%);text-align:center;padding:6px 60px 8px;background:linear-gradient(90deg,#08141a00,#08141ab0 20% 80%,#08141a00);font-variant-numeric:tabular-nums}
#surf .weite{display:block;font:800 clamp(26px,4.6vmin,52px)/1.05 var(--titel);letter-spacing:-.02em}#surf .neben{display:flex;gap:18px;justify-content:center;font-size:var(--hud-fs-3);color:var(--hud-text-dim);margin-top:3px}#surf .neben b{color:var(--hud-text);font-weight:600}#surf .neben .neu b{color:var(--welt-hell)}#surf .neben .geist b{color:#cf9bff}
#surf .tempo{position:fixed;left:50%;bottom:19%;transform:translateX(-50%);text-align:center;font-variant-numeric:tabular-nums;text-shadow:var(--hud-outline,0 0 3px #000)}#surf .tempo b{display:block;font:800 clamp(22px,3.6vmin,42px)/1 var(--titel);letter-spacing:-.02em}#surf .tempo small{font-size:var(--hud-fs-3);color:var(--hud-text-dim)}
#surf .hilfe{position:fixed;left:50%;top:21%;transform:translateX(-50%);max-width:min(600px,90vw);text-align:center;font-size:var(--hud-fs-2);line-height:1.6;padding:12px 40px;background:linear-gradient(90deg,#08141a00,#08141ac0 14% 86%,#08141a00);transition:opacity .5s}#surf .hilfe.weg{opacity:0}#surf .hilfe b{display:block;font-size:clamp(24px,4vmin,44px);font-weight:600;line-height:1.2}#surf .hilfe em{font-style:normal;color:var(--welt-hell);font-weight:600}
#surf .gabel{position:fixed;left:50%;top:calc(var(--hud-edge,12px) + 130px);transform:translateX(-50%);display:flex;gap:36px;font-size:var(--hud-fs-2);font-weight:600;white-space:nowrap;text-shadow:var(--hud-outline,0 0 3px #000)}#surf .gabel:empty{display:none}#surf .gabel .leicht{color:#6fe58f}#surf .gabel .schwer{color:#ff6b5e}
#hud.surf :is(#modus,#shwrap,#zustand .neben,#gearlist,#minimap,#poiName){display:none!important}`;
const meter = (n) => `${Math.floor(n).toLocaleString('de-DE')} m`;

export function createSurfHud({ hud, esc }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); const el = document.createElement('div'); el.id = 'surf'; el.innerHTML = '<div class="oben"><span class="weite"></span><div class="neben"></div></div><div class="tempo"><b></b><small>km/h</small></div><div class="hilfe"></div><div class="gabel"></div>'; hud.appendChild(el);
  const q = (s) => el.querySelector(s), weite = q('.weite'), neben = q('.neben'), tempo = q('.tempo b'), hilfe = q('.hilfe'), gabel = q('.gabel'), alt = new Map(), setze = (e, h) => { if (alt.get(e) !== h) { alt.set(e, h); e.innerHTML = h; } };
  const tabelle = (m, ich, name) => `<div class="modustabelle"><table><tr><th>Spieler</th><th>Weite</th><th>Ohne Sturz</th><th>Etappe</th><th>Stürze</th></tr>${m.stand.l.slice().sort((a, b) => b[1] - a[1] || a[3] - b[3]).map(z => `<tr class="${z[0] === ich ? 'ich' : ''}"><td>${esc(name(z[0]))}</td><td>${meter(z[1])}</td><td>${meter(z[2])}</td><td>${z[4] + 1}</td><td>${z[3]}</td></tr>`).join('')}</table></div>`;
  return {
    tabelle, aus() { el.classList.remove('an'); hud.classList.remove('surf', 'modus'); },
    /** d: { lauf, geist (Meter Vorsprung des Geists oder null), etappe, rekord, vor (Sekunden bis zum Start), hilfe, gabel (schwer ist rechts?; null = keine Gabelung voraus), tab, m, ich, name } */
    update(d) {
      hud.classList.add('modus', 'surf'); el.classList.add('an'); const l = d.lauf, neu = l.serie > 50 && l.serie >= d.rekord;
      setze(weite, meter(l.ort)); setze(neben, `<span>Etappe <b>${d.etappe + 1}</b></span><span class="${neu ? 'neu' : ''}">Ohne Sturz <b>${meter(l.serie)}</b></span><span>Rekord <b>${meter(d.rekord)}</b></span>${d.geist == null ? '' : `<span class="geist">Geist <b>${d.geist === 0 ? 'gleichauf' : `${meter(Math.abs(d.geist))} ${d.geist > 0 ? 'vor dir' : 'hinter dir'}`}</b></span>`}`); setze(tempo, String(Math.round(l.tempo * 3.6)));
      const leicht = '<span class="leicht">leicht</span>', schwer = `<span class="schwer">schwer, +${BONUS} m</span>`; setze(gabel, d.gabel == null ? '' : (d.gabel ? [leicht, schwer] : [schwer, leicht]).map((s, i) => `<div>${i ? `${s} →` : `← ${s}`}</div>`).join(''));
      hilfe.classList.toggle('weg', !d.hilfe && d.vor <= 0);
      if (d.vor > 0 || d.hilfe) setze(hilfe, `<b>${d.vor > 0 ? Math.ceil(d.vor) : 'Los'}</b>Lauf durch das Tor. Auf der Schräge <em>nicht</em> ${kbd('KeyW')} drücken: links vom First ${kbd('KeyD')}, rechts vom First ${kbd('KeyA')} halten und mit der Maus lenken.<br>Vor <em>roten Sperren</em> auf der Schräge tiefer oder höher fahren.<br>${kbd('Space')} halten hüpft von selbst, ${kbd('KeyI')} dreht das Messer, ${kbd('KeyG')} setzt dich zurück.`);
      if (d.tab) setze(document.getElementById('scoreboard'), '<h3>Surf</h3>' + tabelle(d.m, d.ich, d.name));
    },
  };
}
