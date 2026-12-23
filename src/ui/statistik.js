// Reiter „Statistiken“ der Lobby: eigene Zahlen je Spielart, häufigste Partner, die Rangliste unter Freunden und die globale mit allen Konten des Servers.
// Eigene Zahlen kommen aus dem Profil (fortschritt.js, d.stat). Die Ranglisten schickt der Server auf Anfrage (net/lobbys.js, haus „rangliste“), die globale fertig sortiert und seitenweise (net/rangliste.js),
// ohne Server mit Konten (Solo, Tailscale-Gastgeber) steht dort nur ein Hinweis.
import { MODI } from '../net/modi.js';
import { summe } from '../net/statistik.js';
import { werte, botKills, kdWert, zuWenig, WERT, SEITE, MIN_RUNDEN } from '../net/rangliste.js';
import * as F from '../game/fortschritt.js';

const PARTNER_ANZEIGE = 8;
const ganz = (n) => n.toLocaleString('de-DE');
const quote = (w) => (w.n ? Math.round(Math.min(1, w.s / w.n) * 100) + ' %' : '–');
const kd = (w) => ((w.neu || w).k || w.t ? kdWert(w).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '–');
const meter = (w) => (w.w ? ganz(w.w) + ' m' : '–');
// Spalten der Ranglisten: [Kennung in WERT, Überschrift, Anzeige]
const SPALTEN = [
  ['n', 'Runden', (w) => ganz(w.n)], ['s', 'Siege', (w) => ganz(w.s)], ['quote', 'Siegquote', quote], ['k', 'Eliminierungen', (w) => ganz(w.k)],
  ['h', 'Spieler-Kills', (w) => ganz(w.h)], ['bots', 'Bot-Kills', (w) => ganz(botKills(w))], ['kd', 'K/D', kd], ['b', 'Beste Runde', (w) => ganz(w.b)],
];
// Im Surf gibt es weder Siege noch Gegner, dort zählt nur die weiteste Strecke ohne Sturz
const SURF = [['w', 'Ohne Sturz am weitesten', meter], SPALTEN[0]];

