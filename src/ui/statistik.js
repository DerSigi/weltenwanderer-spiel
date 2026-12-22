// Reiter „Statistiken“ der Lobby: eigene Zahlen je Spielart, häufigste Partner und die Rangliste unter Freunden.
// Eigene Zahlen kommen aus dem Profil (fortschritt.js, d.stat). Die Rangliste schickt der Server auf Anfrage (net/lobbys.js, haus „rangliste“),
// ohne Server mit Konten (Solo, Tailscale-Gastgeber) steht dort nur ein Hinweis.
import { MODI } from '../net/modi.js';
import { summe } from '../net/statistik.js';
import * as F from '../game/fortschritt.js';

const PARTNER_ANZEIGE = 8;
const ganz = (n) => n.toLocaleString('de-DE');
const quote = (w) => (w.n ? Math.round(Math.min(1, w.s / w.n) * 100) + ' %' : '–');
// w.neu = nur die Runden seit der Statistik: Tode und Art der Gegner sind von früher nicht bekannt
const botKills = ({ neu, ...w }) => Math.max(0, (neu || w).k - (neu || w).h);
const kdWert = ({ neu, ...w }) => (neu || w).k / Math.max(1, (neu || w).t);
const kd = (w) => ((w.neu || w).k || w.t ? kdWert(w).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '–');
// Spalten der Rangliste: [Kennung, Überschrift, Anzeige, Sortierwert]
const SPALTEN = [
  ['n', 'Runden', (w) => ganz(w.n), (w) => w.n], ['s', 'Siege', (w) => ganz(w.s), (w) => w.s], ['quote', 'Siegquote', quote, (w) => (w.n ? w.s / w.n : 0)],
  ['k', 'Eliminierungen', (w) => ganz(w.k), (w) => w.k], ['h', 'Spieler-Kills', (w) => ganz(w.h), (w) => w.h], ['bots', 'Bot-Kills', (w) => ganz(botKills(w)), botKills], ['kd', 'K/D', kd, kdWert], ['b', 'Beste Runde', (w) => ganz(w.b), (w) => w.b],
];

const meter = (w) => (w.w ? ganz(w.w) + ' m' : '–');
// Im Surf gibt es weder Siege noch Gegner, dort zählt nur die weiteste Strecke ohne Sturz
const SURF = [['w', 'Ohne Sturz am weitesten', meter, (w) => w.w], SPALTEN[0]];

export function createStatistik({ el, esc }) {
  let ansicht = 'eigene', art = null, nach = 's', liste = null, holen = () => false;
  /** Zahlen eines Spielers für eine Spielart. Insgesamt zählen auch Runden von vor der Statistik mit. */
  const werte = (z, a) => { const neu = summe(z, a); return a ? neu : { ...neu, neu, n: z.n, s: z.s, k: z.k }; };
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
  function rangliste() {
    if (!liste) return '<p>Die Rangliste gibt es auf einem Server, wenn du mit einem Konto angemeldet und beigetreten bist. Sie vergleicht dich mit deinen Freunden.</p>';
    const spalten = art === 'surf' ? SURF : SPALTEN, spalte = spalten.find(s => s[0] === nach) || spalten[0], wert = spalte[3], plaetze = liste.map(z => ({ z, w: werte(z.ich ? { ...z, ...ich() } : z, art) }));
    plaetze.sort((a, b) => wert(b.w) - wert(a.w) || b.w.k - a.w.k || a.z.name.localeCompare(b.z.name));
    const chip = (id, name) => `<button type="button" data-st-art="${id || ''}" aria-pressed="${art === id}">${esc(name)}</button>`;
    return `<div class="st-arten">${chip(null, 'Alle')}${MODI.map(m => chip(m.id, m.name)).join('')}</div><div class="st-rolle"><table class="st-tab">
      <tr><th></th><th class="l">Name</th>${spalten.map(([id, name]) => `<th${id === spalte[0] ? ' aria-sort="descending"' : ''}><button type="button" data-st-nach="${id}">${name}</button></th>`).join('')}</tr>
      ${plaetze.map(({ z, w }, i) => `<tr class="${z.ich ? 'ich' : w.n || w.k ? '' : 'leer'}"><td class="platz">${i + 1}</td><td class="l">${esc(z.name)}</td>${spalten.map(s => `<td>${s[2](w)}</td>`).join('')}</tr>`).join('')}</table>
      ${liste.length < 2 ? '<p>Noch keine Freunde. Füge sie im Reiter „Spielen“ unter „Freunde“ hinzu, dann erscheinen sie hier.</p>' : ''}</div>`;
  }
  function zeichnen() {
    const oben = el.querySelector('.st-rolle')?.scrollTop || 0, reiter = (id, name) => `<button type="button" data-st="${id}" aria-selected="${ansicht === id}">${name}</button>`;
    el.innerHTML = `<div class="lb-kopf"><nav class="reiter">${reiter('eigene', 'Meine Zahlen')}${reiter('freunde', 'Rangliste')}</nav></div>` + (ansicht === 'eigene' ? eigene() : rangliste());
    const r = el.querySelector('.st-rolle'); if (r) r.scrollTop = oben;
  }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const { st, stArt, stNach } = b.dataset;
    if (st) { ansicht = st; el.querySelector('.st-rolle')?.scrollTo(0, 0); if (st === 'freunde') anfragen(); } else if (stArt != null) { art = stArt || null; nach = art === 'surf' ? 'w' : nach === 'w' ? 's' : nach; } else if (stNach) nach = stNach;
    zeichnen();
  });
  const anfragen = () => { if (!holen()) liste = null; };
  return {
    zeigen() { if (ansicht === 'freunde') anfragen(); zeichnen(); },
    /** fn() fragt den Server nach der Rangliste, false = hier gibt es keine */
    verbinden(fn) { holen = fn; },
    onNet(m) { if (m.t !== 'rangliste') return false; liste = m.l; if (!el.hidden && ansicht === 'freunde') zeichnen(); return true; },
  };
}
