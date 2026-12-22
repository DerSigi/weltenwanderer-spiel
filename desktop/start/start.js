// Launcher: „Lobby starten“ führt in einem Klick über Tailscale in die eigene Lobby.
// Beim ersten Mal öffnet sich die Tailscale-Anmeldung im Browser, danach verbindet sich das Spiel beim Start von selbst.
'use strict';
const $ = (id) => document.getElementById(id);
const app = window.ww;            // Brücke aus preload.cjs
let zustand = null;            // vom Hauptprozess
let netz = { Phase: 'offline' }; // vom Tailscale-Starter
let wunsch = null;             // { art: 'host' } | { art: 'join', id } – wird ausgeführt, sobald die Verbindung steht
let verbindet = false, browserOffen = false, selbstVerbunden = false, laedt = false, getrennt = false;

const el = (tag, klasse, text) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text != null) e.textContent = text; return e; };
const knopf = (klasse, text, fn) => { const b = el('button', klasse, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
const fehler = (t) => { $('fehler').textContent = t || ''; };
const istSpielgeraet = (p) => /^(weltenwanderer|spielrunde)-/i.test(p.Name);
const geraeteName = (p) => p.Name.replace(/^weltenwanderer-/i, '');

// ---- Tailscale ----
async function verbinden(mitBrowser) {
  if (verbindet) return;
  verbindet = true; getrennt = false; fehler('');
  if (mitBrowser) browserOffen = false;
  zeichnen();
  const s = netz.Phase === 'login' ? netz : await app.netz('connect');
  verbindet = false;
  if (s.fehler) { wunsch = null; fehler(s.fehler); } else await neuerNetzstand(s, mitBrowser);
  zeichnen();
}
let browserErlaubt = false;    // Anmeldeseite nur öffnen, wenn man selbst geklickt hat
async function neuerNetzstand(s, mitBrowser) {
  if (mitBrowser) browserErlaubt = true;
  if (s.fehler) return;
  const vorher = netz.Phase; netz = s;
  if (s.Phase === 'login' && s.Auth && browserErlaubt && !browserOffen) { browserOffen = true; app.anmelden(); }
  if (s.Phase === 'online') {
    browserErlaubt = browserOffen = false;
    if (wunsch) { const w = wunsch; wunsch = null; insSpiel(w); }
  }
  if (s.Phase === 'offline' && vorher !== 'offline') { wunsch = null; if (s.Message) fehler(s.Message); }
}
async function insSpiel(w) {
  laden(w.art === 'host' ? 'Lobby wird geöffnet' : 'Lobby wird betreten');
  const r = await app.tailscale(w.art, w.id);
  if (!r.ok) { laden(null); fehler(r.fehler); }
}
function spieleUeberTailscale(w) {
  if (laedt) return;
  fehler('');
  if (netz.Phase === 'online') return insSpiel(w);
  wunsch = w; verbinden(true);
}
async function trennen(aktion) {
  wunsch = null; getrennt = true;
  const s = await app.netz(aktion);
  if (s.fehler) fehler(s.fehler); else netz = s;
  zeichnen();
}
function laden(text) { laedt = !!text; $('laden').hidden = !text; $('ladenText').textContent = text || ''; }

// ---- Anzeige ----
let freundeKey = '';
function zeichneFreunde() {
  const phase = !zustand?.tailscale ? 'fehlt' : verbindet ? 'laden' : netz.Phase;
  $('netz').dataset.phase = phase;
  $('netz').textContent = { online: 'Verbunden', login: 'Anmeldung offen', laden: 'Verbinde …' }[phase] || 'Nicht verbunden';
  const geraete = (netz.Peers || []).filter(istSpielgeraet)
    .sort((a, b) => !!b.Lobby - !!a.Lobby || b.Online - a.Online || a.Name.localeCompare(b.Name));
  const key = JSON.stringify([phase, geraete, !!netz.Auth, netz.Message, netz.Account, zustand?.serverPort]);
  if (key === freundeKey) return; freundeKey = key;
  const box = $('freunde'); box.replaceChildren();
  if (phase === 'fehlt') { box.append(el('p', '', zustand ? 'Der Tailscale-Teil fehlt in dieser App-Version. Aktualisiere die App.' : '')); return; }
  if (phase === 'laden') { box.append(el('p', '', 'Tailscale-Verbindung wird aufgebaut.')); return; }
  if (phase === 'login') {
    box.append(el('p', '', netz.Message || (netz.Auth ? 'Melde dich im Browser bei Tailscale an. Hier geht es danach von selbst weiter.' : 'Anmeldeseite wird vorbereitet.')));
    const r = el('div', 'reihe');
    if (netz.Auth) r.append(knopf('knopf haupt', 'Anmeldeseite öffnen', () => app.anmelden()));
    r.append(knopf('text', 'Abbrechen', () => trennen('disconnect'))); box.append(r); return;
  }
  if (phase !== 'online') {
    box.append(el('p', '', zustand.serverPort ? 'Deine WLAN-Runde läuft noch. Beim Verbinden mit Tailscale wird sie beendet.'
      : zustand.netzGemerkt ? 'Verbinde dich, um offene Lobbys deiner Freunde zu sehen.' : 'Spiele übers Internet mit Freunden. Du meldest dich einmal bei Tailscale an, danach verbindet sich das Spiel von selbst.'));
    box.append(knopf('knopf haupt', 'Verbinden', () => verbinden(true))); return;
  }
  if (geraete.length) {
    const ul = el('ul');
    for (const p of geraete) {
      const li = el('li', p.Lobby ? 'lobby' : p.Online ? '' : 'offline'), wer = el('div');
      wer.append(el('b', '', p.Lobby?.Host || geraeteName(p)), el('small', '', p.Lobby ? `Lobby offen, ${p.Lobby.Players} Spieler` : p.Online ? 'Online' : 'Offline'));
      wer.title = [p.Name, p.User].filter(Boolean).join(' · ');
      li.append(wer);
      // Ältere Versionen (spielrunde-…) melden ihre Lobby nicht, dort einfach versuchen lassen
      if (p.Lobby || p.Online && /^spielrunde-/i.test(p.Name)) li.append(knopf('knopf', 'Beitreten', () => spieleUeberTailscale({ art: 'join', id: p.ID })));
      ul.append(li);
    }
    box.append(ul);
  } else box.append(el('p', '', 'Noch keine Freunde mit dem Spiel in deinem Tailscale-Netz. Lade sie in dein Netz ein oder teile dein Spielgerät mit ihnen.'));
  const r = el('div', 'reihe'), link = el('a', 'text', 'Freunde einladen');
  link.href = 'https://login.tailscale.com/admin/machines'; link.target = '_blank';
  const ab = knopf('text', 'Abmelden', () => trennen('logout')); if (netz.Account) ab.title = netz.Account;
  r.append(link, ab); box.append(r);
}
function zeichnen() {
  const z = zustand; if (!z) return;
  const bereit = !!z.spiel && z.status.schritt === 'bereit';
  $('start').disabled = !bereit || !z.tailscale || (!!wunsch && verbindet);
  $('startText').textContent = 'Lobby starten';
  $('startInfo').textContent = !bereit ? (z.status.schritt === 'kaputt' ? 'Spiel nicht gefunden' : 'Spiel wird vorbereitet …')
    : wunsch && netz.Phase === 'login' ? 'Warte auf deine Anmeldung im Browser'
    : wunsch || verbindet ? 'Verbinde mit Tailscale …'
    : netz.Phase === 'online' ? 'Über Tailscale. Freunde können sofort beitreten.' : 'Über Tailscale mit Freunden spielen';
  $('lan').disabled = !bereit;
  $('lanText').textContent = z.serverPort ? 'Zurück zur WLAN-Runde' : 'Solo und WLAN';
  $('lanInfo').textContent = z.serverPort && z.adressen.length ? `Beitreten unter ${z.adressen[0]}:${z.serverPort}` : 'Gegen Bots oder im selben WLAN';
  for (const b of $('modi').children) b.setAttribute('aria-checked', String(+b.dataset.modus === z.einstellungen.modus));
  $('status').textContent = z.status.text; $('status').title = z.status.detail || '';
  $('versionen').textContent = `Spiel ${z.spiel ? z.spiel.name || z.spiel.version : '–'}, App ${z.appVersion}`; $('versionen').title = z.spiel ? z.spiel.version : '';
  zeichneNeues(z.spiel);
  $('protokoll').textContent = z.protokoll.join('\n');
  $('vollbild').textContent = z.einstellungen.vollbild ? 'Fenstermodus' : 'Vollbild';
  const u = z.appUpdate;
  $('appUpdate').hidden = !(u && u.neu);
  if (u) { $('appUpdateText').textContent = u.text || ''; $('appUpdateKnopf').hidden = !(u.bereit || u.link); $('appUpdateKnopf').textContent = u.link ? 'Herunterladen' : 'Jetzt neu starten'; }
  zeichneFreunde();
}
let neuesKey = '';
/** Was ist neu? Kommt mit dem Spielstand aus neuigkeiten.json. */
function zeichneNeues(spiel) {
  const punkte = spiel && Array.isArray(spiel.neues) ? spiel.neues : [], key = JSON.stringify([spiel && spiel.name, punkte]);
  if (key === neuesKey) return; neuesKey = key;
  $('neues').hidden = !punkte.length; $('neuesTitel').textContent = `Neu in Version ${spiel && spiel.name}`;
  $('neuesListe').replaceChildren(...punkte.map(([titel, text]) => { const li = el('li'); li.append(el('b', '', titel), text); return li; }));
}
function neuerZustand(z) {
  const erster = !zustand; zustand = z;
  if (erster) { $('name').value = z.einstellungen.name; $('start').focus({ focusVisible: false }); }
  // Schon einmal angemeldet: gleich verbinden (nicht, solange eine WLAN-Runde mit Gästen laufen könnte)
  if (z.status.schritt === 'bereit' && z.tailscale && z.netzGemerkt && !z.serverPort && !selbstVerbunden && !getrennt) {
    selbstVerbunden = true;
    app.netz('status').then(s => { if (s.Phase === 'offline') verbinden(false); else neuerNetzstand(s).then(zeichnen); });
  }
  zeichnen();
}

// ---- Bedienung ----
$('start').addEventListener('click', () => spieleUeberTailscale({ art: 'host' }));
$('lan').addEventListener('click', async () => {
  if (laedt) return;
  fehler(''); wunsch = null; laden('Spiel wird gestartet');
  const r = await app.spielen(); if (!r.ok) { laden(null); fehler(r.fehler); }
});
$('modi').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-modus]'); if (!b) return;
  zustand.einstellungen = await app.merken({ modus: +b.dataset.modus }); zeichnen();
});
$('name').addEventListener('change', async () => { zustand.einstellungen = await app.merken({ name: $('name').value }); });
$('name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('name').blur(); });
$('adresseAuf').addEventListener('click', () => {
  const auf = $('adresseFeld').hidden; $('adresseFeld').hidden = !auf; $('adresseAuf').setAttribute('aria-expanded', String(auf)); if (auf) $('adresse').focus();
});
$('adresse').value = localStorage.getItem('ww-letzte-adresse') || '';
$('adresseFeld').addEventListener('submit', async (e) => {
  e.preventDefault(); if (laedt) return;
  fehler(''); localStorage.setItem('ww-letzte-adresse', $('adresse').value); laden('Lobby wird betreten');
  const r = await app.beitreten($('adresse').value); if (!r.ok) { laden(null); fehler(r.fehler); }
});
$('beenden').addEventListener('click', () => app.beenden());
$('vollbild').addEventListener('click', () => app.vollbild());
$('pruefen').addEventListener('click', () => app.nachUpdatesSuchen().then(neuerZustand));
$('appUpdateKnopf').addEventListener('click', () => app.appUpdateInstallieren());
$('protokollAuf').addEventListener('click', () => $('protokollFenster').showModal());

app.beiStatus(neuerZustand);
app.zustand().then(neuerZustand);
let fragt = false;
setInterval(async () => {
  if (fragt || verbindet || laedt || netz.Phase === 'offline') return;
  fragt = true;
  try { const s = await app.netz('status'); if (!verbindet && !laedt) { await neuerNetzstand(s); zeichnen(); } } finally { fragt = false; }
}, 1500);
