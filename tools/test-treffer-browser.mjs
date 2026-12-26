// Trefferanzeige, FPS-Anzeige und Sturz einer Leiche aus dem Helikopter im Browser (Solo-Runde mit einem Bot).
// node build.mjs && node tools/test-treffer-browser.mjs [Bildordner] [Grafikstufe]   (braucht Playwright)
import './probe.mjs';
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2], STUFE = process.argv[3] || 'niedrig', fehler = [], t0 = Date.now();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: ORDNER ? { width: 1280, height: 720 } : { width: 640, height: 360 } }); p.setDefaultTimeout(60000);
await p.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); });
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) fehler.push(m.text().slice(0, 600)); }); p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 600)));
const w = (f, a) => p.evaluate(f, a); let offen = 0; const pruef = (ok, was, info = '') => { if (!ok) offen++; console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ok ? 'ok    ' : 'FEHLER', was, info); };
const bis = async (f, was, ms = 30000) => { try { await p.waitForFunction(f, null, { timeout: ms, polling: 50 }); pruef(true, was); } catch { pruef(false, was); } };
// Bild: Spielzeit anhalten, einmal zeichnen, aufnehmen
const bild = async (n) => { if (!ORDNER) return; await w(() => new Promise(f => { window.__bild = f; })); await p.screenshot({ path: `${ORDNER}/treffer-${n}.jpg`, type: 'jpeg', quality: 90, timeout: 60000 }); await w(() => { window.__halt = false; }); };
try {
  await p.goto(`file://${HTML}?grafik=${STUFE}&test=1&bots=1`);
  await w(() => { const g = __ww.grafik, r = g.render; g.render = (dt, s) => { const f = window.__bild; if (!f) return; window.__bild = null; r(dt, s); f(); }; });
  await p.fill('#pname', 'Tester'); await bis(() => /^\d+ FPS$/.test(document.querySelector('#fps').textContent), 'FPS-Anzeige in der Lobby'); if (ORDNER) await p.screenshot({ path: `${ORDNER}/treffer-lobby.jpg`, type: 'jpeg' });
  await p.click('#startbtn'); await bis(() => __ww.me.id && document.querySelector('#intro.connected'), 'beigetreten');
  await w(() => document.activeElement?.blur()); await p.keyboard.press('F4'); await bis(() => document.querySelector('#grafikSet:not([hidden])'), 'F4');
  await w(() => document.querySelector('[data-c=fps]').click()); pruef(await w(() => document.querySelector('#fps').hidden && localStorage.getItem('ww-fps') === '0'), 'FPS-Anzeige aus');
  await w(() => document.querySelector('[data-c=fps]').click()); pruef(await w(() => !document.querySelector('#fps').hidden && localStorage.getItem('ww-fps') === '1'), 'FPS-Anzeige an'); await p.screenshot({ ...(ORDNER ? { path: `${ORDNER}/treffer-f4.jpg` } : {}), type: 'jpeg' }); await p.keyboard.press('Escape');
  await w(() => { const s = __ww.net.server; __ww.net.send({ t: 'start' }); }); await bis(() => __ww.game.phase === 'match' && [...__ww.remotes.values()].some(r => r.inMatch && !r.dummy), 'Runde läuft');
  // Ich stehe am Startplatz des Helikopters, der Bot schießt nicht (keine Waffe, Takt der Bots aus)
  await w(() => { const s = __ww.net.server, m = __ww.me, h = [...s.fz.values()].find(f => f.a === 'heli'), bot = [...s.players.values()].find(o => o.bot); s.botCount = 0; m.air = null; m.pos.set(h.z.x + 16, __ww.heightAt(h.z.x + 16, h.z.z + 22) + 0.05, h.z.z + 22); m.vel.set(0, 0, 0); m.yaw = 0; m.pitch = 0; window.__t = { s, h, bot, ich: s.players.get(m.id) }; });
  await p.waitForTimeout(1200);
  const treffer = (dx, dz, dmg, sh) => w(([dx, dz, dmg, sh]) => { const { s, bot, ich } = __t, m = __ww.me; ich.shield = sh; ich.hp = 100; m.hp = 100; m.shield = sh; const r = __ww.remotes.get(bot.id); bot.state = { p: [m.pos.x + dx, m.pos.y, m.pos.z + dz], y: 0, pi: 0, po: 'idle' }; r.cur.fromArray(bot.state.p); r.tgt.copy(r.cur); r.pose = 'idle'; ich.bleed = { light: false, heavy: false }; s.damage(ich, dmg, bot, 'grenzer', false); }, [dx, dz, dmg, sh]);
  await w(() => { window.__klang = []; const k = __ww.schadenklang; for (const n of ['treffer', 'gas']) { const f = k[n]; k[n] = (o) => { __klang.push(n === 'gas' ? 'gas' : (o.bruch ? 'bruch' : '') + (o.schild > 0 ? 'schild' : '') + (o.leben > 0 ? 'leben' : '') + (o.von ? '' : '?')); f(o); }; } });
  const grad = () => w(() => [...document.querySelectorAll('#treffer path')].filter(x => +x.style.opacity > 0.3).map(x => [+x.getAttribute('transform').match(/rotate\((.*?)\)/)[1], x.getAttribute('fill')]));
  for (const [name, dx, dz, soll] of [['rechts', 20, 0, 90], ['links', -20, 0, -90], ['vorn', 0, -20, 0], ['hinten', 0, 20, 180]]) {
    await treffer(dx, dz, 30, 0); await p.waitForTimeout(120); const g = await grad(); pruef(g.length === 1 && Math.abs(Math.abs(g[0][0]) - Math.abs(soll)) < 6 && (soll % 180 === 0 || Math.sign(g[0][0]) === Math.sign(soll)), `Treffer von ${name}`, JSON.stringify(g));
    if (name === 'rechts') { pruef(await w(() => /−30/.test(document.querySelector('#hpwrap .minus').textContent) && parseFloat(document.querySelector('#hpwrap .spur').style.width) > 5), 'Verlust in der Leiste'); await bild('rechts');
      await w(() => { __ww.me.yaw = -Math.PI / 2; }); await p.waitForTimeout(100); const q = await grad(); pruef(q.length === 1 && Math.abs(q[0][0]) < 6, 'dreht sich mit dem Blick', JSON.stringify(q)); await w(() => { __ww.me.yaw = 0; }); }
    await p.waitForTimeout(400);
  }
  await p.waitForTimeout(2200); pruef((await grad()).length === 0, 'Sichel verschwindet'); await treffer(-20, -20, 25, 60); await p.waitForTimeout(120); const g = await grad(); pruef(g[0]?.[1] === '#7cc8f2', 'Schildtreffer blau', JSON.stringify(g)); await bild('schild');
  await p.waitForTimeout(2200); await w(() => { const { s, ich } = __t; ich.hp = 90; ich.shield = 0; s.damage(ich, 5, null, null, false); }); await p.waitForTimeout(100); pruef((await grad()).length === 0 && await w(() => document.querySelector('#vignette').classList.contains('zone')), 'Gas ohne Richtung');
  await treffer(-20, 0, 40, 25); await p.waitForTimeout(150); const kl = await w(() => __klang.join()); pruef(kl === 'leben,leben,leben,leben,schild,gas,bruchschildleben', 'Töne je Schadensart', kl);
  // Bot im schwebenden Helikopter abschießen
  await w(() => { const { s, h, bot } = __t; __ww.me.hp = __t.ich.hp = 100; h.z.y = __ww.heightAt(h.z.x, h.z.z) + 25; h.s[0] = bot.id; bot.sitz = { f: h.id, i: 0 }; bot.state.po = 'sitz'; bot.ai.eingabe = { gas: 0, lenk: 0, hoch: 0.5, an: true }; s.broadcast({ t: 'sitz', f: h.id, s: h.s }); __ww.me.pitch = 0.5; __ww.me.yaw = Math.atan2(16, 22); });
  await p.waitForTimeout(1500); const oben = await w(() => { const r = __ww.remotes.get(__t.bot.id); return r.cur.y - __ww.heightAt(r.cur.x, r.cur.z); }); pruef(oben > 12, 'Bot sitzt oben im Helikopter', oben.toFixed(1) + ' m');
  await w(() => { const { s, bot, ich } = __t; s.checkWin = () => {}; s.eliminate(bot, ich, 'grenzer'); }); await p.waitForTimeout(900); await bild('leiche-faellt');
  await bis(() => __ww.remotes.get(__t.bot.id).collapse?.fall.liegt, 'Leiche gelandet', 15000); const unten = await w(() => { const r = __ww.remotes.get(__t.bot.id); return [r.cur.y - __ww.heightAt(r.cur.x, r.cur.z), r.root.position.y - r.cur.y]; }); pruef(Math.abs(unten[0]) < 0.3 && Math.abs(unten[1]) < 0.01, 'liegt am Boden', unten.map(x => x.toFixed(2)).join());
  await w(() => { const r = __ww.remotes.get(__t.bot.id), m = __ww.me; m.pos.set(r.cur.x + 3, __ww.heightAt(r.cur.x + 3, r.cur.z + 4) + 0.05, r.cur.z + 4); m.yaw = Math.atan2(3, 4); m.pitch = -0.35; }); await p.waitForTimeout(1500); await bild('leiche-liegt');
} catch (e) { offen++; console.log('ABBRUCH', String(e).slice(0, 400)); }
await b.close(); const f = [...new Set(fehler)]; console.log(f.length ? 'Konsole:\n' + f.join('\n') : 'Konsole: keine Fehler', offen || f.length ? 'NICHT BESTANDEN' : 'BESTANDEN'); process.exit(offen || f.length ? 1 : 0);
