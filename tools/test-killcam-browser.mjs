// Killcam im Browser: Runden-Modus (Wiedereinstieg pünktlich, alles wie vorher), Überspringen, Abschalten, Battle Royale (Zeitlupe, danach Zuschauen), Niederschlag im Team, Tod durch ein Fahrzeug.
// Die vier Teile lassen sich gleichzeitig starten.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-killcam-browser.mjs [Bildordner|-] [Breite] [runde|royale|nieder|auto]
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2] === '-' ? '' : process.argv[2], B = +process.argv[3] || 640, TEIL = process.argv[4] || '', t0 = Date.now(), fehler = []; let offen = 0;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const log = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ...x), pruef = (ok, was, info = '') => { if (!ok) offen++; log(ok ? 'ok    ' : 'FEHLER', was, info); };

async function spiel(art, bots, team = 1) {
  const p = await b.newPage({ viewport: { width: B, height: Math.round(B * 9 / 16) } }); p.setDefaultTimeout(60000);
  await p.addInitScript((a) => { // eine Uhr für Spiel und Server, die sich für Bilder anhalten lässt
    const e = performance.now.bind(performance), d0 = Date.now() - e(); window.__plus = 0; window.__halt = null; performance.now = () => window.__halt ?? e() + window.__plus; Date.now = () => Math.round(d0 + performance.now());
    window.__weiter = () => { window.__plus = window.__halt - e(); window.__halt = null; }; HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); localStorage.setItem('ww-spielart', a); }, art);
  p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) fehler.push(m.text().slice(0, 400)); }); p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 600)));
  const w = (f, a) => p.evaluate(f, a), S = {
    p, w, bis: async (f, was, ms = 60000) => { try { await p.waitForFunction(f, null, { timeout: ms, polling: 30 }); pruef(true, was); return true; } catch (e) { pruef(false, was); return false; } },
    bild: async (n) => { if (!ORDNER) return; await w(() => { window.__halt = performance.now(); return new Promise(f => { window.__bild = f; }); }); await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 90 }); await w(() => window.__weiter()); },
    server: (code) => w(`(() => { const S = __ww.net.server, M = S.modus, ich = S.players.get(__ww.me.id), bots = [...S.players.values()].filter(q => q.bot && q.alive && q.team !== ich.team); return (() => { ${code} })(); })()`),
    stand: () => w(() => ({ aktiv: __ww.wiederholung.killcam, lebt: __ww.me.alive, schaut: __ww.me.spectate, geister: [...__ww.remotes.values()].filter(r => r.geist).length, versteckt: [...__ww.remotes.values()].filter(r => r.versteckt).length, zeit: performance.now() })),
  };
  await p.goto(`file://${HTML}?grafik=${ORDNER ? 'mittel' : 'niedrig'}&test=1`); await p.fill('#pname', 'Kai'); await p.fill('#bots', String(bots)).catch(() => {}); await p.waitForTimeout(1200); await p.click('#startbtn'); await S.bis(() => __ww.me.id && document.querySelector('#intro.connected'), art + ': beigetreten');
  await w(() => { const g = __ww.grafik, r = g.render; let n = 0; g.render = (dt, s) => { if (n++ === 0 || window.__bild) { r(dt, s); const f = window.__bild; window.__bild = 0; if (f) requestAnimationFrame(() => f()); } }; });
  await S.server(`S.handle(ich.conn, { t: 'settings', botCount: ${bots}, teamSize: ${team} })`); await w(() => document.activeElement?.blur()); await p.keyboard.press('Enter'); return S;
}
/** Der Bot läuft seitlich, schießt und trifft; ich laufe mit Tasten. */
const angriff = (S, weit = 9) => S.w(`new Promise(f => { const S = __ww.net.server, me = __ww.me, ich = S.players.get(me.id), g = [...S.players.values()].find(q => q.bot && q.alive && q.team !== ich.team); window.__gegner = g.id;
  const y = me.yaw, ort = (k) => { const s = -2 + 4 * k; return [me.pos.x - Math.sin(y) * ${weit} + Math.cos(y) * s, me.pos.y, me.pos.z - Math.cos(y) * ${weit} - Math.sin(y) * s]; }; g.bleibt = 1; const t0 = performance.now(); let schuss = 0;
  const los = () => { const t = performance.now() - t0, q = ort(Math.min(1, t / 2600)), bl = Math.atan2(q[0] - me.pos.x, q[2] - me.pos.z); Object.assign(g.state, { p: q, y: bl, pi: 0, po: t > 1800 ? 'aim' : 'walk', w: 'grenzer' }); S.broadcast({ t: 'state', id: g.id, s: g.state });
    if (t > 2000 + schuss * 250 && schuss < 4) { schuss++; S.broadcast({ t: 'shot', id: g.id, a: [q[0], q[1] + 1.5, q[2]], b: [me.pos.x, me.pos.y + 1.2, me.pos.z], w: 'grenzer' }); ich.schutz = 0; if (schuss === 4) { window.__tod = me.pos.toArray(); g.alive && S.damage(ich, 500, g, 'grenzer', false); return f(); } }
    setTimeout(los, 60); }; los(); })`);
