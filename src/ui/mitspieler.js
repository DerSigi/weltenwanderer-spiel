// Lautstärke je Mitspieler und Stummschalten: Bereich „Mitspieler“ im Menü. Im Spiel gibt es keinen Sprachchat, der Regler gilt für Schritte, Schüsse, Nachladen und Messer.
// Er wirkt nur im eigenen Team: Gegner leiser oder lauter zu stellen wäre ein Nachteil oder Schummeln. Stumm = kein Chat und keine Markierungen dieser Person, das geht bei allen Menschen.
// Gemerkt wird nach Name auf diesem Gerät (localStorage `ww-mitspieler`).
import { regler, schalter, setzeRegler } from './menue.js';

const ORT = 'ww-mitspieler', VIELE = 200, key = (n) => String(n || '').replace(/ · Bot$/, '').trim().toLowerCase(), sicher = (s) => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
/** Reine Merkliste, auch für Tests: speicher = { getItem, setItem } */
export function createMerkliste(speicher) {
  let l = {}; try { const o = JSON.parse(speicher.getItem(ORT) || '{}'); if (o && typeof o === 'object' && !Array.isArray(o)) l = o; } catch (e) {}
  const von = (n) => (Object.hasOwn(l, key(n)) && l[key(n)]) || {};
  return {
    laut: (n) => { const v = von(n).l; return Number.isFinite(v) ? Math.min(1.5, Math.max(0, v)) : 1; }, stumm: (n) => von(n).s === 1,
    setze(n, o) {
      const k = key(n), e = { ...von(n), ...o }; if (!k || k === '__proto__') return; delete l[k]; if (e.l === 1) delete e.l; if (!e.s) delete e.s; if (Object.keys(e).length) l[k] = e; // Neues ans Ende, Standard gar nicht merken
      for (const alt of Object.keys(l).slice(0, -VIELE)) delete l[alt]; try { speicher.setItem(ORT, JSON.stringify(l)); } catch (e2) {}
    },
  };
}
/** leute() → [{ id, name, bot, team: true = im eigenen Team }] ohne einen selbst */
export function createMitspieler({ menue, leute, nur, merk = createMerkliste(localStorage) }) {
  const el = document.createElement('section'); el.id = 'mitspielerSet'; let da = [], zuletzt = '', uhr = 0;
  const prozent = (i) => { const v = Math.round(merk.laut(da[i].name) * 100); setzeRegler(el, 'l' + i, v, v ? v + ' %' : 'aus'); };
  function fuelle() {
    da = leute().sort((a, b) => b.team - a.team || !!a.bot - !!b.bot).filter(p => p.team || !p.bot); const neu = JSON.stringify(da); if (neu === zuletzt) return; zuletzt = neu;
    const zeilen = (team) => da.map((p, i) => (p.team !== team ? '' : (team ? regler('l' + i, sicher(p.name.replace(/ · Bot$/, '')), p.bot ? 'Bot' : '', 0, 150, 5) : '') + (p.bot ? '' : schalter('s' + i, team ? 'Chat und Markierungen stumm' : sicher(p.name), team ? '' : 'Chat stumm')))).join('');
    el.innerHTML = `<h2>Mitspieler</h2>${da.some(p => p.team) ? `<p class="ww-leise">Wie laut du Schritte, Schüsse und Nachladen deines Teams hörst.</p>${zeilen(true)}` : '<p class="ww-leise">Gerade ist niemand in deinem Team.</p>'}${da.some(p => !p.team) ? `<h3>Andere Spieler</h3>${zeilen(false)}` : ''}`;
    da.forEach((p, i) => { if (p.team) prozent(i); if (!p.bot) el.querySelector(`[data-c=s${i}]`).checked = merk.stumm(p.name); });
  }
  el.addEventListener('input', (e) => {
    const { k, c } = e.target.dataset; if (k) { const i = +k.slice(1); merk.setze(da[i].name, { l: e.target.value / 100 }); prozent(i); } if (c) merk.setze(da[+c.slice(1)].name, { s: +e.target.checked });
  });
  return { ...menue.bereich({ id: 'mitspieler', name: 'Mitspieler', el, nur, auf() { zuletzt = ''; fuelle(); clearInterval(uhr); uhr = setInterval(fuelle, 1000); }, zu() { clearInterval(uhr); } }), laut: merk.laut, stumm: merk.stumm };
}
