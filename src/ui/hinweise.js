// Tastenhinweise für Einsteiger: unten in der Mitte, immer nur einer, passend zur Lage. Wer die Taste einmal benutzt hat, sieht den Hinweis nie wieder,
// sonst höchstens dreimal. Gemerkt in localStorage `ww-tipps`. Schalter unter „Anzeige“ (F7).
// Neuer Hinweis: eine Zeile in TIPPS. lage = { art, arena, surf, laeuft, sprint, geduckt, hp, heilt, waffen, team, zeit (Sekunden am Leben) }.
import { kbd } from '../game/tasten.js';

export const TIPPS = [
  { id: 'heilen', code: 'KeyH', text: 'behandelt Wunden, gehalten wählst du das Mittel', wenn: l => !l.arena && l.hp < 70 && l.heilt },
  { id: 'sprint', code: 'ShiftLeft', text: 'gedrückt halten zum Sprinten', wenn: l => l.laeuft && !l.sprint && !l.geduckt && l.zeit > 5 },
  { id: 'wechsel', code: 'Digit1', auch: ['Digit2', 'WheelDown', 'WheelUp'], text: () => `oder ${kbd('Digit2')} Waffe wechseln, geht auch mit dem Mausrad`, wenn: l => l.waffen > 1 && l.zeit > 12 },
  { id: 'liste', code: 'Tab', text: 'halten für den Punktestand', wenn: l => l.arena && l.zeit > 25 },
  { id: 'inventar', code: 'Tab', text: 'Inventar öffnen: ablegen, tauschen, Aufsätze anbauen', wenn: l => !l.arena && l.waffen > 0 && l.zeit > 15 },
  { id: 'karte', code: 'KeyM', text: 'Karte öffnen', wenn: l => !l.arena && l.zeit > 20 },
  { id: 'ping', code: 'KeyQ', text: 'markiert für dein Team, gehalten wählst du die Nachricht', wenn: l => l.team && l.zeit > 40 },
  { id: 'ducken', code: 'KeyC', text: 'Ducken, im Sprint rutschen', wenn: l => !l.surf && l.zeit > 55 },
  { id: 'ansehen', code: 'KeyI', text: 'Waffe oder Messer ansehen', wenn: l => l.zeit > 90 },
];
const DAUER = 6, PAUSE = 9, HOECHSTENS = 3;
const CSS = `#hinweis{position:fixed;left:50%;bottom:13vh;transform:translateX(-50%);padding:.35em .9em;background:#08141ab8;font-size:var(--hud-fs-2);font-weight:600;white-space:nowrap;opacity:0;transition:opacity .3s}#hinweis.an{opacity:1}#hinweis kbd{margin-right:.35em}
#hud.tot #hinweis,body.wiederholung #hinweis{display:none}`;

export function createHinweise({ hud, an }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'hinweis'; el.setAttribute('role', 'status'); hud.appendChild(el);
  let stand = {}, jetzt = null, rest = 0, pause = 4, zeit = 0;
  try { const o = JSON.parse(localStorage.getItem('ww-tipps') || '{}'); if (o && typeof o === 'object') stand = o; } catch (e) {}
  const sichern = () => { try { localStorage.setItem('ww-tipps', JSON.stringify(stand)); } catch (e) {} };
  const weg = () => { if (!jetzt) return; jetzt = null; pause = PAUSE; el.classList.remove('an'); };
  return {
    /** Jede Spieltaste: gelernt ist gelernt, auch ohne Hinweis */
    taste(code) {
      for (const t of TIPPS) if ((t.code === code || t.auch?.includes(code)) && !(stand[t.id] >= HOECHSTENS)) { stand[t.id] = HOECHSTENS; sichern(); if (jetzt === t) weg(); }
    },
    /** lage = null, wenn gerade nicht gespielt wird */
    update(dt, lage) {
      if (!lage || !an()) { zeit = 0; weg(); return; }
      zeit += dt; if (jetzt) { rest -= dt; if (rest <= 0) weg(); return; }
      if ((pause -= dt) > 0) return;
      const l = { ...lage, zeit }; jetzt = TIPPS.find(t => !(stand[t.id] >= HOECHSTENS) && t.wenn(l)) || null; if (!jetzt) { pause = 1; return; }
      stand[jetzt.id] = (stand[jetzt.id] || 0) + 1; sichern(); rest = DAUER; el.innerHTML = kbd(jetzt.code) + ' ' + (typeof jetzt.text === 'function' ? jetzt.text() : jetzt.text); el.classList.add('an');
    },
    neu() { stand = {}; sichern(); pause = 2; weg(); },
  };
}