/** Der Server rechnet weiter, nur die Bots tun nichts. */
const botsRuhig = (S) => S.server(`for (const q of S.players.values()) if (q.bot) q.ai = new Proxy(q.ai || {}, {}); const br = S.broadcast.bind(S); S.broadcast = (m, e) => { if (m.t === 'states') m = { ...m, l: m.l.filter(([id]) => id !== window.__gegner) }; return br(m, e); }; const d = S.damage.bind(S); S.damage = (v, n, by, w, ...r) => { if (v === ich && n !== 500 || v.id === window.__gegner) return; return d(v, n, by, w, ...r); };`);
/** Vom Luftschiff auf eine Wiese setzen. */
const hin = (S) => S.server(`const m = __ww.me; m.air = null; m.pos.set(40, __ww.heightAt(40, 402) + 0.1, 402); m.vel.set(0, 0, 0); m.yaw = 0; S.phase = 'match'; for (const q of S.players.values()) q.inMatch = true;`);

let z;
try {
  if (!TEIL || TEIL === 'runde') {
    const S = await spiel('tdm', 7), { p, w } = S; await S.bis(() => __ww.modus.aktiv && __ww.me.alive && !__ww.modus.gesperrt(), 'Runde läuft'); await botsRuhig(S); await p.waitForTimeout(300);
    await p.keyboard.down('a'); setTimeout(() => p.keyboard.up('a').catch(() => {}), 1500); await angriff(S); await S.bis(() => !__ww.me.alive, 'gestorben'); const wieder = await w(() => __ww.modus.wieder); pruef(!(await S.stand()).aktiv, 'zuerst der eigene Sturz');
    if (await S.bis(() => __ww.wiederholung.killcam, 'Killcam beginnt', 2500)) {
      z = await S.stand(); pruef(z.schaut === await w(() => window.__gegner + 1e6), 'Blick aus den Augen des Gegners'); pruef(z.geister >= 2 && z.versteckt === await w(() => [...__ww.remotes.values()].filter(r => !r.geist).length), 'Doppelgänger da, echte Figuren versteckt', JSON.stringify(z));
      await p.waitForTimeout(500); await S.bild('runde'); pruef(await p.isVisible('#potg .marke') && await w(() => getComputedStyle(document.querySelector('#einstieg')).opacity === '1' && getComputedStyle(document.querySelector('#death')).opacity === '0'), 'Killcam-Balken und Wiedereinstieg im Bild'); log(await p.textContent('#potg .leiste'));
      await p.keyboard.press('2'); await S.bis(() => { const r = __ww.remotes.get(__ww.me.id + 1e6); return r && !r.alive; }, 'man sieht den eigenen Tod', 3500); pruef(await w(() => { const r = __ww.remotes.get(__ww.me.id + 1e6); return r && Math.hypot(...r.cur.toArray().map((v, i) => v - window.__tod[i])) < 0.8; }), 'an der richtigen Stelle'); await S.bild('runde-tod');
    }
    await S.bis(() => __ww.me.alive, 'wieder eingestiegen', 6000); const spaet = await w((t) => Date.now() + __ww.game.timeOffset - t, wieder); pruef(spaet < 500, 'ohne Verzögerung', Math.round(spaet) + ' ms'); z = await S.stand(); pruef(!z.aktiv && !z.geister && !z.versteckt && z.schaut == null, 'alles wie vorher', JSON.stringify(z)); pruef(!await p.isVisible('#potg'), 'Einblendung weg');
    pruef(await w(() => { const S = __ww.net.server; return [...S.players.values()].every(q => q.id === __ww.me.id || __ww.remotes.get(q.id)?.alive === q.alive); }), 'Zustand der Mitspieler nachgeholt');
    await p.waitForTimeout(2700); await angriff(S); await S.bis(() => __ww.wiederholung.killcam, 'zweite Killcam', 3500); await p.keyboard.press('Space'); await p.waitForTimeout(60); await p.waitForTimeout(450); await p.keyboard.press('Space'); await S.bis(() => !__ww.wiederholung.aktiv, 'Leertaste überspringt', 600); pruef(!(await S.stand()).lebt, 'noch vor dem Wiedereinstieg'); await S.bis(() => __ww.me.alive, 'wieder da', 6000);
    await w(() => __ww.killcam.setze(false)); await p.waitForTimeout(2700); await angriff(S); let kam = false; for (let i = 0; i < 25; i++) { kam ||= (await S.stand()).aktiv; await p.waitForTimeout(100); } pruef(!kam, 'abgeschaltet: keine Killcam'); await p.close();
  }
  if (!TEIL || TEIL === 'royale') {
    const S = await spiel('royale', 12), { p, w } = S; await S.bis(() => __ww.game.phase === 'match', 'Battle Royale läuft'); await botsRuhig(S);
await hin(S); await p.waitForTimeout(1500);
    await p.keyboard.down('a'); setTimeout(() => p.keyboard.up('a').catch(() => {}), 1500); await angriff(S, 14); await S.bis(() => !__ww.me.alive, 'gestorben');
    if (await S.bis(() => __ww.wiederholung.killcam, 'Killcam beginnt', 2500)) { const a = (await S.stand()).zeit; await w(() => { window.__luecke = 0; let v = performance.now(); const f = () => { const n = performance.now(); window.__luecke = Math.max(window.__luecke, n - v); v = n; if (__ww.wiederholung.aktiv) requestAnimationFrame(f); }; f(); }); await p.waitForTimeout(1500); await S.bild('royale'); await S.bis(() => { const r = __ww.remotes.get(__ww.me.id + 1e6); return r && !r.alive; }, 'man sieht den eigenen Tod', 6000); const tot = (await S.stand()).zeit; await S.bild('royale-tod'); await S.bis(() => !__ww.wiederholung.aktiv, 'endet von selbst', 5000); const d = (await S.stand()).zeit - a; pruef(a + d - tot > 1200, 'der Tod in Zeitlupe ist lange genug zu sehen', Math.round(a + d - tot) + ' ms'); pruef(d > 4500 && d < 7500, 'Länge mit Zeitlupe', Math.round(d) + ' ms, längstes Bild ' + Math.round(await w(() => window.__luecke)) + ' ms'); }
    await S.bis(() => __ww.me.spectate != null && !__ww.me.alive, 'danach zuschauen', 2000); z = await S.stand(); pruef(!z.geister && !z.versteckt, 'aufgeräumt', JSON.stringify(z)); await p.close();
  }
  if (!TEIL || TEIL === 'nieder') { // Niedergeschlagen und später erledigt: gezeigt wird der Niederschlag
    const S = await spiel('royale', 13, 2), { p, w } = S; await S.bis(() => __ww.game.phase === 'match', 'Runde im Duo läuft'); await botsRuhig(S); await hin(S); await p.waitForTimeout(1000); await angriff(S, 12);
    await S.bis(() => __ww.me.down && __ww.me.alive, 'niedergeschlagen'); await p.waitForTimeout(3000); pruef(!(await S.stand()).aktiv, 'am Boden noch keine Killcam');
    await S.server('S.damage(ich, 500, S.players.get(window.__gegner), "grenzer", false)'); await S.bis(() => !__ww.me.alive, 'erledigt');
    if (await S.bis(() => __ww.wiederholung.killcam, 'Killcam beginnt', 2500)) { const steht = await w(() => __ww.remotes.get(__ww.me.id + 1e6).pose); pruef(!/^down/.test(steht), 'man steht noch', steht); await S.bis(() => /^down/.test(__ww.remotes.get(__ww.me.id + 1e6)?.pose), 'und geht dann zu Boden', 7000); await S.bis(() => !__ww.wiederholung.aktiv, 'endet', 5000); }
    // Zuschauen: nur dem Mitspieler, solange er lebt, danach den Gegnern
    await S.bis(() => __ww.me.spectate != null, 'danach zuschauen', 5000); const beimTeam = () => w(() => __ww.remotes.get(__ww.me.spectate)?.team === __ww.me.team); let team = await beimTeam();
    for (let i = 0; i < 5; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(80); team &&= await beimTeam(); } pruef(team, 'nur beim eigenen Team', await p.textContent('#spectating')); await S.bild('zuschauen-team');
    await S.server('for (const q of S.players.values()) if (q.team === ich.team && q !== ich) for (let i = 0; i < 2 && q.alive; i++) S.damage(q, 500, S.players.get(window.__gegner), "grenzer", false);');
    await S.bis(() => { const r = __ww.remotes.get(__ww.me.spectate); return r?.alive && r.team !== __ww.me.team; }, 'Team ausgeschieden: Gegner', 8000); log(await p.textContent('#spectating'));
    await p.close();
  }
  if (!TEIL || TEIL === 'auto') {
    // Überfahren: Das Fahrzeug steht in der Szene dort, wo es damals war, und danach wieder richtig
    const F = await spiel('royale', 12); await F.bis(() => __ww.game.phase === 'match', 'zweite Runde läuft'); await botsRuhig(F);
    await hin(F); await F.p.waitForTimeout(1000);
    const da = await F.w(`new Promise(f => { const S = __ww.net.server, me = __ww.me, ich = S.players.get(me.id), g = [...S.players.values()].find(q => q.bot && q.alive && q.team !== ich.team), fz = [...__ww.fahrzeuge.liste.values()].find(x => x.a === 'auto'); if (!fz) return f(null); window.__gegner = g.id; const sf = S.fz.get(fz.id); sf.hp = 1; let frei = S.fz; S.fz = new Map(); window.__fz = fz.id;
      S.broadcast({ t: 'sitz', f: fz.id, s: [g.id, 0, 0, 0] }); const t0 = performance.now(); let tot = 0; const los = () => { const t = performance.now() - t0, d = 30 - t / 100, q = [me.pos.x, me.pos.y, window.__z0 - d]; S.broadcast({ t: 'fz', l: [[fz.id, q[0], q[1], q[2], Math.PI, 0, 0, 0, 0, 10, 0, 0, 1]] }); Object.assign(g.state, { p: q, y: Math.PI, pi: 0, po: 'sitz', w: null }); S.broadcast({ t: 'state', id: g.id, s: g.state }); if (d < 1.5 && !tot) { tot = 1; S.damage(ich, 500, g, 'ueberfahren', false); } if (t < 3800) setTimeout(los, 60); else f(true); }; window.__z0 = me.pos.z; los(); })`);
    pruef(da, 'Auto gefunden'); if (await F.bis(() => __ww.wiederholung.killcam, 'Killcam beim Überfahren', 2500)) { await F.p.waitForTimeout(1200); const s = await F.w(() => { const f = __ww.fahrzeuge.liste.get(window.__fz), g = __ww.remotes.get(window.__gegner + 1e6); return { sitz: f.s[0], ab: Math.hypot(f.z.x - g.cur.x, f.z.z - g.cur.z), weg: f.z.z - window.__z0 }; }); pruef(s.sitz > 1e6 && s.ab < 2.5 && s.weg < -4, 'Fahrer sitzt im Auto von damals', JSON.stringify(s)); await F.bild('auto'); await F.bis(() => !__ww.wiederholung.aktiv, 'endet', 8000); const e = await F.w(() => { const f = __ww.fahrzeuge.liste.get(window.__fz); return { s: f.s[0], z: f.z.z - window.__z0 }; }); pruef(e.s < 1e6 && e.z > 0, 'Auto steht wieder richtig', JSON.stringify(e)); }
    await F.p.close();
  }
} catch (e) { offen++; console.log(e.stack); }
for (const f of [...new Set(fehler)].filter(f => !/requestPointerLock|im Test gesperrt/.test(f))) { offen++; console.log('KONSOLE', f); }
await b.close(); console.log(offen ? `${offen} Fehler` : 'OK · Killcam im Browser'); process.exit(offen ? 1 : 0);
