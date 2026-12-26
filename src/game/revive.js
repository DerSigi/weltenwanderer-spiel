// Niederschlagen und Wiederbeleben – Anzeige im Client (Hinweis am Boden, Fortschritt beim Helfen, Teamstatus).
// Die Regeln selbst stehen in src/net/revive.js (Server).
import { kurzName } from '../ui/hud.js';
import { symbol } from '../ui/symbole.js';
export const HELP_RANGE = 2.0; // m, ab hier erscheint „E halten“

let els = null;
function ensure() {
  if (els) return els;
  const css = document.createElement('style');
  css.textContent = `
#downbanner,#revivebar{font-family:var(--tech);color:var(--hud-text);pointer-events:none;position:fixed;box-sizing:border-box;text-align:center;border-radius:var(--rund-gross)}
#downbanner{display:none;left:50%;top:27%;transform:translateX(-50%);min-width:min(20em,90vw);padding:.7em 1.5em .9em;font-size:var(--hud-fs-3);background:#4a100ee0}
#downbanner b{display:block;font:800 calc(var(--hud-fs-2)*1.35)/1.1 var(--titel);letter-spacing:-.015em}#downbanner small{display:block;font-size:var(--hud-fs-3);color:#f0d8d3;margin-top:.3em}
#downbanner .bar,#revivebar .bar{height:4px;margin:.6em 0 0;border-radius:2px;background:#050f1499;overflow:hidden}#downbanner .bar i,#revivebar .bar i{display:block;height:100%;border-radius:2px;background:var(--rot)}#revivebar .bar i{background:var(--gruen)}
#revivebar{display:none;left:50%;top:calc(50% + 78px);transform:translateX(-50%);min-width:clamp(190px,26vmin,340px);padding:.4em .9em .6em;font-size:var(--hud-fs-3);font-weight:600;background:var(--flaeche);white-space:nowrap}
#teampanel{display:none;font-weight:600}#teampanel div{display:grid;grid-template-columns:3px minmax(5em,1fr) auto;align-items:center;column-gap:.6em;min-width:calc(var(--hud-hp)*.85);margin-bottom:.4em}#teampanel i{align-self:stretch;border-radius:2px}
#teampanel .wer{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:9em;line-height:1.2}#teampanel .wer .ww-symbol{width:1.1em;height:1.1em;margin-left:.35em;vertical-align:-.2em;--symbol-licht:var(--rot)}#teampanel em{font-style:normal;color:var(--hud-text-dim)}#teampanel .down em{color:var(--rot);animation:pulse 1s infinite}#teampanel .out{opacity:.5}
#teampanel .hp{grid-column:2/-1;height:4px;margin-top:2px;border-radius:2px;background:#050f1499;box-shadow:0 0 0 1px #0006;overflow:hidden}#teampanel .hp b{display:block;height:100%;background:var(--weiss)}#teampanel .hp.sh{height:3px}#teampanel .hp.sh b{background:var(--schild)}#teampanel .hp.wenig b{background:var(--rot)}`;
  document.head.appendChild(css);
  const mk = (id, html, wo = document.body) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; if (wo === document.body) wo.append(d); else wo.prepend(d); return d; };
  els = {
    banner: mk('downbanner', '<b></b><small></small><div class="bar"><i></i></div>'),
    bar: mk('revivebar', '<span></span><div class="bar"><i></i></div>'),
    team: mk('teampanel', '', document.getElementById('hud-lo') || document.body),
  };
  els.title = els.banner.querySelector('b'); els.sub = els.banner.querySelector('small');
  els.fill = els.banner.querySelector('.bar i'); els.barFill = els.bar.querySelector('i'); els.barText = els.bar.querySelector('span');
  return els;
}
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const secs = (ms) => Math.max(0, Math.ceil(ms / 1000));

/** Nächstes niedergeschlagenes Teammitglied in Reichweite (oder null). */
export function findDownedMate(pos, remotes, isMate) {
  let best = null, bd = HELP_RANGE;
  for (const r of remotes.values()) {
    if (!r.down || !r.alive || !isMate(r) || !r.hasPos) continue;
    const d = Math.hypot(r.cur.x - pos.x, r.cur.z - pos.z) + Math.abs(r.cur.y - pos.y) * 0.5;
    if (d < bd) { bd = d; best = r; }
  }
  return best;
}

/**
 * Pro Bild aufrufen.
 * me.down = { until, revive: { by, name, start, until } | null }, me.helping = { id, name, start, until } | null
 */
export function updateReviveHud(me, now, mates, showTeam) {
  const e = ensure();
  if (me.down && me.alive) {
    const left = me.down.until - now, rv = me.down.revive;
    e.banner.style.display = 'block';
    e.title.textContent = `Niedergeschlagen, ${secs(left)} s`;
    if (rv) {
      e.sub.textContent = `${rv.name} hilft dir auf … ${Math.max(0, (rv.until - now) / 1000).toFixed(1)} s`;
      e.fill.style.background = 'var(--gruen)';
      e.fill.style.width = Math.min(100, 100 * (now - rv.start) / (rv.until - rv.start)) + '%';
    } else {
      e.sub.textContent = 'Warte auf ein Teammitglied. Mit WASD kriechst du.';
      e.fill.style.background = 'var(--rot)';
      e.fill.style.width = Math.max(0, Math.min(100, 100 * left / me.down.total)) + '%';
    }
  } else e.banner.style.display = 'none';

  const h = me.helping;
  if (h && me.alive) {
    e.bar.style.display = 'block';
    e.barFill.style.width = Math.min(100, 100 * (now - h.start) / (h.until - h.start)) + '%';
    e.barText.textContent = `${h.name} wiederbeleben … ${Math.max(0, (h.until - now) / 1000).toFixed(1)} s`;
  } else e.bar.style.display = 'none';

  // Teamstatus: Lebenspunkte, am Boden (mit Restzeit), ausgeschieden
  if (showTeam && mates.length) {
    const html = mates.map(r => {
      const st = !r.alive ? 'out' : r.down ? 'down' : '';
      const rechts = !r.alive ? '<em>raus</em>' : r.down ? `<em>am Boden ${secs(r.down.until - now)} s</em>` : '', hp = Math.round(Math.max(0, Math.min(100, r.hp ?? 100)));
      return `<div class="${st}"><i style="background:${r.css}"></i><span class="wer">${esc(kurzName(r.name))}${r.stumm ? symbol('stumm') : ''}</span>${rechts}${r.alive && !r.down ? `${r.schild > 0 ? `<span class="hp sh"><b style="width:${Math.round(Math.min(100, r.schild))}%"></b></span>` : ''}<span class="hp${hp <= 25 ? ' wenig' : ''}"><b style="width:${hp}%"></b></span>` : ''}</div>`;
    }).join('');
    if (e.teamHtml !== html) e.team.innerHTML = e.teamHtml = html;
    e.team.style.display = 'block';
  } else e.team.style.display = 'none';
}
