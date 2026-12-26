import { kistenBei } from '../world/kistenRaster.js';
import { BOT_SKIN_IDS, GLIDER_IDS, SIEGPOSE_IDS, botAusweis } from './skinIds.js';
// Gegner werden genau einmal auf dem Server simuliert, auch im lokalen Spiel. Hier stehen Absprung, Landung und der Takt;
// Entscheidungen: botHirn.js, Persönlichkeiten: botTypen.js, Wege: botWege.js + wegsuche.js, Beute: botBeute.js, Gefecht: botKampf.js, Team: botTeam.js.
import { Vector3 } from 'three';
import { heightAt, insSpielfeld, LOBBY, WORLD_SIZE } from '../world/terrain.js';
import { fahrtBot } from './botfahrt.js';
import { neuerTyp } from './botTypen.js';
import { botName } from './botNamen.js';
import { leereTaschen, gadgetsWirken, ladenFertig } from './botBeute.js';
import { steht } from './botKampf.js';
import { trupp, sag, markiere } from './botTeam.js';
import { wegsuche } from './wegsuche.js';
import { denken } from './botHirn.js';
const BOT_POSEN = SIEGPOSE_IDS.filter(p => p !== 'eingespielt'); // die gehört zu Figur und Waffen-Skins, beides zusammen haben Bots nie

const airborne = new Set(['bus','fall','glide']);
const at = (bus,k) => [bus.from[0]+(bus.to[0]-bus.from[0])*k, bus.from[1]+(bus.to[1]-bus.from[1])*k];

// Neue Landepunkte liegen im Inneren der Insel und außerhalb von Wänden.
export function landing(x,z,col) {
  [x,z]=insSpielfeld(x,z,12);
  const N=col.navi; if (N) { const dach=Math.random()<.65?N.dach(x,z,80):-1; return N.punkt(dach>=0?dach:N.zufall(x,z,70,'frei')); } // Stadt: auf Dächern, Straßen und Höfen
  for (let i=0; i<72; i++) {
    const a=i*2.4, r=3+i*1.6;
    const [px,pz]=insSpielfeld(x+r*Math.cos(a),z+r*Math.sin(a),3), h=heightAt(px,pz);
    if (h<2 || h>165 || Math.abs(heightAt(px+1,pz)-h)>.65) continue;
    if (col.floorBelow(px,h+24,pz,24)!=null) continue;
    const res=col.capsule(new Vector3(px,h,pz),1.8,.4);
    if (Math.hypot(res.dx,res.dy,res.dz)<.01) return [px,h,pz];
  }
  return [LOBBY.x,heightAt(LOBBY.x,LOBBY.z),LOBBY.z];
}

function wagenBei(game,x,z,belegt) {
  const l=game.fz?[...game.fz.values()].filter(f=>!belegt.has(f.id) && Math.hypot(f.z.x-x,f.z.z-z)<260):[];
  if (!l.length) return null;
  const f=l[Math.floor(Math.random()*l.length)]; belegt.add(f.id); return f.z;
}

/**
 * Landeplatz bei einer Truhe: Mutige springen dorthin, wo schon andere landen, Vorsichtige und Sammler an ruhige Ecken. Jeder
 * bekommt seine eigene Truhe (vergeben), solange es im Umkreis oder etwas weiter noch freie gibt.
 */
