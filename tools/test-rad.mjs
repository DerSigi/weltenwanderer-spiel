// Auswahlrad, Tippen oder Halten, Heilrad und selbst aufgehobene Munition (ohne Browser). Im Browser: test-komfort-browser.mjs
import assert from 'node:assert/strict';
import { radWahl, createHalten } from '../src/ui/rad.js';
import { empfohlen, heilEintraege } from '../src/game/heilwahl.js';
import { createAutoAufheben, NOCHMAL } from '../src/game/autoAufheben.js';
import { PINGS, RAD } from '../src/net/markierungen.js';
import { SYMBOLE } from '../src/ui/symbole.js';
import { MEDS } from '../src/net/heilmittel.js';

// Richtungen: oben, rechts, unten, links; Mitte wählt nichts; die Naht oben gehört zu Eintrag 0
assert.deepEqual([[0, -1], [1, 0], [0, 1], [-1, 0], [0.1, 0.1], [-0.1, -1], [0.1, -1]].map(([x, y]) => radWahl(4, x, y)), [0, 1, 2, 3, -1, 0, 0]); assert.equal(radWahl(0, 1, 1), -1);
for (const n of [2, 5, 8]) for (let i = 0; i < n; i++) { const w = i / n * Math.PI * 2; assert.equal(radWahl(n, Math.sin(w), -Math.cos(w)), i); }

// Tippen und Halten mit gestellter Uhr
let feuer = null; const folge = [], h = createHalten({ spaeter: (f) => { feuer = f; return 1; }, weg: () => { feuer = null; } }), taste = (code) => ({ code, tippen: () => folge.push('tipp'), oeffnen: () => folge.push('auf'), los: () => folge.push('los') });
h.runter(taste('KeyQ')); assert(!h.hoch('KeyW')); assert(h.hoch('KeyQ')); assert(!h.hoch('KeyQ')); h.runter(taste('KeyQ')); feuer(); h.hoch('KeyQ'); h.runter(taste('KeyH')); h.abbrechen(); assert(!h.hoch('KeyH')); assert.deepEqual(folge, ['tipp', 'auf', 'los']);

// Jede Markierung im Rad hat Name und Symbol
assert.deepEqual([...RAD].sort(), Object.keys(PINGS).sort()); for (const [id, p] of Object.entries(PINGS)) assert(p.name && SYMBOLE[p.symbol], id);

// Heilmittel: starke Blutung zuerst, nichts Unnützes, Rad zeigt alle mit Bestand
const ich = (o) => ({ hp: 100, shield: 100, bleed: {}, meds: {}, using: null, ...o }), voll = { bandage: 2, tourniquet: 1, medkit: 1, supply: 1 };
assert.deepEqual([{ bleed: { heavy: true, light: true }, meds: voll }, { bleed: { light: true }, meds: voll }, { hp: 50, meds: voll }, { hp: 50, meds: { medkit: 1 } }, { shield: 20, meds: voll }, { meds: voll }, { hp: 5 }].map(o => empfohlen(ich(o))), ['tourniquet', 'bandage', 'supply', 'medkit', 'supply', null, null]);
const l = heilEintraege(ich({ hp: 40, meds: { medkit: 2 } })); assert.deepEqual(l.map(e => e.id), Object.keys(MEDS)); assert.deepEqual(l.filter(e => !e.aus).map(e => [e.id, e.rat]), [['medkit', true]]); for (const e of l) assert(SYMBOLE[e.symbol] && e.info, e.id);
assert.equal(heilEintraege(ich({ meds: voll, using: { kind: 'medkit' } })).at(-1).id, 'abbrechen');

// Munition: passende weiter weg als fremde, nichts bei vollem Vorrat, Abgelegtes bleibt liegen, bis man weg war
let platz = 30; const a = createAutoAufheben({ ich: () => 7, passt: (s) => s === 'mittel', platz: () => platz });
assert(a.nimm({ id: 1, k: 'a', a: 'mittel' }, 2, 0) && !a.nimm({ id: 1, k: 'a', a: 'mittel' }, 2, 100) && a.nimm({ id: 1, k: 'a', a: 'mittel' }, 2, NOCHMAL + 1), 'neuer Versuch erst nach der Pause');
assert(!a.nimm({ id: 2, k: 'a', a: 'schwer' }, 2, 0) && a.nimm({ id: 2, k: 'a', a: 'schwer' }, 1, 0) && !a.nimm({ id: 3, k: 'w', w: 'grenzer' }, 0, 0));
const meins = { id: 4, k: 'a', a: 'mittel', von: 7 }; assert(!a.nimm(meins, 0.5, 0) && !a.nimm(meins, 9, 0) && a.nimm(meins, 0.5, 0)); platz = 0; assert(!a.nimm({ id: 5, k: 'a', a: 'mittel' }, 0, 0));
console.log('OK · Auswahlrad, Heilwahl und Munition');
