// Niederschlagen und Wiederbeleben – Anzeige im Client (Hinweis am Boden, Fortschritt beim Helfen, Teamstatus).
// Die Regeln selbst stehen in src/net/revive.js (Server).
export const HELP_RANGE = 2.0; // m, ab hier erscheint „E halten“

let els = null;
function ensure() {
  if (els) return els;
  const css = document.createElement('style');
  css.textContent = `
#downbanner{display:none;position:fixed;left:50%;top:26%;transform:translateX(-50%);text-align:center;background:#5c0707e0;border:2px solid #ff6b5b;border-radius:12px;padding:10px 22px;min-width:300px;pointer-events:none;color:#fff}
#downbanner b{display:block;font-size:24px;letter-spacing:.5px}#downbanner small{display:block;font-size:13px;opacity:.85;margin-top:4px}
#downbanner .bar,#revivebar{position:relative;height:16px;background:#0009;border-radius:8px;overflow:hidden;margin-top:8px}
#downbanner .bar i,#revivebar i{position:absolute;left:0;top:0;bottom:0;background:#ff6b5b}
#revivebar{display:none;position:fixed;left:50%;top:56%;transform:translateX(-50%);width:280px;height:20px;margin:0;pointer-events:none}
#revivebar i{background:#7fd88a}#revivebar span{position:absolute;inset:0;text-align:center;font-size:12px;line-height:20px;font-weight:700;color:#fff}
#teampanel{display:none;position:fixed;left:16px;top:90px;width:200px;background:#000a;border-radius:10px;padding:8px 10px;font-size:13px;pointer-events:none;color:#fff}
#teampanel div{display:flex;align-items:center;gap:6px;margin:3px 0}#teampanel i{width:9px;height:9px;border-radius:50%;flex:none}
#teampanel em{font-style:normal;margin-left:auto;font-weight:700}#teampanel .down em{color:#ff6b5b;animation:pulse 1s infinite}#teampanel .out{opacity:.45}
#teampanel .hp{margin-left:auto;width:54px;height:6px;background:#fff3;border-radius:3px;overflow:hidden}#teampanel .hp b{display:block;height:100%;background:#e9f1e4}`;
  document.head.appendChild(css);
  const mk = (id, html) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; document.body.appendChild(d); return d; };
  els = {
    banner: mk('downbanner', '<b></b><small></small><div class="bar"><i></i></div>'),
    bar: mk('revivebar', '<i></i><span></span>'),
    team: mk('teampanel', ''),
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
    e.title.textContent = `Niedergeschlagen – ${secs(left)} s`;
    if (rv) {
      e.sub.textContent = `${rv.name} hilft dir auf … ${Math.max(0, (rv.until - now) / 1000).toFixed(1)} s`;
      e.fill.style.background = '#7fd88a';
      e.fill.style.width = Math.min(100, 100 * (now - rv.start) / (rv.until - rv.start)) + '%';
    } else {
      e.sub.textContent = 'Warte auf ein Teammitglied · WASD kriechen';
      e.fill.style.background = '#ff6b5b';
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
      const right = !r.alive ? '<em>raus</em>' : r.down ? `<em>am Boden ${secs(r.down.until - now)} s</em>`
        : `<span class="hp"><b style="width:${Math.max(0, Math.min(100, r.hp ?? 100))}%"></b></span>`;
      return `<div class="${st}"><i style="background:${r.css}"></i>${esc(r.name)}${right}</div>`;
    }).join('');
    if (e.team.innerHTML !== html) e.team.innerHTML = html;
    e.team.style.display = 'block';
  } else e.team.style.display = 'none';
}
