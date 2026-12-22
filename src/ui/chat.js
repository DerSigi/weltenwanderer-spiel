// Teamchat im Spiel: T öffnet die Zeile, Enter schickt ab, Esc bricht ab. Bots im Team lesen mit und antworten (src/net/botTeam.js).
// Was geschrieben wurde, steht kurz links im Bild; bei offener Zeile sind die letzten Nachrichten wieder zu sehen. Aussehen: #chat in index.template.html.
const ZEILEN = 8, DAUER = 14000;

/** eltern = HUD, senden(text), auf() vor dem Öffnen (Tasten loslassen), zu() danach. */
export function createChat({ eltern, senden, auf, zu }) {
  const el = document.createElement('div'); el.id = 'chat';
  el.innerHTML = '<div class="zeilen" role="log" aria-live="polite"></div><form hidden><input maxlength="120" autocomplete="off" spellcheck="false"></form>';
  eltern.appendChild(el); const liste = el.querySelector('.zeilen'), form = el.querySelector('form'), feld = form.querySelector('input');
  function schliessen() { if (form.hidden) return; form.hidden = true; el.classList.remove('offen'); feld.value = ''; feld.blur(); zu?.(); }
  form.addEventListener('submit', (e) => { e.preventDefault(); const t = feld.value.trim(); if (t) senden(t); schliessen(); });
  feld.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape' || e.code === 'Tab') { e.preventDefault(); schliessen(); } });
  feld.addEventListener('keyup', (e) => e.stopPropagation());
  feld.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== feld) schliessen(); }, 0));
  return {
    get offen() { return !form.hidden; },
    oeffnen(team) { auf?.(); feld.placeholder = team ? 'Nachricht ans Team' : 'Nachricht an alle'; feld.setAttribute('aria-label', feld.placeholder); form.hidden = false; el.classList.add('offen'); feld.focus(); },
    schliessen,
    /** Nachricht anzeigen. farbe = Farbe des Namens (Zahl). */
    zeige(name, text, farbe, team) {
      const z = document.createElement('div'), b = document.createElement('b'); b.textContent = name; b.style.color = '#' + (farbe ?? 0xece7db).toString(16).padStart(6, '0');
      z.append(b, team ? ' ' : ' (alle) ', text); liste.appendChild(z); while (liste.children.length > ZEILEN) liste.firstChild.remove();
      setTimeout(() => z.classList.add('alt'), DAUER);
    },
    leeren() { liste.replaceChildren(); schliessen(); },
  };
}
