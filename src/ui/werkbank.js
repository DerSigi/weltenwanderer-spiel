// Werkbank im Hauptmenü: Aufsätze je Waffe ansehen, freischalten und anbauen. Die Auswahl gilt in allen Spielarten ohne Beute (außer Waffenspiel und Surfen) und auf dem Übungsplatz.
// Das Element füllt seinen Behälter und ist für die rechte Bildschirmhälfte gedacht, links steht das 3D-Modell: Dafür ruft die Werkbank modell(waffe, aufsätze) auf.
// Fährt man mit der Maus über einen Aufsatz, zeigen Modell und Werte, was er ändern würde. Test: tools/test-werkbank-browser.mjs.
import { WEAPONS, WEAPON_IDS, RARITIES } from '../game/weapons.js';
import { AUFSAETZE, PLAETZE, PLATZ_NAMEN, anbauen, waffeMit, freieAufsaetze, aufsaetzeFuer } from '../game/aufsaetze.js';
import * as F from '../game/fortschritt.js';
import { symbol, waffenSymbol } from './symbole.js';
import { waffenwerte, WERTE_CSS } from './waffenwerte.js';
import { PLATZ_SYMBOL } from './inventar.js';

const CSS = `${WERTE_CSS}
#werkbank{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:column;gap:1em;font:500 1em/1.3 var(--tech);color:var(--weiss)}
#werkbank .wb-waffen{display:grid;grid-template-columns:repeat(5,1fr);gap:.5em}
#werkbank .wb-waffen .ww-karte{padding:.55em .7em .7em;display:grid;gap:.25em;cursor:pointer}#werkbank .wb-waffen .ww-waffe{width:100%;height:2.3em}#werkbank .wb-waffen span{display:flex;justify-content:space-between;gap:.4em;white-space:nowrap}#werkbank .wb-waffen small{color:var(--leise);font-size:.95em}
#werkbank .wb-kopf{display:flex;align-items:baseline;gap:.8em;flex-wrap:wrap}#werkbank .wb-kopf h3{margin:0;font:800 1.9em/1 var(--titel);letter-spacing:-.02em}#werkbank .wb-kopf span{color:var(--leise)}
#werkbank .wb-rollt{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:minmax(0,1.35fr) minmax(15em,1fr);gap:0 1.8em;align-content:start;scrollbar-width:thin;scrollbar-color:var(--linie2) #0000}
#werkbank .wb-platz{margin:0 0 1em}#werkbank h4{margin:0 0 .35em;display:flex;align-items:center;gap:.5em;font:600 1.1em/1.2 var(--tech);color:var(--leise)}
#werkbank .wb-teil{width:100%;box-sizing:border-box;display:grid;grid-template-columns:1fr auto;gap:0 .8em;align-items:center;margin-bottom:.35em;padding:.5em .8em .55em;border:0;border-left:3px solid var(--rar);border-radius:var(--rund);background:var(--flaeche2);font:inherit;color:inherit;text-align:left;cursor:pointer;transition:background var(--schnell)}
#werkbank .wb-teil:hover,#werkbank .wb-teil:focus-visible{background:var(--flaeche3)}#werkbank .wb-teil b{font-weight:600;font-size:1.1em}#werkbank .wb-teil small{grid-column:1/-1;color:var(--leise);font-size:.98em}#werkbank .wb-teil em{font-style:normal;color:var(--leise);white-space:nowrap}
#werkbank .wb-teil[aria-pressed=true]{background:color-mix(in srgb,var(--welt) 22%,var(--flaeche2))}#werkbank .wb-teil[aria-pressed=true] em{color:var(--welt-hell)}
#werkbank .wb-teil[aria-disabled=true]{cursor:default}#werkbank .wb-teil[aria-disabled=true] b{color:var(--leise)}#werkbank .wb-teil .ww-balken{grid-column:1/-1;height:3px;margin-top:.4em}
#werkbank .wb-werte{position:sticky;top:0;align-self:start}#werkbank .wb-werte p{margin:1.1em 0 0;color:var(--leise)}
@media(max-width:1100px){#werkbank .wb-rollt{grid-template-columns:minmax(0,1fr)}#werkbank .wb-werte{position:static;order:-1;margin-bottom:1em}}`;

