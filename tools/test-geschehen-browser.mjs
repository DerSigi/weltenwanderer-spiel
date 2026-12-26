// Aufträge, Händler, Rückkehr und Ereignisse im Browser (Solo-Runde zu zweit mit Bots): Modelle, Anzeigen, Taste E, Kauf, Karte.
// node build.mjs && node tools/test-geschehen-browser.mjs [Bildordner] [Grafikstufe] [Teil]   (braucht Playwright; Teil = nur diese Abschnitte, z. B. brett,haendler)
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2] === '-' ? '' : process.argv[2], STUFE = process.argv[3] || 'niedrig', TEIL = process.argv[4], fehler = [], t0 = Date.now();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: ORDNER ? { width: 1280, height: 720 } : { width: 640, height: 360 } }); p.setDefaultTimeout(60000);
await p.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); });
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) fehler.push(m.text().slice(0, 900)); }); p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 600)));
const w = (f, a) => p.evaluate(f, a); let offen = 0; const pruef = (ok, was, info = '') => { if (!ok) offen++; console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ok ? 'ok    ' : 'FEHLER', was, info); };
const bis = async (f, was, ms = 20000, a = null) => { try { await p.waitForFunction(f, a, { timeout: ms, polling: 50 }); pruef(true, was); } catch { pruef(false, was); } };
const bild = async (n) => { if (!ORDNER) return; await w(() => new Promise(f => { window.__bild = f; })); await p.screenshot({ path: `${ORDNER}/geschehen-${n}.jpg`, type: 'jpeg', quality: 90, timeout: 60000 }); };
const teil = async (n, f) => { if (!TEIL || TEIL.split(',').includes(n)) await f(); };
/** Vor den Ort o stellen (weg = Abstand, seite = Winkel zur Vorderseite) und ihn ansehen */
const hin = (id, weg = 1.8, hoch = 0, seite = 0) => w(([id, weg, hoch, seite]) => { document.querySelector('#prompt').textContent = ''; const o = __t.G.orte.get(id), m = __ww.me, a = o.y + seite, x = o.p[0] + Math.sin(a) * weg, z = o.p[2] + Math.cos(a) * weg; m.air = null; m.vel.set(0, 0, 0); m.pos.set(x, o.p[1] + 0.1, z); m.yaw = Math.atan2(x - o.p[0], z - o.p[2]); m.pitch = Math.atan2(o.p[1] + hoch - m.pos.y - 1.65, weg); }, [id, weg, hoch, seite]);
const muenzen = () => w(() => __ww.me.muenzen);
try {
  await p.goto(`file://${HTML}?grafik=${STUFE}&test=1&bots=5`);
  await w(() => { const g = __ww.grafik, r = g.render; g.render = (dt, s) => { const f = window.__bild; if (!f) return; window.__bild = null; for (let i = 0; i < 3; i++) r(dt, s); f(); }; });
  await p.fill('#pname', 'Tester'); await p.click('#startbtn'); await bis(() => __ww.me.id && document.querySelector('#intro.connected'), 'beigetreten');
  await w(() => { document.activeElement?.blur(); __ww.net.send({ t: 'settings', teamSize: 2, map: 'insel', spielart: 'royale' }); }); await p.waitForTimeout(400);
  await w(() => __ww.net.send({ t: 'start' })); await bis(() => __ww.game.phase === 'match' && __ww.net.server.geschehen, 'Runde läuft', 60000);
  // Ruhe für die Prüfung: Gas steht, Bots tun nichts, mein Mitspieler steht neben mir
  await w(() => {
    const s = __ww.net.server, G = s.geschehen, ich = s.players.get(__ww.me.id), bots = [...s.players.values()].filter(q => q.bot); window.__t = { s, G, ich, mate: bots.find(q => q.team === ich.team), bots };
    s.zone.waitEnd = Date.now() + 9e8; s.zone.shrinkEnd = Date.now() + 1e9; s.broadcast({ t: 'zone', zone: s.zone }); s.botCount = 0; G.wende1 = 9; const at = G.nach('station')[0].p; for (const q of bots) { q.state = { p: [at[0] + 30, at[1] + 1, at[2] + 30 + bots.indexOf(q) * 2], y: 0, pi: 0, po: 'idle', w: null, inv: [], am: {}, md: {}, gr: [] }; } const t = G.haendlerDa; G.haendlerDa = true; if (!t) G.haendlerSetzen();
    const m = __ww.me; m.air = null; m.pos.set(at[0] + 6, at[1] + 0.1, at[2] + 6);
  });
  await p.waitForTimeout(400); pruef(await w(() => __ww.geschehen.orte.size === __t.G.orte.size && __ww.geschehen.orte.size > 10), 'Orte kommen an', await w(() => __ww.geschehen.orte.size));
  const zahlen = o => w(o => __t.G.zahle(__t.ich, o, 'gefunden'), o), E = async (ms = 0) => { await p.keyboard.down('e'); if (ms) await p.waitForTimeout(ms); };
  const brett = art => w(art => { const { G } = __t, alt = G.nach('brett')[0]; G.entferne(alt); return G.setze('brett', alt.p, { auftrag: art, y: alt.y }).id; }, art);

  await teil('brett', async () => {
    const id = await brett('lieferung'); await hin(id, 1.7, 1.4); await bis(() => /Lieferung/.test(document.querySelector('#prompt').textContent), 'Brett: Hinweis'); await p.waitForTimeout(500); await bild('brett');
    await E(900); await p.keyboard.up('e'); await bis(() => __ww.geschehen.auftrag?.art === 'lieferung' && !document.querySelector('#auftrag').hidden, 'Auftrag angenommen', 5000); await bild('auftrag');
    const [pak, ziel] = await w(() => __ww.geschehen.auftrag.orte); await hin(pak, 1.5, 0.2); await p.waitForTimeout(500); await bild('paket'); await E(1000); await p.keyboard.up('e'); await bis(() => __ww.geschehen.auftrag?.st === 'tragen', 'Paket aufgenommen', 5000);
    await hin(ziel, 6, 1.6); await p.waitForTimeout(500); await bild('ziel'); await hin(ziel, 1.5, 1.4); await p.waitForTimeout(300); const vor = await muenzen(); await E(1500); await p.keyboard.up('e'); await bis(() => !__ww.geschehen.auftrag, 'Paket abgeliefert', 5000); await p.waitForTimeout(300); pruef(await muenzen() === vor + 80, 'Lohn der Lieferung', await muenzen()); await bild('geschafft');
  });
  await teil('kopfgeld', async () => {
    const id = await brett('kopfgeld'); await hin(id, 1.7, 1.4); await p.waitForTimeout(300); await E(900); await p.keyboard.up('e'); await bis(() => __ww.geschehen.auftrag?.art === 'kopfgeld', 'Kopfgeld angenommen', 5000); await p.waitForTimeout(600); await bild('kopfgeld');
    const vor = await muenzen(); await w(() => { const { s, ich } = __t, v = s.players.get(__ww.geschehen.auftrag.ziel); v.alive && s.eliminate(v, ich, 'grenzer'); if (v.alive) { v.down = null; s.eliminate(v, ich, 'grenzer'); } }); await bis(() => !__ww.geschehen.auftrag, 'Kopfgeld geschafft', 5000); await p.waitForTimeout(300); pruef(await muenzen() >= vor + 125, 'Lohn und Münzen für die Eliminierung', await muenzen());
  });
  await teil('tresor', async () => {
    const id = await brett('tresor'); await hin(id, 1.7, 1.4); await p.waitForTimeout(300); await E(900); await p.keyboard.up('e'); await bis(() => __ww.geschehen.auftrag?.art === 'tresor', 'Tresorauftrag angenommen', 5000); const t = await w(() => __ww.geschehen.auftrag.orte[0]);
    await hin(t, 1.9, 0.7); await p.waitForTimeout(500); await E(1500); await bis(() => !document.querySelector('#tatbar').hidden && /Tresor/.test(document.querySelector('#tatbar').textContent), 'Balken beim Bohren', 5000); await bild('tresor'); await w(() => { if (__t.ich.tat) __t.ich.tat.bis = Date.now(); });
    await bis(id => __ww.geschehen.orte.get(id)?.o.offen, 'Tresor offen', 5000, t); await p.keyboard.up('e'); await p.waitForTimeout(1200); await bild('tresor-offen'); pruef(await w(() => [...__ww.items.values()].length >= 3), 'Beute liegt davor');
  });
  await teil('haendler', async () => {
    const id = await w(() => __t.G.nach('haendler')[0].id); await zahlen(500); await hin(id, 5.2, 1.3); await p.waitForTimeout(700); await bild('haendler'); await hin(id, 2.9, 1.2); await bis(() => /Händler/.test(document.querySelector('#prompt').textContent), 'Händler: Hinweis');
    await p.keyboard.press('e'); await bis(() => __ww.geschehen.offen && document.querySelectorAll('#haendler .ware').length === 7, 'Fenster offen'); await p.waitForTimeout(300); await bild('fenster'); const vor = await muenzen();
    await p.click('#haendler [data-id=medkit]'); await bis(() => __ww.me.meds.medkit === 1, 'Medkit gekauft', 5000); pruef(await muenzen() === vor - 40, 'bezahlt', await muenzen());
    const s0 = await w(() => document.querySelector('#haendler [data-id=s0] b').textContent); await p.click('#haendler [data-id=s0]'); await bis(() => document.querySelector('#haendler [data-id=s0]').disabled && /Verkauft/.test(document.querySelector('#haendler [data-id=s0]').textContent), 'Einzelstück verkauft: ' + s0, 5000); pruef(await w(() => __ww.me.inv.some(Boolean)), 'Waffe in der Hand');
    await p.keyboard.press('e'); await bis(() => !__ww.geschehen.offen, 'E schließt das Fenster', 5000);
  });
  await teil('drop', async () => {
    const id = await w(() => { const { G } = __t, m = __ww.me.pos, z = __t.s.zone, alt = [z.ncx, z.ncz, z.nr]; [z.ncx, z.ncz, z.nr] = [m.x, m.z, 40]; const o = G.abwurf(Date.now()); [z.ncx, z.ncz, z.nr] = alt; __t.z = o; return o?.id; }); pruef(id, 'Lieferung angekündigt'); await p.waitForTimeout(300); await bild('drop-ansage');
    const zeit = ab => w(ab => { const o = __t.z; o.ab = Date.now() + ab; o.landet = o.ab + 22000; __t.G.melde(o); }, ab); await hin(id, 30, 60, 1); await zeit(-4000); await p.waitForTimeout(400); await w(() => { __ww.me.pitch = 1.2; }); await bild('drop-portal'); await zeit(-20800); await hin(id, 16, 9, 1); await p.waitForTimeout(300); await bild('drop-luft');
    await zeit(-22100); await hin(id, 2.2, 0.6); await p.waitForTimeout(3500); await hin(id, 6, 1.5, 0.5); await p.waitForTimeout(200); await bild('drop-boden'); await hin(id, 2.1, 0.6); await bis(() => /Kiste vom Himmel/.test(document.querySelector('#prompt').textContent), 'Kiste: Hinweis'); const n = await w(() => __ww.items.size); await E(3200); await bis(id => __ww.geschehen.orte.get(id)?.o.offen, 'Kiste geöffnet', 6000, id); await p.keyboard.up('e'); await p.waitForTimeout(900); pruef(await w(() => __ww.items.size) >= n + 4, 'Beute aus der Kiste'); await hin(id, 4.5, 0.5); await p.waitForTimeout(300); await bild('drop-offen');
  });
  await teil('beuteportal', async () => {
    const id = await w(() => { const { G } = __t, m = __ww.me.pos, q = G.platz(m.x, m.z, 60, 15), ab = Date.now() - 100; const o = G.setze('beuteportal', q, { ab, bis: ab + 35000, intern: { n: 0, naechst: ab } }); G.ansage('beuteportal', { p: q, ab }); return o.id; }); await hin(id, 7, 1.5); await p.waitForTimeout(5000); await bild('beuteportal'); pruef(await w(() => __ww.items.size) >= 2, 'Portal wirft Beute aus');
  });
  await teil('rueckkehr', async () => {
    const id = await w(() => { const o = __t.G.nach('station')[0]; return o.id; }); await hin(id, 5.5, 1.4); await p.waitForTimeout(600); await bild('station');
    await w(() => { const { s, mate, ich } = __t, m = __ww.me.pos; mate.state.p = [m.x + 1.5, m.y, m.z + 1.5]; s.eliminate(mate, null, 'grenzer'); }); await bis(() => [...__ww.items.values()].some(g => g.userData.item.k === 'p') || __ww.geschehen.orte.size && __t.ich.paesse.length, 'Reisepass liegt da'); await p.waitForTimeout(300); await bild('pass');
    await w(() => { const g = [...__ww.items.values()].find(g => g.userData.item.k === 'p'); if (g) __ww.me.pos.set(g.position.x, g.position.y + 0.1, g.position.z); }); await bis(() => __t.ich.paesse.length === 1, 'Reisepass genommen', 6000);
    await hin(id, 2.2, 1.2); await bis(() => /zurückholen/.test(document.querySelector('#prompt').textContent), 'Station: Hinweis'); await w(() => { const { G } = __t, n = G.nachricht; G.nachricht = function (...a) { G.nachricht = n; }; }); await E(1200); // die erste Anfrage lehnt der Server ab, wie bei veralteter Position: E halten reicht trotzdem
    await bild('zurueckholen'); await bis(() => __t.mate.alive && __ww.remotes.get(__t.mate.id).alive, 'Mitspieler ist zurück', 12000); await p.keyboard.up('e'); await p.waitForTimeout(400); await hin(id, 6, 1.2, 0.3); await p.waitForTimeout(300); await bild('zurueck');
    // jetzt ich: ausgeschieden, der Mitspieler holt mich zurück
    await w(() => { const { s, ich } = __t; s.eliminate(ich, null, 'grenzer'); }); await bis(() => !__ww.me.alive && document.querySelector('#death').style.display === 'flex', 'ausgeschieden'); await w(id => { const { G, mate, ich } = __t; G.kehrZurueck(ich, G.orte.get(id), mate); }, id);
    await bis(() => __ww.me.alive && document.querySelector('#death').style.display === 'none' && __ww.me.inv[0]?.w === 'stechling', 'zurück im Spiel mit Pistole', 6000); pruef(await w(() => Object.values(__ww.me.ammo).reduce((a, b) => a + b, 0) < 60), 'wenig Munition', JSON.stringify(await w(() => __ww.me.ammo))); await p.waitForTimeout(400); await bild('ich-zurueck');
  });
  await teil('karte', async () => {
    await w(() => { const { G, s } = __t; s.zone.ncx += 1; G.wende(s.zone); }); await p.waitForTimeout(300); await bild('sturm'); await w(() => __ww.karte()); await p.waitForTimeout(500); await bild('karte'); await p.keyboard.press('Escape');
    await w(() => __t.s.backToLobby()); await bis(() => __ww.game.phase === 'lobby' && __ww.geschehen.orte.size === 0, 'Lobby: alles weggeräumt');
  });
} catch (e) { pruef(false, 'Ablauf', e.stack.slice(0, 500)); }
pruef(!fehler.length, 'keine Fehler in der Konsole', [...new Set(fehler)].join('\n').slice(0, 2500));
await b.close(); console.log(offen ? `${offen} Fehler` : 'alles ok'); process.exit(offen ? 1 : 0);
