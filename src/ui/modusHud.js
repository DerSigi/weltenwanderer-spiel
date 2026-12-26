// Anzeigen der Spielarten: Punktestand oben, Zielmarken im Bild, Wiedereinstieg mit Ausrüstungswahl, Tabelle (Tab und Rundenende).
// Nutzt die HUD-Variablen aus index.template.html und passt sich so dem Menü-Design an.
import * as THREE from 'three';
import { WEAPONS } from '../game/weapons.js';
import { KLASSEN, LEITER, modusById } from '../net/modi.js';

export const WIR = '#6db3ee', GEGNER = '#e8604c', NIEMAND = '#d8d2c4';
const CSS = `
#modus{display:none;flex-direction:column;align-items:center;gap:.3em;padding:.3em 3em .4em;background:linear-gradient(90deg,#07141a00,#07141aa6 18% 82%,#07141a00);font-variant-numeric:tabular-nums}
#modus.an{display:flex}#modus .reihe{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:14px}
#modus .seite{display:flex;align-items:center;gap:10px;min-width:clamp(96px,13vmin,150px)}#modus .seite.r{flex-direction:row-reverse}
#modus .zahl{font:800 calc(var(--hud-fs-1)*.86)/1 var(--titel);letter-spacing:-.02em;color:var(--f)}
#modus .balken{flex:1;height:4px;border-radius:2px;background:#050f1499;overflow:hidden}#modus .balken i{display:block;height:100%;background:var(--f);transition:width .3s}#modus .r .balken i{margin-left:auto}
#modus .mitte{text-align:center;font-size:var(--hud-fs-3);color:var(--hud-text-dim);line-height:1.15}#modus .mitte b{display:block;font-size:calc(var(--hud-fs-2)*1.15);font-weight:700;color:var(--hud-text)}#modus .mitte b.knapp{color:${GEGNER}}
#modus .lage{display:flex;gap:16px;font-size:var(--hud-fs-3);font-weight:600}#modus .lage span{color:var(--f,var(--hud-text))}#modus .lage:empty{display:none}
.zielmarke{position:fixed;left:0;top:0;display:none;flex-direction:column;align-items:center;font:600 var(--hud-fs-3)/1.15 var(--tech);color:var(--f);text-shadow:var(--hud-outline,0 0 3px #000);white-space:nowrap}
.zielmarke i{width:20px;height:20px;box-sizing:border-box;margin-bottom:3px;display:grid;place-items:center;transform:rotate(45deg);background:#07141acc;border:2px solid var(--f);border-radius:3px}.zielmarke i b{transform:rotate(-45deg);font-weight:700;font-size:12px;color:var(--f)}.zielmarke small{font-size:.86em;color:#fff;font-weight:500}
#einstieg{display:none;position:fixed;left:50%;bottom:calc(var(--hud-edge,12px) + 40px);transform:translateX(-50%);text-align:center;font-size:var(--hud-fs-2)}#einstieg.an{display:block}
#einstieg p{margin:0 0 .5em;font:800 calc(var(--hud-fs-1)*.8)/1.1 var(--titel);letter-spacing:-.02em}#einstieg ul{display:flex;gap:6px;margin:0;padding:0;list-style:none}#einstieg li{min-width:112px;padding:8px 10px;background:var(--hud-bg-strong,#0a171ebf);border-radius:var(--rund);text-align:left;font-size:var(--hud-fs-3);color:var(--hud-text-dim);line-height:1.3}
#einstieg li b{display:block;color:var(--hud-text);font-size:var(--hud-fs-2);font-weight:600}#einstieg li.an{box-shadow:inset 0 3px 0 var(--welt)}#einstieg li kbd{float:right}
#vorlauf{display:none;position:fixed;left:50%;top:36%;transform:translate(-50%,-50%);text-align:center;font-size:var(--hud-fs-2);max-width:min(560px,90vw)}#vorlauf.an{display:block}#vorlauf b{display:block;font:800 clamp(24px,4vmin,48px)/1.15 var(--titel);letter-spacing:-.02em}#vorlauf em{display:block;font-style:normal;font:800 clamp(40px,8vmin,90px)/1.2 var(--titel);color:var(--welt-hell)}
.modustabelle{display:grid;gap:4px 26px;text-align:left;text-transform:none;letter-spacing:.02em;color:var(--hud-text);font-size:var(--hud-fs-3);font-weight:500;min-width:min(420px,86vw)}.modustabelle.zwei{grid-template-columns:1fr 1fr;min-width:min(720px,92vw)}
.modustabelle table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;align-self:start}.modustabelle caption{text-align:left;color:var(--f);font-size:var(--hud-fs-2);font-weight:600;padding-bottom:4px}.modustabelle th{font-weight:400;color:var(--hud-text-dim);text-align:right;padding:2px 0 4px 14px}.modustabelle th:first-child,.modustabelle td:first-child{text-align:left;padding-left:8px}
.modustabelle td{padding:4px 0 4px 14px;text-align:right;border-top:1px solid #ffffff17}.modustabelle tr.ich td{background:#ffffff14;color:#fff;font-weight:600}.modustabelle tr.raus td{opacity:.55}
#endtabelle .modustabelle:has(tr:nth-child(9)) td{padding-block:1px}@media(max-height:640px){#endtabelle{max-height:34vh;overflow:auto}}
#hud.modus :is(#topbar,#outzone,#medlist,#synlist),#hud.modus:not(.kauf) :is(#shwrap,#zustand .neben,#gearlist){display:none!important}
#modus .leben{display:flex;gap:4px;flex:1}#modus .r .leben{flex-direction:row-reverse}#modus .leben i{width:clamp(9px,1.25vmin,18px);height:clamp(9px,1.25vmin,18px);background:var(--f)}#modus .leben i.tot{background:#e6f1ec2e}
#hud.modus #death{top:max(24%,calc(var(--hud-edge) + 128px))}#hud.modus #scoreboard{min-width:0;width:max-content;max-width:94vw;top:max(20%,calc(var(--hud-edge) + 124px))}#hud.modus #scoreboard .modustabelle{border:0;padding:0}#hud.modus #scoreboard div{border:0}#hud.kauf .modustabelle td:first-child{white-space:nowrap}#hud.kauf:has(#scoreboard[style*=block]) #death{visibility:hidden}
@media(max-width:700px){#einstieg li{min-width:0;padding:6px}#einstieg li span{display:none}.modustabelle.zwei{grid-template-columns:1fr}}`;