function truhenplatz(game,x,z,weit,typ,ziele,vergeben) {
  [x,z]=insSpielfeld(x,z,30); let l=[]; for (const w of [weit,weit*1.6,weit*2.6]) { l=kistenBei(game.collision.kisten,x,z,w).filter(k=>k.kind==='chest' && !vergeben.has(k) && Math.hypot(k.x-x,k.z-z)<w); if (l.length) break; }
  if (!l.length) return landing(x,z,game.collision);
  let best=null, bw=-1e9;
  for (let i=0;i<8;i++) { const k=l[Math.floor(Math.random()*l.length)]; let n=0, voll=0; for (const p of ziele) { const L=Math.hypot(p[0]-k.x,p[2]-k.z); if (L<45) n++; if (L<12) voll++; } const w=(typ.mut+typ.neugier>1.4?1:-1.5)*Math.min(n,3)+Math.random()-voll*4;
    if (w>bw) { bw=w; best=k; } }
  vergeben.add(best); return landing(best.x,best.z,game.collision);
}
/** Bots füllen freie Plätze im Team eines Menschen auf. false = Bots bilden nur eigene Teams. */
const MITSPIELER=true;
export function spawnBots(game,colors) {
  const anzahl=game.botCount, menschen=game.menschen(), maxTeam=Math.max(...menschen.map(p=>p.team));
  // Die Teams der Menschen zuerst auffüllen (die letzten Bots der Liste), der Rest bildet eigene Teams
  const plaetze=[]; if (MITSPIELER && game.teamSize>1) for (const t of new Set(menschen.map(p=>p.team))) for (let n=menschen.filter(p=>p.team===t).length;n<game.teamSize;n++) plaetze.push(t);
  const eigene=anzahl-Math.min(plaetze.length,anzahl), ziele=[];
  let treff=null; const belegt=new Set(), vergeben=new Set();
  // Je mehr Bots, desto weiter landen sie gestreut, sonst stehen alle in einem Streifen unter der Flugroute und sind nach einer Minute aufgerieben
  const weite=Math.max(1,Math.min(WORLD_SIZE/420,Math.sqrt(anzahl/30)*1.4-.4));
  for (let i=0;i<anzahl;i++) {
    const id=game.nextId++, typ=neuerTyp(), skin=BOT_SKIN_IDS[(id*7+i)%BOT_SKIN_IDS.length];
    const gruppe=Math.floor(i/game.teamSize), erster=gruppe*game.teamSize, mitMensch=i>=eigene;
    const k=.23+.54*((erster+.5)/anzahl)+(i-erster)*.004, [x,z]=at(game.bus,k);
    const a=i*2.4, radius=65+Math.random()*115*weite;
    // Ein Teil der Teams landet bei einem freien Fahrzeug, damit gefahren und geflogen wird (nicht in der Stadt: dort gehen Bots zu Fuß).
    if (i===erster) { treff=null; if (gruppe%5<1 && !game.collision.navi) treff=wagenBei(game,x,z,belegt); }
    // Der Erste sucht den Ort aus, die anderen im Team landen an Truhen in seiner Nähe
    const da=i>erster && !mitMensch && ziele[ziele.length-1];
    const dest=treff?landing(treff.x,treff.z,game.collision):da?truhenplatz(game,da[0],da[2],45,typ,ziele,vergeben):truhenplatz(game,x+radius*Math.cos(a),z+radius*Math.sin(a),70*weite,typ,ziele,vergeben);
    ziele.push(dest);
    const state={p:[x,game.bus.y,z],po:'bus',w:null,y:0,pi:0,...leereTaschen()};
    const conn={send(){}};
    const bot={id,bot:true,name:botName(game,skin),color:colors[i%colors.length],skin,glider:GLIDER_IDS[(id*3+i)%GLIDER_IDS.length],siegpose:BOT_POSEN[(id*7+i)%BOT_POSEN.length],ausweis:botAusweis(id*3+i,skin),
      team:mitMensch?plaetze[i-eigene]:maxTeam+1+gruppe,hp:100,shield:0,alive:true,inMatch:true,kills:0,
      bleed:{},state,conn,ai:{dest,k,typ,mitMensch,w:null,slot:0,nextShot:0,turn:i%2?1:-1}};
    conn.player=bot; gadgetsWirken(bot); // Bots schicken dieselben Nachrichten wie Menschen: game.handle(bot.conn, …)
    game.players.set(id,bot);
    game.broadcast({t:'join',id,name:bot.name,bot:true,color:bot.color,skin:bot.skin,glider:bot.glider,siegpose:bot.siegpose,ausweis:bot.ausweis,team:bot.team,alive:true,state:{p:state.p,po:'bus',w:null,y:0,pi:0}});
  }
}

export function clearBots(game) {
  for (const p of game.players.values()) if (p.bot) {
    game.players.delete(p.id);
    game.broadcast({t:'leave',id:p.id,name:p.name,bot:true});
  }
}

function descend(game,bot,now,dt) {
  const {ai,state:s}=bot;
  if (ai.mitMensch) mitspringen(game,bot,now);
  if (s.po==='bus') {
    if (now<game.bus.t0+game.bus.dur*ai.k) { const k=Math.max(0,Math.min(1,(now-game.bus.t0)/game.bus.dur)), [bx,bz]=at(game.bus,k); s.p=[bx,game.bus.y,bz]; return; }
    s.po='fall';
  }
  const [tx,ty,tz]=ai.dest;
  const [x,y,z]=s.p;
  s.y=Math.atan2(x-tx,z-tz);
  const height=Math.max(ty,heightAt(x,z));
  if (y-height<55) s.po='glide';
  const speed=s.po==='fall'?26:6;
  const frac=Math.min(1,dt*speed/Math.max(.1,y-ty-(game.collision.navi && y-ty>8 ? Math.min(45,(y-ty)*.6) : 0))); // Stadt: erst über die Straße, dann hinunter
  const vor=game.collision.navi?frac:Math.min(1,Math.max(frac,dt*15/Math.max(.1,Math.hypot(tx-x,tz-z)))); // der Schirm trägt mindestens 15 m/s, sonst kriecht er über einen Berg hinweg
  const px=x+(tx-x)*vor, pz=z+(tz-z)*vor;
  const py=Math.max(y-speed*dt,heightAt(px,pz)+.2);
  s.p=[px,py,pz];
  if (frac>=1) { // gelandet: ohne Waffe, die liegt in den Truhen
    s.p=ai.dest.slice(); s.po='idle'; s.w=ai.w; ai.gelandet=now+400+Math.random()*700; ai.nextShot=now+1000; ai.gang=null;
    if (ai.mitMensch) { const T=trupp(game,bot,now); sag(game,bot,ai.typ.gruss,{},!T.gegruesst); T.gegruesst=true; } // einer grüßt immer, die anderen je nach Gesprächigkeit
  }
}
/** Bots im Team eines Menschen springen mit ihm ab und landen neben ihm. */
function mitspringen(game,bot,now) {
  const {ai,state:s}=bot, m=[...game.players.values()].find(p=>!p.bot && p.team===bot.team && p.alive && p.state?.p); if (!m) return;
  const po=m.state.po, q=m.state.p;
  if (s.po==='bus') { if (po==='bus') { ai.k=Math.max(ai.k,.97); return; } if (!ai.sprung) ai.sprung=now+300+Math.random()*900; if (now<ai.sprung) { ai.k=1.1; return; } ai.k=0; }
  if (now<(ai.kursAb||0) || s.p[1]-Math.max(0,heightAt(s.p[0],s.p[2]))<14 && po!=='glide' && ai.kursFest) return; ai.kursAb=now+1200; ai.kursFest=true;
  const a=bot.id*2.4, r=5+bot.id%3*3; ai.dest=landing(q[0]+Math.cos(a)*r,q[2]+Math.sin(a)*r,game.collision);
}

