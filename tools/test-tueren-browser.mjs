// Türen, Winde und Seilrutsche im echten Browser mit echten Tasten:
//   node build.mjs && node tools/test-tueren-browser.mjs   (braucht Playwright)
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), t0 = Date.now(), fehler = []; let offen = 0;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(60000);
await p.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); });
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) fehler.push(m.text().slice(0, 500)); });
p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 500)));
const w = (f, a) => p.evaluate(f, a), log = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ...x), pruef = (ok, was, info = '') => { if (!ok) offen++; log(ok ? 'ok    ' : 'FEHLER', was, info); };
const bis = async (f, was, ms = 20000) => { try { await p.waitForFunction(f, null, { timeout: ms, polling: 50 }); pruef(true, was); } catch { pruef(false, was, JSON.stringify(await w(() => ({ p: __ww.me.pos, prompt: document.querySelector('#prompt').textContent })))); } };
/** Spieler hinstellen und auf einen Punkt blicken lassen */
const stell = (von, ziel) => w(([a, z]) => { const m = __ww.me; m.pos.set(...a); m.vel.set(0, 0, 0); m.yaw = Math.atan2(a[0] - z[0], a[2] - z[2]); m.pitch = Math.atan2(z[1] - a[1] - 1.65, Math.hypot(a[0] - z[0], a[2] - z[2])); }, [von, ziel]);
try {
  await p.goto(`file://${HTML}?grafik=niedrig&test=1`); await p.fill('#pname', 'Tester'); await p.click('#startbtn'); await p.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected'));
  // nur ein Bild zeichnen (Shader prüfen), die Spiellogik läuft in jedem Takt
  await w(() => { const g = __ww.grafik, r = g.render; g.render = (dt, s) => { if (!window.__einmal) { window.__einmal = 1; r(dt, s); } }; document.activeElement?.blur(); }); await p.keyboard.press('o'); await p.waitForFunction(() => !__ww.lobby.visible);
  await w(() => { document.querySelector('#lobbyHint').style.display = 'none'; });
  const D = await w(() => { const I = __ww.world.interaktiv, m = __ww.me.pos, nah = (l, f) => l.map((t, id) => ({ t, id, d: Math.hypot(f(t)[0] - m.x, f(t)[1] - m.z) })).sort((a, b) => a.d - b.d)[0], T = I.tueren.liste.map((t, i) => ({ ...t, i }));
    const h = nah(T.filter(t => t.typ === 'haus'), t => [t.x, t.z]).t, tor = T.find(t => t.typ === 'tor'), sch = T.find(t => t.typ === 'scheune'); return { h, tor, sch, wi: (({ oben, fuss, dx, dz, aus }) => ({ oben, fuss, dx, dz, aus }))(nah(I.winden, x => [x.oben[0], x.oben[2]]).t), ru: nah(I.rutschen, x => [x.a[0], x.a[2]]).t, gl: I.glocken[0] }; });
  const vor = (t, d, q = 0) => [t.x + Math.sin(t.ry) * d + Math.cos(t.ry) * q, 0, t.z + Math.cos(t.ry) * d - Math.sin(t.ry) * q], auf = async (a) => { a[1] = await w(([x, , z]) => __ww.heightAt(x, z), a); return a; };
  const zu = (i) => w((i) => __ww.col.tueren.zustand[i], i);
  await stell(await auf(vor(D.h, 1.7)), [D.h.x, D.h.y + 1.3, D.h.z]); await bis(() => /Tür öffnen/.test(document.querySelector('#prompt').textContent), 'Hinweis an der Tür');
  await p.keyboard.press('e'); await bis(() => __ww.col.tueren.offene().length === 1, 'Tür offen'); await p.waitForFunction(() => __ww.interaktiv.tuerklang.stimmen.length, null, { timeout: 2000 }).catch(() => {}); /* der Zustand steht schon, bevor die Meldung den Klang auslöst */ const klang = await w(() => __ww.interaktiv.tuerklang.stimmen.length); await p.waitForTimeout(600);
  // Klang: jede Bauart hat geladene Dateien fürs Öffnen und Schließen, mit hörbarem Pegel; beim Schließen liegt der Aufprall am Ende der Bewegung
  const T = await w(() => Object.entries(__ww.interaktiv.tuerklang.puffer).flatMap(([art, k]) => ['auf', 'zu'].flatMap(was => (k[was] || []).map(b => { const d = b.getChannelData(0); let m = 0, i = 0; d.forEach((v, n) => { if (Math.abs(v) > m) { m = Math.abs(v); i = n; } }); return { art, was, m, t: i / b.sampleRate }; }))));
  pruef(klang === 1, 'Tür klingt beim Öffnen', klang + ' Stimmen'); pruef(new Set(T.map(k => k.art + k.was)).size === 10 && T.every(k => k.m > 0.3), 'Türklänge geladen', `${T.length} Dateien`);
  const ZU = { holz: 0.4, stahl: 0.4, gitter: 0.4, scheune: 0.9, tor: 2.4 }, spaet = T.filter(k => k.was === 'zu' && Math.abs(k.t - ZU[k.art]) > 0.15); pruef(!spaet.length, 'Aufprall passt zur Bewegung', spaet.map(k => `${k.art} ${k.t.toFixed(2)} s`).join(', '));
  await p.keyboard.down('w'); await p.waitForTimeout(900); await p.keyboard.up('w'); const drin = await w((h) => { const m = __ww.me.pos; return (m.x - h.x) * Math.sin(h.ry) + (m.z - h.z) * Math.cos(h.ry); }, D.h); pruef(drin < -0.3, 'durch die Tür gelaufen', drin.toFixed(2) + ' m');
  await stell([D.h.x - Math.sin(D.h.ry) * 1.4, D.h.y + 0.05, D.h.z - Math.cos(D.h.ry) * 1.4], [D.h.x, D.h.y + 1.2, D.h.z]); await p.waitForTimeout(400); await p.keyboard.press('e'); await bis(() => __ww.col.tueren.offene().length === 0, 'Tür wieder zu');
  await p.waitForTimeout(600); await p.keyboard.down('w'); await p.waitForTimeout(900); await p.keyboard.up('w'); pruef(await w((h) => { const m = __ww.me.pos; return (m.x - h.x) * Math.sin(h.ry) + (m.z - h.z) * Math.cos(h.ry); }, D.h) < -0.3, 'geschlossene Tür hält auf');
  // Durchschuss: ein Gegner steht hinter der geschlossenen Holztür, nur die Dienstpistole kommt nicht hindurch
  const hinter = vor(D.h, -1.5), schuss = async (waffe) => { await stell(await auf(vor(D.h, 1.7)), [D.h.x, D.h.y + 1.1, D.h.z]);
    await w(([waffe, z]) => { const m = __ww.me, n = __ww.net; __ww.onNet({ t: 'state', id: 901, s: { p: z, y: 0, pi: 0, po: 'idle', w: null } }); __ww.remotes.get(901).cur.set(...z); m.inv[0] = { w: waffe, ammo: 5 }; m.slot = 0; m.reloadT = 0; window.__post = []; window.__send ??= n.send; n.send = (x) => { __post.push(x); return __send.call(n, x); }; }, [waffe, [hinter[0], D.h.y, hinter[2]]]);
    await p.waitForTimeout(700); await p.mouse.move(320, 180); await p.mouse.down(); await p.waitForTimeout(250); await p.mouse.up(); await p.waitForTimeout(200);
    return w(() => ({ schuesse: __post.filter(x => x.t === 'shot').length, treffer: __post.filter(x => x.t === 'hit' && x.target === 901).length, zu: !__ww.col.tueren.offene().length })); };
  await w(() => __ww.onNet({ t: 'join', id: 901, name: 'Ziel', team: 9, bot: true }));
  for (const [waffe, durch] of [['stechling', false], ['grenzer', true], ['flintbuechse', true], ['falkenauge', true]]) { const r = await schuss(waffe); pruef(r.zu && r.schuesse > 0 && (r.treffer > 0) === durch, `${waffe}: ${durch ? 'trifft durch die Holztür' : 'bleibt in der Holztür stecken'}`, JSON.stringify(r)); }
  await w(() => { __ww.net.send = __send; __ww.me.inv[0] = null; __ww.onNet({ t: 'leave', id: 901 }); });
  // Winde hoch
  const W = D.wi, u = await auf([W.oben[0] + W.dx * 0.3 + W.dz * 1.4, 0, W.oben[2] + W.dz * 0.3 - W.dx * 1.4]);
  // Truhe: klingt in der Nähe, beim Öffnen spielt eine Aufnahme und das Klingen endet; Schleifen von Helikopter und Jagdflugzeug sind geladen
  const K = await w(() => { const T = __ww.truhenklang, m = __ww.me.pos; window.__auf = 0; const o = T.oeffne.bind(T); T.oeffne = (...a) => { window.__auf++; o(...a); }; const c = __ww.col.kisten.filter(k => k.kind === 'chest' && __ww.heightAt(k.x, k.z) > k.y - 0.1).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]; return { x: c.x, y: c.y, z: c.z, rot: c.rot, cid: c.cid }; });
  await stell([K.x + Math.sin(K.rot) * 1.4, K.y, K.z + Math.cos(K.rot) * 1.4], [K.x, K.y + 0.4, K.z]); await bis(() => /Truhe/.test(document.querySelector('#prompt').textContent), 'Hinweis an der Truhe'); pruef(await w(c => __ww.truhenklang.stimmen.has(c), K.cid), 'Truhe klingt in der Nähe');
  await p.keyboard.press('e'); await p.waitForTimeout(700); pruef(await w(c => window.__auf === 1 && !__ww.truhenklang.stimmen.has(c), K.cid), 'Öffnen klingt einmal, Klingen endet');
  const B = await w(() => [__ww.truhenklang.puffer, __ww.fahrzeuge.klang.puffer].map(p => Object.keys(p).sort().join())); pruef(B[0] === 'kiste,nah,truhe' && B[1] === 'heli,jet', 'Aufnahmen für Truhen und Luftfahrzeuge geladen', B.join(' | '));
  await stell(u, [W.oben[0], W.fuss + 1, W.oben[2]]); await bis(() => /Seilwinde/.test(document.querySelector('#prompt').textContent), 'Hinweis an der Winde'); await p.keyboard.press('e'); await bis(() => __ww.me.seil?.i >= 1, 'hängt an der Winde'); await p.waitForTimeout(800);
  await bis(() => !__ww.me.seil, 'oben angekommen'); await p.waitForTimeout(500); const o = await w(() => __ww.me.pos.y); pruef(Math.abs(o - W.aus[1]) < 0.4, 'steht auf dem Turm', `${(o - W.fuss).toFixed(1)} m hoch`);
  // Seilrutsche hinunter
  const R = D.ru; await stell(R.oben, [R.a[0] + R.dx * 20, R.oben[1] - 2, R.a[2] + R.dz * 20]); await bis(() => /Seilrutsche/.test(document.querySelector('#prompt').textContent), 'Hinweis an der Seilrutsche');
  await p.keyboard.press('e'); await bis(() => __ww.me.seil?.i >= 7, 'fährt am Seil'); pruef(await w(() => __ww.me.vel.length()) > 8, 'Tempo'); await bis(() => !__ww.me.seil, 'unten angekommen'); await p.waitForTimeout(800);
  const e = await w((z) => [Math.hypot(__ww.me.pos.x - z[0], __ww.me.pos.z - z[2]), __ww.me.pos.y - __ww.heightAt(__ww.me.pos.x, __ww.me.pos.z)], R.unten); pruef(e[0] < 6 && Math.abs(e[1]) < 0.4, 'steht am Boden', e.map(x => x.toFixed(2)).join());
  // wieder hinauf, unterwegs mit der Leertaste loslassen
  await stell(await auf([...R.unten]), R.b); await p.waitForTimeout(400); await p.keyboard.press('e'); await bis(() => __ww.me.seil?.i > 3, 'fährt hinauf'); await p.keyboard.press('Space'); await bis(() => !__ww.me.seil && __ww.me.grounded, 'losgelassen und gelandet');
  log('Türen', await w(() => { let q = 0; for (const t of __ww.col.tueren.liste) q = (q * 31 + Math.round(t.x * 10) + Math.round(t.z * 10)) | 0; return `${__ww.col.tueren.liste.length} · Prüfsumme ${q}`; }));
} catch (e) { offen++; log('FEHLER', e.message.slice(0, 400)); }
for (const f of [...new Set(fehler)]) { offen++; log('KONSOLE', f); }
await b.close(); console.log(offen ? `${offen} Fehler` : 'OK · Türen, Winde, Seilrutsche im Browser'); process.exit(offen ? 1 : 0);
