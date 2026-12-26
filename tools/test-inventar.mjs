// Eigenes Inventar (src/game/inventar.js): aufheben, teilen, tauschen, Aufsätze, feste Ausrüstung. Start mit node tools/test-inventar.mjs
import assert from 'node:assert/strict';
import { createInventar } from '../src/game/inventar.js';
import { waffeMit, TASCHE_MAX } from '../src/game/aufsaetze.js';

function neu(fest = false, aufbau = {}) {
  const me = { inv: [null, null], slot: 0, ammo: {}, meds: {}, reloadT: 0, burst: 0 }, weg = [], texte = [];
  return { me, weg, texte, I: createInventar({ me, send: m => weg.push(m), capMult: () => 1, toast: t => texte.push(t), klang() {}, neu() {}, wurf: () => ({ x: 1, y: 2, z: 3 }), fest: () => fest, aufbau: w => aufbau[w] || [], gearRaus: () => null }) };
}
{ // Waffen: erster und zweiter Platz, dann wird die in der Hand abgelegt
  const { me, weg, I } = neu(); I.nimm({ k: 'w', w: 'grenzer', mag: 30, auf: ['laser'] }); I.nimm({ k: 'w', w: 'wespe', mag: 12 }); assert.deepEqual(me.inv.map(i => [i.w, i.ammo]), [['grenzer', 30], ['wespe', 12]]); assert.equal(me.slot, 1);
  me.slot = 0; I.nimm({ k: 'w', w: 'donnerhahn' }); assert.deepEqual([me.inv[0].w, me.inv[0].ammo], ['donnerhahn', 6]); assert.deepEqual(weg, [{ t: 'drop', k: 'w', w: 'grenzer', mag: 30, auf: ['laser'], x: 1, y: 2, z: 3 }]);
  I.tausche(); assert.deepEqual([me.inv.map(i => i.w), me.slot], [['wespe', 'donnerhahn'], 1], 'in der Hand bleibt dieselbe Waffe'); assert.equal(I.jetzt().def.name, '.44 Magnum');
}
{ // Aufsätze: beim Aufheben von selbst, aus der Tasche an eine neue Waffe, umbauen, abbauen
  const { me, weg, I } = neu(); I.nimm({ k: 'u', u: 'fern3' }); assert.deepEqual(me.tasche, ['fern3']); I.nimm({ k: 'w', w: 'grenzer', mag: 30 }); assert.deepEqual([me.inv[0].auf, me.tasche], [['fern3'], []]);
  I.nimm({ k: 'u', u: 'erweitert' }); assert.equal(I.def(me.inv[0]).mag, 40); me.inv[0].ammo = 40; assert.ok(I.ab(0, 'erweitert')); assert.deepEqual([me.inv[0].ammo, me.ammo['556'], me.tasche], [30, 10, ['erweitert']], 'überzählige Patronen kommen in den Vorrat');
  I.nimm({ k: 'w', w: 'hornisse', mag: 100 }); assert.ok(me.inv[1].auf.includes('erweitert'), 'passt an die neue Waffe'); assert.ok(I.ab(0, 'fern3', 1)); assert.ok(me.inv[1].auf.includes('fern3') && !me.inv[0].auf.length); assert.ok(!I.ab(0, 'fern3'), 'ist schon ab');
  I.nimm({ k: 'u', u: 'kompensator' }); I.nimm({ k: 'u', u: 'kompensator' }); I.nimm({ k: 'u', u: 'fern8' }); assert.deepEqual(me.tasche, ['fern8'], 'je einer an beide Waffen, fern8 passt an keine'); assert.ok(!I.montiere(0, 0));
  I.nimm({ k: 'u', u: 'daempfer' }); assert.deepEqual(me.tasche, ['fern8', 'daempfer'], 'ersetzt nichts von selbst'); assert.ok(I.montiere(0, 1)); assert.deepEqual([me.inv[0].auf, me.tasche], [['daempfer'], ['fern8', 'kompensator']]);
  while (me.tasche.length < TASCHE_MAX) me.tasche.push('fern8'); weg.length = 0; I.nimm({ k: 'u', u: 'fern8' }); assert.deepEqual([me.tasche.length, weg[0].u], [TASCHE_MAX, 'fern8'], 'volle Tasche: liegt am Boden'); assert.ok(!I.ab(1, 'fern3'), 'kein Platz in der Tasche');
}
{ // Munition und Heilmittel teilen, Überschuss bleibt liegen
  const { me, weg, I } = neu(); I.nimm({ k: 'a', a: '9mm', n: 100 }); I.lege({ k: 'a', a: '9mm', n: 30 }); assert.deepEqual([me.ammo['9mm'], weg.at(-1).n], [70, 30]); I.lege({ k: 'a', a: '9mm', n: 999 }); assert.deepEqual([me.ammo['9mm'], weg.at(-1).n], [0, 70]); assert.ok(!I.lege({ k: 'a', a: '9mm' }));
  I.nimm({ k: 'm', m: 'bandage', n: 999 }); assert.ok(weg.at(-1).n + me.meds.bandage === 999); assert.ok(I.gib(7, { k: 'm', m: 'bandage', n: 2 })); assert.deepEqual(weg.at(-1), { t: 'gib', an: 7, k: 'm', m: 'bandage', n: 2 });
  me.ruest = { weste: { r: 'weste1', h: 50 } }; assert.equal(I.besser({ k: 'r', r: 'weste2', h: 80 }), 1); assert.equal(I.besser({ k: 'r', r: 'weste1', h: 10 }), -1); I.lege({ k: 'r', teil: 'weste' }); assert.deepEqual([weg.at(-1).k, weg.at(-1).teil, me.ruest.weste.h], ['r', 'weste', 50], 'wegnehmen darf nur der Server');
}
{ // Feste Ausrüstung: Aufsätze aus der Werkbank, nichts lässt sich ablegen
  const { me, weg, I } = neu(true, { grenzer: ['erweitert'] }); me.inv = [{ w: 'grenzer', ammo: 30 }, { w: 'stechling', ammo: 15 }]; I.ruesteAus(); assert.deepEqual([me.inv[0].ammo, me.inv[1].ammo], [40, 15]); assert.ok(!I.lege({ k: 'w', platz: 0 }) && !I.gib(1, { k: 'w', platz: 0 }) && !I.ab(0, 'erweitert')); assert.equal(weg.length, 0);
  const n = I.netz(); assert.deepEqual(n.inv, [{ w: 'grenzer', m: 40, x: ['erweitert'] }, { w: 'stechling', m: 15 }]); assert.deepEqual(n.wx, { wx: ['erweitert'] }); assert.equal(I.jetzt().def, waffeMit('grenzer', ['erweitert']));
}
console.log('Inventar: alles in Ordnung');
