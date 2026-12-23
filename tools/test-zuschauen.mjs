// Zuschauen: nur dem eigenen Team, solange davon jemand lebt, danach allen. Im Browser: test-killcam-browser.mjs - 640 nieder
import assert from 'node:assert/strict';
import { zuschauZiele, zuschauErlaubt, naechstesZiel } from '../src/game/zuschauen.js';

const r = (id, team, mehr) => ({ id, team, alive: true, inMatch: true, pose: 'idle', ...mehr }), mate = (q) => !q.dummy && q.team === 1, ids = (l) => l.map(q => q.id);
const alle = [r(2, 2), r(3, 2), r(9, 1), r(5, 1), r(4, 3, { alive: false })];

assert.deepEqual(ids(zuschauZiele(alle, mate)), [5, 9], 'nur lebende Mitspieler');
assert.ok(zuschauErlaubt(alle[2], alle, mate) && !zuschauErlaubt(alle[0], alle, mate), 'Gegner gesperrt');
let id = null; const folge = []; for (let i = 0; i < 4; i++) folge.push(id = naechstesZiel(zuschauZiele(alle, mate), id, 1).id);
assert.deepEqual(folge, [5, 9, 5, 9], 'durchschalten bleibt im Team');
assert.equal(naechstesZiel(zuschauZiele(alle, mate), 5, -1).id, 9, 'rückwärts');

alle[3].alive = false; assert.deepEqual(ids(zuschauZiele(alle, mate)), [9], 'ein Mitspieler übrig');
assert.equal(naechstesZiel(zuschauZiele(alle, mate), 5, 1).id, 9, 'beobachteter Mitspieler gefallen: weiter im Team');
alle[2].pose = 'bus'; assert.deepEqual(zuschauZiele(alle, mate), [], 'Mitspieler noch im Luftschiff: trotzdem kein Gegner');
alle[2].alive = false; assert.deepEqual(ids(zuschauZiele(alle, mate)), [2, 3], 'Team ausgeschieden: Gegner frei');
assert.ok(zuschauErlaubt(alle[0], alle, mate) && !zuschauErlaubt(alle[4], alle, mate) && !zuschauErlaubt(undefined, alle, mate));
assert.deepEqual(zuschauZiele(alle, mate, true), [], 'mit Wiedereinstieg: Team kommt zurück, kein Gegner');

assert.deepEqual(ids(zuschauZiele([r(2, 2), r(3, 3), r(7, 1, { inMatch: false }), r(8, 1, { dummy: true })], mate)), [2, 3], 'solo: alle');
assert.equal(naechstesZiel([], 5, 1), null);
console.log('OK · Zuschauen nur beim eigenen Team');
