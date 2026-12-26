// LAN-Partie mit zwei Spielern über den echten WebSocket-Server, vom Beitritt bis zum Sieg.
// Ersatz für den Test mit zwei Geräten: zwei Node-Clients sprechen das gleiche Protokoll wie main.js.
//   node build.mjs && node tools/test-lan-zwei.mjs [port]      (startet und beendet den Server selbst)
//   node tools/test-lan-zwei.mjs ws://192.168.1.23:8080/ws     (laufender Server, z. B. auf dem Host im LAN)
// Mit KURZ=1 entfällt das Warten auf die erste Zonenverkleinerung (~2 Minuten).
import './probe.mjs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const WebSocket = require('ws');

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || '8192';
let server = null, url = arg;
if (!arg.startsWith('ws')) {
  url = `ws://127.0.0.1:${arg}/ws`;
  server = spawn(process.execPath, [path.join(root, 'dist/weltenwanderer-server.cjs'), arg], { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, fail) => {
    server.stdout.on('data', d => { if (String(d).includes('läuft')) ok(); });
    server.on('exit', c => fail(new Error('Server beendet: ' + c)));
  });
}

const rows = [];
let failed = 0;
function check(step, soll, ist, ok) {
  rows.push({ step, soll, ist, ok: !!ok }); if (!ok) failed++;
  console.log(`${ok ? 'OK  ' : 'FEHL'} ${step} · Soll: ${soll} · Ist: ${ist}`);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const strip = m => { const { now, ...rest } = m; return JSON.stringify(rest); };

class Client {
  constructor(name) {
    this.name = name; this.log = [];
    this.ws = new WebSocket(url);
    this.ws.on('message', d => { const m = JSON.parse(d); this.log.push(m); this.waiters = this.waiters.filter(w => !w(m)); });
    this.waiters = [];
    this.open = new Promise(r => this.ws.on('open', r));
  }
  send(m) { this.ws.send(JSON.stringify(m)); }
  /** Wartet auf eine Nachricht, die pred erfüllt (auch bereits empfangene ab Index from). */
  wait(pred, ms = 5000, from = 0) {
    const old = this.log.slice(from).find(pred); if (old) return Promise.resolve(old);
    return new Promise(res => {
      const t = setTimeout(() => res(null), ms);
      this.waiters.push(m => { if (!pred(m)) return false; clearTimeout(t); res(m); return true; });
    });
  }
  mark() { return this.log.length; }
  since(i, t) { return this.log.slice(i).filter(m => !t || m.t === t); }
}

// Beitritt
const A = new Client('Anna'), B = new Client('Ben');
await Promise.all([A.open, B.open]);
A.send({ t: 'hello', name: 'Anna' });
const wa = await A.wait(m => m.t === 'welcome');
const code = (await A.wait(m => m.t === 'haus'))?.lobby.code; // Ben kommt mit dem Lobbycode, sonst bekäme er eine eigene Lobby
B.send({ t: 'hello', name: 'Ben', lobby: code });
const wb = await B.wait(m => m.t === 'welcome');
check('1 Beitritt', 'beide erhalten welcome, A ist Host', `A=${wa?.id} B=${wb?.id} Host=${wb?.host}`, wa && wb && wb.host === wa.id && wa.id !== wb.id);
const joinSeen = await A.wait(m => m.t === 'join' && m.id === wb.id);
const lobA = await A.wait(m => m.t === 'lobby' && m.players.length === 2), lobB = await B.wait(m => m.t === 'lobby' && m.players.length === 2);
check('2 Gleiche Lobby', 'A sieht join von B, beide Lobbys mit 2 Spielern', `join=${!!joinSeen} A:${lobA?.players.length} B:${lobB?.players.length}`, joinSeen && lobA && lobB);

// Einstellungen und Teams
let i0 = B.mark();
B.send({ t: 'settings', botCount: 16 }); // Gast darf nichts ändern
A.send({ t: 'settings', teamSize: 2, botCount: 0 });
A.send({ t: 'team', team: 1 }); B.send({ t: 'team', team: 2 });
const teamsOk = m => m.t === 'lobby' && m.botCount === 0 && m.teamSize === 2 && m.players.find(p => p.id === wa.id)?.team === 1 && m.players.find(p => p.id === wb.id)?.team === 2;
const tA = await A.wait(teamsOk), tB = await B.wait(teamsOk, 5000, i0);
check('3 Getrennte Teams', 'Duo, 0 Bots, A Team 1, B Team 2 auf beiden', tA && tB ? `botCount=${tB.botCount} Teams ${tB.players.map(p => p.name + ':' + p.team).join(', ')}` : 'keine passende Lobby', tA && tB && !B.since(i0, 'lobby').some(m => m.botCount === 16));

// Start
i0 = A.mark(); let j0 = B.mark();
B.send({ t: 'start' }); // nur der Host darf starten
await sleep(300);
const early = B.since(j0, 'phase').length;
A.send({ t: 'start' });
const pa = await A.wait(m => m.t === 'phase' && m.phase === 'bus', 5000, i0), pb = await B.wait(m => m.t === 'phase' && m.phase === 'bus', 5000, j0);
const lobMatch = await B.wait(m => m.t === 'lobby' && m.phase === 'match', 5000, j0);
check('4 Start durch Host', 'Gast-Start ignoriert; beide erhalten phase=bus mit gleicher Route und Zone; 2 Teams', `Gaststart=${early ? 'angenommen' : 'ignoriert'}, Route gleich=${pa && pb && strip(pa) === strip(pb)}, Teams=${lobMatch && new Set(lobMatch.players.map(p => p.team)).size}`, !early && pa && pb && strip(pa) === strip(pb) && lobMatch && lobMatch.players.length === 2);

// Positionsupdates
const LX = 150, LZ = 112;
const stateA = { p: [LX, 30, LZ], y: 0, pi: 0, po: 'idle', w: null, inv: [], am: {}, md: {} };
const stateB = { p: [LX + 4, 30, LZ], y: 1, pi: 0, po: 'run', w: null, inv: [], am: {}, md: {} };
i0 = A.mark(); j0 = B.mark();
A.send({ t: 'state', s: stateA }); B.send({ t: 'state', s: stateB });
const sAB = await B.wait(m => m.t === 'state' && m.id === wa.id, 3000, j0), sBA = await A.wait(m => m.t === 'state' && m.id === wb.id, 3000, i0);
const echo = A.since(i0, 'state').some(m => m.id === wa.id);
check('5 Positionsupdates', 'jeder sieht die Position des anderen, keine Eigenspiegelung', `B sieht A bei ${sAB?.s.p}, A sieht B bei ${sBA?.s.p}, Echo=${echo}`, sAB && sBA && JSON.stringify(sAB.s.p) === JSON.stringify(stateA.p) && JSON.stringify(sBA.s.p) === JSON.stringify(stateB.p) && !echo);

// Truhe öffnen und Beute
// In 40 % der Truhen liegt ein Gadget statt einer Waffe: so lange weitere Truhen öffnen, bis eine Waffe dabei ist
let truhe, oA, oB, lA, lB, weapon;
for (let n = 1; n <= 12 && !weapon; n++) {
  truhe = 'test-truhe-' + n; i0 = A.mark(); j0 = B.mark();
  A.send({ t: 'open', cid: truhe, kind: 'chest', x: LX, z: LZ - 2, y: 30 });
  oA = await A.wait(m => m.t === 'opened', 3000, i0); oB = await B.wait(m => m.t === 'opened', 3000, j0);
  lA = await A.wait(m => m.t === 'items', 3000, i0); lB = await B.wait(m => m.t === 'items', 3000, j0);
  weapon = lA?.items.find(it => it.k === 'w');
}
check('6 Truhe öffnen', 'beide erhalten opened und dieselbe Beute (Waffe + Munition)', `opened A/B=${!!oA}/${!!oB}, Beute ${lA?.items.map(it => it.w || it.a || it.m || it.g).join(', ')}, gleich=${lA && lB && strip(lA) === strip(lB)}`, oA && oB && weapon && strip(lA) === strip(lB));
await sleep(200); const k0 = B.mark(); const k1 = A.mark();
B.send({ t: 'open', cid: truhe, kind: 'chest', x: LX, z: LZ - 2, y: 30 });
await sleep(400);
check('7 Truhe doppelt öffnen', 'zweites Öffnen erzeugt keine neue Beute', `neue items A/B=${A.since(k1, 'items').length}/${B.since(k0, 'items').length}`, !A.since(k1, 'items').length && !B.since(k0, 'items').length);
i0 = A.mark(); j0 = B.mark();
A.send({ t: 'pickup', id: weapon.id });
const got = await A.wait(m => m.t === 'got', 3000, i0), delB = await B.wait(m => m.t === 'itemDel' && m.id === weapon.id, 3000, j0);
B.send({ t: 'pickup', id: weapon.id });
const fail = await B.wait(m => m.t === 'pickfail' && m.id === weapon.id, 3000, j0);
check('8 Beute aufnehmen', 'A erhält got, B sieht itemDel; B kann dieselbe Waffe nicht aufnehmen (pickfail, kein got)', `got=${got?.item.w} itemDel=${!!delB} B pickfail=${!!fail} B got=${B.since(j0, 'got').length}`, got && got.item.id === weapon.id && delB && fail && !B.since(j0, 'got').length);
stateA.w = weapon.w; stateA.inv = [{ w: weapon.w, m: weapon.mag }]; A.send({ t: 'state', s: stateA });
stateB.inv = [{ w: 'stechling', m: 12 }]; stateB.am = { '9mm': 30 }; B.send({ t: 'state', s: stateB });

// Schuss und Treffer
i0 = A.mark(); j0 = B.mark();
A.send({ t: 'shot', a: [LX, 31.5, LZ], b: [LX + 4, 31.4, LZ], w: weapon.w });
A.send({ t: 'hit', target: wb.id, dmg: 30, head: false, w: weapon.w });
const shotB = await B.wait(m => m.t === 'shot' && m.id === wa.id, 3000, j0);
const hA = await A.wait(m => m.t === 'hp' && m.id === wb.id, 3000, i0), hB = await B.wait(m => m.t === 'hp' && m.id === wb.id, 3000, j0);
check('9 Treffer', 'B sieht den Schuss; beide erhalten hp B=70 von A', `shot=${!!shotB} hp A/B=${hA?.hp}/${hB?.hp} by=${hB?.by}`, shotB && hA && hB && hA.hp === 70 && hB.hp === 70 && hB.by === wa.id);

// Mögliche Blutung aus dem Treffer stillen, damit B bis zum Ende lebt.
B.send({ t: 'heal', kind: 'tourniquet' }); B.send({ t: 'heal', kind: 'bandage' });

// Zone: B steht außerhalb der Zone (Radius 900) und verliert Leben. Die Zonenwerte sind auf beiden Clients gleich.
stateB.p = [1200, 0, 1200]; B.send({ t: 'state', s: stateB });
i0 = A.mark(); j0 = B.mark();
const zA = await A.wait(m => m.t === 'hp' && m.id === wb.id && m.by === 0 && !m.heal && !m.bl, 40000, i0);
const zB = await B.wait(m => m.t === 'hp' && m.id === wb.id && m.by === 0 && !m.heal && !m.bl, 1000, j0);
check('10 Zonenschaden', 'B außerhalb verliert Leben, beide sehen denselben Wert', `A: hp ${zA?.hp} dmg ${zA?.dmg} · B: hp ${zB?.hp} dmg ${zB?.dmg}`, zA && zB && strip(zA) === strip(zB) && zA.dmg === pa.zone.dmg);
stateB.p = [LX + 4, 30, LZ]; B.send({ t: 'state', s: stateB });
if (!process.env.KURZ) {
  const ms = pa.zone.shrinkEnd - Date.now() + 3000;
  console.log(`… warte ${Math.round(ms / 1000)} s auf die erste Zonenverkleinerung`);
  // B blutet evtl. aus dem Treffer: währenddessen heilen, damit B bis zum Ende lebt
  const heal = setInterval(() => { B.send({ t: 'heal', kind: 'medkit' }); B.send({ t: 'heal', kind: 'tourniquet' }); }, 4000);
  const zoA = await A.wait(m => m.t === 'zone', ms, i0), zoB = await B.wait(m => m.t === 'zone', 2000, j0);
  clearInterval(heal);
  check('11 Zonen-Nachricht', 'beide erhalten identische zone-Nachricht (Phase 2)', `idx A/B=${zoA?.zone.idx}/${zoB?.zone.idx} r=${zoA?.zone.r}→${zoA?.zone.nr} gleich=${zoA && zoB && strip(zoA) === strip(zoB)}`, zoA && zoB && strip(zoA) === strip(zoB) && zoA.zone.idx === 1);
}

// Ausscheiden und Sieg
i0 = A.mark(); j0 = B.mark();
A.send({ t: 'hit', target: wb.id, dmg: 400, head: true, w: weapon.w });
const kA = await A.wait(m => m.t === 'kill' && m.victim === wb.id, 3000, i0), kB = await B.wait(m => m.t === 'kill' && m.victim === wb.id, 3000, j0);
check('12 Ausscheiden', 'beide erhalten kill (Opfer B, Schütze A, Platz 2), Ausrüstung von B fällt', `kill A/B gleich=${kA && kB && strip(kA) === strip(kB)} killer=${kB?.killer} place=${kB?.place} Drop=${B.since(j0, 'items').map(m => m.items.map(it => it.w || it.a).join('+')).join()}`, kA && kB && strip(kA) === strip(kB) && kB.killer === wa.id && kB.place === 2 && B.since(j0, 'items').length);
const eA = await A.wait(m => m.t === 'end', 3000, i0), eB = await B.wait(m => m.t === 'end', 3000, j0);
check('13 Sieger', 'beide erhalten end mit Team 1 und Sieger Anna', `A: Team ${eA?.team} ${eA?.winners} · B: Team ${eB?.team} ${eB?.winners}`, eA && eB && strip(eA) === strip(eB) && eA.team === 1 && eA.winners.join() === 'Anna');
B.send({ t: 'hit', target: wa.id, dmg: 50, w: 'stechling' });
await sleep(300);
check('14 Kein Treffer nach dem Tod', 'ausgeschiedener B kann A nicht mehr treffen', `hp-Nachrichten für A=${A.since(i0, 'hp').filter(m => m.id === wa.id).length}`, !A.since(i0, 'hp').some(m => m.id === wa.id));
const back = await Promise.all([A.wait(m => m.t === 'phase' && m.phase === 'lobby', 25000, i0), B.wait(m => m.t === 'phase' && m.phase === 'lobby', 25000, j0)]);
check('15 Zurück in die Lobby', 'nach Siegerehrung und Tabelle (21 s) phase=lobby auf beiden', `A=${!!back[0]} B=${!!back[1]}`, back[0] && back[1]);

A.ws.close(); B.ws.close();
if (server) server.kill();
console.log('\n| Schritt | Soll | Ist | Ergebnis |\n|---|---|---|---|');
for (const r of rows) console.log(`| ${r.step} | ${r.soll} | ${r.ist} | ${r.ok ? '✅' : '❌'} |`);
console.log(failed ? `\n${failed} Schritt(e) fehlgeschlagen` : '\nOK · LAN-Partie mit zwei Clients vom Beitritt bis zum Sieg');
process.exit(failed ? 1 : 0);
