// Prüft den Discord-Bot an einem nachgebauten Discord-Server, ohne Netz und ohne Token: node tools/test-discord.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { AUFBAU, BOT_RECHTE, ROLLEN, einrichten, melden, nachricht, verbinde } from './discord.mjs';
import { neues } from './neues.mjs';

// --- Nachgebautes Discord: merkt sich alles und prüft die Grenzen der echten Schnittstelle ---
const BOT = 'b1', darf = (r) => (BigInt(r || 0) & ~BigInt(BOT_RECHTE)) === 0n;
const welt = { guilds: [], rollen: [], kanaele: [], posts: {}, bot: { id: BOT, avatar: null }, schreibend: 0, stoerung: [] }; let nr = 100;
const dienst = http.createServer(async (q, a) => {
  const teile = []; for await (const t of q) teile.push(t);
  const roh = Buffer.concat(teile), sende = (s, d) => { a.writeHead(s, { 'content-type': 'application/json' }); a.end(JSON.stringify(d)); };
  if (q.headers.authorization !== 'Bot geheim') return sende(401, { message: '401: Unauthorized' });
  if (welt.stoerung.length) return sende(...welt.stoerung.shift());
  let d = null, datei = false;
  if (/^multipart/.test(q.headers['content-type'] || '')) { const f = await new Response(roh, { headers: { 'content-type': q.headers['content-type'] } }).formData(); d = JSON.parse(f.get('payload_json')); datei = f.get('files[0]').size > 0; }
  else if (roh.length) d = JSON.parse(roh);
  if (q.method !== 'GET') welt.schreibend++;
  const p = q.url.split('?')[0], w = `${q.method} ${p}`; let m;
  if (w === 'GET /users/@me/guilds') return sende(200, welt.guilds);
  if (w === 'GET /applications/@me') return sende(200, { id: 'app7' });
  if (w === 'GET /users/@me') return sende(200, welt.bot);
  if (w === 'PATCH /users/@me') { welt.bot.avatar = 'x'; return sende(200, welt.bot); }
  if (w === 'PATCH /guilds/g1') { assert.match(d.icon, /^data:image\/png;base64,/); welt.guilds[0].icon = 'x'; return sende(200, {}); }
  if (w === 'GET /guilds/g1/roles') return sende(200, welt.rollen);
  if (w === 'POST /guilds/g1/roles') { assert(darf(d.permissions), 'Rolle mit mehr Rechten als der Bot'); const r = { id: String(++nr), ...d }; welt.rollen.push(r); return sende(200, r); }
  if (w === 'PATCH /guilds/g1/roles') { for (const x of d) { const r = welt.rollen.find(r => r.id === x.id); assert(r && x.position > 0); r.position = x.position; } return sende(200, welt.rollen); }
  if (w === 'GET /guilds/g1/channels') return sende(200, welt.kanaele);
  if (w === 'POST /guilds/g1/channels') {
    assert(d.name.length <= 100 && (d.topic || '').length <= 1024); if (d.type === 0) assert.match(d.name, /^[a-z0-9äöüß-]+$/, 'Discord schreibt Textkanäle klein und mit Strichen');
    for (const o of d.permission_overwrites) assert(o.id && darf(o.allow) && darf(o.deny), 'Zugriff mit mehr Rechten als der Bot');
    const k = { id: String(++nr), ...d }; welt.kanaele.push(k); return sende(200, k);
  }
  if ((m = /^\/channels\/(\d+)\/messages(?:\/(\d+))?$/.exec(p))) {
    const liste = welt.posts[m[1]] ||= [];
    if (q.method === 'GET') return sende(200, liste);
    for (const e of d.embeds) {
      assert(e.title.length <= 256 && e.description.length <= 4096 && (e.footer?.text || '').length <= 2048 && e.title.length + e.description.length + (e.footer?.text || '').length <= 6000, 'zu lang für Discord');
      assert.equal(!!e.image, datei, 'Bild und Anhang gehören zusammen'); assert(!/<#undefined>/.test(e.description), 'Verweis auf einen Kanal, den es nicht gibt');
    }
    if (q.method === 'PATCH') { const n = liste.find(x => x.id === m[2]); Object.assign(n, d); return sende(200, n); }
    assert.deepEqual(d.allowed_mentions, { parse: [] }, 'der Bot pingt niemanden'); assert((d.nonce || '').length <= 25);
    const n = { id: String(++nr), author: { id: BOT }, ...d }; liste.unshift(n); return sende(200, n); // neueste zuerst, wie Discord
  }
  sende(404, { message: 'Unbekannt: ' + w });
});
await new Promise(r => dienst.listen(0, '127.0.0.1', r));
const basis = `http://127.0.0.1:${dienst.address().port}`, api = verbinde('geheim', basis, 1), still = () => {};
const kanal = (name, type = 0) => welt.kanaele.find(k => k.name === name && k.type === type), posts = (name) => welt.posts[kanal(name).id] || [];

// --- Kleines Spiel-Repo mit Versionen und Updates ---
const o = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-discord-')); let uhr = 1700000000, zweig = 0; const zeilen = [];
const git = (...x) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...x], { cwd: o, stdio: 'pipe', env: { ...process.env, GIT_COMMITTER_DATE: `${++uhr} +0000`, GIT_AUTHOR_DATE: `${uhr} +0000` } });
const schreib = (n, t) => { fs.mkdirSync(path.dirname(path.join(o, n)), { recursive: true }); fs.writeFileSync(path.join(o, n), t); }, v = (n) => ({ version: n, datum: '2026-12-26', punkte: [['Punkt ' + n, 'Satz.']] });
function pr(dateien, ...neu) {
  git('checkout', '-q', '-b', 'pr' + ++zweig); for (const [n, t] of Object.entries(dateien)) schreib(n, t);
  zeilen.unshift(...neu.map(z => '- 2026-12-26 · Claude · ' + z)); schreib('HANDOFF.md', zeilen.join('\n') + '\n'); git('add', '.'); git('commit', '-q', '-m', 'Arbeit');
  git('checkout', '-q', 'main'); git('merge', '-q', '--no-ff', '-m', `Merge pull request #${zweig} from claude/x\n\nTitel`, 'pr' + zweig);
}
const gemeldet = () => posts('neuigkeiten').map(n => n.embeds[0].title).reverse();
try {
  schreib('desktop/build/icon.png', 'bild'); git('init', '-q', '-b', 'main'); schreib('neuigkeiten.json', JSON.stringify([v('1.0')])); git('add', '.'); git('commit', '-q', '-m', 'Anfang');
  pr({ 'src/a.js': '1' }, '**Altes**: **Patch Notes:** Vor der Version.');
  pr({ 'neuigkeiten.json': JSON.stringify([v('1.1'), v('1.0')]) }, '**Version**: Kein Spielcode.');

  // Fehler, die Kai beim Einrichten sehen kann
  await assert.rejects(einrichten(verbinde('falsch', basis, 1), '', o, still), /nimmt den Bot-Token nicht an/);
  await assert.rejects(einrichten(api, '', o, still), new RegExp(`client_id=app7&scope=bot&permissions=${BOT_RECHTE}$`), 'ohne Server kommt der Einladungslink');
  assert.equal(BigInt(BOT_RECHTE) & 8n, 0n, 'keine Administratorrechte');

  // Frischer Server, wie Discord ihn auf Deutsch anlegt
  welt.guilds.push({ id: 'g1', name: 'Test', icon: null });
  welt.kanaele.push({ id: '1', type: 4, name: 'Textkanäle' }, { id: '2', type: 0, name: 'allgemein', parent_id: '1' }, { id: '3', type: 4, name: 'Sprachkanäle' }, { id: '4', type: 2, name: 'Allgemein', parent_id: '3' });
  await assert.rejects(melden(api, '', o, still), /#neuigkeiten fehlt/);
  welt.stoerung.push([429, { retry_after: 0.01 }], [502, {}]); // zu schnell, dann Störung: beides übersteht er
  await einrichten(api, '', o, still);
  for (const g of AUFBAU) for (const k of g.kanaele) assert.equal(welt.kanaele.filter(c => c.name === k.name && c.type === (k.sprache ? 2 : 0)).length, 1, k.name + ' gibt es genau einmal');
  assert.equal(kanal('mitspieler-suchen').parent_id, '1', 'vorhandene Kategorie wird benutzt');
  assert.equal(kanal('Basislager', 4).position, 0, 'das Basislager steht oben');
  const regel = (k, id) => k.permission_overwrites.find(x => x.id === id);
  for (const n of ['willkommen', 'regeln', 'neuigkeiten']) { assert(BigInt(regel(kanal(n), 'g1').deny) & 2048n, n + ': nur lesen'); assert(BigInt(regel(kanal(n), BOT).allow) & 2048n, n + ': Bot schreibt'); }
  for (const k of [kanal('team-intern'), kanal('Entwicklung', 4)]) { assert(BigInt(regel(k, 'g1').deny) & 1024n, 'intern ist verborgen'); assert(BigInt(regel(k, welt.rollen[0].id).allow) & 1024n, 'Entwickler sehen es'); }
  assert.equal(posts('willkommen').length, 1); assert.equal(posts('regeln').length, 1);
  const reihe = () => [...welt.rollen].sort((a, b) => b.position - a.position).map(r => r.name);
  assert.deepEqual(reihe(), ROLLEN.map(r => r.name), 'jede Rolle einmal, in der richtigen Reihenfolge'); assert(welt.rollen.every(r => r.permissions === '0' && r.hoist), 'Rollen bringen keine Rechte mit');

  // Noch einmal: ändert nichts. Geänderter Text: wird bearbeitet, nicht neu geschrieben
  let vorher = welt.schreibend; await einrichten(api, '', o, still); assert.equal(welt.schreibend, vorher, 'zweiter Lauf ändert nichts');
  posts('regeln')[0].embeds[0].description = 'alt'; await einrichten(api, '', o, still); assert.equal(posts('regeln').length, 1); assert.match(posts('regeln')[0].embeds[0].description, /freundlich/);
  kanal('neuigkeiten').type = 5; vorher = welt.kanaele.length; await einrichten(api, '', o, still); assert.equal(welt.kanaele.length, vorher, 'als Ankündigungskanal weiter erkannt'); kanal('neuigkeiten', 5).type = 0;

  // Server von früher, der nur „Entwickler“ hat: Der Rest kommt dazu, die vorhandene Rolle bleibt
  const entwickler = welt.rollen[0].id; welt.rollen.splice(1); await einrichten(api, '', o, still); assert.equal(welt.rollen[0].id, entwickler); assert.deepEqual(reihe(), ROLLEN.map(r => r.name));

  // Melden: erst die Version, dann nur Neues, der Reihe nach, nichts doppelt
  await melden(api, '', o, still); assert.deepEqual(gemeldet(), ['Version 1.1'], 'keine alten Updates beim ersten Mal');
  assert.equal(await melden(api, '', o, still), 0);
  pr({ 'src/a.js': '2', 'texturen/neues/sprung.webp': 'x' }, '**Sprung**: **Patch Notes:** Du springst höher, _fast_ 2 m. **Art:** Balance.');
  pr({ 'tools/x.mjs': '1' }, '**Werkzeug**: Kein Spielcode.');
  pr({ 'src/a.js': '3' }, '**Eins**: **Patch Notes:** A. **Art:** Neu.', '**Zwei**: **Patch Notes:** B. **Art:** Fehlerbehebung.');
  assert.equal(await melden(api, '', o, still), 2); assert.deepEqual(gemeldet(), ['Version 1.1', 'Sprung', 'Update mit 2 Neuerungen']);
  const [zwei, sprung] = posts('neuigkeiten').map(n => n.embeds[0]);
  assert.equal(sprung.description, 'Du springst höher, \\_fast\\_ 2 m.'); assert(sprung.image); assert.equal(sprung.footer.text, 'Balance'); assert.match(zwei.description, /\*\*Eins\*\*\nA\.\n\n\*\*Zwei\*\*\nB\./);
  posts('neuigkeiten').splice(1, 1); assert.equal(await melden(api, '', o, still), 0, 'eine von Hand gelöschte Meldung kommt nicht wieder');
  posts('neuigkeiten').unshift({ id: '9', author: { id: 'kai' }, embeds: [{ timestamp: '2099-01-01T00:00:00Z' }] }); pr({ 'src/a.js': '4' }, '**Drei**: **Patch Notes:** C.'); assert.equal(await melden(api, '', o, still), 1, 'fremde Nachrichten zählen nicht');

  // Sehr viele und sehr lange Punkte, und alle echten Einträge des Spiels
  const lang = nachricht({ zeit: 1, version: '9.9', punkte: Array.from({ length: 30 }, (_, i) => ['Punkt ' + i, '*'.repeat(3000), {}]) }, o).daten.embeds[0]; assert(lang.description.length <= 4096); assert.match(lang.description, /weitere/);
  for (const u of neues()) { const { daten, datei } = nachricht({ zeit: 1, ...u }); await api('POST', `/channels/${kanal('allgemein').id}/messages`, daten, datei); }
  assert(posts('allgemein').length > 0);
  welt.guilds.push({ id: 'g2' }); await assert.rejects(melden(api, '', o, still), /mehreren Servern/); assert.equal(await melden(api, 'g1', o, still), 0);
  console.log(`Discord-Bot: ok (${posts('allgemein').length} echte Einträge geprüft)`);
} finally { fs.rmSync(o, { recursive: true, force: true }); dienst.close(); dienst.closeAllConnections(); }
