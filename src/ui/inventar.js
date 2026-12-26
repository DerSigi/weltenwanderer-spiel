// Fenster fürs Inventar (Tab im Battle Royale und auf dem Übungsplatz). Links liegt, was in der Nähe ist, und stehen die Mitspieler, rechts das Eigene. Die Mitte bleibt frei,
// man kann dabei weiterlaufen. Bedienung: ziehen, anklicken (Aktionen unten), Rechtsklick = ablegen, Umschalt + Klick = die Hälfte ablegen.
// Die Logik steht in src/game/inventar.js („was“ beschreibt eine Sache). Test: tools/test-inventar-browser.mjs.
import { WEAPONS, AMMO, RARITIES } from '../game/weapons.js';
import { AUFSAETZE, PLAETZE, PLATZ_NAMEN, TASCHE_MAX, aufsaetzeFuer, aufPlatz, passt } from '../game/aufsaetze.js';
import { RUESTUNG, TEILE, TEIL_NAMEN } from '../game/ruestung.js';
import { MEDS } from '../net/heilmittel.js';
import { GEAR, SLOT_NAMES, gearTier, gearRarity } from '../game/gear.js';
import { GEBEN_WEIT } from '../net/ruesten.js';
import { symbol, waffenSymbol } from './symbole.js';
import { waffenwerte, WERTE_CSS } from './waffenwerte.js';

export const NAH_WEIT = 3; // m, so weit reicht die Liste „In der Nähe“
export const PLATZ_SYMBOL = { visier: 'visier', muendung: 'lauf', griff: 'griff', magazin: 'magazin' };
const MED_FARBE = '#9fe3a0', css = (r) => RARITIES[r].css, HEIL_TEXT = { bandage: 'Stoppt leichte Blutungen', tourniquet: 'Stoppt starke Blutungen', medkit: 'Volles Leben, stoppt leichte Blutungen', supply: 'Bis zu 50 Punkte, erst Leben, dann Schild', flick: 'Halbe Haltbarkeit für Weste und Helm' };

