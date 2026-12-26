// Chat mit Kanälen: Team, Lobby, Alle (ganzer Server) und Flüstern (src/net/chat.js). T öffnet die Zeile, Tab wechselt den Kanal, Enter schickt ab, Esc bricht ab.
// In der Runde steht Geschriebenes kurz links im Bild, im Lobby-Bildschirm bleibt die Zeile unten in der Mitte immer sichtbar. Beides ist dasselbe Element.
// Kurzbefehle: /a alle, /l Lobby, /t Team, /w Name Text, /r Text (antworten). Bots im Team lesen den Teamchat mit (src/net/botTeam.js). Aussehen: #chat in menue.css.
import { taste } from '../game/tasten.js';

const ZEILEN = 40, DAUER = 14000;
const KANAL = { team: ['Team', 'Nachricht ans Team'], lobby: ['Lobby', 'Nachricht an deine Lobby'], alle: ['Alle', 'Nachricht an alle auf dem Server'], privat: ['Flüstern', ''] };
const BEFEHL = { a: 'alle', alle: 'alle', all: 'alle', l: 'lobby', lobby: 'lobby', t: 'team', team: 'team' };
const gleich = (a, b) => a.toLowerCase() === b.toLowerCase();

/** eltern = body (das HUD liegt unter dem Lobby-Bildschirm), senden({text, kanal, an}), auf() vor dem Öffnen (Tasten loslassen), zu() danach, team() = habe ich gerade ein Team?,
 *  leute() = [{an, name}], denen man flüstern kann, inLobby() = ist der Lobby-Bildschirm offen? */
