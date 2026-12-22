// Reiter „Neuigkeiten“ der Lobby: was sich mit jedem Update geändert hat, das neueste oben.
// Die Liste baut tools/neues.mjs beim Bauen aus den gemergten Pull Requests, dem Protokoll in HANDOFF.md und neuigkeiten.json.
/* global __NEUES__ */
const NEUES = typeof __NEUES__ === 'undefined' ? [] : __NEUES__;
const tag = (d) => d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }), uhr = (d) => d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

export function zeigeNeues(el, esc) {
  if (el.firstChild) return; // ändert sich erst mit dem nächsten Update, und das lädt die Seite neu
  el.innerHTML = `<div class="ne-rolle" tabindex="0">${NEUES.map((u, i) => {
    const d = u.zeit ? new Date(u.zeit * 1000) : new Date(u.datum + 'T12:00'), wann = tag(d) + (u.zeit ? `, ${uhr(d)} Uhr` : '');
    const klein = [u.version && wann, !i && 'Neuestes Update'].filter(Boolean).join(' · ');
    return `<section><h2>${u.version ? `Version ${esc(u.version)}` : wann}${klein ? `<small>${klein}</small>` : ''}</h2><ul>${u.punkte.map(([titel, text]) => `<li><b>${esc(titel)}</b>${text ? `<p>${esc(text)}</p>` : ''}</li>`).join('')}</ul></section>`;
  }).join('') || '<p>Noch keine Neuigkeiten.</p>'}</div>`;
}
