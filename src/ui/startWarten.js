// Anzeige, solange der Rundenstart auf Mitspieler wartet, die noch laden (Nachricht „warten“, meldeWarten() in gamelogic.js).
// Wer fertig ist, wartet auf dem Übungsplatz. Der Anführer darf ab ohneAb (Serverzeit) mit Enter ohne die Fehlenden starten.
const CSS = `#startwarten{position:fixed;left:50%;top:12.5%;z-index:57;transform:translateX(-50%);max-width:90vw;box-sizing:border-box;padding:.6em 1.3em;background:#08141ae6;border-bottom:3px solid var(--bern);color:var(--weiss);font:500 calc(clamp(15px,2vmin,28px)*var(--hud-k,1))/1.35 var(--tech);text-align:center;pointer-events:none}
#startwarten[hidden]{display:none}#startwarten b{display:block;font-size:1.25em;font-weight:600}#startwarten span{display:block;color:var(--leise);overflow-wrap:anywhere}`;

/** „Ben“, „Ben und Mia“, „Ben, Mia und 2 weitere“ */
export function aufzaehlen(namen) {
  const l = namen.length > 3 ? [...namen.slice(0, 2), `${namen.length - 2} weitere`] : namen;
  return l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`;
}

/** ich() = eigene ID, name(id), leitet() = ich bin Anführer, jetzt() = Serverzeit, bereit() = einmal je Start, sobald man selbst fertig ist */
export function createStartWarten({ ich, name, leitet, jetzt, bereit }) {
  let el = null, stand = null, uhr = 0, da = false;
  function zeigen() {
    clearTimeout(uhr); if (!stand) { if (el) el.hidden = true; return; }
    if (!el) {
      const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      el = document.createElement('div'); el.id = 'startwarten'; el.setAttribute('role', 'status'); el.append(document.createElement('b'), document.createElement('span'), document.createElement('span')); document.body.appendChild(el);
    }
    const [titel, wer, taste] = el.children, andere = stand.laden.filter(id => id !== ich()).map(name), selbst = andere.length < stand.laden.length, rest = stand.ohneAb - jetzt();
    titel.textContent = `Die Runde beginnt, sobald alle geladen haben (${stand.von - stand.laden.length} von ${stand.von})`;
    wer.textContent = selbst ? 'Bei dir wird die Karte noch geladen' : `${aufzaehlen(andere)} ${andere.length > 1 ? 'laden' : 'lädt'} noch`;
    taste.textContent = leitet() && !selbst && rest <= 0 ? 'Mit Enter startest du ohne zu warten' : '';
    el.hidden = false; if (leitet() && rest > 0) uhr = setTimeout(zeigen, rest + 50);
  }
  return {
    get laeuft() { return !!stand; },
    /** m = Nachricht „warten“; ohne laden ist das Warten vorbei */
    setze(m) {
      stand = m?.laden ? m : null; if (!stand) da = false; zeigen();
      if (stand && !da && !stand.laden.includes(ich())) { da = true; bereit(); }
    },
  };
}
