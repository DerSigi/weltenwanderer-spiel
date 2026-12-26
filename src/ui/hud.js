// Bausteine der Anzeige in der Runde: Waffen, Heilmittel, Leben mit Schild und Rüstung, Abschussliste. Aussehen: src/ui/hud.css.
// Nur Text und Klassen, keine Spiellogik. main.js ruft die Funktionen auf, wenn sich etwas ändert.
import { AMMO, RARITIES, WEAPONS } from '../game/weapons.js';
import { MEDS } from '../net/heilmittel.js';
import { kbd } from '../game/tasten.js';
import { symbol, waffenSymbol } from './symbole.js';

const $ = (id) => document.getElementById(id), esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const setze = (el, html) => { if (el._html !== html) { el._html = html; el.innerHTML = html; } };
/** Mitspieler und Gegner ohne den Zusatz „· Bot“, der steht in der Spielerliste */
export const kurzName = (n) => String(n).replace(/ · Bot$/, '');
/** Magazinstand als Klasse: leer, knapp (höchstens ein Viertel) oder nichts */
export const fuellung = (it, d) => (it.ammo <= 0 ? ' leer' : it.ammo <= d.mag / 4 ? ' knapp' : '');

const PLATZ_SYMBOL = { visier: 'visier', muendung: 'lauf', griff: 'griff', magazin: 'magazin' };
/** Waffen unten rechts. o: { inv, slot, vorrat, messer: Name, messerId, haltMesser, werte(it) = Waffe mit Aufsätzen, aufsatz(id) = { name, platz } } */
export function zeigeWaffen({ inv, slot, vorrat, messer, haltMesser, werte = (it) => WEAPONS[it.w], aufsatz = () => null }) {
  const zeile = (it, i) => {
    if (!it) return ''; // leerer Platz: nichts anzeigen
    const d = werte(it), an = i === slot, auf = (it.auf || []).map(aufsatz).filter(Boolean).map(a => symbol(PLATZ_SYMBOL[a.platz] || 'visier')).join('');
    return `<div class="slot${an ? ' active' : ''}${fuellung(it, d)}" style="--rc:${RARITIES[d.rarity].css}">${kbd(`Digit${i + 1}`)}${waffenSymbol(it.w)}<span class="wn">${auf && `<span class="auf">${auf}</span>`}${esc(d.name)} <small>${AMMO[d.ammo].name}</small></span><span class="am">${it.ammo}<small>${vorrat[d.ammo] || 0}</small></span></div>`;
  };
  setze($('slots'), inv.map(zeile).join('') + `<div class="slot messer${haltMesser ? ' active' : ''}">${kbd('Digit3')}<span class="wn">${esc(messer)}</span>${waffenSymbol('messer')}</div>`);
  setze($('ammolist'), Object.entries(vorrat).filter(([a, n]) => n > 0 && AMMO[a] && !inv.some(it => it && WEAPONS[it.w].ammo === a)).map(([a, n]) => `<span>${AMMO[a].name} <b>${n}</b></span>`).join(''));
}

const HEILMITTEL = [['bandage', 'binde', 'Digit4'], ['tourniquet', 'aderpresse', 'Digit5'], ['medkit', 'medkit', 'Digit6'], ['supply', 'versorgung', 'Digit7'], ['flick', 'flick', 'Digit8']];
export function zeigeHeilmittel(meds) {
  setze($('medlist'), HEILMITTEL.filter(([m]) => MEDS[m]).map(([m, s, taste]) => `<span class="${meds[m] > 0 ? '' : 'none'}" title="${MEDS[m].name}">${symbol(s)}<b>${meds[m] || 0}</b>${kbd(taste)}</span>`).join('') + `<span class="hint">${kbd('KeyH')} behandeln</span>`);
}

const TEILE = [['helm', 'helm'], ['weste', 'ruestung']];
/** Leben, Schild, Rüstung. ruest = { weste: { r, h }, helm: { r, h } } oder nichts; stueck(r) = { haltbar, rarity } */
export function zeigeZustand({ hp, shield = 0, ruest = null, blutet = false, stueck = () => null }) {
  const stufe = hp > 50 ? '' : hp > 25 ? 'knapp' : 'leer';
  $('hptext').textContent = Math.ceil(hp); $('hptext').className = $('hpbar').className = stufe; $('hpbar').style.width = hp + '%';
  $('shbar').style.width = shield + '%'; $('shwrap').style.opacity = shield > 0 ? 1 : 0.5; setze($('shtext'), symbol('schild') + Math.ceil(shield)); $('shtext').className = shield > 0 ? '' : 'ohne';
  setze($('ruestung'), TEILE.map(([k, s]) => { const t = ruest?.[k], d = t && stueck(t.r); if (!d) return ''; const a = Math.max(0, Math.min(1, t.h / d.haltbar)); return `<span class="teil${a <= 0 ? ' kaputt' : a <= 0.25 ? ' knapp' : ''}" data-teil="${k}" style="--h:${a.toFixed(2)};--rc:${RARITIES[d.rarity]?.css || 'var(--schild)'}">${symbol(s)}</span>`; }).join(''));
  $('medlist').classList.toggle('noetig', hp < 75 || blutet);
}
/** Rüstungsteil hat gerade einen Treffer abgefangen */
export function ruestungZuckt(teil) { const e = document.querySelector(`#ruestung [data-teil=${teil}]`); if (e) { e.classList.remove('getroffen'); void e.offsetWidth; e.classList.add('getroffen'); } }

/** Zeile der Abschussliste. ich: 'k' eigener Abschuss, 'v' eigener Tod. waffe = Kennung mit Umriss, sonst zählt der Name in womit */
export function killZeile({ taeter, opfer, waffe, womit, kopf, gas, aufgabe, ich }) {
  const el = document.createElement('div'), wer = (n, du) => `<b${du ? ' class="du"' : ''}>${esc(kurzName(n))}</b>`; if (ich) el.className = ich === 'k' ? 'ich' : 'ich tod';
  el.innerHTML = aufgabe ? `${wer(opfer, ich)} hat aufgegeben` : gas ? `<span style="color:var(--gas)">Giftgas</span>${wer(opfer, ich === 'v')}`
    : `${taeter ? wer(taeter, ich === 'k') : ''}${waffenSymbol(waffe) || `<span>${esc(womit || '?')}</span>`}${kopf ? symbol('kopf') : ''}${wer(opfer, ich === 'v')}`;
  const liste = $('killfeed'); liste.prepend(el); const unten = $('hud-ru')?.getBoundingClientRect(), grenze = unten?.height ? unten.top : innerHeight; while (liste.children.length > 6 || liste.children.length > 1 && liste.getBoundingClientRect().bottom > grenze - 4) liste.lastChild.remove(); // auf kleinen Bildern reicht der Platz bis zu den Waffen nicht für sechs Zeilen
  setTimeout(() => el.remove(), 7000);
}

/** Untertitel zur Erzählerstimme: Das Fensterereignis „ww-stimme“ { text, dauer in s } kommt, wenn ein Satz beginnt */
let untertitelWeg = 0;
addEventListener('ww-stimme', e => { const el = $('untertitel'); if (!el) return; el.textContent = e.detail?.text || ''; clearTimeout(untertitelWeg); untertitelWeg = setTimeout(() => { el.textContent = ''; }, ((e.detail?.dauer || 2) + 0.4) * 1000); });
