// Freunde und Lobbys auf einem Server (src/net/lobbys.js): Liste rechts unten in der Lobby, Einladungen als Meldung oben.
// Der Server schickt mit „haus“ immer den ganzen Stand. Ohne „haus“ (Solo, Tailscale-Gastgeber) bleibt alles unsichtbar.
import { modusById } from '../net/modi.js';
import { MAPS } from '../world/terrain.js';

/** Freundeliste auf- oder zugeklappt: gilt für beide Listen (Server und Tailscale) und bleibt gemerkt. null = noch nie selbst gewählt */
export const klappe = {
  get offen() { try { const v = localStorage.getItem('ww-freunde'); return v === null ? null : v === 'auf'; } catch (e) { return null; } },
  set offen(an) { try { localStorage.setItem('ww-freunde', an ? 'auf' : 'zu'); } catch (e) {} },
};
/** Kopf der Liste, ein Klick darauf klappt sie ein */
export const klappKopf = (info) => `<header><button type="button" data-klapp aria-expanded="true" title="Freunde einklappen"><h3>Freunde</h3><small>${info}</small></button></header>`;

const $ = (id) => document.getElementById(id), CODE = 'ww-lobby', SITZ = 'ww-sitz';
const speicher = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} } };
/** Lobbycode aus dem Einladungslink (#lobby=CODE), sonst der dieses Tabs (Neuladen, Update) */
const ausLink = typeof location !== 'undefined' ? (/[#&]lobby=([a-z]{5})\b/i.exec(location.hash)?.[1] || '').toUpperCase() : '';
if (ausLink) { speicher.set(CODE, ausLink); history.replaceState(null, '', location.pathname + location.search); }

/** Zusatz zum hello: gewünschte Lobby und ein Kennzeichen dieses Tabs, an dem der Server auch Gäste wiedererkennt */
export function helloZusatz() {
  let sitz = speicher.get(SITZ);
  if (!sitz) { sitz = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); speicher.set(SITZ, sitz); }
  return { lobby: speicher.get(CODE) || undefined, sitz };
}
export const eingeladen = () => ausLink;
/** Beim nächsten Laden eine neue eigene Lobby statt der bisherigen */
export const lobbyVergessen = () => speicher.set(CODE, '');

/** send(msg) an den Server, leitet() = bin ich Anführer?, inRunde() = läuft gerade meine Runde?, frage(text, ja) = Rückfrage */
export function createFreunde({ send, esc, toast, leitet, inRunde }) {
  const box = $('lbHaus'), btn = $('lbHausBtn'), meldung = $('einladung');
  let h = null, offen = klappe.offen, sicher = null; // sicher = Knopf, der ein zweites Mal gedrückt werden muss
  const haus = (was, mehr) => send({ t: 'haus', was, ...mehr });
  const knopf = (was, wert, text, titel = '') => `<button type="button" class="knopf" data-h="${was}" data-w="${esc(wert)}"${titel ? ` title="${titel}"` : ''}>${sicher === was + wert ? 'Sicher?' : text}</button>`;
  const zeile = (name, info, knoepfe = '', cls = 'on', clan = '') => `<li class="${cls}"><span class="who"><b>${clan ? `<span class="clan-tag">${esc(clan)}</span> ` : ''}${esc(name)}</b><small>${esc(info)}</small></span>${knoepfe ? `<span class="acts">${knoepfe}</span>` : ''}</li>`;
  const teil = (titel, zeilen) => (zeilen.length ? `<h4>${titel}</h4><ul>${zeilen.join('')}</ul>` : '');
  function zeichnen() {
    const auf = offen ?? !h?.leute.length; // steht jemand neben dir auf der Bühne, bleibt sie frei
    btn.hidden = !h; box.hidden = !h || !auf; btn.setAttribute('aria-expanded', String(!!h && auf)); if (!h) return;
    const on = h.freunde.filter(f => f.on).length, chef = leitet(); btn.querySelector('b').textContent = on; btn.classList.toggle('on', on > 0);
    btn.querySelector('em').textContent = !auf && h.anfragen.length ? (h.anfragen.length > 1 ? `${h.anfragen.length} Anfragen` : '1 Anfrage') : ''; // zugeklappt geht keine Anfrage unter
    if (box.hidden) return;
    // Eingaben überstehen das Neuzeichnen
    const feld = document.activeElement?.closest?.('#lbHaus input'), merk = [...box.querySelectorAll('input')].map(i => [i.name, i.value]), rolle = box.scrollTop, sel = feld && [feld.name, feld.selectionStart, feld.selectionEnd];
    box.innerHTML = klappKopf(h.konto ? `${on} online` : 'Als Gast') +
      teil('Anfragen', h.anfragen.map(n => zeile(n, 'Möchte dein Freund sein', knopf('annehmen', n, 'Annehmen') + knopf('entfernen', n, 'Ablehnen')))) +
      (h.konto ? (h.freunde.length || h.gesendet.length ? '<ul>' + h.freunde.map(f => zeile(f.name, !f.on ? 'Offline' : f.hier ? 'In deiner Lobby' : f.laeuft ? 'Spielt gerade' : 'Online',
          f.on && !f.hier ? knopf('einladen', f.name, 'Einladen', 'In deine Lobby einladen') + (f.code ? knopf('wechsel', f.code, 'Beitreten', 'In die Lobby dieses Freunds wechseln') : '') : f.on ? '' : knopf('entfernen', f.name, 'Entfernen'), f.on ? 'on' : 'off', f.clan)).join('') +
          h.gesendet.map(n => zeile(n, 'Anfrage geschickt', knopf('entfernen', n, 'Zurückziehen'), 'off')).join('') + '</ul>' : '<p>Noch keine Freunde. Gib den Kontonamen ein und schicke eine Anfrage.</p>') +
        '<form data-f="anfrage"><input name="name" maxlength="16" placeholder="Name des Kontos" aria-label="Name des Kontos" autocomplete="off" spellcheck="false"><button class="knopf">Hinzufügen</button></form>'
        : '<p>Mit einem Konto kannst du Freunde hinzufügen. Einladen geht auch ohne, über den Link.</p>') +
      `<h4>Deine Lobby <span class="code">${h.lobby.code}</span></h4>` + (h.leute.length ? `<ul>${h.leute.map(p => zeile(p.name, p.freund === 'ja' ? 'Freund' : p.freund === 'angefragt' ? 'Anfrage geschickt' : 'In der Lobby',
        (p.freund === 'nein' ? knopf('freund', p.name, 'Hinzufügen', 'Als Freund hinzufügen') : '') + (chef ? knopf('leitung', p.id, 'Anführer', 'Zum Anführer machen') + knopf('raus', p.id, 'Entfernen', 'Aus der Lobby entfernen') : ''), 'on', p.clan)).join('')}</ul>` : '') +
      `<div class="foot">${knopf('link', '', 'Link kopieren', 'Wer den Link öffnet, landet in deiner Lobby')}${chef ? knopf('offen', h.lobby.offen ? '' : '1', h.lobby.offen ? 'Für alle offen' : 'Nur mit Einladung', 'Umschalten, wer ohne Einladung beitreten darf') : ''}${h.leute.length ? knopf('neu', '', 'Lobby verlassen', 'Zurück in eine eigene Lobby') : ''}</div>` +
      teil('Offene Lobbys', h.lobbys.map(l => zeile(l.leiter, `${l.n} Spieler, ${l.laeuft ? 'Runde läuft' : modusById(l.art).name} auf ${MAPS.find(m => m.id === l.map)?.name || l.map}`, knopf('wechsel', l.code, 'Beitreten')))) +
      '<form data-f="code"><input name="code" maxlength="5" placeholder="Lobbycode" aria-label="Lobbycode" autocomplete="off" spellcheck="false"><button class="knopf">Beitreten</button></form>';
    for (const [n, v] of merk) { const i = box.querySelector(`input[name=${n}]`); if (i) i.value = v; }
    if (sel) { const i = box.querySelector(`input[name=${sel[0]}]`); if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(sel[1], sel[2]); } } box.scrollTop = rolle;
  }
  function melden() {
    const e = h?.einladungen.at(-1); meldung.hidden = !e || inRunde(); if (meldung.hidden) return;
    meldung.innerHTML = `<b>${esc(e.von)} lädt dich ein</b><span>In die Lobby ${e.code} wechseln?</span><div>${knopf('wechsel', e.code, 'Beitreten')}${knopf('ablehnen', e.code, 'Ablehnen')}</div>`;
  }
  function klick(ev) {
    const b = ev.target.closest('[data-h]'); if (!b) return; const was = b.dataset.h, w = b.dataset.w; b.blur();
    if (['raus', 'leitung'].includes(was) || was === 'entfernen' && h.freunde.some(f => f.name === w)) { // erst nachfragen
      if (sicher !== was + w) { sicher = was + w; zeichnen(); const s = sicher; setTimeout(() => { if (sicher === s) { sicher = null; zeichnen(); } }, 3000); return; } sicher = null;
    }
    if (was === 'link') { const url = `${location.origin}/#lobby=${h.lobby.code}`; (navigator.clipboard?.writeText(url) || Promise.reject()).then(() => toast('Einladungslink kopiert'), () => prompt('Zum Kopieren markieren', url)); return; }
    if (was === 'freund') haus('anfrage', { name: w }); else if (was === 'leitung' || was === 'raus') haus(was, { id: +w }); else if (was === 'offen') haus('offen', { an: !!w });
    else if (was === 'wechsel' || was === 'ablehnen') haus(was, { code: w }); else haus(was, { name: w });
  }
  box.addEventListener('click', klick); meldung.addEventListener('click', klick);
  box.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target, i = f.querySelector('input'), v = i.value.trim(); if (!v) return; i.value = ''; if (f.dataset.f === 'anfrage') haus('anfrage', { name: v }); else haus('wechsel', { code: v }); });
  for (const t of ['keydown', 'keyup']) box.addEventListener(t, (e) => { if (e.target.closest('input')) e.stopPropagation(); }); // Tippen löst keine Spieltasten aus
  const klappen = (an) => { klappe.offen = offen = an; zeichnen(); if (!an) btn.focus({ focusVisible: false }); };
  btn.addEventListener('click', () => klappen(box.hidden));
  box.addEventListener('click', (e) => { if (e.target.closest('[data-klapp]')) klappen(false); });
  return {
    onNet(m) {
      if (m.t === 'haus') { h = m; speicher.set(CODE, m.lobby.code); zeichnen(); melden(); return true; }
      if (m.t === 'einladung') { toast(`${m.von} lädt dich in die eigene Lobby ein${inRunde() ? ', annehmen kannst du nach der Runde' : ''}`, '#f5a623'); return true; }
      return false;
    },
    /** Leitung oder Phase hat sich geändert */
    neu() { if (h) { zeichnen(); melden(); } },
    get stand() { return h; },
  };
}