const CSS = `${WERTE_CSS}
/* Was das Fenster selbst zeigt oder verdecken würde, tritt so lange zurück. Leben und Waffe in der Hand bleiben zu sehen. */
body.inv-offen :is(#lobbyHint,#lobbypanel,#schiess,#medlist,#ammolist,#slots){visibility:hidden}
#inv{position:fixed;inset:0;z-index:6;display:none;pointer-events:none;font:500 var(--hud-fs-3)/1.25 var(--tech);color:var(--weiss);user-select:none;-webkit-user-select:none}#inv.an{display:block}
#inv .seite{position:absolute;top:7vh;bottom:12.5vh;display:flex;flex-direction:column;gap:.7em;pointer-events:auto;box-sizing:border-box;padding:1em 1.1em;background:var(--flaeche-dicht);border-radius:var(--rund-gross);animation:ww-auf var(--ruhig) var(--schwung)}
#inv .links{left:var(--hud-edge);width:min(25vw,23em)}#inv .rechts{right:var(--hud-edge);width:min(38vw,35em)}#inv.liste .rechts{width:min(46vw,44em)}
#inv h3{margin:0;font:600 1.12em/1.2 var(--tech);display:flex;justify-content:space-between;gap:.6em}#inv h3 small{font-weight:500;color:var(--leise)}
#inv .rollt{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:.7em;scrollbar-width:thin;scrollbar-color:var(--linie2) #0000}
#inv .leer{color:var(--leise);margin:.2em 0}
#inv [data-was],#inv [data-nah]{cursor:grab;touch-action:none}
#inv .zeile{display:flex;align-items:center;gap:.6em;padding:.36em .5em;border-radius:var(--rund);border-left:3px solid var(--rar,#0000)}#inv .zeile:hover{background:var(--flaeche2)}#inv .zeile b{font-weight:600}#inv .zeile small{color:var(--leise);display:block}
#inv .zeile .menge{margin-left:auto;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}#inv .zeile .plus{color:var(--gruen)}#inv .zeile .minus{color:var(--rot)}#inv .zeile .ww-waffe{width:2.6em;height:1.05em}
#inv .wahl{background:var(--flaeche3)!important}#inv .ziel-an{outline:2px dashed var(--welt);outline-offset:-2px}
#inv .waffen{display:grid;grid-template-columns:1fr 1fr;gap:.6em}
#inv .waffe{position:relative;padding:.6em .7em .7em;min-height:7.6em;box-sizing:border-box;border-radius:var(--rund);background:linear-gradient(color-mix(in srgb,var(--rar,#0000) 18%,var(--nacht3)),var(--nacht3));border-bottom:3px solid var(--rar,var(--linie))}#inv .waffe.hand::before{content:"In der Hand";position:absolute;right:.6em;top:.5em;font-size:.85em;color:var(--welt-hell)}
#inv .waffe .ww-waffe{display:block;width:7.6em;height:3em;margin:.25em 0}#inv .waffe>b{font-weight:600;display:block;padding-right:5em}#inv .waffe .am{position:absolute;right:.6em;top:2.5em;font:700 1.35em/1 var(--tech);font-variant-numeric:tabular-nums}#inv .waffe .am small{font-size:.62em;color:var(--leise)}
#inv .plaetze{display:flex;gap:.35em}#inv .platz{display:grid;place-items:center;width:2.5em;height:2.3em;border-radius:var(--rund);background:#0003;box-shadow:inset 0 0 0 1px var(--linie);color:var(--linie2);--symbol-licht:currentColor}#inv .platz.voll{color:var(--weiss);--symbol-licht:var(--rar);box-shadow:inset 0 -3px 0 var(--rar)}#inv .platz.passt{box-shadow:inset 0 0 0 2px var(--welt)}
#inv .gitter{display:grid;grid-template-columns:repeat(auto-fill,minmax(5.6em,1fr));gap:.4em}
#inv .fach{position:relative;box-sizing:border-box;min-height:4.3em;padding:.4em .45em;border-radius:var(--rund);background:var(--flaeche2);font-size:.95em;line-height:1.1;display:flex;flex-direction:column;justify-content:space-between;border-bottom:2px solid var(--rar,#0000)}#inv .fach:hover{background:var(--flaeche3)}#inv .fach .menge{font:700 1.3em/1 var(--tech);font-variant-numeric:tabular-nums}#inv .fach.frei{background:none;box-shadow:inset 0 0 0 1px var(--linie);min-height:3.4em}
#inv .fach .ww-symbol{--symbol-licht:var(--rar,var(--welt))}
#inv .zwei{display:grid;grid-template-columns:1fr 1fr;gap:.4em}#inv .ruest{display:flex;align-items:center;gap:.6em;padding:.45em .6em;border-radius:var(--rund);background:var(--flaeche2);border-bottom:2px solid var(--rar,#0000)}#inv .ruest>div{flex:1;min-width:0}#inv .ruest small{color:var(--leise)}#inv .ruest .ww-balken{margin-top:.3em;height:4px}#inv .ruest .ww-balken>i{background:var(--schild)}#inv .ruest.ohne{color:var(--leise);background:none;box-shadow:inset 0 0 0 1px var(--linie)}
#inv .tun{border-top:1px solid var(--linie);padding-top:.7em;min-height:7.4em}#inv .tun p{margin:.15em 0 .5em;color:var(--leise)}#inv .tun .knoepfe{display:flex;flex-wrap:wrap;gap:.4em;margin-top:.5em}#inv .tun label{display:flex;align-items:center;gap:.7em}#inv .tun input[type=range]{flex:1;accent-color:var(--welt)}#inv .tun output{min-width:2.6em;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
#inv .mit{display:flex;flex-direction:column;gap:.3em}#inv .mit .zeile{border-left-color:var(--c)}#inv .mit .fern{opacity:.55}
#inv .ww-knopf kbd{margin-right:.4em}
#invzieh{position:fixed;z-index:7;pointer-events:none;transform:translate(-50%,-120%);padding:.35em .7em;border-radius:var(--rund);background:var(--weiss);color:var(--tinte);font:600 var(--hud-fs-3) var(--tech);white-space:nowrap}
@media(max-width:1100px){#inv .waffen{grid-template-columns:1fr}#inv .links{width:26vw}#inv .rechts{width:42vw}}`;

