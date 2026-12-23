// Reiter „Clan“ der Lobby: Clan gründen und beitreten, Clan-Challenges der Woche, Mitglieder, alle Clans. Dazu das Kürzel für Namen und die Liste im Pausemenü.
// Der Server schickt mit „clan“ immer den ganzen Stand (net/clans.js). Ohne Node-Server (Solo, Tailscale-Gastgeber) und für Gäste steht dort nur ein Hinweis.
// Gezählt wird hier im Client über melde(ereignis), gebündelt alle paar Sekunden an den Server.
import { challengeById, beitrag, GROSS } from '../net/clanAufgaben.js';
import * as F from '../game/fortschritt.js';
import { aufgabeGeschafft } from './aufgaben.js';

const SENDEN_MS = 3000, ganz = (n) => n.toLocaleString('de-DE');
function restZeit(bis) {
  const min = Math.max(1, Math.ceil((bis - Date.now()) / 6e4)), std = Math.floor(min / 60), tage = Math.floor(std / 24), z = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
  return tage ? `${z(tage, 'Tag', 'Tagen')} und ${z(std % 24, 'Stunde', 'Stunden')}` : std ? `${z(std, 'Stunde', 'Stunden')} und ${z(min % 60, 'Minute', 'Minuten')}` : z(min, 'Minute', 'Minuten');
}