export function createChat({ eltern, senden, auf, zu, team, leute, inLobby }) {
  const el = document.createElement('div'); el.id = 'chat'; el.hidden = true;
  el.innerHTML = '<div class="zeilen" role="log" aria-live="polite"></div><form hidden><div class="kanaele" role="radiogroup" aria-label="Kanal"></div><div class="wem" role="radiogroup" aria-label="Empfänger"></div><input maxlength="150" autocomplete="off" spellcheck="false"></form>';
  eltern.appendChild(el); const [liste, form, reihe, wem, feld] = ['.zeilen', 'form', '.kanaele', '.wem', 'input'].map(q => el.querySelector(q));
  let kanal = 'lobby', ziel = null, letzter = null, offen = false, gewaehlt = false; const bekannt = new Map(); // bekannt: wer hier schon geschrieben hat, auch aus anderen Lobbys
  const kanaele = () => (team() ? ['team', 'lobby', 'alle', 'privat'] : ['lobby', 'alle', 'privat']);
  const empfaenger = () => { const l = [...leute()]; for (const p of [...bekannt.values(), ziel]) if (p && !l.some(o => o.an === p.an)) l.push(p); return l; };
  const knopf = (text, an, fn) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(an)); b.tabIndex = -1; b.textContent = text; b.addEventListener('click', () => { fn(); feld.focus(); }); return b; };
  function zeichnen() {
    if (!gewaehlt || !kanaele().includes(kanal)) kanal = team() ? 'team' : 'lobby'; const l = kanal === 'privat' ? empfaenger() : [];
    if (kanal === 'privat') ziel = l.find(o => o.an === ziel?.an) || l[0] || null;
    reihe.replaceChildren(...kanaele().map(k => knopf(KANAL[k][0], k === kanal, () => waehle(k)))); wem.hidden = !l.length;
    wem.replaceChildren(...l.map(o => knopf(o.name, o.an === ziel.an, () => { ziel = o; zeichnen(); }))); wem.querySelector('[aria-checked=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    feld.placeholder = kanal !== 'privat' ? KANAL[kanal][1] : ziel ? `An ${ziel.name} flüstern` : 'Schreibe /w Name Nachricht'; feld.setAttribute('aria-label', feld.placeholder); if (!offen) feld.placeholder += ` (${taste('KeyT')})`; el.dataset.kanal = kanal;
  }
  function waehle(k) { kanal = k; gewaehlt = true; zeichnen(); }
  function info(text) { zeile('info', [text]); }
  function oeffnen() { if (offen) return; offen = true; auf?.(); form.hidden = false; el.classList.add('offen'); zeichnen(); liste.scrollTop = liste.scrollHeight; if (document.activeElement !== feld) feld.focus(); }
  /** verwerfen = auch den angefangenen Text */
  function schliessen(verwerfen) { if (verwerfen) feld.value = ''; if (!offen) return; offen = false; form.hidden = true; el.classList.remove('offen'); feld.blur(); liste.scrollTop = liste.scrollHeight; zeichnen(); zu?.(); }
  /** Kurzbefehl am Zeilenanfang auswerten. Gibt den restlichen Text zurück, null = Fehler, schon gemeldet. */
  function befehl(t) {
    const m = /^\/(\S+)\s*(.*)$/.exec(t); if (!m) return t; const b = m[1].toLowerCase(), rest = m[2];
    if (Object.hasOwn(BEFEHL, b)) { if (!kanaele().includes(BEFEHL[b])) { info('Du hast gerade kein Team'); return null; } waehle(BEFEHL[b]); return rest; }
    if (b === 'r') { if (!letzter) { info('Noch niemand hat dir geflüstert'); return null; } ziel = letzter; waehle('privat'); return rest; }
    if (b === 'w' || b === 'f') { // Namen dürfen Leerzeichen haben: der längste bekannte gewinnt, sonst das erste Wort
      const l = empfaenger().filter(o => gleich(rest.slice(0, o.name.length), o.name) && /^(\s|$)/.test(rest.slice(o.name.length))).sort((x, y) => y.name.length - x.name.length)[0];
      const name = l ? l.name : rest.split(' ')[0]; if (!name) { info('Schreibe /w Name Nachricht'); return null; }
      const text = rest.slice(name.length).trim(); if (l) { ziel = l; waehle('privat'); return text; } if (text) senden({ text, kanal: 'privat', an: name }); return ''; // Fremder: der Server sucht ihn
    }
    info(`/${b} gibt es nicht. Möglich sind /a, /l, /t, /w Name und /r`); return null;
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const roh = feld.value.trim(), t = roh && befehl(roh); if (t === null) return;
    if (t && kanal === 'privat' && !ziel) { info('Gerade ist niemand da, dem du flüstern kannst'); return; }
    if (t) senden({ text: t, kanal, ...(kanal === 'privat' && { an: ziel.an }) }); feld.value = '';
    if (!inLobby() && (t || !roh || kanal !== 'privat')) schliessen(true); // in der Lobby geht das Gespräch weiter, die Zeile bleibt offen
  });
  feld.addEventListener('keydown', (e) => {
    e.stopPropagation(); if (e.isComposing) return;
    if (e.code === 'Escape') { e.preventDefault(); schliessen(true); }
    else if (e.code === 'Tab') { e.preventDefault(); const k = kanaele(); waehle(k[(k.indexOf(kanal) + (e.shiftKey ? k.length - 1 : 1)) % k.length]); }
    else if (kanal === 'privat' && (e.code === 'ArrowUp' || e.code === 'ArrowDown')) { e.preventDefault(); const l = empfaenger(); if (l.length) { ziel = l[(l.findIndex(o => o.an === ziel?.an) + (e.code === 'ArrowUp' ? l.length - 1 : 1)) % l.length]; zeichnen(); } }
  });
  feld.addEventListener('keyup', (e) => e.stopPropagation());
  feld.addEventListener('focus', oeffnen); // Klick in die Zeile der Lobby
  feld.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== feld) schliessen(); }, 0));
  el.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); }); // Klick auf Kanal oder Namen lässt die Zeile offen

  function zeile(art, teile) {
    const z = document.createElement('div'), unten = liste.scrollHeight - liste.scrollTop - liste.clientHeight < 8; z.className = art; z.append(...teile); liste.appendChild(z);
    while (liste.children.length > ZEILEN) liste.firstChild.remove(); if (unten || !offen) liste.scrollTop = liste.scrollHeight; setTimeout(() => z.classList.add('alt'), DAUER);
  }
  return {
    get offen() { return offen; }, get kanal() { return kanal; }, oeffnen, schliessen,
    /** Erst nach dem Beitreten gibt es jemanden, dem man schreiben kann */
    bereit() { el.hidden = false; zeichnen(); },
    /** Rundenbeginn oder Rückkehr: Jede Runde beginnt im Teamchat, ohne Team in der Lobby. Angefangener Text bleibt stehen. */
    phase() { gewaehlt = false; schliessen(); zeichnen(); },
    /** Mitspieler haben sich geändert. weg = die Lobby gewechselt: Nummern und Gespräche der alten Lobby gelten nicht mehr */
    neu(weg) { if (weg) for (const z of [...liste.children]) if (!z.matches('.alle,.privat')) z.remove(); if (!el.hidden) zeichnen(); },
    /** m = Nachricht vom Server, name = Absender (beim Flüstern der andere), farbe = Farbe des Namens (Zahl), wer = {an, name} zum Antworten, falls bekannt, tag = Clan-Kürzel */
    zeige(m, name, farbe, wer, tag, text = m.text) {
      if (m.kanal === 'info') { info(m.text); return; }
      const k = Object.hasOwn(KANAL, m.kanal) ? m.kanal : 'lobby', i = document.createElement('i'), b = document.createElement(wer ? 'button' : 'b');
      i.textContent = k === 'privat' ? (m.ich ? 'An' : 'Von') : KANAL[k][0]; b.textContent = tag ? `[${tag}] ${name}` : name; b.className = 'wer'; if (farbe != null) b.style.color = '#' + farbe.toString(16).padStart(6, '0');
      if (wer) { b.type = 'button'; b.tabIndex = -1; b.title = `${name} etwas flüstern`; b.addEventListener('click', () => { ziel = wer; waehle('privat'); oeffnen(); feld.focus(); }); bekannt.delete(wer.an); bekannt.set(wer.an, wer); if (bekannt.size > 8) bekannt.delete(bekannt.keys().next().value); if (k === 'privat' && !m.ich) letzter = wer; }
      zeile(k, [i, ' ', b, ' ', text]); if (offen && kanal === 'privat') zeichnen();
    },
  };
}
