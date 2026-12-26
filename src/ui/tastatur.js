// Lobby mit der Tastatur bedienen: Q und E blättern durch die Reiter, Esc führt zurück zu „Spielen“ und öffnet dort die Einstellungen,
// die Pfeiltasten bewegen die Auswahl in Listen und Gittern. Fenster darüber (Emotes, Kiste, Konto, Tailscale, Karten) haben Vorrang.
import { pfeile } from './kartenwahl.js';

/** einstellungen() öffnet das Menü */
export function createTastatur({ einstellungen }) {
  const intro = document.getElementById('intro');
  addEventListener('keydown', (e) => {
    if (!document.body.classList.contains('lobby-offen') || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open],#menue:not([hidden]),#kontoSet:not([hidden]),#lbSpinner:not([hidden]),#lbEmotes:not([hidden]),#lbKarten:not([hidden]),#chat.offen,#werkstatt,#einladung:not([hidden])')) return;
    const feld = e.target.closest?.('input,select,textarea');
    if (feld) { if (e.code === 'Escape') { feld.blur(); e.preventDefault(); e.stopImmediatePropagation(); } return; }
    if (e.code === 'KeyQ' || e.code === 'KeyE') {
      const l = [...intro.querySelectorAll('.lb-tabs [data-tab]')], i = Math.max(0, l.findIndex(b => b.getAttribute('aria-selected') === 'true')); if (e.repeat) return;
      l[(i + (e.code === 'KeyE' ? 1 : -1) + l.length) % l.length].click();
    } else if (e.code === 'Escape') { if (e.repeat) return; if (intro.dataset.tab === 'spielen') einstellungen(); else intro.querySelector('.lb-tabs [data-tab=spielen]').click(); } 
    else if (!pfeile(e, document.activeElement?.closest('.lb-tabs,.lb-unter,.lb-kats,.arten,.reiter,.lb-grid,.ne-liste'))) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
}