/** „P9 Dienstpistole“ → „P9“, aber „Model 87“ */
const kurz = (n) => { const [a, b] = n.split(' '); return !b || /[A-Z]-?\w*\d/.test(a) ? a : a + ' ' + b; };
/** modell(waffe, aufsätze) zeigt das 3D-Modell, klang() = kurzer Ton beim An- und Abbauen, wechsel() nach jeder Änderung der Auswahl */
export function createWerkbank({ modell = () => {}, klang = () => {}, wechsel = () => {} } = {}) {
  const el = document.createElement('div'); el.id = 'werkbank'; let w = WEAPON_IDS[0], probe = null, gezeigt = '';
  if (!document.getElementById('werkbank-css')) { const s = document.createElement('style'); s.id = 'werkbank-css'; s.textContent = CSS; document.head.appendChild(s); }
  /** Auswahl, wie sie mit dem Aufsatz unter der Maus aussähe */
  const jetzt = () => { const an = F.getAufbau(w); return !probe || an.includes(probe) ? an : anbauen(w, an, probe)?.auf || an; };
  function zeigeModell() { const l = jetzt(), k = w + l.join(); if (k !== gezeigt) { gezeigt = k; modell(w, l); } }
  function werte() { const an = F.getAufbau(w), l = jetzt(); return waffenwerte(w, l, probe && !an.includes(probe) ? waffeMit(w, an) : WEAPONS[w]) + `<p>${probe && !an.includes(probe) ? `So wäre es mit: ${AUFSAETZE[probe].name}.` : an.length ? 'Verglichen mit der Waffe ohne Aufsätze.' : 'Noch ist nichts angebaut.'} Aufsätze ändern nie den Schaden.</p>`; }
  function zeichne() {
    const kills = F.waffenKills(w), teile = F.werkbank(w), naechster = teile.filter(t => !t.frei).sort((a, b) => a.ab - b.ab)[0], roll = el.querySelector('.wb-rollt')?.scrollTop || 0;
    el.innerHTML = `<div class="wb-waffen" role="tablist" aria-label="Waffe">${WEAPON_IDS.map(i => `<button type="button" class="ww-karte" role="tab" data-waffe="${i}" aria-selected="${i === w}" style="--rar:${RARITIES[WEAPONS[i].rarity].css}">${waffenSymbol(i)}<span>${kurz(WEAPONS[i].name)}<small>${freieAufsaetze(i, F.waffenKills(i)).length}/${aufsaetzeFuer(i).length}</small></span></button>`).join('')}</div>
<div class="wb-kopf"><h3>${WEAPONS[w].name}</h3><span>${kills} ${kills === 1 ? 'Eliminierung' : 'Eliminierungen'}${naechster ? `, noch ${naechster.ab - kills} bis: ${naechster.name}` : ', alles freigeschaltet'}</span></div>
<div class="wb-rollt"><div>${PLAETZE.map(p => { const l = teile.filter(t => t.platz === p); return l.length ? `<section class="wb-platz"><h4>${symbol(PLATZ_SYMBOL[p])}${PLATZ_NAMEN[p]}</h4>${l.map(t => `<button type="button" class="wb-teil" data-teil="${t.id}" style="--rar:${RARITIES[t.rarity].css}" aria-pressed="${t.an}" aria-disabled="${!t.frei}"><b>${t.name}</b><em>${t.an ? 'Angebaut' : t.frei ? '' : `${symbol('schloss')} ${kills} von ${t.ab}`}</em><small>${t.text}</small>${t.frei ? '' : `<i class="ww-balken"><i style="width:${(kills / t.ab * 100).toFixed(1)}%"></i></i>`}</button>`).join('')}</section>` : ''; }).join('')}</div>
<div class="wb-werte">${werte()}</div></div>`;
    el.querySelector('.wb-rollt').scrollTop = roll; zeigeModell();
  }
  function setzeProbe(x) { if (x === probe) return; probe = x; const b = el.querySelector('.wb-werte'); if (b) b.innerHTML = werte(); zeigeModell(); }
  const teilVon = (e) => e.target.closest?.('[data-teil]')?.dataset.teil || null;
  el.addEventListener('pointerover', (e) => setzeProbe(teilVon(e))); el.addEventListener('pointerleave', () => setzeProbe(null)); el.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) setzeProbe(teilVon(e)); });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-waffe]'); if (b) { w = b.dataset.waffe; probe = null; zeichne(); el.querySelector(`[data-waffe="${w}"]`)?.focus({ preventScroll: true }); return; }
    const x = teilVon(e); if (!x || !F.setAufsatz(w, x, !F.getAufbau(w).includes(x))) return; probe = null; klang(); wechsel(); zeichne(); el.querySelector(`[data-teil="${x}"]`)?.focus({ preventScroll: true });
  });
  return {
    element: el,
    /** Werkbank in dieses Element hängen und zeigen, waffe = gleich diese Waffe */
    zeige(ziel, waffe = null) { if (WEAPONS[waffe]) w = waffe; probe = null; gezeigt = ''; if (el.parentNode !== ziel) ziel.replaceChildren(el); zeichne(); },
    /** Profil gewechselt oder Zähler geändert */
    neu() { if (el.isConnected) { gezeigt = ''; zeichne(); } },
    aus() { probe = null; gezeigt = ''; el.remove(); },
    get waffe() { return w; },
  };
}
