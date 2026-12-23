// Kurze Meldungen oben in der Bildmitte (toast) und die Leiste bei verlorener Verbindung.
// Bis zu drei Meldungen stehen untereinander, statt sich gegenseitig zu überschreiben. Steht außerhalb des HUD, damit man sie auch in der Lobby sieht.
const CSS = `
#toast{position:fixed;left:50%;top:21%;z-index:56;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:.15em;max-width:90vw;font:600 calc(clamp(18px,2.6vmin,36px)*var(--hud-k,1))/1.25 var(--tech);pointer-events:none}
#toast div{max-width:100%;box-sizing:border-box;padding:.1em .6em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 0 .5em #000,0 1px 2px #000;animation:meldung var(--dauer) forwards}
#toast div:not(:last-child){font-size:.82em}
body.lobby-offen #toast{top:calc(6em + 1vh);font-size:clamp(17px,2.2vmin,32px)}body.lobby-offen #toast div{background:#070a0ce6;text-shadow:none}
body.wiederholung #toast,body:has(#rundmeldung.an) #toast{visibility:hidden}
@keyframes meldung{0%{opacity:0;transform:translateY(.35em)}7%,82%{opacity:1;transform:none}100%{opacity:0}}
#verbindung{position:fixed;left:50%;top:0;z-index:94;transform:translateX(-50%);display:flex;align-items:center;gap:1.2em;padding:.8em 1.2em;background:#070a0cf5;border-bottom:3px solid var(--rot);color:var(--weiss);font:500 clamp(16px,2vmin,26px)/1.25 var(--tech)}
#verbindung[hidden]{display:none}#verbindung b{display:block;font-size:1.15em;font-weight:600}#verbindung button{flex:none;border:0;padding:.55em 1em;font:600 1em var(--tech);background:var(--weiss);color:var(--tinte);cursor:pointer}#verbindung button:hover:enabled{background:var(--bern)}#verbindung button:disabled{opacity:.6;cursor:default}
@media(prefers-reduced-motion:reduce){@keyframes meldung{0%,82%{opacity:1}100%{opacity:0}}}`;
const MAX = 3;
let feld = null;
const stil = () => { if (feld) return; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); feld = document.getElementById('toast'); };

export function toast(text, farbe) {
  stil(); text = String(text);
  for (const e of [...feld.children]) if (e.textContent === text) e.remove(); // gleiche Meldung nur einmal
  while (feld.children.length >= MAX) feld.firstChild.remove();
  const e = document.createElement('div'), dauer = Math.min(4500, 2300 + Math.max(0, text.length - 24) * 45); // lange Sätze bleiben länger stehen
  e.textContent = text; e.style.color = farbe || '#fff'; e.style.setProperty('--dauer', dauer + 'ms'); feld.appendChild(e); setTimeout(() => e.remove(), dauer);
}

/** Verbindung zum Server weg: bleibt stehen, bis man neu verbindet. Danach lädt die Seite und tritt derselben Lobby wieder bei (vorbereiten merkt das vor). */
export function verbindungWeg(vorbereiten) {
  stil(); if (document.getElementById('verbindung')) return;
  const el = document.createElement('div'); el.id = 'verbindung'; el.setAttribute('role', 'alert');
  el.innerHTML = '<div><b>Verbindung zum Server verloren</b><span>Dein Fortschritt ist gespeichert.</span></div><button type="button">Neu verbinden</button>'; document.body.appendChild(el);
  if (document.pointerLockElement) document.exitPointerLock();
  const text = el.querySelector('span'), knopf = el.querySelector('button');
  const versuch = async () => {
    try { const r = await fetch(location.href, { cache: 'no-store', signal: AbortSignal.timeout(5000) }); if (!r.ok) throw 0; vorbereiten(); location.reload(); }
    catch (e) { text.textContent = 'Der Server antwortet noch nicht. Es wird weiter versucht.'; setTimeout(versuch, 2000); }
  };
  knopf.addEventListener('click', () => { knopf.disabled = true; knopf.textContent = 'Verbinde …'; versuch(); });
}
