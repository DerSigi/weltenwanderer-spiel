// Luftschiff-Kabine im Browser (Playwright, nach node build.mjs): node tools/test-kabine-browser.mjs [Bildordner|-] [Breite=640] [Stufe=mittel]
// Eigenes Team steht sichtbar und ruhig in der Kabine, Gegner nicht; Absprungampel; nach dem Absprung wird normal weitergespielt.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), HIER = path.dirname(fileURLToPath(import.meta.url)), [ordner = '-', breite = '640', stufe = 'mittel'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] }), p = await b.newPage({ viewport: { width: +breite, height: Math.round(breite * 9 / 16) } }); p.setDefaultTimeout(280000);
let fehler = 0; const pruefe = (ok, text) => { if (!ok) fehler++; console.log(`${ok ? 'ok    ' : 'FEHLER'} ${text}`); };
p.on('pageerror', e => pruefe(false, e.message)); p.on('console', m => { if (m.type() === 'error') pruefe(false, m.text().slice(0, 300)); });
await p.addInitScript((s) => { try { localStorage.setItem('ww-grafik', s); } catch (e) {} }, stufe);
await p.goto(`file://${process.env.SEITE || path.resolve(HIER, '../dist/index.html')}?shot=0,0,0,0,1.7&demo=bus&test=1`); await p.waitForSelector('#shotdata', { state: 'attached' });
const e = await p.evaluate((mitBild) => {
  const w = window.__ww, g = w.game, me = w.me, bilder = {}, uhr = (k) => { g.bus.t0 = Date.now() + g.timeOffset - g.bus.dur * k; };
  const leute = [[901, 'Sigi', me.team, 0xb5533c], [902, 'Torben', me.team, 0x2f9c9c], [903, 'Mila', me.team, 0x5f8f3e], [904, 'Gegner', me.team + 50, 0x888888]];
  for (const [id, name, team, color] of leute) { w.onNet({ t: 'join', id, name, color, team, alive: true, bot: id === 903 }); Object.assign(w.remotes.get(id), { team, inMatch: true }); }
  const yaw = Math.atan2(g.bus.from[0] - g.bus.to[0], g.bus.from[1] - g.bus.to[1]), melden = (po = {}) => leute.forEach(([id], i) => { const q = me.pos; w.onNet({ t: 'state', id, s: { p: po[id] || [q.x, q.y, q.z], y: yaw + [-0.9, 2.6, 0, 0][i], pi: 0, po: po[id] ? 'fall' : 'bus', w: null } }); });
  const schiff = () => w.scene.children.find(o => o.userData.name === 'Luftschiff'), lage = (id) => { const r = w.remotes.get(id), s = schiff(); return s.worldToLocal(r.root.position.clone()); };
  const ampel = () => { const l = schiff().children.filter(o => o.isGroup && o.visible && o.children.some(c => c.material.emissive?.getHex() === 0x35d060)); return l.length > 0; };
  uhr(-0.05); melden(); w.update(0.033, 6); const rot = !ampel(); let ruck = 0, vor = null;
  for (let i = 0; i < 20; i++) { uhr(0.3 + i * 0.0008); if (i % 3 === 0) melden(); w.update(0.033, 6 + i * 0.033); const l = lage(901).clone(); if (vor) ruck = Math.max(ruck, l.distanceTo(vor)); vor = l; }
  const da = leute.map(([id]) => w.remotes.get(id).root.visible), orte = [901, 902, 903].map(id => lage(id).toArray().map(v => +v.toFixed(2))), kam = schiff().worldToLocal(w.camera.position.clone()).toArray().map(v => +v.toFixed(2)), gruen = ampel(), radar = w.remotes.get(901).shown;
  if (mitBild) for (const [n, dy, pi] of [['vorn', 0.35, -0.1], ['quer', 1.5, -0.12], ['tuer', -1.2, -0.3]]) { me.yaw = yaw + dy; me.pitch = pi; uhr(0.35); w.update(0.033, 7); for (let i = 0; i < (n === 'vorn' ? 4 : 2); i++) w.grafik.render(n === 'vorn' ? 3 : 0.05, n === 'vorn' && !i); bilder[n] = w.renderer.domElement.toDataURL('image/jpeg', 0.92); }
  const q = me.pos.toArray(); melden({ 901: [q[0] + 5, q[1] - 12, q[2]] }); for (let i = 0; i < 40; i++) { uhr(0.35); w.update(0.033, 8 + i * 0.033); }
  const r = w.remotes.get(901), fall = { sichtbar: r.root.visible, ab: r.cur.distanceTo({ x: q[0] + 5, y: q[1] - 12, z: q[2] }), pose: r.pose }, nochDa = w.remotes.get(902).root.visible;
  return { da, orte, kam, rot, gruen, radar, ruck, fall, nochDa, bilder };
}, ordner !== '-');
await b.close();
pruefe(e.da.slice(0, 3).every(Boolean), 'eigenes Team ist in der Kabine zu sehen'); pruefe(!e.da[3], 'Gegner bleiben unsichtbar'); pruefe(!e.radar, 'im Luftschiff keine Ziele für Radar und Drohne');
const alle = [e.kam, ...e.orte]; pruefe(alle.every((a, i) => alle.every((c, j) => i === j || Math.hypot(a[0] - c[0], a[2] - c[2]) > 1.5)), `jeder hat einen eigenen Platz: ich ${e.kam}, Team ${e.orte.join(' | ')}`);
pruefe(e.orte.every(o => Math.abs(o[1]) < 0.02), 'Füße auf dem Kabinenboden'); pruefe(e.ruck < 0.01, `Mitspieler stehen ruhig (größter Ruck ${(e.ruck * 100).toFixed(1)} cm)`);
pruefe(e.rot && e.gruen, 'Absprungampel: vor dem Abflug rot, danach grün'); pruefe(e.fall.sichtbar && e.fall.ab < 1 && e.nochDa, `Absprung: Mitspieler fällt sichtbar an der gemeldeten Stelle (${e.fall.ab.toFixed(2)} m daneben), der Rest bleibt stehen`);
if (ordner !== '-') { fs.mkdirSync(ordner, { recursive: true }); for (const [n, u] of Object.entries(e.bilder)) fs.writeFileSync(path.join(ordner, `kabine-${n}.jpg`), Buffer.from(u.split(',')[1], 'base64')); }
console.log(fehler ? `${fehler} Fehler` : 'Kabine in Ordnung'); process.exit(fehler ? 1 : 0);