/** haus() = Stand der Freundesliste (ui/freunde.js) oder null, ich() = eigene Spieler-ID, gewonnen(liste) = neue Siegpunkte sind da */
export function createClan({ el, badge, esc, send, haus, ich, gewonnen = () => {} }) {
  let s = null, liste = null, ansicht = 'challenges', sicher = null, bild = '', offen = true, aendern = false, puffer = {}, uhr = 0;
  const tu = (was, mehr) => send({ t: 'clan', was, ...mehr }), sichtbar = () => !!el && !el.hidden;
  const knopf = (was, wert, text, titel = '') => `<button type="button" class="knopf" data-c="${was}" data-w="${esc(wert)}"${titel ? ` title="${esc(titel)}"` : ''}>${sicher === was + wert ? 'Sicher?' : text}</button>`;
  const marke = (tag) => `<span class="clan-tag">${esc(tag)}</span>`;
  const mitglieder = (n) => (n === 1 ? '1 Mitglied' : `${n} Mitglieder`), geschafft = (n) => `${n === 1 ? '1 Challenge' : `${ganz(n)} Challenges`} geschafft`;
  const felder = (n = '', t = '') => `<label>Name des Clans<input name="clanname" maxlength="20" value="${esc(n)}" placeholder="3 bis 20 Zeichen" autocomplete="off" spellcheck="false"></label><label class="kurz">Kürzel<input name="clantag" maxlength="4" value="${esc(t)}" placeholder="2 bis 4" autocomplete="off" spellcheck="false"></label>`;

  function challenges(c) {
    return `<ul class="aufgaben">${c.woche.l.map(z => {
      const ch = challengeById(z.id); if (!ch) return ''; const t = ch.teiler || 1, n = (v) => ganz(Math.floor(v / t));
      return `<li class="${z.fertig ? 'fertig' : ''}"><div><b>${esc(ch.text(n(z.ziel)))}</b>${ch.wo ? `<small>${ch.wo}</small>` : ''}<i class="bar"><i style="width:${(z.stand / z.ziel * 100).toFixed(0)}%"></i></i></div><span class="stand"><em>+${F.punkteText(z.punkte)}</em><br>${z.fertig ? 'Geschafft' : `${n(z.stand)} von ${n(z.ziel)}`}<br><small>Dein Anteil: ${n(z.mein)}</small></span></li>`;
    }).join('')}</ul><p class="aufgaben-info">Neue Challenges in ${restZeit(c.woche.bis)}. Alle Mitglieder zählen zusammen, auch in Runden gegen Bots. Ist eine geschafft, bekommt jeder die Siegpunkte, der dazu beigetragen hat.</p>`;
  }
  function leute(c) {
    const freunde = (haus()?.freunde || []).filter(f => !f.clan && !c.eingeladen.some(e => e.name === f.name));
    return `<table class="st-tab clan-tab"><tr><th class="l">Name</th><th class="l"></th><th>Anteil diese Woche</th><th></th></tr>${c.mitglieder.map(m => `<tr class="${m.ich ? 'ich' : m.on ? '' : 'leer'}"><td class="l">${esc(m.name)}</td><td class="l">${m.leiter ? 'Leitung' : m.on ? 'Online' : 'Offline'}</td><td>${m.anteil} %</td><td class="acts">${c.leiter && !m.ich ? knopf('leitung', m.name, 'Leitung geben') + knopf('raus', m.name, 'Entfernen') : ''}</td></tr>`).join('')}
      ${c.eingeladen.map(e => `<tr class="leer"><td class="l">${esc(e.name)}</td><td class="l">Eingeladen</td><td></td><td class="acts">${e.weg ? knopf('zurueck', e.name, 'Zurückziehen') : ''}</td></tr>`).join('')}</table>
      <h2>Einladen</h2><form data-f="einladen" class="clan-form"><label>Name des Kontos<input name="konto" maxlength="16" autocomplete="off" spellcheck="false"></label><button class="knopf">Einladen</button></form>
      ${freunde.length ? `<div class="clan-knoepfe"><span>Freunde</span>${freunde.map(f => knopf('einladen', f.name, esc(f.name), `${f.name} in den Clan einladen`)).join('')}</div>` : ''}
      <h2>Clan</h2>${aendern && c.leiter ? `<form data-f="aendern" class="clan-form">${felder(c.name, c.tag)}<button class="knopf">Speichern</button></form>` : ''}
      <div class="clan-knoepfe">${c.leiter ? knopf('offen', c.offen ? '' : '1', c.offen ? 'Für alle offen' : 'Nur mit Einladung', 'Umschalten, wer ohne Einladung beitreten darf') + knopf('umbenennen', '', aendern ? 'Abbrechen' : 'Name ändern') : ''}${knopf('verlassen', '', c.mitglieder.length > 1 ? 'Clan verlassen' : 'Clan auflösen')}</div>`;
  }
  function alle(c) {
    if (!liste) return '<p>Die Liste wird geladen.</p>'; if (!liste.length) return '<p>Noch gibt es keinen Clan auf diesem Server.</p>';
    return `<table class="st-tab clan-tab"><tr><th></th><th class="l">Clan</th><th>Mitglieder</th><th>Geschaffte Challenges</th><th></th></tr>${liste.map((o, i) => `<tr class="${o.ich ? 'ich' : ''}"><td class="platz">${i + 1}</td><td class="l">${marke(o.tag)} ${esc(o.name)}</td><td>${o.n}</td><td>${ganz(o.geschafft)}</td><td class="acts">${c ? '' : o.offen ? knopf('beitreten', o.id, 'Beitreten') : 'Nur mit Einladung'}</td></tr>`).join('')}</table>`;
  }
  const reiter = () => [['challenges', 'Challenges'], ['leute', 'Mitglieder'], ['alle', 'Alle Clans']].map(([id, n]) => `<button type="button" data-ca="${id}" aria-selected="${ansicht === id}">${n}</button>`).join('');
  function inhalt() {
    const h = haus();
    if (!h) return '<h2>Clan</h2><p class="clan-text">Clans gibt es auf einem Server, sobald du beigetreten bist. Klicke im Reiter „Spielen“ auf „Spielen“ und komm dann hierher zurück.</p>';
    if (!h.konto) return '<h2>Clan</h2><p class="clan-text">Für einen Clan brauchst du ein Konto. Lade die Seite neu und melde dich vor dem Beitreten an, oder erstelle dort eines.</p>';
    if (!s) return '<h2>Clan</h2><p class="clan-text">Dieser Server kennt noch keine Clans.</p>';
    const c = s.ich;
    if (c) return `<div class="clan-kopf">${marke(c.tag)}<b>${esc(c.name)}</b><span>${mitglieder(c.mitglieder.length)}, ${geschafft(c.geschafft)}</span></div><div class="lb-kopf"><nav class="reiter">${reiter()}</nav></div><div class="st-rolle">${ansicht === 'leute' ? leute(c) : ansicht === 'alle' ? alle(c) : challenges(c)}</div>`;
    return `<div class="st-rolle">${s.einladungen.length ? `<h2>Einladungen</h2><ul class="clan-ein">${s.einladungen.map(e => `<li>${marke(e.tag)}<b>${esc(e.name)}</b><small>${mitglieder(e.n)}, eingeladen von ${esc(e.von)}</small><span>${knopf('beitreten', e.id, 'Annehmen')}${knopf('ablehnen', e.id, 'Ablehnen')}</span></li>`).join('')}</ul>` : ''}
      <h2>Clan gründen</h2><p class="clan-text">Denk dir einen Namen und ein Kürzel aus, das Kürzel steht dann vor deinem Namen. Jede Woche warten drei Challenges, die ihr zusammen schafft und die Siegpunkte für den Shop bringen.</p>
      <form data-f="gruenden" class="clan-form">${felder()}<button type="button" class="knopf" data-c="gruendenOffen" title="Umschalten, wer ohne Einladung beitreten darf">${offen ? 'Für alle offen' : 'Nur mit Einladung'}</button><button class="knopf start">Gründen</button></form>
      <h2>Alle Clans</h2>${alle(null)}</div>`;
  }
  function zeichnen() {
    if (badge) badge.textContent = s && !s.ich && s.einladungen.length || ''; if (!sichtbar()) return;
    const html = inhalt(); if (html === bild) return; bild = html; // sonst ginge ein Klick verloren, der gerade läuft
    // Eingaben, Fokus und Rollstand überstehen das Neuzeichnen
    const feld = document.activeElement?.closest?.('input'), dran = feld && el.contains(feld) && [feld.name, feld.selectionStart, feld.selectionEnd], merk = [...el.querySelectorAll('input')].map(i => [i.name, i.value]), oben = el.querySelector('.st-rolle')?.scrollTop || 0;
    el.innerHTML = html;
    for (const [n, v] of merk) { const i = el.querySelector(`input[name=${n}]`); if (i) i.value = v; }
    if (dran) { const i = el.querySelector(`input[name=${dran[0]}]`); if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(dran[1], dran[2]); } }
    const r = el.querySelector('.st-rolle'); if (r) r.scrollTop = oben;
  }
  el?.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const { c: was, w, ca } = b.dataset;
    if (ca) { ansicht = ca; el.querySelector('.st-rolle')?.scrollTo(0, 0); if (ca === 'alle') tu('liste'); zeichnen(); return; } if (!was) return;
    if (['raus', 'leitung', 'verlassen'].includes(was)) { // erst nachfragen
      if (sicher !== was + w) { sicher = was + w; zeichnen(); const x = sicher; setTimeout(() => { if (sicher === x) { sicher = null; zeichnen(); } }, 3000); return; } sicher = null;
    }
    if (was === 'gruendenOffen') { offen = !offen; zeichnen(); } else if (was === 'umbenennen') { aendern = !aendern; zeichnen(); }
    else if (was === 'offen') tu('offen', { an: !!w }); else if (was === 'beitreten' || was === 'ablehnen') tu(was, { id: w }); else if (was === 'verlassen') tu(was); else tu(was, { name: w });
  });
  el?.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target, v = (n) => f.querySelector(`[name=${n}]`)?.value.trim() || '';
    if (f.dataset.f === 'einladen') { if (v('konto')) { tu('einladen', { name: v('konto') }); f.querySelector('input').value = ''; } }
    else if (f.dataset.f === 'aendern') tu('aendern', { name: v('clanname'), tag: v('clantag') }); else tu('gruenden', { name: v('clanname'), tag: v('clantag'), offen });
  });
  for (const t of ['keydown', 'keyup']) el?.addEventListener(t, (e) => { if (e.target.closest('input')) e.stopPropagation(); }); // Tippen löst keine Spieltasten aus

  function abschicken() { uhr = 0; const c = s?.ich, l = puffer; puffer = {}; if (c && Object.keys(l).length) tu('beitrag', { w: c.woche.w, l }); }
  zeichnen();
  return {
    onNet(m) {
      if (m.t === 'clanliste') { liste = m.l; zeichnen(); return true; } if (m.t !== 'clan') return false;
      const alt = s?.ich; s = m; const neu = m.ich; if (alt?.id !== neu?.id) { puffer = {}; ansicht = 'challenges'; aendern = false; } if (alt && neu && (alt.name !== neu.name || alt.tag !== neu.tag)) aendern = false;
      if (F.clanBelohnung(m.belohnt)) gewonnen();
      if (alt && neu && alt.id === neu.id && alt.woche.w === neu.woche.w) aufgabeGeschafft(neu.woche.l.filter(z => z.fertig && alt.woche.l.some(a => a.id === z.id && !a.fertig) && challengeById(z.id)).map(z => {
        const ch = challengeById(z.id); return { kopf: 'Clan-Challenge geschafft', text: ch.text(ganz(Math.floor(z.ziel / (ch.teiler || 1)))), lohn: z.mein ? null : 'Ohne deinen Beitrag, darum keine Siegpunkte', punkte: z.punkte };
      }));
      zeichnen(); return true;
    },
    /** Reiter geöffnet */
    zeigen() { if (haus()?.konto) { if (s?.ich && Date.now() > s.ich.woche.bis) tu('stand'); tu('liste'); } zeichnen(); },
    neu: zeichnen,
    /** Ereignis aus einer Runde, dieselben wie bei den täglichen Aufgaben */
    melde(e) {
      const c = s?.ich; if (!c) return;
      for (const z of c.woche.l) { const ch = !z.fertig && challengeById(z.id), n = ch ? beitrag(ch, e) : 0; if (n) puffer[z.id] = (puffer[z.id] || 0) + n; }
      if (!uhr && Object.keys(puffer).length) uhr = setTimeout(abschicken, SENDEN_MS);
    },
    /** Kürzel des Clans eines Spielers dieser Lobby (auch das eigene), sonst '' */
    kuerzel: (id) => (id === ich() ? s?.ich?.tag : haus()?.leute.find(p => p.id === id)?.clan) || '',
    /** Challenges für das Pausemenü, '' ohne Clan */
    pause: () => (s?.ich ? `<h3 class="clan-pause">${marke(s.ich.tag)} Clan-Challenges</h3>${challenges(s.ich)}` : ''),
    get stand() { return s; },
  };
}
