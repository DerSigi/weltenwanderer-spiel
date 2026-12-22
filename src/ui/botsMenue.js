// Bereich „Bots“ im Pausemenü: Bots während der Runde hinzufügen und kicken (Server: src/net/botsVerwalten.js). Aussehen: .bots-* in menue.css.
import { botsFrei } from '../net/botsVerwalten.js';

/** aktiv() → laufender Modus (modusClient) oder null, imSpiel() → false in der Lobby, warnung(n) → Hinweis bei sehr vielen Bots oder ''. */
export function createBotsMenue({ menue, game, me, remotes, send, aktiv, imSpiel, maxBots, warnung }) {
  const el = document.createElement('section'); el.id = 'botsSet';
  el.innerHTML = '<h2>Bots</h2><p class="me-text"></p><div class="bots-tasten"></div><div class="bots-listen"></div>';
  const text = el.querySelector('p'), tasten = el.querySelector('.bots-tasten'), listen = el.querySelector('.bots-listen');
  const zeilen = new Map(), gruppen = new Map(); let uhr = 0, teams = null, sicher = 0;
  const darf = () => !!aktiv() && imSpiel() && game.phase === 'match' && me.id === game.host && botsFrei(game.spielart);
  const knopf = (was, name) => { const k = document.createElement('button'); k.type = 'button'; k.className = 'knopf'; k.dataset.bot = was; k.textContent = name; return k; };

  function aufbau() {
    teams = aktiv().teams; zeilen.clear(); gruppen.clear(); sicher = 0;
    tasten.replaceChildren(...(teams ? [knopf('wir', 'Bot in mein Team'), knopf('gegner', 'Bot zu den Gegnern')] : [knopf('dazu', 'Bot hinzufügen')]), knopf('alle', 'Alle kicken'));
    listen.replaceChildren(); listen.classList.toggle('zwei', !!teams);
    for (const [id, name] of teams ? [['wir', 'Dein Team'], ['gegner', 'Gegner']] : [['alle', '']]) {
      const g = document.createElement('div'), h = document.createElement('h3'), l = document.createElement('div'); h.textContent = name; h.hidden = !name; g.append(h, l); listen.appendChild(g); gruppen.set(id, l);
    }
  }
  // Zeilen bleiben stehen und werden nur ergänzt: so geht kein Klick verloren, wenn gerade ein neuer Stand kommt
  function fill() {
    const m = aktiv(); if (!darf()) { if (m) { text.textContent = 'Bots verwaltet nur der Gastgeber.'; tasten.replaceChildren(); listen.replaceChildren(); teams = null; } return; }
    if (teams !== m.teams) aufbau();
    const bots = [...remotes.values()].filter(r => r.bot), stand = new Map(m.stand.l.map(z => [z[0], z])), da = new Set(bots.map(b => b.id));
    for (const [id, z] of zeilen) if (!da.has(id)) { z.el.remove(); zeilen.delete(id); }
    for (const b of bots) {
      let z = zeilen.get(b.id);
      if (!z) { z = { el: document.createElement('div'), name: document.createElement('span'), zahl: document.createElement('small'), k: knopf('weg', 'Kicken') }; z.el.className = 'bots-zeile'; z.k.dataset.id = b.id; z.el.append(z.name, z.zahl, z.k); zeilen.set(b.id, z); }
      const ziel = gruppen.get(!teams ? 'alle' : b.team === me.team ? 'wir' : 'gegner'), s = stand.get(b.id), zahl = `${s?.[2] || 0} Abschüsse, ${s?.[3] || 0} Tode`, name = b.name.replace(/ · Bot$/, '');
      if (z.el.parentNode !== ziel) ziel.appendChild(z.el);
      if (z.name.textContent !== name) { z.name.textContent = name; z.k.setAttribute('aria-label', name + ' kicken'); }
      if (z.zahl.textContent !== zahl) z.zahl.textContent = zahl;
    }
    const voll = bots.length >= maxBots(), hinweis = warnung(bots.length), t = `${bots.length} ${bots.length === 1 ? 'Bot spielt' : 'Bots spielen'} mit. Änderungen gelten sofort und nur für diese Runde.${hinweis ? ' ' + hinweis + '.' : ''}`;
    if (text.textContent !== t) text.textContent = t;
    for (const k of tasten.children) k.disabled = k.dataset.bot === 'alle' ? !bots.length : voll;
    const alle = tasten.lastChild, frage = sicher > performance.now() ? 'Wirklich alle kicken?' : 'Alle kicken'; if (alle.textContent !== frage) alle.textContent = frage;
  }
  el.addEventListener('click', (e) => {
    const k = e.target.closest('[data-bot]'); if (!k || !darf()) return; const was = k.dataset.bot;
    if (was === 'weg') { k.disabled = true; send({ t: 'bot', was, id: +k.dataset.id }); }
    else if (was === 'alle') { if (sicher > performance.now()) { sicher = 0; send({ t: 'bot', was }); } else sicher = performance.now() + 4000; fill(); }
    else send({ t: 'bot', was: 'dazu', team: was === 'wir' ? me.team : was === 'gegner' ? 3 - me.team : 0 });
  });
  menue.bereich({ id: 'bots', name: 'Bots', el, nur: darf, auf() { sicher = 0; fill(); clearInterval(uhr); uhr = setInterval(fill, 200); }, zu() { clearInterval(uhr); } });
}