// Nur was der Client zeichnet, und nur, wenn sich etwas geändert hat. Ausrüstung (inv, am) bleibt auf dem Server.
const rund=(v,k)=>Math.round(v*k)/k;
export function melde(list,bot,s) {
  const m={p:[rund(s.p[0],100),rund(s.p[1],100),rund(s.p[2],100)],y:rund(s.y,100),pi:rund(s.pi||0,100),po:s.po,w:s.w}; if (s.rl) m.rl=1; if (s.lu) m.lu=1;
  const x=!s.w || String(s.w).startsWith('messer') ? null : bot.ai.auf || s.inv?.[bot.ai.slot]?.x; if (x?.length) m.wx=x;
  const g=bot.ai.gemeldet;
  if (g && g.p[0]===m.p[0] && g.p[1]===m.p[1] && g.p[2]===m.p[2] && g.y===m.y && g.pi===m.pi && g.po===m.po && g.w===m.w && String(g.wx)===String(m.wx) && g.rl===m.rl && g.lu===m.lu) return;
  bot.ai.gemeldet=m; list.push([bot.id,m]);
}

/** Niedergeschlagen: um Hilfe rufen und die Stelle markieren. */
function amBoden(game,bot,now) {
  const {ai,state:s}=bot; s.po='down'; s.w=null; s.rl=s.lu=0;
  if (!ai.lag) { ai.lag=-1; Object.assign(ai,{bogen:null,seil:null,turm:null,heilt:null,laden:0,gang:null,beute:null,kampf:null}); s.p[1]=Math.max(heightAt(s.p[0],s.p[2]),game.collision.floorBelow(s.p[0],s.p[1]+.6,s.p[2],20)??-9); trupp(game,bot,now); if (markiere(game,bot,s.p,30000)) sag(game,bot,'down',{},true); }
  if (bot.down.helper) ai.lag=bot.down.helper;
}

/** teil/teile: nur jeder teile-te Bot ist dran (siehe taktgeber in gamelogic.js). Jeder Bot rechnet weiter zehnmal je Sekunde. */
export function updateBots(game,now,teil=0,teile=1) {
  const uhr=game.botTakt||=[], dt=Math.min(.18,Math.max(0,(now-(teile>1?uhr[teil]??game.lastBotTick:game.lastBotTick))/1000));
  if (teile>1) uhr[teil]=now; else game.lastBotTick=now;
  game.kaempfer=[...game.players.values()].filter(steht);
  const zone=game.zoneNow(now); game.grobRest=teile>1?2:4;
  if (!game.modus) wegsuche(game.collision).arbeite(teile>1?2:4); // Wegsuche in Scheiben, damit der Takt kurz bleibt
  // Alle Bot-Zustände eines Ticks gehen gebündelt in EINER Nachricht raus (viele Bots).
  const list=[];
  for(const bot of game.players.values()) {
    if(!bot.bot || !bot.alive || game.phase!=='match' || (teile>1 && bot.id%teile!==teil)) continue;
    if(bot.down) { amBoden(game,bot,now); melde(list,bot,bot.state); continue; }
    if(bot.ai.lag) { const h=game.players.get(bot.ai.lag); bot.ai.lag=0; if(h && !h.bot) sag(game,bot,'danke',{name:h.name},true); }
    if(airborne.has(bot.state.po)) descend(game,bot,now,dt);
    else if(bot.sitz) { ladenFertig(bot,now); trupp(game,bot,now); fahrtBot(game,bot,now,dt,zone); }
    else denken(game,bot,now,dt,zone);
    if(bot.state.po!=='bus') melde(list,bot,bot.state);
  }
  game.kaempfer=null;
  if(list.length) game.broadcast({t:'states',l:list});
}
