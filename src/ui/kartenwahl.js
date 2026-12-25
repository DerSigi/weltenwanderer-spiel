// Übersicht aller Karten einer Spielart mit Bild, Name und Beschreibung. Öffnet sich in der Lobby über „Alle Karten“ oder einen Klick auf das Kartenbild.
const CSS = `
#lbKarten{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;padding:4em var(--rand) 2.4em;background:#050f14fa;animation:sicht .15s}
#lbKarten header{display:flex;align-items:baseline;gap:1em;margin-bottom:1.3em}#lbKarten h2{margin:0;font-size:3em;line-height:.95;font-weight:700;text-transform:uppercase}#lbKarten header small{font-size:1.1em;color:var(--leise)}#lbKarten header .knopf{margin-left:auto}
.kw-gitter{flex:1;min-height:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(19em,1fr));grid-auto-rows:max-content;gap:.8em;margin:-4px;padding:4px .8em 1em 4px;overflow:auto;scrollbar-width:thin;scrollbar-color:#e6f1ec40 #0000}
#intro .kw-gitter .karte{height:auto;aspect-ratio:16/8.4;transition:transform .12s}#intro .kw-gitter .karte:hover{transform:translateY(-3px)}#intro .kw-gitter .karte:hover img{filter:none}
.kw-gitter .karte b{font-size:1.65em}.kw-gitter .karte[aria-checked=true]{outline:3px solid var(--bern)}.kw-gitter .karte em{position:absolute;z-index:1;top:0;left:0;padding:.2em .7em;font-style:normal;font-weight:600;background:var(--bern);color:var(--tinte)}
#intro .karte .alle{position:absolute;z-index:1;left:.7em;top:.7em;height:1.9em;padding:0 .75em;font-weight:600;background:#06121ab3;transition:background .12s}#intro .karte .alle:hover{background:var(--weiss);color:var(--tinte)}
.lb-pane .karte:has(.alle)>img{cursor:pointer}`;

/** eltern = #intro, bild(id) → Adresse, esc(text) */
export function createKartenwahl({ eltern, esc }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'lbKarten'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Karte wählen'); eltern.appendChild(el);
  let nimm = null, vorher = null;
  function zu() { if (el.hidden) return; el.hidden = true; el.innerHTML = ''; nimm = null; if (vorher?.isConnected) vorher.focus({ focusVisible: false }); vorher = null; }
  el.addEventListener('click', (e) => { const k = e.target.closest('[data-karte]'); if (k) { const f = nimm; zu(); f(k.dataset.karte); } else if (e.target.closest('[data-zu]') || e.target === el) zu(); });
  addEventListener('keydown', (e) => {
    if (el.hidden) return; e.stopImmediatePropagation();
    if (e.code === 'Escape') { e.preventDefault(); zu(); return; }
    pfeile(e, el.querySelector('.kw-gitter'));
    if (e.code === 'Tab') { // im Fenster bleiben
      const k = [...el.querySelectorAll('button')], i = k.indexOf(document.activeElement); e.preventDefault(); k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length].focus();
    }
  }, true);
  return {
    /** o: { titel, karten: [{id, name, description}], gewaehlt, bild, fn(id) } */
    open(o) {
      vorher = document.activeElement; nimm = o.fn;
      el.innerHTML = `<header><h2>Karte wählen</h2><small>${esc(o.titel)}</small><button type="button" class="knopf" data-zu>Schließen <kbd>Esc</kbd></button></header><div class="kw-gitter" role="radiogroup" aria-label="Karten">${o.karten.map(k =>
        `<button type="button" role="radio" class="karte" data-karte="${k.id}" aria-checked="${k.id === o.gewaehlt}"><img alt="" src="${o.bild(k.id)}">${k.id === o.gewaehlt ? '<em>Gewählt</em>' : ''}<div><b>${esc(k.name)}</b><span class="info">${esc(k.description || '')}</span></div></button>`).join('')}</div>`;
      el.hidden = false; el.querySelector('[aria-checked=true]')?.focus({ focusVisible: false });
    },
    isOpen: () => !el.hidden, zu,
  };
}

/** Mit den Pfeiltasten zum nächsten Knopf in dieser Richtung, für Listen und Gitter. true = Taste verbraucht */
export function pfeile(e, gruppe) {
  const r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code], von = document.activeElement; if (!r || !gruppe?.contains(von) || !von.matches('button')) return false;
  const mitte = (x) => { const b = x.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, [x, y] = mitte(von); let ziel = null, best = Infinity;
  for (const k of gruppe.querySelectorAll('button:not(:disabled)')) {
    if (k === von || !k.offsetParent) continue; const m = mitte(k), dx = m[0] - x, dy = m[1] - y, vor = dx * r[0] + dy * r[1], quer = Math.abs(dx * r[1]) + Math.abs(dy * r[0]);
    if (vor > 2 && vor + quer * 3 < best) { best = vor + quer * 3; ziel = k; }
  }
  e.preventDefault(); if (ziel) { ziel.focus(); ziel.scrollIntoView({ block: 'nearest' }); } return true;
}
