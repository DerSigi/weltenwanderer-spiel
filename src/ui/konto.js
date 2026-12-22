// Anmeldemaske: Benutzername + Passwort. Knopf neben dem Namensfeld der Lobby, Fenster #kontoSet (Aussehen: menue.css).
// Lehnt ein Gastgeber die Anmeldung ab (Nachricht 'anmeldung'), öffnet main.js das Fenster über abgelehnt().
import * as Konto from '../game/konto.js';
import { PASSWORT_MIN, PASSWORT_MAX } from '../net/konto.js';

const GRUND = {
  konto: (n) => `„${n}“ gehört bei diesem Gastgeber zu einem Konto. Melde dich an oder spiele als Gast unter einem anderen Namen.`,
  passwort: (n) => `Der Gastgeber kennt „${n}“ mit einem anderen Passwort. Prüfe das Passwort oder nimm einen anderen Namen.`,
  unbekannt: (n) => `Bei diesem Gastgeber gibt es noch kein Konto „${n}“. Du kannst es hier anlegen.`,
  gesperrt: (n, s) => `Zu viele Versuche. Bitte in ${s || 60} Sekunden noch einmal probieren.`,
  name: () => 'Dieser Name geht nicht für ein Konto. Bitte einen anderen wählen.',
  voll: () => 'Der Gastgeber kann keine weiteren Konten speichern. Du kannst als Gast mitspielen.',
};

/**
 * amHost(): true, wenn gleich ein Host die Anmeldung prüft (LAN-Seite oder nach einer Ablehnung).
 * onWechsel(): an- oder abgemeldet. onGast(name): nach einer Ablehnung ohne Konto weiterspielen.
 */
export function createKontoUI({ amHost, onWechsel, onGast }) {
  const feld = document.getElementById('pname');
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'knopf kontoBtn'; feld.after(btn);
  const el = document.createElement('div'); el.id = 'kontoSet'; el.hidden = true;
  el.innerHTML = `<form class="box" role="dialog" aria-modal="true" aria-labelledby="kontoTitel" novalidate><h2 id="kontoTitel"></h2><p class="text"></p>
    <label class="feld">Benutzername<input name="username" maxlength="16" autocomplete="username" autocapitalize="off" spellcheck="false"></label>
    <label class="feld">Passwort<input name="password" type="password" maxlength="${PASSWORT_MAX}"></label>
    <label class="feld wdh">Passwort wiederholen<input name="wdh" type="password" maxlength="${PASSWORT_MAX}" autocomplete="new-password"></label>
    <p class="fehler" role="alert" hidden></p>
    <div class="foot"><button type="button" class="alt" data-a="modus"></button><button type="button" class="alt" data-a="gast">Als Gast spielen</button><button type="button" class="alt" data-a="zu">Schließen</button><button type="submit"></button></div></form>`;
  document.body.appendChild(el);
  const q = (s) => el.querySelector(s), form = q('form'), name = q('[name=username]'), pw = q('[name=password]'), wdh = q('[name=wdh]');
  let modus = 'an', abgewiesen = false, laeuft = false; // modus: an | neu | konto

  const fehler = (t) => { const f = q('.fehler'); f.textContent = t; f.hidden = !t; };
  function zeige(m) {
    modus = m; const k = m === 'konto', neu = m === 'neu';
    q('h2').textContent = k ? 'Konto' : neu ? 'Konto erstellen' : 'Anmelden';
    q('.text').textContent = k ? `Angemeldet als ${Konto.kontoName()}. Stufe, Freischaltungen und Skins gehören zu diesem Konto.`
      : neu ? `Mindestens ${PASSWORT_MIN} Zeichen. Fortschritt, den es unter diesem Namen schon gibt, wird übernommen. Ein vergessenes Passwort lässt sich nicht zurückholen.`
        : 'Mit deinem Konto bekommst du Stufe, Freischaltungen und Skins bei jedem Gastgeber zurück, bei dem du schon gespielt hast.';
    for (const l of el.querySelectorAll('.feld')) l.hidden = k || (l.classList.contains('wdh') && !neu);
    pw.autocomplete = neu ? 'new-password' : 'current-password';
    q('[data-a=modus]').textContent = k ? 'Abmelden' : neu ? 'Ich habe ein Konto' : 'Konto erstellen';
    q('[data-a=gast]').hidden = !abgewiesen; q('[data-a=zu]').hidden = abgewiesen;
    const los = q('[type=submit]'); los.hidden = k; los.textContent = neu ? 'Erstellen' : 'Anmelden';
    fehler('');
  }
  function knopf() {
    const k = Konto.kontoName(), zu = !k && Konto.gesperrt(feld.value);
    btn.textContent = k ? 'Konto' : zu ? 'Passwort eingeben' : 'Anmelden'; btn.classList.toggle('noetig', zu);
    btn.title = k ? `Angemeldet als ${k}` : zu ? 'Dieser Name gehört zu einem Konto' : 'Mit Benutzername und Passwort anmelden';
    feld.readOnly = !!k; if (k) feld.value = k;
  }
  function wechsel() { knopf(); onWechsel(); }
  function oeffne(m) {
    if (document.pointerLockElement) document.exitPointerLock();
    name.value = Konto.kontoName() || feld.value.trim(); pw.value = wdh.value = ''; zeige(m); el.hidden = false;
    (m === 'konto' ? q('[data-a=zu]') : name.value ? pw : name).focus();
  }
  const open = () => oeffne(Konto.kontoName() && !abgewiesen ? 'konto' : 'an');
  function close() { el.hidden = true; pw.value = wdh.value = ''; document.activeElement?.blur(); }

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (laeuft || modus === 'konto') return;
    if (modus === 'neu' && pw.value !== wdh.value) { fehler('Die beiden Passwörter sind verschieden.'); return; }
    laeuft = true; const los = q('[type=submit]'); los.disabled = true; los.textContent = 'Einen Moment …'; fehler('');
    let f; try { f = await Konto.anmelden(name.value, pw.value, { neu: modus === 'neu', amHost: amHost() }); } catch (err) { console.error(err); f = 'Die Anmeldung hat nicht geklappt. Bitte noch einmal versuchen.'; }
    laeuft = false; los.disabled = false; los.textContent = modus === 'neu' ? 'Erstellen' : 'Anmelden';
    if (f) { fehler(f); pw.focus(); return; }
    abgewiesen = false; close(); wechsel();
  });
  el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (laeuft || !a) return;
    if (a === 'zu') close();
    else if (a === 'modus' && modus === 'konto') { Konto.abmelden(); feld.value = ''; close(); wechsel(); }
    else if (a === 'modus') { zeige(modus === 'neu' ? 'an' : 'neu'); (name.value ? pw : name).focus(); }
    else if (a === 'gast') {
      const n = name.value.trim();
      if (!n || n.toLowerCase() === abgewiesen.toLowerCase()) { fehler('Wähle als Gast bitte einen anderen Namen.'); name.focus(); return; }
      abgewiesen = false; close(); onGast(n);
    }
  });
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape' && !laeuft) { e.preventDefault(); close(); } });
  btn.addEventListener('click', open);
  feld.addEventListener('input', knopf);
  knopf();
  return {
    open, isOpen: () => !el.hidden,
    /** Der Host hat die Anmeldung abgelehnt: m = Nachricht 'anmeldung', n = Name aus dem hello */
    abgelehnt(m, n) {
      Konto.verworfen(); knopf(); abgewiesen = n;
      oeffne(m.grund === 'unbekannt' ? 'neu' : 'an'); name.value = n; fehler((GRUND[m.grund] || GRUND.passwort)(n, m.warte));
    },
  };
}