const zeit = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const v = new THREE.Vector3();

/** kopf(id) = kleines Profilbild vor dem Namen in der Tabelle */
export function createModusHud({ hud, camera, esc, kopf: gesicht = () => '' }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const bau = (id, tag = 'div', wo) => { const e = document.createElement(tag); e.id = id; const o = wo && document.getElementById(wo); if (o) o.insertBefore(e, document.getElementById('hud-ereignis')); else hud.appendChild(e); return e; };
  const oben = bau('modus', 'div', 'hud-oben'), einstieg = bau('einstieg'), vorlauf = bau('vorlauf'), marken = []; const alt = new Map();
  const setze = (el, html) => { if (alt.get(el) !== html) { alt.set(el, html); el.innerHTML = html; } };
  const farbe = (m, team, ich) => !team ? NIEMAND : team === ich.team ? WIR : GEGNER;

  function standBombe(m, ich, now, lebt) {
    const r = m.runde, rest = r.phase === 'kauf' ? m.t0 - now : m.bis - now, gelegt = m.bombe.st === 'gelegt' && r.phase === 'kampf', eigen = r.angriff === ich.team;
    const team = (t) => m.stand.l.filter(z => z[5] === t), punkte = (t) => `<span class="leben">${team(t).map(z => lebt(z[0])).sort((a, b) => b - a).map(l => `<i class="${l ? '' : 'tot'}"></i>`).join('')}</span>`;
    const seite = (t, f, rechts) => `<div class="seite${rechts ? ' r' : ''}" style="--f:${f}"><span class="zahl">${m.stand.p[t] || 0}</span>${punkte(t)}</div>`;
    const uhr = r.phase === 'nach' ? 'Ende' : gelegt ? 'Platz ' + m.bombe.platz : zeit(rest), lage = r.phase === 'kauf' ? `<span>Einkaufen</span>` : gelegt ? `<span style="--f:${eigen ? WIR : GEGNER}">Der Sprengsatz ist scharf</span>` : `<span>${eigen ? 'Ihr greift an' : 'Ihr verteidigt'}</span>`;
    setze(oben, `<div class="reihe">${seite(ich.team, WIR)}<div class="mitte"><b class="${gelegt || r.phase === 'kampf' && rest < 20000 ? 'knapp' : ''}">${uhr}</b>Runde ${r.nr}</div>${seite(3 - ich.team, GEGNER, true)}</div><div class="lage">${lage}</div>`);
  }
  function standWelle(m, ich, now, kauf) {
    const w = m.welle, pause = w.phase === 'pause', rest = w.ab - now, anteil = pause ? 0 : w.rest / Math.max(1, w.gesamt);
    const lage = !pause ? `<span>${w.rest === 1 ? 'Noch ein Zombie' : `Noch ${w.rest} Zombies`}</span>` : !w.nr ? '<span>Gleich geht es los</span>' : ich.alive ? `<span>${kauf.bereit ? 'Du bist bereit' : '<kbd>Enter</kbd> bereit'}${w.von > 1 ? `, ${w.bereit} von ${w.von}` : ''}</span>` : '';
    setze(oben, `<div class="mitte"><b class="${pause && rest < 5000 ? 'knapp' : ''}">${pause ? zeit(rest) : 'Welle ' + w.nr}</b>${pause ? `bis Welle ${w.nr + 1}` : `<span class="balken" style="--f:${GEGNER};display:block;width:clamp(150px,22vmin,260px);margin:7px 0 2px"><i style="width:${(anteil * 100).toFixed(1)}%"></i></span>`}</div><div class="lage">${lage}</div>`);
  }
  function stand(m, ich, now, namen) {
    const def = modusById(m.id), rest = m.bis - now, mitte = `<div class="mitte"><b class="${rest < 30000 ? 'knapp' : ''}">${zeit(Math.min(rest, m.bis - m.t0))}</b>${esc(def.name)}</div>`;
    const seite = (n, anteil, f, r) => `<div class="seite${r ? ' r' : ''}" style="--f:${f}"><span class="zahl">${n}</span><span class="balken"><i style="width:${Math.min(100, anteil * 100).toFixed(1)}%"></i></span></div>`;
    let lage = '';
    if (m.raub) {
      const r = m.raub, angriff = ich.team === 1, anzahl = r.saecke.filter(s => s.st === 'wagen').length;
      const boden = r.saecke.find(s => s.st === 'liegt');
      const auftrag = r.streit ? 'Tresor umkämpft' : r.bis ? `Tresor öffnet in ${zeit(r.bis - now)}` :
        !r.offen ? (angriff ? '5 s im goldenen Kreis bleiben' : 'Tresor verteidigen') :
        r.saecke.some(s => s.by === ich.id) ? 'Mit Beute zum Fluchtwagen' :
        boden ? `${angriff ? 'Aufheben' : 'Sicherstellen'} · ${zeit(boden.bis - now)}` :
        r.saecke.some(s => s.by) ? (angriff ? 'Flucht decken' : 'Flucht stoppen') : (angriff ? 'Geldsack holen' : 'Beute bewachen');
      setze(oben, `<div class="reihe"><div class="zahl" style="--f:${WIR}">${angriff ? 'Räuber' : 'Wache'}</div>${mitte}<div class="zahl" style="--f:#ffce62">${anzahl}/${m.ziel} verladen</div></div><div class="lage"><span>${auftrag}</span></div>`);
    } else if (m.teams) {
      const a = m.stand.p[ich.team] || 0, b = m.stand.p[3 - ich.team] || 0;
      if (m.flaggen) lage = m.flaggen.slice().sort(f => f.team === ich.team ? -1 : 1).map(f => { const eigen = f.team === ich.team; return `<span style="--f:${eigen ? WIR : GEGNER}">${eigen ? 'Eure Flagge' : 'Gegnerflagge'}: ${f.st === 'heim' ? 'am Platz' : f.st === 'liegt' ? 'liegt am Boden' : f.by === ich.id ? 'du trägst sie' : esc(namen(f.by))}</span>`; }).join('');
      if (m.huegel) { const h = m.huegel; lage = `<span style="--f:${h.streit ? '#fff' : farbe(m, h.team, ich)}">Hügel ${h.streit ? 'umkämpft' : !h.team ? 'frei' : h.team === ich.team ? 'gehört euch' : 'gehört dem Gegner'}</span><span>wandert in ${zeit(h.bis - now)}</span>`; }
      if (m.orte) lage = m.orte.map(o => `<span style="--f:${farbe(m, o.team, ich)}">${o.name}${o.k > 0 ? ` ${Math.round(o.k * 100)} %` : ''}</span>`).join('');
      setze(oben, `<div class="reihe">${seite(a, a / m.ziel, WIR)}${mitte}${seite(b, b / m.ziel, GEGNER, true)}</div><div class="lage">${lage}</div>`);
    } else {
      const l = sortiert(m), ichZ = l.find(z => z[0] === ich.id) || [ich.id, 0, 0, 0, 0], erster = l.find(z => z[0] !== ich.id), platz = l.indexOf(ichZ) + 1;
      if (m.id === 'gungame') { const s = Math.min(ichZ[4], LEITER.length - 1), n = LEITER[s + 1]; lage = `<span>Stufe ${s + 1} von ${LEITER.length}: ${esc(WEAPONS[LEITER[s]].name)}</span><span style="--f:var(--hud-text-dim)">${n ? 'danach ' + esc(WEAPONS[n].name) : 'letzte Waffe'}</span>`; }
      else lage = `<span>Platz ${platz || 1} von ${l.length}</span>${erster ? `<span style="--f:${GEGNER}">${platz === 1 ? 'Verfolger' : 'Spitze'}: ${esc(namen(erster[0]))}</span>` : ''}`;
      setze(oben, `<div class="reihe">${seite(ichZ[1], ichZ[1] / m.ziel, WIR)}${mitte}${seite(erster ? erster[1] : 0, (erster ? erster[1] : 0) / m.ziel, GEGNER, true)}</div><div class="lage">${lage}</div>`);
    }
  }
  const sortiert = (m) => m.stand.l.slice().sort((a, b) => b[1] - a[1] || b[2] - a[2] || a[3] - b[3]);

  let geldstand = new Map();
  /** Tabelle aller Spieler. team(id) → Teamnummer */
  function tabelle(m, ich, namen, team) {
    const kopf = m.id === 'gungame' ? 'Stufe' : 'Punkte', l = sortiert(m), geld = m.id === 'zombies' || m.id === 'bombe' && m.runde.phase !== 'nach' ? geldstand : new Map();
    const eine = (zeilen, titel, f) => `<table style="--f:${f}">${titel ? `<caption>${titel}</caption>` : ''}<tr><th>Spieler</th>${m.id === 'dm' ? '' : `<th>${kopf}</th>`}<th>Abschüsse</th><th>Tode</th></tr>${zeilen.map(z => `<tr class="${z[0] === ich.id ? 'ich' : ''}"><td>${gesicht(z[0])}${esc(namen(z[0]))}${geld.has(z[0]) ? ` <small>${geld.get(z[0]).toLocaleString('de-DE')} Sold</small>` : ''}</td>${m.id === 'dm' ? '' : `<td>${m.id === 'gungame' ? Math.min(z[4] + 1, LEITER.length) : z[1]}</td>`}<td>${z[2]}</td><td>${z[3]}</td></tr>`).join('')}</table>`;
    if (m.welle) return `<div class="modustabelle">${eine(l, 'Euer Team', WIR)}</div>`;
    if (!m.teams) { // ab elf Leuten zwei Spalten, damit alle ins Bild passen
      const h = l.length > 10 ? Math.ceil(l.length / 2) : 0;
      return h ? `<div class="modustabelle zwei">${eine(l.slice(0, h), '', WIR)}${eine(l.slice(h), '', WIR)}</div>` : `<div class="modustabelle">${eine(l, '', WIR)}</div>`;
    }
    if (m.raub) {
      const seite = t => eine(l.filter(z => z[5] === t), t === 1 ? `Räuber · ${m.stand.p[1]}/${m.ziel} verladen` : 'Wache', farbe(m, t, ich));
      return `<div class="modustabelle zwei">${seite(ich.team)}${seite(3 - ich.team)}</div>`;
    }
    return `<div class="modustabelle zwei">${eine(l.filter(z => team(z[0]) === ich.team), `Dein Team · ${m.stand.p[ich.team] || 0}`, WIR)}${eine(l.filter(z => team(z[0]) !== ich.team), `Gegner · ${m.stand.p[3 - ich.team] || 0}`, GEGNER)}</div>`;
  }

  /** Marken im Bild: liste = [{ p:[x,y,z], f, text, zeichen }]; außerhalb des Blickfelds an den Rand geklemmt. */
  function zielmarken(liste, pos) {
    while (marken.length < liste.length) { const e = document.createElement('div'); e.className = 'zielmarke'; hud.appendChild(e); marken.push(e); }
    marken.forEach((e, i) => {
      const z = liste[i]; if (!z) { e.style.display = 'none'; return; }
      v.set(z.p[0], z.p[1] + 2.4, z.p[2]); const weit = Math.hypot(z.p[0] - pos.x, z.p[2] - pos.z); v.project(camera);
      let x = v.x, y = v.y; if (v.z > 1) { x = -x; y = -y; const k = 1 / Math.max(Math.abs(x), 0.05); x *= k * 1.2; y = Math.max(-0.5, Math.min(0.5, y)); }
      x = Math.max(-0.9, Math.min(0.9, x)); y = Math.max(-0.66, Math.min(0.62, y));
      e.style.display = 'flex'; e.style.setProperty('--f', z.f); e.style.transform = `translate(${((x + 1) / 2 * innerWidth).toFixed(0)}px,${((1 - y) / 2 * innerHeight).toFixed(0)}px) translate(-50%,-100%)`;
      e.style.opacity = Math.hypot(x, y * 0.6) < 0.1 ? 0.35 : 0.9; // Fadenkreuz frei halten
      setze(e, `<i><b>${z.zeichen || ''}</b></i>${esc(z.text)}<small>${Math.round(weit)} m</small>`);
    });
  }

  return {
    tabelle,
    ausblenden() { hud.classList.remove('modus'); for (const e of [oben, einstieg, vorlauf]) e.classList.remove('an'); for (const e of marken) e.style.display = 'none'; },
    update({ m, kauf, lebt, ich, now, phase, namen, team, klasse, wieder, tab, marken: ziele, pos }) {
      const bombe = m.id === 'bombe'; hud.classList.add('modus'); oben.classList.toggle('an', true); if (kauf) geldstand = kauf.geld; if (bombe) standBombe(m, ich, now, lebt); else if (m.welle) standWelle(m, ich, now, kauf); else stand(m, ich, now, namen);
      const def = modusById(m.id), vor = bombe ? 0 : m.t0 - now; vorlauf.classList.toggle('an', vor > 0 && phase === 'match');
      if (vor > 0) setze(vorlauf, `<b>${esc(def.name)}</b>${esc(def.kurz)}<em>${Math.ceil(vor / 1000)}</em>`);
      const tot = !ich.alive && phase === 'match' && wieder > 0; einstieg.classList.toggle('an', tot);
      if (tot) setze(einstieg, `<p>Wiedereinstieg in ${Math.max(0, Math.ceil((wieder - now) / 1000))}</p>` + (m.id === 'gungame' ? '' : `<ul>${KLASSEN.map((k, i) => `<li class="${k.id === klasse ? 'an' : ''}"><kbd>${i + 1}</kbd><b>${esc(k.name)}</b><span>${k.waffen.map(w => esc(WEAPONS[w].name)).join('<br>')}</span></li>`).join('')}</ul>`));
      zielmarken(phase === 'match' && (ich.alive || kauf) && !tab && !kauf?.offen ? ziele : [], pos);
      if (tab) setze(document.getElementById('scoreboard'), `<h3>${esc(def.name)}</h3>` + tabelle(m, ich, namen, team));
    },
  };
}
