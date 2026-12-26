// Neuigkeiten: Reiter in der Lobby (links alle Updates zum Auswählen, das neueste oben, rechts das gewählte mit Bildern)
// und die Karte mit dem neuesten Update auf dem Startbildschirm.
// Die Liste baut tools/neues.mjs beim Bauen aus den gemergten Pull Requests, dem Protokoll in HANDOFF.md, neuigkeiten.json und den Bildern in texturen/neues/.
/* global __NEUES__, __NEUES_BILDER__ */
import { kartenBild } from './kartenBilder.js';
const NEUES = typeof __NEUES__ === 'undefined' ? [] : __NEUES__, BILDER = typeof __NEUES_BILDER__ === 'undefined' ? {} : __NEUES_BILDER__;
const adresse = (name) => name.startsWith('karten/') ? kartenBild(name.slice(7)) : BILDER[name];
const wann = (u) => u.zeit ? new Date(u.zeit * 1000) : new Date(u.datum + 'T12:00');
const tag = (u) => wann(u).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
const uhr = (u) => u.zeit ? wann(u).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr' : '';
const titel = (u) => u.version ? `Version ${u.version}` : u.punkte[0][0];
const alle = (u, was) => [...new Set(u.punkte.map(p => p[2][was]))].join(was === 'von' ? ' und ' : ', ');
const angaben = (p) => `<i class="ne-art" data-art="${p[2].art}">${p[2].art}</i>von ${p[2].von}`;
const reihe = (...t) => t.filter(Boolean).join(' · ');
const bilder = (p, von, bis) => (p[2].bilder || []).slice(von, bis).map(n => `<img src="${adresse(n)}" alt="" decoding="async">`).join('');

let waehle = null;
/** Reiter füllen. neuestes = true wählt das neueste Update, sonst bleibt die letzte Auswahl stehen. */
export function zeigeNeues(el, esc, neuestes = false) {
  if (!NEUES.length) { el.innerHTML = '<p>Noch keine Neuigkeiten.</p>'; return; }
  if (!el.firstChild) aufbauen(el, esc); else if (neuestes) waehle(0);
}
function aufbauen(el, esc) { // einmal je Seite: Die Liste ändert sich erst mit dem nächsten Update, und das lädt die Seite neu
  let davor = '';
  el.innerHTML = `<nav class="ne-liste" aria-label="Alle Updates">${NEUES.map((u, i) => {
    const t = tag(u), kopf = t === davor ? '' : `<h3>${t}</h3>`; davor = t;
    return `${kopf}<button type="button" data-ne="${i}"><b>${esc(titel(u))}</b><small>${reihe(uhr(u), u.artikel ? u.artikel.titel : u.version ? `${u.punkte.length} Neuerungen` : alle(u, 'art'), alle(u, 'von'))}</small></button>`;
  }).join('')}</nav><article class="ne-inhalt" tabindex="0" aria-live="polite"></article>`;
  const liste = el.querySelector('.ne-liste'), inhalt = el.querySelector('.ne-inhalt'); let jetzt = -1;
  const ausfuehrlich = (u) => { // große Version: eigener Text mit Kapiteln (neuigkeiten/<version>.md)
    const a = u.artikel, text = document.createElement('div'); text.innerHTML = a.html; for (const b of text.querySelectorAll('[data-bild]')) b.src = adresse(b.dataset.bild);
    inhalt.innerHTML = `<h2>${esc(titel(u))}: ${esc(a.titel)}</h2><p class="ne-wann">${reihe(u === NEUES[0] && '<em>Neuestes Update</em>', tag(u), uhr(u), 'von ' + alle(u, 'von'))}</p>`;
    text.className = 'ne-artikel'; inhalt.append(text);
    const nav = document.createElement('nav'); nav.className = 'ne-kapitel'; nav.setAttribute('aria-label', 'Kapitel'); nav.innerHTML = a.kapitel.map((k, i) => `<button type="button" data-kap="${i}">${esc(k)}</button>`).join('');
    nav.addEventListener('click', (e) => { const b = e.target.closest('[data-kap]'); if (b) text.querySelector(`[data-kapitel="${b.dataset.kap}"]`).scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
    text.querySelector('section')?.before(nav);
  };
  waehle = (i) => {
    if (i === jetzt) return; jetzt = i; const u = NEUES[i];
    for (const b of liste.querySelectorAll('button')) b.setAttribute('aria-current', +b.dataset.ne === i);
    if (i) liste.querySelector('[aria-current=true]').scrollIntoView({ block: 'nearest' }); else liste.scrollTop = 0;
    inhalt.scrollTop = 0; if (u.artikel) { ausfuehrlich(u); return; }
    inhalt.innerHTML = `<h2>${esc(titel(u))}</h2><p class="ne-wann">${reihe(!i && '<em>Neuestes Update</em>', tag(u), uhr(u), u.punkte.length > 1 ? 'von ' + alle(u, 'von') : angaben(u.punkte[0]))}</p>${u.punkte.map((p, n) =>
      `<section>${n || u.version ? `<h3>${esc(p[0])}</h3>` : ''}${u.punkte.length > 1 ? `<p class="ne-wann">${angaben(p)}</p>` : ''}${bilder(p, 0, 1)}${p[1] ? `<p>${esc(p[1])}</p>` : ''}${bilder(p, 1)}</section>`).join('')}`;
  };
  const nimm = (e) => { const b = e.target.closest('[data-ne]'); if (b) waehle(+b.dataset.ne); };
  liste.addEventListener('click', nimm); liste.addEventListener('focusin', nimm); // Pfeiltasten (tastatur.js) bewegen den Fokus
  waehle(0);
}

/** Karte mit dem neuesten Update auf dem Startbildschirm, ein Klick führt zu oeffnen() */
export function neuestesKarte(el, esc, oeffnen) {
  const u = NEUES[0]; el.hidden = !u; if (!u) return;
  const bild = u.bild || u.punkte.find(p => p[2].bilder)?.[2].bilder[0], mehr = u.punkte.length - 1;
  el.innerHTML = `${bild ? `<img src="${adresse(bild)}" alt="">` : ''}<span class="ne-text"><small><em>Neuestes Update</em>${tag(u)}</small><b>${esc(titel(u))}${u.artikel ? ': ' + esc(u.artikel.titel) : ''}</b><small class="ne-von">${u.version ? 'von ' + alle(u, 'von') : angaben(u.punkte[0])}</small><span>${esc(u.version ? u.punkte.map(p => p[0]).join(', ') : u.punkte[0][1])}</span><i>${mehr && !u.version ? `${mehr} weitere ${mehr > 1 ? 'Neuerungen' : 'Neuerung'} · ` : ''}Alle Updates</i></span>`;
  el.addEventListener('click', oeffnen);
}
