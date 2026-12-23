// Werkstatt: Prüfung, Bau der Figuren/Gleiter/Emotes aus den Beispielen und der Upload über HTTP.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import assert from 'node:assert';
import * as esbuild from 'esbuild';
import { pruefe } from '../src/net/werkstattPruefen.js';
import { createWerkstatt } from '../src/net/werkstattServer.js';
import { cleanSkin, cleanGlider } from '../src/net/skinIds.js';

const beispiele = fs.readdirSync('werkstatt').filter((f) => f.endsWith('.json')).map((f) => fs.readFileSync('werkstatt/' + f, 'utf8'));
for (const b of beispiele) {
  const r = pruefe(b); assert(r.ok, r.fehler);
  const nochmal = pruefe(JSON.stringify(r.def)); assert(nochmal.ok, nochmal.fehler); assert.deepStrictEqual(nochmal.def, r.def);
}
const skin = JSON.parse(beispiele.find((b) => b.includes('"skin"')));
const falsch = (aenderung, muster) => { const d = structuredClone(skin); aenderung(d); const r = pruefe(d); assert(!r.ok, 'sollte abgelehnt werden: ' + aenderung); assert.match(r.fehler, muster); };
falsch((d) => { d.bau = 'alert(1)'; }, /unbekanntes Feld/);
falsch((d) => { d.name = '<img src=x>'; }, /name/);
falsch((d) => { d.id = '../../x'; }, /id/);
falsch((d) => { d.teile[0].an = '__proto__'; }, /an/);
falsch((d) => { d.teile[0].profil[0][0] = 1e9; }, /profil/);
falsch((d) => { d.teile = Array(500).fill(d.teile[0]); }, /KB|höchstens/);
assert(!pruefe('{kaputt').ok);
assert.strictEqual(cleanSkin('w-beispiel-imker'), 'w-beispiel-imker'); assert.strictEqual(cleanGlider('w-<x>'), 'standard'); assert.strictEqual(cleanSkin('quatsch'), 'wanderer');

// Bau mit three.js, gebündelt wie im Spiel (ohne Fenster)
const aus = path.join(os.tmpdir(), `ww-werkstatt-${process.pid}.mjs`);
await esbuild.build({ stdin: { contents: `export * from './src/game/werkstatt.js'; export * as THREE from 'three'; export { toon, palette, mesh } from './src/world/materials.js'; export { buildSkinnedPlayer, skinById } from './src/characters/skins/index.js'; export { gleiterById, emoteById, KATEGORIEN } from './src/game/kosmetik.js';`, resolveDir: '.' }, bundle: true, platform: 'node', format: 'esm', outfile: aus, loader: { '.webp': 'dataurl', '.mp3': 'dataurl' }, logLevel: 'error' });
const G = await import(aus); fs.rmSync(aus);
const ctx = { THREE: G.THREE, toon: G.toon, palette: G.palette, mesh: G.mesh, rng: () => 0.5 };
const endlich = (o) => o.traverse((m) => { const a = m.geometry?.attributes.position; if (a) assert(a.array.every(Number.isFinite), 'NaN in Geometrie'); });
let figur;
for (const b of beispiele) {
  const r = G.melde(JSON.parse(b)); assert(r.ok, r.fehler);
  if (r.art === 'skin') { figur = G.buildSkinnedPlayer(ctx, G.skinById(r.id), 0x3f6fa8); endlich(figur); assert.strictEqual(figur.userData.skin, r.id); }
  if (r.art === 'gleiter') { const g = G.gleiterById(r.id).build(ctx); endlich(g); assert(g.children.length); g.userData.update(1); }
  if (r.art === 'emote') {
    const f = G.buildSkinnedPlayer(ctx, null, 0x3f6fa8);
    for (let t = 0; t < 4; t += 0.05) { G.emoteById(r.id).pose(f.userData.parts, t); for (const p of Object.values(f.userData.parts)) assert([p.position.x, p.position.y, p.rotation.x, p.rotation.z].every(Number.isFinite), 'NaN im Emote'); }
  }
  const kat = r.art; assert.strictEqual(G.KATEGORIEN[kat].liste.filter((x) => x.id === r.id).length, 1);
  G.melde(JSON.parse(b)); assert.strictEqual(G.KATEGORIEN[kat].liste.filter((x) => x.id === r.id).length, 1, 'doppelt angemeldet');
  G.entferne(r.art, r.def.id); assert(!G.KATEGORIEN[kat].liste.some((x) => x.id === r.id));
}

// Server
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-ws-'));
const neu = () => createWerkstatt({ ordner, schluessel: 'geheim', log: () => {} });
const ws = neu(), server = http.createServer((q, a) => { if (!ws.handle(q, a)) { a.writeHead(404); a.end(); } });
await new Promise((f) => server.listen(0, '127.0.0.1', f));
const url = `http://127.0.0.1:${server.address().port}`;
const sende = (body, key = 'geheim', method = 'POST', pfad = '/werkstatt/stueck') => fetch(url + pfad, { method, headers: { 'X-Schluessel': key }, body });
assert.strictEqual((await sende(beispiele[0], 'falsch')).status, 403);
assert.strictEqual((await sende('{}')).status, 422);
for (const b of beispiele) assert.strictEqual((await sende(b)).status, 200);
const l = await fetch(url + '/werkstatt.json'); assert.strictEqual((await l.json()).liste.length, beispiele.length);
assert.strictEqual((await fetch(url + '/werkstatt.json', { headers: { 'If-None-Match': l.headers.get('etag') } })).status, 304);
assert.strictEqual(neu().anzahl(), beispiele.length, 'nach Neustart noch da');
assert.strictEqual((await sende(undefined, 'geheim', 'DELETE', '/werkstatt/stueck/skin/beispiel-imker')).status, 200);
assert.strictEqual(neu().anzahl(), beispiele.length - 1);
for (let i = 0; i < 12; i++) await sende('{}', 'raten');
assert.strictEqual((await sende(beispiele[0])).status, 429);
server.close(); fs.rmSync(ordner, { recursive: true, force: true });
console.log('Werkstatt: alles in Ordnung');
