// Vom Go-Integrationstest gestartet. Gleiche Spielleitung und Verbindung wie im Browser.
import './probe.mjs';
import {hostConnection} from '../src/net/spielnetz.js';
import {createWsConnection} from '../src/net/gamelogic.js';
import {WebSocket} from 'ws';
import assert from 'node:assert/strict';
globalThis.WebSocket=class extends WebSocket {
  constructor(url){super(url,{origin:url.replace('ws:','http:').split('/play')[0]})}
};
const [h,g]=process.argv.slice(2);
const timeout=setTimeout(()=>{console.error('Zeitüberschreitung');process.exit(1)},15000);
let host,guest;
const messages=[[],[]];
const recv=i=>msg=>messages[i].push(msg);
const wait=async(i,condition)=>{
  while(!messages[i].some(condition))await new Promise(ok=>setTimeout(ok,35));
  return messages[i].find(condition);
};
const failed=()=>process.exit(2);
host=hostConnection(new globalThis.WebSocket(h),recv(0),failed,null);
host.hello('Kai');
const welcome=await wait(0,m=>m.t==='welcome');
assert.equal(welcome.id,welcome.host);
host.send({t:'settings',teamSize:1,botCount:0});
guest=createWsConnection(g,recv(1),failed);
guest.hello('Gast');
const w=await wait(1,m=>m.t==='welcome');
assert.equal(w.host,welcome.id);
assert.notEqual(w.id,w.host);
await wait(0,m=>m.t==='lobby'&&m.players.length===2);
host.send({t:'start'});
for(const i of [0,1])await wait(i,m=>m.t==='phase'&&m.phase==='bus');
guest.send({t:'state',s:{p:[10,240,20],y:0,pi:0,po:'fall',inv:[]}});
await wait(0,m=>m.t==='state'&&m.id===w.id&&m.s.po==='fall');
clearTimeout(timeout);
console.log('Gast und Host in derselben Lobby, Matchstart und Freifall synchronisiert');
process.exit(0);
