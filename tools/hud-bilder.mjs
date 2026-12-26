// Bilder der Rundenanzeige in vielen Lagen, dazu die Prüfung, dass sich keine Anzeigen überlappen und keine aus dem Bild ragt.
// node build.mjs && node tools/hud-bilder.mjs [Ordner|-] [Breite=1600] [Szene,…|alle] [Größe der Anzeigen in %=100] [HTML-Datei]   (braucht Playwright)
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), [ORDNER = '-', B = '1600', WAHL = 'alle', GROESSE = '100', DATEI] = process.argv.slice(2);
const HTML = path.resolve(DATEI || path.join(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html')), W = +B, H = Math.round(W * 9 / 16), fehler = [], t0 = Date.now(); let offen = 0;
/** Szene = [Spielart, Karte, Teamgröße, Vorbereitung im Browser]. s = Server im Browser, m = eigene Figur, g = ein Gegner, f = ein Mitspieler */
const BEUTE = `m.inv = [{ w: 'grenzer', ammo: 24, auf: ['rotpunkt', 'daempfer'] }, { w: 'sternbrecher', ammo: 5 }]; m.ammo = { '556': 96, '762': 40, cell: 25, '9mm': 30 }; m.meds = { bandage: 3, tourniquet: 1, medkit: 1, supply: 2 }; m.ruest = { weste: { r: 'weste2', h: 56 }, helm: { r: 'helm1', h: 9 } }; m.slot = 0; ausr(['windsohlen', 'rare', 1], ['pulsorter', 'epic', 80]);`;
export const SZENEN = {
  royale: ['royale', 'insel', 3, BEUTE + `leben(78, 60); zeilen(5);`],
  auftrag: ['royale', 'insel', 3, BEUTE + `leben(78, 60); zeilen(3); net({ t: 'auftrag', a: { art: 'tresor', bis: jetzt() + 150000, orte: [] } }); net({ t: 'muenzen', n: 45, plus: 0 });`],
  treffer: ['royale', 'insel', 3, BEUTE + `leben(100, 100); vor(9); ziel.hp = 100; ziel.shield = 40; schuss();`],
  ruestung: ['royale', 'insel', 3, BEUTE + `leben(100, 100); vor(9); ziel.hp = 100; ziel.shield = 0; ziel.ruest = { weste: { r: 'weste2', h: 60 } }; schuss();`],
  kopf: ['royale', 'insel', 3, BEUTE + `leben(100, 100); vor(9); ziel.hp = 100; ziel.shield = 0; schuss(1);`],
  kill: ['royale', 'insel', 3, BEUTE + `leben(64, 0); vor(9); ziel.hp = 5; ziel.shield = 0; schuss(1, 1);`],
  not: ['royale', 'insel', 3, BEUTE + `leben(19, 0); m.inv[0].ammo = 3; net({ t: 'bleed', id: m.id, light: 1, heavy: 1 }); zeilen(3); kumpel.down = boden(21);`],
  nieder: ['royale', 'insel', 3, `leben(0, 0); m.down = boden(24);`],
  tdm: ['tdm', 'viertel', 1, `leben(56, 0); zeilen(3);`], herrschaft: ['herrschaft', 'viertel', 1, `leben(100, 0);`], gungame: ['gungame', 'viertel', 1, `leben(100, 0); zeilen(2);`],
  bombe: ['bombe', 'viertel', 1, `leben(82, 50);`], zombies: ['zombies', 'viertel', 1, `leben(70, 25);`], surf: ['surf', 'insel', 1, ``],
  auto: ['royale', 'insel', 3, BEUTE + `leben(90, 40); einsteigen();`], platz: ['lobby', 'insel', 1, ``],
};
// Was im HUD steht, darf sich nicht überdecken: Behälter mit Inhalt, ohne Bild- und Randeffekte
const TEILE = '#compass,#topbar,#modus,#surf .oben,#ansage,#minimap,#zoneinfo,#poiName,#killfeed,#teampanel,#auftrag,#zustand,#medlist,#sold,#gearlist,#synlist,#muenzen,#ammolist,#slots,#status,#lobbyHint,#fahrt,#bleedind,#untertitel,#lobbypanel,#prompt,#reload,#magazin,#medbar,#tatbar,#hinweis,#downbanner,#schiess'.split(',');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const namen = WAHL === 'alle' ? Object.keys(SZENEN) : WAHL.split(','), gruppen = Object.values(Object.groupBy(namen, n => SZENEN[n].slice(0, 3).join()));
async function gruppe(liste) {
  const [art, karte, team] = SZENEN[liste[0]], p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); p.setDefaultTimeout(90000); const w = (f, a) => p.evaluate(f, a);
  p.on('pageerror', e => fehler.push(e.stack.slice(0, 500)));
  await p.addInitScript(([art, karte, gr]) => {
    // ohne Grafikkarte: nur für Aufnahmen zeichnen
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__bild) return o.apply(this, a); }; }
    const warte = window.setTimeout.bind(window); window.setTimeout = (f, ms, ...a) => warte(f, ms >= 2000 && ms <= 8000 ? ms * 30 : ms, ...a); // Meldungen bleiben für die Aufnahme stehen
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__bild ? raf(f) : warte(() => raf(f), 50);
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); Math.random = (z => () => (z = z * 16807 % 2147483647) / 2147483647)(4711);
    localStorage.setItem('ww-map', karte); localStorage.setItem('ww-fps', '0'); localStorage.setItem('ww-tipps', JSON.stringify(Object.fromEntries('heilen,sprint,wechsel,liste,karte,ping,ducken,ansehen,abspringen'.split(',').map(k => [k, 9])))); if (gr !== 100) localStorage.setItem('ww-anzeige', JSON.stringify({ groesse: gr }));
  }, [art, karte, +GROESSE]);
  await p.goto(`file://${HTML}?grafik=${ORDNER === '-' ? 'niedrig' : 'mittel'}&test=1`);
  await w(() => { const g = __ww.grafik, r = g.render; g.render = (dt, s) => { const f = window.__bild; if (!f) return; r(dt, s); if (!--window.__n) { window.__bild = null; f(); } }; });
  await p.fill('#pname', 'Torben'); await w(() => { const b = document.getElementById('bots'); b.value = 11; b.dispatchEvent(new Event('input')); }); await w(t => { const m = document.getElementById('mode'); m.value = String(t); m.dispatchEvent(new Event('change')); }, team);
  await w(() => document.getElementById('join').requestSubmit()); await p.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected'), null, { polling: 100 });
  if (art !== 'lobby') {
    await w(a => { __ww.net.send({ t: 'settings', art: a, modus: a, spielart: a }); }, art); await p.waitForTimeout(300);
    if (await w(a => (__ww.game.spielart || 'royale') !== a, art)) { await w(a => document.querySelector(`#lbParty [data-art=${a}]`)?.click(), art); await p.waitForFunction(a => __ww.game.spielart === a, art, { polling: 100 }); }
    await w(() => __ww.net.send({ t: 'start' })); await p.waitForFunction(() => __ww.game.phase === 'match' && [...__ww.remotes.values()].some(r => r.inMatch && !r.dummy) || __ww.modus?.surf, null, { polling: 100 });
  } else await w(() => __ww.lobby.hide());
  await w(() => { const s = __ww.net.server; s.botCount = 0; const u = s.tick; window.__s = s; if (__ww.lobby.visible) __ww.lobby.hide(); document.activeElement?.blur(); });
  await p.waitForTimeout(1200);
  for (const n of liste) {
    const [, , , bau] = SZENEN[n];
    await w(([bau, art]) => {
      const { me: m, game, remotes, heightAt, onNet: net, fahrzeuge } = __ww, s = __s, jetzt = () => s.now(), alle = [...remotes.values()].filter(r => r.inMatch && !r.dummy && !r.zombie), kumpel = alle.find(r => r.team && r.team === m.team), ziel = alle.find(r => r !== kumpel && !(r.team && r.team === m.team)) || alle[0], ich = s.players.get(m.id);
      s.damage = () => {}; m.down = null; m.air = null; m.sitz = null; m.bleed = {}; net({ t: 'bleed', id: m.id }); net({ t: 'auftrag' }); if (kumpel) kumpel.down = null; for (const k of document.querySelectorAll('#killfeed>*,#toast>*')) k.remove();
      if (art === 'royale') { // flache Wiese mit freiem Blick: kleinster Höhenunterschied auf den ersten 24 m vor der Figur
        const [x, z] = window.__platz ||= (() => { let best = [6, 40], w = 9; for (let x = -180; x <= 180; x += 12) for (let z = -180; z <= 180; z += 12) { const h = heightAt(x, z); if (h < 3) continue; let u = 0; for (let d = -4; d <= 24; d += 4) for (const q of [-5, 0, 5]) u = Math.max(u, Math.abs(heightAt(x - Math.sin(0.35) * d + q, z - Math.cos(0.35) * d) - h)); if (u < w) { w = u; best = [x, z]; } } return best; })();
        m.pos.set(x, heightAt(x, z) + 0.05, z); m.vel.set(0, 0, 0); m.yaw = 0.35; m.pitch = -0.03; }
      const leben = (hp, sh) => { m.hp = ich.hp = hp; m.shield = ich.shield = sh; net({ t: 'hp', id: m.id, hp, sh, heal: 1, dmg: 0 }); };
      const zeilen = (n) => { __ww.hudInventory?.(); const w = ['grenzer', 'sternbrecher', 'sternbrecher', 'grenzer', 'messer', 'grenzer'].slice(0, n); w.forEach((x, i) => net({ t: 'kill', killer: i === n - 1 ? m.id : alle[i * 2 % alle.length].id, victim: alle[(i * 2 + 1) % alle.length].id, w: x, kills: i === n - 1 ? 3 : 1, wieder: 0, ...(i === 1 && { zone: true, killer: 0, w: null }) })); for (const r of alle) r.alive = true; };
      const vor = (d) => { const x = m.pos.x - Math.sin(m.yaw) * d, z = m.pos.z - Math.cos(m.yaw) * d; ziel.cur.set(x, heightAt(x, z), z); ziel.tgt.copy(ziel.cur); const q = s.players.get(ziel.id); q.state = { ...(q.state || {}), p: ziel.cur.toArray(), y: m.yaw + Math.PI, pi: 0, po: 'idle', w: 'grenzer' }; ziel.yaw = m.yaw + Math.PI; ziel.pose = 'idle'; ziel.hasPos = true; };
      const boden = (sek) => ({ get until() { return jetzt() + sek * 1000; }, total: 30000 }); // die Zeit steht, Aufnahmen dauern hier lange
      const schuss = (kopf, tot) => { window.__nach = () => { zeige(); if (tot) { document.querySelectorAll('#killfeed>*').forEach(e => e.remove()); ziel.alive = true; net({ t: 'kill', killer: m.id, victim: ziel.id, w: 'grenzer', kills: 4 }); } }; const zeige = () => __ww.triff?.(ziel, kopf ? 58 : 29, !!kopf) ?? (() => { const h = document.getElementById('hitmarker'); h.classList.remove('show'); void h.offsetWidth; h.classList.add('show'); })(); };
      const ausr = (...l) => { for (const [g, r, n] of l) try { net({ t: 'got', item: { k: 'g', g, r, n } }); } catch (e) {} document.querySelectorAll('#toast>*').forEach(e => e.remove()); };
      const einsteigen = () => { const f = [...fahrzeuge.liste?.values?.() || []][0] || [...s.fz.values()][0]; if (f) { m.pos.set(f.z.x + 1.5, f.z.y + 0.3, f.z.z); window.__nach = () => fahrzeuge.einsteigen(); } };
      dispatchEvent(new CustomEvent('ww-stimme', { detail: { text: bau.includes('zeilen(3)') ? 'Noch drei Gegner. Das Gas kommt näher.' : '', dauer: 6 } })); window.__nach = null; new Function('m,s,jetzt,alle,kumpel,ziel,leben,zeilen,vor,schuss,boden,ausr,einsteigen,net,game', bau)(m, s, jetzt, alle, kumpel, ziel, leben, zeilen, vor, schuss, boden, ausr, einsteigen, net, game);
      __ww.switchSlot?.(m.slot); (__ww.hudInventory || (() => net({ t: "got", item: { k: "m", m: "bandage", n: 1 } })))();
    }, [bau, art]);
    await p.waitForTimeout(700); await w(() => { __nach?.(); }); await p.waitForTimeout(60);
    if (ORDNER !== '-') { await w(() => new Promise(f => { window.__n = 3; window.__bild = f; })); await w(() => { __nach?.(); }); await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 90 }); }
    const k = await w(teile => { const l = []; for (const q of teile) { const e = document.querySelector(q); if (!e) continue; const st = getComputedStyle(e); let r = e.getBoundingClientRect(); if (st.display === 'none' || st.visibility === 'hidden' || +st.opacity < 0.05 || r.width < 1 || r.height < 1) continue; if (!['CANVAS'].includes(e.tagName) && !e.textContent.trim() && !e.querySelector('canvas,svg')) continue; l.push([q, r.left, r.top, r.right, r.bottom]); } return l; }, TEILE), T = 1.5, schlecht = [];
    for (let i = 0; i < k.length; i++) { const x = k[i]; if (x[1] < -T || x[2] < -T || x[3] > W + T || x[4] > H + T) schlecht.push(`${x[0]} ragt aus dem Bild`); for (let j = 0; j < i; j++) { const y = k[j]; if (x[1] < y[3] - T && y[1] < x[3] - T && x[2] < y[4] - T && y[2] < x[4] - T) schlecht.push(`${y[0]} und ${x[0]}`); } }
    if (schlecht.length) offen++; console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', schlecht.length ? 'FEHLER' : 'ok    ', n, schlecht.join(' · '));
  }
  await p.context().close();
}
const warte = [...gruppen]; await Promise.all([0, 1].map(async () => { while (warte.length) { const g = warte.shift(); try { await gruppe(g); } catch (e) { offen++; console.log('ABBRUCH', g.join(), String(e).slice(0, 500)); } } }));
await b.close(); if (fehler.length) console.log([...new Set(fehler)].join('\n')); console.log(offen || fehler.length ? 'NICHT BESTANDEN' : 'BESTANDEN'); process.exit(offen || fehler.length ? 1 : 0);