/** c: { me, inventar, items: () => Beutegruppen (userData.item, position), aufheben(id), mitspieler: () => [{ id, name, farbe, weit }], gear, liste: () => HTML der Spielerliste, bitte(text), heile(kind), waehle(platz), maus(frei), kbd, esc } */
export function createInventarFenster(c) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'inv'; document.body.appendChild(el);
  const { me, inventar, esc } = c; let offen = false, reiter = 'inventar', wahl = null, menge = 0, stand = '', zieh = null, uhr = 0, ueber = null;
  const attr = (was) => `data-was='${JSON.stringify(was)}'`, gleich = (a, b) => a && b && JSON.stringify(a) === JSON.stringify(b);
  const istWahl = (was) => (gleich(was, wahl) ? ' wahl' : '');

  /** Name, Farbe, Symbol und Zusatz für ein Beutestück */
  function beschreibe(it) {
    if (it.k === 'w') return { name: WEAPONS[it.w]?.name, rar: WEAPONS[it.w]?.rarity, bild: waffenSymbol(it.w), zusatz: it.auf?.length ? it.auf.map(x => AUFSAETZE[x].name).join(', ') : WEAPONS[it.w]?.type };
    if (it.k === 'a') return { name: AMMO[it.a]?.name, bild: symbol('munition'), zusatz: me.inv.some(w => w && WEAPONS[w.w].ammo === it.a) ? 'Passt zu deiner Waffe' : 'Munition', n: it.n };
    if (it.k === 'm') return { name: MEDS[it.m]?.name, farbe: MED_FARBE, bild: symbol(it.m === 'flick' ? 'ruestung' : 'verband'), zusatz: HEIL_TEXT[it.m], n: it.n };
    if (it.k === 'u') { const A = AUFSAETZE[it.u]; return { name: A?.name, rar: A?.rarity, bild: symbol(PLATZ_SYMBOL[A?.platz]), zusatz: me.inv.some(w => w && passt(it.u, w.w)) ? A.text : 'Passt an keine deiner Waffen' }; }
    if (it.k === 'r') { const R = RUESTUNG[it.r], b = inventar.besser(it); return { name: R?.name, rar: R?.rarity, bild: symbol(R?.teil === 'helm' ? 'helm' : 'ruestung'), zusatz: `Hält ${it.h} von ${R?.halt} Schaden aus`, art: b > 0 ? 'plus' : b < 0 ? 'minus' : '', wort: b > 0 ? 'besser' : b < 0 ? 'schlechter' : '' }; }
    if (it.k === 'g') { const r = gearRarity(it), G = GEAR[it.g]; return { name: G?.name, rar: r, bild: symbol('inventar'), zusatz: G?.desc(gearTier({ g: it.g, r })) }; }
    return null;
  }
  function nahe() {
    const l = []; for (const g of c.items()) { const d = Math.hypot(g.position.x - me.pos.x, g.position.z - me.pos.z); if (d <= NAH_WEIT && Math.abs(g.position.y - me.pos.y) < 2) l.push({ it: g.userData.item, d }); }
    const rang = { w: 0, r: 1, u: 2, g: 3, m: 4, a: 5 }; return l.sort((a, b) => (rang[a.it.k] ?? 9) - (rang[b.it.k] ?? 9) || a.it.id - b.it.id).slice(0, 30);
  }

  function linkeSeite() {
    const l = nahe(), mit = c.mitspieler();
    return `<h3>In der Nähe<small>${l.length ? 'Klick hebt auf' : ''}</small></h3><div class="rollt" data-ziel="boden">${l.map(({ it }) => { const b = beschreibe(it); return b?.name ? `<div class="zeile" data-nah="${it.id}" style="--rar:${b.farbe || (b.rar ? css(b.rar) : 'var(--linie2)')}">${b.bild}<div><b>${esc(b.name)}</b><small>${esc(b.zusatz || '')}</small></div><span class="menge ${b.art || ''}">${b.n ?? b.wort ?? ''}</span></div>` : ''; }).join('') || '<p class="leer">Hier liegt nichts. Zieh etwas hierher, um es abzulegen.</p>'}</div>`
      + (mit.length ? `<h3>Mitspieler<small>bis ${GEBEN_WEIT} m</small></h3><div class="mit">${mit.map(p => `<div class="zeile${p.weit > GEBEN_WEIT ? ' fern' : ''}" style="--c:${p.farbe}" ${p.weit <= GEBEN_WEIT ? `data-ziel="mit:${p.id}"` : ''}><b>${esc(p.name)}</b><span class="menge">${Math.round(p.weit)} m</span></div>`).join('')}</div>` : '');
  }
  function waffenKarte(i) {
    const it = me.inv[i]; if (!it) return `<div class="waffe" data-ziel="waffe:${i}"><b class="ww-leise">Platz ${i + 1} ist frei</b></div>`;
    const d = inventar.def(it), kann = new Set(aufsaetzeFuer(it.w).map(x => AUFSAETZE[x].platz)), zeigt = zieh?.was?.k === 'u' ? auf(zieh.was) : wahl?.k === 'u' ? auf(wahl) : null;
    return `<div class="waffe${i === me.slot ? ' hand' : ''}${istWahl({ k: 'w', platz: i })}" style="--rar:${css(d.rarity)}" ${attr({ k: 'w', platz: i })} data-ziel="waffe:${i}"><b>${esc(d.name)}</b>${waffenSymbol(it.w)}<span class="am">${it.ammo}<small> / ${d.mag}</small></span><div class="plaetze">${PLAETZE.filter(p => kann.has(p)).map(p => {
      const x = aufPlatz(it.auf, p), was = { k: 'u', platz: i, u: x }; return x ? `<div class="platz voll${istWahl(was)}" style="--rar:${css(AUFSAETZE[x].rarity)}" title="${AUFSAETZE[x].name}: ${AUFSAETZE[x].text}" ${attr(was)}>${symbol(PLATZ_SYMBOL[p])}</div>`
        : `<div class="platz${zeigt && AUFSAETZE[zeigt].platz === p && passt(zeigt, it.w) ? ' passt' : ''}" title="${PLATZ_NAMEN[p]}, nichts angebaut">${symbol(PLATZ_SYMBOL[p])}</div>`; }).join('')}</div></div>`;
  }
  const auf = (was) => (was.k !== 'u' ? null : was.platz != null ? was.u : me.tasche[was.i]);
  function rechteSeite() {
    const kopf = `<div class="ww-reiter"><button data-reiter="inventar" aria-selected="${reiter === 'inventar'}">Inventar</button><button data-reiter="liste" aria-selected="${reiter === 'liste'}">Spieler</button></div>`;
    if (reiter === 'liste') return kopf + `<div class="rollt">${c.liste()}</div>`;
    const muni = Object.entries(me.ammo).filter(([, n]) => n > 0), heil = Object.keys(MEDS).filter(m => me.meds[m] > 0), gear = Object.entries(c.gear.slots).filter(([, s]) => s);
    return kopf + `<div class="rollt" data-ziel="ich"><div class="waffen">${waffenKarte(0)}${waffenKarte(1)}</div>
<div class="zwei">${TEILE.map(n => { const t = me.ruest?.[n]; if (!t) return `<div class="ruest ohne">${symbol(n === 'helm' ? 'helm' : 'ruestung')}<div>Keine${n === 'helm' ? 'n Helm' : ' Weste'}</div></div>`; const R = RUESTUNG[t.r]; return `<div class="ruest${istWahl({ k: 'r', teil: n })}" style="--rar:${css(R.rarity)}" ${attr({ k: 'r', teil: n })}>${symbol(n === 'helm' ? 'helm' : 'ruestung')}<div><b>${R.name}</b> <small>${t.h > 0 ? `${t.h} / ${R.halt}` : 'zerstört'}</small><i class="ww-balken"><i style="width:${t.h / R.halt * 100}%"></i></i></div></div>`; }).join('')}</div>
${muni.length || heil.length ? `<div class="gitter">${muni.map(([a, n]) => `<div class="fach${istWahl({ k: 'a', a })}" ${attr({ k: 'a', a })}><span>${AMMO[a].name}</span><span class="menge">${n}</span></div>`).join('')}${heil.map(m => `<div class="fach${istWahl({ k: 'm', m })}" style="--rar:${MED_FARBE}" ${attr({ k: 'm', m })}><span>${MEDS[m].name}</span><span class="menge">${me.meds[m]}</span></div>`).join('')}</div>` : '<p class="leer">Keine Munition und keine Heilmittel dabei</p>'}
${gear.length || me.muenzen ? `<div class="gitter">${me.muenzen ? `<div class="fach" style="--rar:var(--gold)"><span>Münzen</span><span class="menge">${me.muenzen}</span></div>` : ''}${gear.map(([s, g]) => `<div class="fach${istWahl({ k: 'g', slot: s })}" style="--rar:${css(g.r)}" ${attr({ k: 'g', slot: s })}><span>${GEAR[g.g].name}</span><small class="ww-leise">${SLOT_NAMES?.[s] || ''}</small></div>`).join('')}</div>` : ''}
<h3>Lose Aufsätze<small>${me.tasche.length} von ${TASCHE_MAX}</small></h3>${me.tasche.length ? `<div class="gitter">${me.tasche.map((x, i) => `<div class="fach${istWahl({ k: 'u', i })}" style="--rar:${css(AUFSAETZE[x].rarity)}" ${attr({ k: 'u', i })}>${symbol(PLATZ_SYMBOL[AUFSAETZE[x].platz])}<span>${AUFSAETZE[x].name}</span></div>`).join('')}</div>` : '<p class="leer">Passende Aufsätze baust du beim Aufheben automatisch an</p>'}</div>
<div class="tun">${aktionen()}</div>`;
  }
  const knopf = (tun, text, aus) => `<button class="ww-knopf" data-tun="${tun}" tabindex="-1"${aus ? ' disabled' : ''}>${text}</button>`;
  function vorrat(was) { return was.k === 'a' ? me.ammo[was.a] || 0 : was.k === 'm' ? me.meds[was.m] || 0 : 1; }
  const nahMit = () => c.mitspieler().filter(p => p.weit <= GEBEN_WEIT);
  function aktionen() {
    if (ueber) { const it = [...c.items()].find(g => g.userData.item.id === ueber)?.userData.item, held = me.inv[me.slot] || me.inv[0] || me.inv[1]; if (it?.k === 'w' && WEAPONS[it.w]) return `<h3>${esc(WEAPONS[it.w].name)}<small>${held ? 'im Vergleich zu ' + esc(WEAPONS[held.w].name) : ''}</small></h3>${waffenwerte(it.w, it.auf, held ? inventar.def(held) : null)}`; }
    if (!wahl) { const w = me.inv[me.slot], leute = c.mitspieler().length; return `<p>Ziehen legt ab, baut an und gibt weiter. Rechtsklick legt sofort ab, mit Umschalt und Klick nur die Hälfte.</p>${leute ? `<div class="knoepfe">${w ? knopf('bitte:muni', `Um ${AMMO[WEAPONS[w.w].ammo].name} bitten`) : knopf('bitte:waffe', 'Um eine Waffe bitten')}${knopf('bitte:heil', 'Um Heilmittel bitten')}</div>` : ''}`; }
    const n = vorrat(wahl), viele = (wahl.k === 'a' || wahl.k === 'm') && n > 1, geben = nahMit().map(p => knopf('gib:' + p.id, `An ${esc(p.name)}`)).join(''); let titel = '', text = '', dazu = '';
    if (wahl.k === 'w') { const it = me.inv[wahl.platz]; titel = esc(WEAPONS[it.w].name); text = waffenwerte(it.w, it.auf); if (wahl.platz !== me.slot) dazu += knopf('hand', 'In die Hand'); dazu += knopf('tausch', 'Plätze tauschen'); }
    else if (wahl.k === 'u') { const x = auf(wahl), A = AUFSAETZE[x]; titel = A.name; text = `<p>${A.text}</p>`; [0, 1].forEach(i => { if (me.inv[i] && passt(x, me.inv[i].w) && wahl.platz !== i) dazu += knopf('bau:' + i, `An ${esc(WEAPONS[me.inv[i].w].name)}`); }); if (wahl.platz != null) dazu += knopf('ab', 'Abbauen'); }
    else if (wahl.k === 'r') { const R = RUESTUNG[me.ruest[wahl.teil].r]; titel = R.name; text = `<p>${TEIL_NAMEN[wahl.teil]}, nimmt ${Math.round(R.schutz * 100)} % ${wahl.teil === 'helm' ? 'der Kopftreffer' : 'der Körpertreffer'}, sobald der Schild weg ist</p>`; if (me.meds.flick > 0 && me.ruest[wahl.teil].h < R.halt) dazu += knopf('heile:flick', 'Reparieren'); }
    else if (wahl.k === 'm') { titel = MEDS[wahl.m].name; text = `<p>${HEIL_TEXT[wahl.m]}</p>`; dazu += knopf('heile:' + wahl.m, 'Benutzen'); }
    else if (wahl.k === 'a') { titel = AMMO[wahl.a].name; const l = Object.values(WEAPONS).filter(d => d.ammo === wahl.a).map(d => d.name); text = `<p>Für ${esc(l.join(' und '))}</p>`; }
    else if (wahl.k === 'g') { const s = c.gear.slots[wahl.slot], G = GEAR[s.g]; titel = G.name; text = `<p>${esc(G.desc(gearTier({ g: s.g, r: s.r })))}</p>`; }
    if (viele) { menge = Math.max(1, Math.min(n, menge || n)); text += `<label><input type="range" min="1" max="${n}" value="${menge}" aria-label="Menge"><output>${menge}</output></label>`; }
    return `<h3>${titel}</h3>${text}<div class="knoepfe">${dazu}${knopf('leg', 'Ablegen')}${geben}</div>`;
  }
  /** Gibt es die ausgewählte Sache noch? */
  function pruefeWahl() { if (!wahl) return; const da = wahl.k === 'w' ? me.inv[wahl.platz] : wahl.k === 'u' ? (wahl.platz != null ? me.inv[wahl.platz]?.auf?.includes(wahl.u) : me.tasche[wahl.i]) : wahl.k === 'r' ? me.ruest?.[wahl.teil] : wahl.k === 'g' ? c.gear.slots[wahl.slot] : vorrat(wahl) > 0; if (!da) wahl = null; }
  function zeichne(immer) {
    pruefeWahl(); const l = linkeSeite(), r = rechteSeite(), neu = l + '|' + r; if (!immer && neu === stand) return; stand = neu;
    const roll = [...el.querySelectorAll('.rollt')].map(x => x.scrollTop); el.classList.toggle('liste', reiter === 'liste');
    if (!el.firstChild) el.innerHTML = '<div class="seite links"></div><div class="seite rechts"></div>'; el.children[0].innerHTML = l; el.children[1].innerHTML = r; el.querySelectorAll('.rollt').forEach((x, i) => { x.scrollTop = roll[i] || 0; });
  }

  const mitMenge = (was) => (was.k === 'a' || was.k === 'm' ? { ...was, n: gleich(was, wahl) && menge ? menge : vorrat(was) } : was);
  function tu(text) {
    const [t, p] = text.split(':'), was = wahl;
    if (t === 'leg') inventar.lege(mitMenge(was)); else if (t === 'gib') inventar.gib(+p, mitMenge(was)); else if (t === 'hand') c.waehle(was.platz); else if (t === 'tausch') { inventar.tausche(); wahl = { k: 'w', platz: 1 - was.platz }; }
    else if (t === 'bau') { if (was.platz != null) inventar.ab(was.platz, was.u, +p); else inventar.montiere(+p, was.i); wahl = null; } else if (t === 'ab') { inventar.ab(was.platz, was.u); wahl = null; }
    else if (t === 'heile') c.heile(p); else if (t === 'bitte') c.bitte(p);
    menge = 0; zeichne(true);
  }
  /** Losgelassen über einem Ziel: 'boden', 'ich', 'waffe:<Platz>', 'mit:<Nummer>' */
  function lass(z, ziel) {
    if (z.nah != null) { if (ziel && ziel !== 'boden' && !ziel.startsWith('mit')) c.aufheben(z.nah); return; }
    const was = z.was, [t, p] = (ziel || '').split(':'); if (!ziel) return;
    if (t === 'boden') inventar.lege(mitMenge(was)); else if (t === 'mit') inventar.gib(+p, mitMenge(was));
    else if (t === 'waffe' && was.k === 'w' && was.platz !== +p) inventar.tausche(); else if (t === 'waffe' && was.k === 'u') { if (was.platz == null) inventar.montiere(+p, was.i); else if (was.platz !== +p) inventar.ab(was.platz, was.u, +p); }
    else if (t === 'ich' && was.k === 'u' && was.platz != null) inventar.ab(was.platz, was.u);
    menge = 0;
  }
  const zielBei = (x, y) => document.elementFromPoint(x, y)?.closest('#inv [data-ziel]');

  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('mousedown', (e) => { if (e.target.type !== 'range') e.preventDefault(); }); // nichts bekommt den Fokus, sonst schluckt es die Lauftasten
  el.addEventListener('pointerdown', (e) => {
    const s = e.target.closest('[data-was],[data-nah]'); if (!s || e.target.closest('button,input')) return; const nah = s.dataset.nah != null ? +s.dataset.nah : null, was = s.dataset.was ? JSON.parse(s.dataset.was) : null;
    if (e.button === 2) { if (was) { inventar.lege({ ...was }); menge = 0; } else c.aufheben(nah); zeichne(true); return; }
    if (e.button === 0) zieh = { was, nah, x: e.clientX, y: e.clientY, geist: null, name: s.querySelector('b,span')?.textContent || s.title?.split(':')[0] || '', umschalt: e.shiftKey };
  });
  addEventListener('pointermove', (e) => {
    if (!offen) return; if (!zieh) { const id = +e.target.closest?.('#inv [data-nah]')?.dataset.nah || null; if (id !== ueber) { ueber = id; zeichne(); } return; }
    if (!zieh.geist) { if (Math.hypot(e.clientX - zieh.x, e.clientY - zieh.y) < 7) return; zieh.geist = document.createElement('div'); zieh.geist.id = 'invzieh'; zieh.geist.textContent = zieh.name; document.body.appendChild(zieh.geist); zeichne(true); }
    zieh.geist.style.left = e.clientX + 'px'; zieh.geist.style.top = e.clientY + 'px'; const z = zielBei(e.clientX, e.clientY); for (const o of el.querySelectorAll('.ziel-an')) if (o !== z) o.classList.remove('ziel-an'); z?.classList.add('ziel-an');
  });
  addEventListener('pointerup', (e) => {
    if (!zieh || !offen) { zieh = null; return; } const z = zieh; zieh = null;
    if (z.geist) { z.geist.remove(); lass(z, zielBei(e.clientX, e.clientY)?.dataset.ziel); } else if (z.nah != null) c.aufheben(z.nah);
    else if (z.umschalt && (z.was.k === 'a' || z.was.k === 'm')) inventar.lege({ ...z.was, n: Math.ceil(vorrat(z.was) / 2) }); else { wahl = gleich(z.was, wahl) ? null : z.was; menge = 0; }
    zeichne(true);
  });
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.reiter) { reiter = b.dataset.reiter; zeichne(true); } else if (b.dataset.tun) tu(b.dataset.tun); });
  el.addEventListener('input', (e) => { if (e.target.type === 'range') { menge = +e.target.value; e.target.nextElementSibling.textContent = menge; } });
  el.addEventListener('change', (e) => { e.target.blur?.(); zeichne(true); });

  const F = {
    get offen() { return offen; },
    oeffne() { if (offen) return; offen = true; reiter = 'inventar'; wahl = ueber = null; menge = 0; el.classList.add('an'); document.body.classList.add('inv-offen'); zeichne(true); c.maus(true); },
    /** still = die Maus nicht wieder einfangen (Tod, Rundenende, Menü) */
    schliesse(still) { if (!offen) return; offen = false; zieh?.geist?.remove(); zieh = null; el.classList.remove('an'); document.body.classList.remove('inv-offen'); if (!still) c.maus(false); },
    schalte() { if (offen) F.schliesse(); else F.oeffne(); },
    /** Jedes Bild, zeichnet höchstens achtmal je Sekunde neu und nur, wenn sich etwas geändert hat */
    update(dt) { if (!offen || zieh?.geist || document.activeElement?.type === 'range') return; uhr -= dt; if (uhr <= 0) { uhr = 0.12; zeichne(); } },
  };
  return F;
}