export function createStatistik({ el, esc }) {
  let ansicht = 'eigene', art = null, nach = 's', liste = null, holen = () => false;
  let welt = null, ab = 0, suche = '', tippen = 0, zuMir = false; // globale Rangliste: letzte Antwort, erste Zeile der Seite, Suchtext
  const ich = () => { const st = F.stats(); return { n: st.matches, s: st.siege, k: st.kills, m: st.stat.m }; };
  const zahl = (wert, name) => `<div><b>${wert}</b><small>${name}</small></div>`;

  function eigene() {
    const st = F.stats(), z = ich(), alle = werte(z, null), gezaehlt = summe(z), frueher = Math.max(0, alle.n - gezaehlt.n);
    const zeilen = MODI.map(m => ({ m, w: summe(z, m.id) })).sort((a, b) => b.w.n - a.w.n);
    return `<div class="st-zahlen">${zahl(ganz(alle.n), 'Runden')}${zahl(ganz(alle.s), 'Siege')}${zahl(quote(alle), 'Siegquote')}${zahl(ganz(alle.k), 'Eliminierungen')}${zahl(ganz(gezaehlt.h), 'Spieler-Kills')}${zahl(ganz(botKills(gezaehlt)), 'Bot-Kills')}${zahl(kd(gezaehlt), 'K/D')}${zahl(ganz(alle.b), 'Beste Runde')}</div>
      <div class="st-rolle"><table class="st-tab"><tr><th class="l">Spielart</th><th>Runden</th><th>Siege</th><th>Siegquote</th><th>Spieler-Kills</th><th>Bot-Kills</th><th>Tode</th><th>K/D</th><th>Beste Runde</th></tr>
      ${zeilen.map(({ m, w }) => `<tr${w.n || w.k ? '' : ' class="leer"'}><td class="l">${esc(m.name)}</td><td>${ganz(w.n)}</td><td>${ganz(w.s)}</td><td>${quote(w)}</td><td>${ganz(w.h)}</td><td>${ganz(botKills(w))}</td><td>${ganz(w.t)}</td><td>${kd(w)}</td><td>${m.id === 'surf' ? meter(w) : ganz(w.b)}</td></tr>`).join('')}</table>
      ${frueher ? `<p class="klein">${frueher === 1 ? 'Eine frühere Runde zählt' : `${ganz(frueher)} frühere Runden zählen`} oben mit, aber keiner Spielart. Damals wurden Spielart, Tode und die Art der Gegner noch nicht gespeichert.</p>` : ''}
      <h2>Häufigste Partner</h2>${st.stat.p.length ? `<table class="st-tab"><tr><th class="l">Name</th><th>Gemeinsame Runden</th><th>Gemeinsame Siege</th><th>Siegquote</th></tr>${st.stat.p.slice(0, PARTNER_ANZEIGE).map(([name, n, s]) => `<tr><td class="l">${esc(name)}</td><td>${ganz(n)}</td><td>${ganz(s)}</td><td>${quote({ n, s })}</td></tr>`).join('')}</table>`
        : '<p>Noch keine. Hier steht, mit wem du am häufigsten im selben Team spielst, Bots zählen nicht.</p>'}</div>`;
  }
  const arten = () => { const chip = (id, name) => `<button type="button" data-st-art="${id || ''}" aria-pressed="${art === id}">${esc(name)}</button>`; return `<div class="st-arten">${chip(null, 'Alle')}${MODI.map(m => chip(m.id, m.name)).join('')}</div>`; };
  /** zeilen: [{ platz, name, clan, ich, w }], unten: eigene Zeile, die am Ende stehen bleibt */
  function tabelle(zeilen, unten = null) {
    const spalten = art === 'surf' ? SURF : SPALTEN, aktiv = spalten.some(s => s[0] === nach) ? nach : spalten[0][0];
    const zeile = (z) => `<tr class="${z.ich ? 'ich' : z.w.n || z.w.k ? '' : 'leer'}"><td class="platz">${ganz(z.platz)}</td><td class="l">${z.clan ? `<span class="clan-tag">${esc(z.clan)}</span> ` : ''}${esc(z.name)}</td>${spalten.map(s => `<td>${s[2](z.w)}</td>`).join('')}</tr>`;
    return `<table class="st-tab"><thead><tr><th></th><th class="l">Name</th>${spalten.map(([id, name]) => `<th${id === aktiv ? ' aria-sort="descending"' : ''}><button type="button" data-st-nach="${id}">${name}</button></th>`).join('')}</tr></thead>
      <tbody>${zeilen.map(zeile).join('')}</tbody>${unten ? `<tfoot>${zeile(unten)}</tfoot>` : ''}</table>`;
  }
  function rangliste() {
    if (!liste) return '<p>Die Rangliste gibt es auf einem Server, wenn du mit einem Konto angemeldet und beigetreten bist. Sie vergleicht dich mit deinen Freunden.</p>';
    const wert = WERT[(art === 'surf' ? SURF : SPALTEN).some(s => s[0] === nach) ? nach : art === 'surf' ? 'w' : 'n'], plaetze = liste.map(z => ({ name: z.name, ich: z.ich, w: werte(z.ich ? { ...z, ...ich() } : z, art) }));
    plaetze.sort((a, b) => wert(b.w) - wert(a.w) || b.w.k - a.w.k || a.name.localeCompare(b.name)); plaetze.forEach((z, i) => { z.platz = i + 1; });
    return `${arten()}<div class="st-rolle">${tabelle(plaetze)}
      ${liste.length < 2 ? '<p>Noch keine Freunde. Füge sie im Reiter „Spielen“ unter „Freunde“ hinzu, dann erscheinen sie hier.</p>' : ''}</div>`;
  }
  function global() {
    if (!welt) return '<p>Die globale Rangliste gibt es auf einem Server, wenn du mit einem Konto angemeldet und beigetreten bist. Sie zeigt alle Konten, die dort registriert sind.</p>';
    if (welt === 'laedt') return `${arten()}<p>Rangliste wird geladen …</p>`;
    const w = welt, bis = w.ab + w.l.length, knopf = (z, text, an) => `<button type="button" class="knopf" data-st-seite="${z}"${an ? '' : ' disabled'}>${text}</button>`, hier = w.l.some(z => z.ich);
    return `${arten()}<div class="st-welt"><input name="stsuche" type="search" maxlength="16" placeholder="Name suchen" aria-label="Name suchen" autocomplete="off" spellcheck="false" value="${esc(suche)}">
      <span>${w.alle === 1 ? '1 Konto' : ganz(w.alle) + ' Konten'}${w.ich ? `, du bist auf Platz <b>${ganz(w.ich.platz)}</b>` : ''}</span>${w.ich ? knopf('ich', 'Zu meinem Platz', !hier || w.alle > 10) : ''}</div>
      <div class="st-rolle">${w.l.length ? tabelle(w.l, hier ? null : w.ich) : `<p>Kein Konto mit „${esc(w.suche)}“ im Namen.</p>`}
      ${nach === 'quote' || nach === 'kd' ? `<p class="klein">Vorne steht nur, wer mindestens ${MIN_RUNDEN} Runden gespielt hat.${w.ich && zuWenig(w.ich.w, nach) ? ' Dir fehlen dafür noch Runden.' : ''}</p>` : ''}</div>
      ${w.n > SEITE ? `<div class="st-seiten">${knopf(w.ab - SEITE, 'Zurück', w.ab > 0)}<span>${ganz(w.ab + 1)} bis ${ganz(bis)} von ${ganz(w.n)}</span>${knopf(w.ab + SEITE, 'Weiter', bis < w.n)}</div>` : ''}`;
  }
  function zeichnen() {
    const reiter = (id, name) => `<button type="button" data-st="${id}" aria-selected="${ansicht === id}">${name}</button>`;
    const html = `<div class="lb-kopf"><nav class="reiter">${reiter('eigene', 'Meine Zahlen')}${reiter('freunde', 'Rangliste Freunde')}${reiter('welt', 'Rangliste global')}</nav></div>` + (ansicht === 'eigene' ? eigene() : ansicht === 'welt' ? global() : rangliste());
    // Rollstand und die Eingabe in der Suche überstehen das Neuzeichnen
    const oben = el.querySelector('.st-rolle')?.scrollTop || 0, feld = document.activeElement, dran = feld?.name === 'stsuche' && el.contains(feld) && [feld.selectionStart, feld.selectionEnd];
    el.innerHTML = html;
    const r = el.querySelector('.st-rolle'), i = dran && el.querySelector('[name=stsuche]'); if (r) r.scrollTop = oben; if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(...dran); }
  }
  const hoch = () => el.querySelector('.st-rolle')?.scrollTo(0, 0);
  const anfragen = () => { if (!holen()) liste = null; };
  /** wo: erste Zeile der Seite, null = die Seite mit dem eigenen Platz */
  const weltFragen = (wo = ab) => { if (!holen({ welt: 1, art, nach, ab: wo, suche })) welt = null; else welt ||= 'laedt'; };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const { st, stArt, stNach, stSeite } = b.dataset;
    if (stSeite) { if (stSeite === 'ich') { suche = ''; zuMir = true; weltFragen(null); zeichnen(); } else { ab = +stSeite; hoch(); weltFragen(); } return; }
    if (st) { ansicht = st; hoch(); if (st === 'freunde') anfragen(); } else if (stArt != null) { art = stArt || null; nach = art === 'surf' ? 'w' : nach === 'w' ? 's' : nach; } else if (stNach) nach = stNach; else return;
    if (ansicht === 'welt') { ab = 0; hoch(); weltFragen(); if (!st && welt?.l) return; } // bis die Antwort da ist, bleibt die alte Liste stehen
    zeichnen();
  });
  el.addEventListener('input', (e) => {
    if (e.target.name !== 'stsuche') return; suche = e.target.value; clearTimeout(tippen); tippen = setTimeout(() => { ab = 0; hoch(); weltFragen(); }, 200);
  });
  for (const t of ['keydown', 'keyup']) el.addEventListener(t, (e) => { if (e.target.closest('input')) e.stopPropagation(); }); // Tippen löst keine Spieltasten aus
  return {
    zeigen() { if (ansicht === 'freunde') anfragen(); else if (ansicht === 'welt') weltFragen(); zeichnen(); },
    /** fn(mehr) fragt den Server nach einer Rangliste, false = hier gibt es keine */
    verbinden(fn) { holen = fn; },
    onNet(m) {
      if (m.t !== 'rangliste') return false; const w = m.welt;
      if (!w) { liste = m.l; if (!el.hidden && ansicht === 'freunde') zeichnen(); return true; }
      if (w.art !== art || w.nach !== nach || w.suche !== suche.trim().toLowerCase()) return true; // Antwort auf eine ältere Auswahl
      welt = w; ab = w.ab; if (el.hidden || ansicht !== 'welt') return true; zeichnen();
      if (zuMir) { zuMir = false; el.querySelector('.st-rolle tr.ich')?.scrollIntoView({ block: 'center' }); } return true;
    },
  };
}
