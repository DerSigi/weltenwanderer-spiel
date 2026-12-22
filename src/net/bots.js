import { SKIN_IDS, GLIDER_IDS } from './skinIds.js';
// Gegner werden genau einmal auf dem Server simuliert, auch im lokalen Spiel.
import { Vector3 } from 'three';
import { heightAt, LOBBY } from '../world/terrain.js';
import { WEAPONS, fullReloadTime } from '../game/weapons.js';
import { startRevive, stopHelping, REVIVE_RANGE } from './revive.js';
import { cast } from '../game/field/tactics.mjs';
import { zumFahrzeug, fahrtBot } from './botfahrt.js';
import { schaden } from './fahrbetrieb.js';

const names = ['Fink','Nebel','Rabe','Luchs','Kiesel','Frost','Esche','Komet',
  'Dachs','Lotse','Funke','Uhu','Farn','Birke','Milan','Stein'];
// Ab dem 17. Bot wiederholen sich die Namen mit Nummer: Fink, …, Stein, Fink 2, …
const botName = i => names[i%names.length]+(i<names.length?'':' '+(Math.floor(i/names.length)+1))+' · Bot';
const weapons = ['stechling','grenzer','wespe'];
const airborne = new Set(['bus','fall','glide']);
const at = (bus,k) => [bus.from[0]+(bus.to[0]-bus.from[0])*k, bus.from[1]+(bus.to[1]-bus.from[1])*k];

// Neue Landepunkte liegen im Inneren der Insel und außerhalb von Wänden.
export function landing(x,z,col) {
  for (let i=0; i<72; i++) {
    const a=i*2.4, r=3+i*1.6;
    const px=x+r*Math.cos(a), pz=z+r*Math.sin(a), h=heightAt(px,pz);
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

export function spawnBots(game,colors) {
  const maxTeam=Math.max(...Array.from(game.players.values(),p=>p.team));
  let treff=null; const belegt=new Set();
  for (let i=0;i<game.botCount;i++) {
    const id=game.nextId++;
    const k=.23+.54*(i+.5)/game.botCount, [x,z]=at(game.bus,k);
    const a=i*2.4, radius=65+Math.random()*115;
    let dest=landing(x+radius*Math.cos(a),z+radius*Math.sin(a),game.collision);
    // Ein Teil der Teams landet bei einem freien Fahrzeug, damit gefahren und geflogen wird.
    const gruppe=Math.floor(i/game.teamSize);
    if (i%game.teamSize===0) { treff=null; if (gruppe%5<2) treff=wagenBei(game,x,z,belegt); }
    if (treff) dest=landing(treff.x,treff.z,game.collision);
    const w=weapons[i%weapons.length];
    const state={p:[x,game.bus.y,z],po:'bus',w:null,y:0,pi:0,inv:[],am:{}};
    const bot={id,bot:true,name:botName(i),color:colors[i%colors.length],skin:SKIN_IDS[(id*7+i)%SKIN_IDS.length],glider:GLIDER_IDS[(id*3+i)%GLIDER_IDS.length],
      team:maxTeam+1+Math.floor(i/game.teamSize),hp:100,shield:0,alive:true,inMatch:true,kills:0,
      bleed:{},state,conn:{send(){}},ai:{dest,k,w,nextShot:0,turn:i%2?1:-1,mag:WEAPONS[w].mag}};
    game.players.set(id,bot);
    game.broadcast({t:'join',id,name:bot.name,bot:true,color:bot.color,skin:bot.skin,glider:bot.glider,team:bot.team,alive:true,state});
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
  const [tx,ty,tz]=ai.dest;
  if (s.po==='bus') {
    if (now<game.bus.t0+game.bus.dur*ai.k) return;
    s.po='fall';
  }
  const [x,y,z]=s.p;
  s.y=Math.atan2(x-tx,z-tz);
  const height=Math.max(ty,heightAt(x,z));
  if (y-height<55) s.po='glide';
  const speed=s.po==='fall'?26:6;
  const frac=Math.min(1,dt*speed/Math.max(.1,y-ty));
  const px=x+(tx-x)*frac, pz=z+(tz-z)*frac;
  const py=Math.max(y-speed*dt,heightAt(px,pz)+.2);
  s.p=[px,py,pz];
  if (frac>=1) {
    s.p=ai.dest.slice(); s.po='idle'; s.w=ai.w;
    s.inv=[{w:ai.w,m:ai.mag}]; s.am[WEAPONS[ai.w].ammo]=WEAPONS[ai.w].mag;
    ai.nextShot=now+1800;
  }
}

// Suche eine freie Richtung vor dem Spieler. Kleine Schritte vermeiden das
// Durchqueren schmaler Wände selbst bei niedriger Server-Frequenz.
export function walk(pos,angle,dist,col,ai) {
  const [x,y,z]=pos;
  for (const turn of [0,.48,-.48,1,-1,1.56,-1.56,2.1]) {
    const a=angle+turn*ai.turn;
    const px=x-Math.sin(a)*dist,pz=z-Math.cos(a)*dist;
    const ground=heightAt(px,pz);
    const floor=col.floorBelow(px,y+.42,pz,1.12);
    const py=Math.max(ground,floor??-Infinity);
    if (py<-.5 || Math.abs(py-y)>.62) continue;
    const hit=col.capsule(new Vector3(px,py+.01,pz),1.8,.36);
    if (Math.hypot(hit.dx,hit.dz)>.04 || Math.abs(hit.dy)>.04) continue;
    pos[0]=px; pos[1]=py; pos[2]=pz;
    return true;
  }
  ai.turn*=-1;
  return false;
}

/** Nächster sichtbarer Gegner: { other, aim, real } oder null. hoch = Augenhöhe über dem Standpunkt (im Fahrzeug über dem Sitz). */
export function sicht(game,bot,hoch=1.48) {
  const [x,y,z]=bot.state.p;
  const eye=new Vector3(x,y+hoch,z);
  let target=null, distance=Infinity;
  for(const other of game.players.values()) {
    if (!other.alive || !other.inMatch || other.team===bot.team || !other.state?.p || airborne.has(other.state.po)) continue;
    const [ox,oy,oz]=other.state.p;
    const aim=new Vector3(ox,oy+(other.state.po==='sitz' ? .5 : other.state.po==='prone' || String(other.state.po).startsWith('down') ? .35 : String(other.state.po).startsWith('crouch') ? .9 : 1.2),oz);
    const dir=aim.clone().sub(eye), real=dir.length(), d=real+(other.down?30:0); // Stehende Gegner zuerst
    if (d>=distance || real>125 || real<.01 || game.collision.raycast(eye,dir.normalize(),real)) continue;
    distance=d; target={other,aim,real};
  }
  return target;
}

function hunt(game,bot,now,dt,zone) {
  const {ai,state:s}=bot, [x,y,z]=s.p;
  const target=sicht(game,bot), distance=target?target.real:Infinity;
  const flee=Math.hypot(x-zone.x,z-zone.z)>zone.r-25;
  // Niedergeschlagene Teammitglieder wiederbeleben, solange kein Gegner nah ist.
  let mate=(!target || distance>30) && !flee ? downedMate(game,bot) : null;
  if (mate && ai.mateId!==mate.id) { ai.mateId=mate.id; ai.mateSince=now; }
  if (mate && now-ai.mateSince>25000 && bot.helping!==mate.id) mate=null; // unerreichbar: aufgeben
  if (mate) {
    const [mx,,mz]=mate.state.p, md=Math.hypot(x-mx,z-mz);
    s.y=Math.atan2(x-mx,z-mz);
    if (md<REVIVE_RANGE*.7) { s.po='crouch'; if (bot.helping!==mate.id) startRevive(game,bot,mate.id); return; }
    if (bot.helping) stopHelping(game,bot);
    s.po=walk(s.p,s.y,Math.min(.31,dt*4.5),game.collision,ai)?'run':'idle';
    return;
  }
  if (bot.helping) stopHelping(game,bot);
  if (!ai.goal || now>=ai.until || Math.hypot(x-ai.goal[0],z-ai.goal[1])<4) {
    const a=Math.random()*Math.PI*2, r=Math.min(game.zone.nr*.68,145)*Math.random();
    ai.goal=[game.zone.ncx+r*Math.cos(a),game.zone.ncz+r*Math.sin(a)];
    ai.until=now+12000;
  }
  if (!target && zumFahrzeug(game,bot,now,dt,flee?[game.zone.ncx,game.zone.ncz]:ai.goal)) return;
  const [gx,gz]=flee?[game.zone.ncx,game.zone.ncz]:target?[target.aim.x,target.aim.z]:ai.goal;
  s.y=Math.atan2(x-gx,z-gz);
  const advance=distance>22 || flee;
  const side=Math.sin(now*.0016+bot.id)>0?1:-1;
  const heading=s.y+(advance?0:side*1.67);
  s.po=walk(s.p,heading,Math.min(.31,dt*(advance?4.5:2.1)),game.collision,ai)?(advance?'run':'walk'):'idle';
  if (!target || flee || distance>72) return;
  schiesse(game,bot,target,now,1,side);
}

/** Ein Schuss auf das Ziel, wenn die Waffe bereit ist. genau = Faktor auf die Trefferchance (aus dem Fahrzeug unruhiger). */
export function schiesse(game,bot,target,now,genau=1,side=1) {
  const {ai,state:s}=bot, distance=target.real, eye=new Vector3(s.p[0],s.p[1]+(bot.sitz?.8:1.48),s.p[2]);
  if (distance>72) return;
  // Fähigkeiten (src/game/field/tactics.mjs, gemeinsame Abklingzeit 12 s):
  // Barriere bei schwachem Schild im Gefecht, sonst Fokus (+35 % Schaden für 3,5 s).
  bot.weapon=ai.w; bot.ammo=ai.mag;
  if (bot.shield<25 && cast(bot,'barrier',now)) { game.broadcast({t:'hp',id:bot.id,hp:bot.hp,sh:bot.shield,by:0,dmg:0,heal:true}); game.skillsUsed=(game.skillsUsed||0)+1; }
  else if (distance<45 && cast(bot,'focus',now)) game.skillsUsed=(game.skillsUsed||0)+1;
  if (now<ai.nextShot) return;
  const w=WEAPONS[ai.w];
  const wagen=target.other.sitz && game.fz.get(target.other.sitz.f), tempo=wagen?Math.hypot(wagen.z.vx,wagen.z.vz):0;
  const hit=Math.random()<Math.max(.1,.55-distance*.006)*genau/(1+tempo*.05);
  const end=target.aim.clone();
  if (!hit) end.add(new Vector3(1.7*side,1.5,-side));
  game.broadcast({t:'shot',id:bot.id,a:eye.toArray(),b:end.toArray(),w:ai.w});
  ai.nextShot=now+640+Math.random()*730;
  if (--ai.mag===0) { ai.nextShot+=fullReloadTime(w)*1000; ai.mag=w.mag; }
  s.inv[0].m=ai.mag;
  if(hit && wagen && Math.random()<.6) schaden(game,wagen,w.dmg,bot,ai.w); // Blech fängt ab
  else if(hit) game.damage(target.other,Math.round(w.dmg*(now<(bot.focusUntil||0)?1.35:1)),bot,ai.w,false);
}

function downedMate(game,bot) {
  let best=null, bd=80;
  for (const o of game.players.values()) {
    if (o===bot || !o.down || !o.alive || o.team!==bot.team || !o.state?.p) continue;
    if (o.down.helper && o.down.helper!==bot.id) continue;
    const d=Math.hypot(o.state.p[0]-bot.state.p[0],o.state.p[2]-bot.state.p[2]);
    if (d<bd) { bd=d; best=o; }
  }
  return best;
}

export function updateBots(game,now) {
  const dt=Math.min(.18,Math.max(0,(now-game.lastBotTick)/1000));
  game.lastBotTick=now;
  const zone=game.zoneNow(now);
  // Alle Bot-Zustände eines Ticks gehen gebündelt in EINER Nachricht raus (viele Bots).
  const list=[];
  for(const bot of game.players.values()) {
    if(!bot.bot || !bot.alive || game.phase!=='match') continue;
    if(bot.down) { bot.state.po='down'; bot.state.w=null; if(now-(bot.ai.downSent||0)>1000) { bot.ai.downSent=now; list.push([bot.id,bot.state]); } continue; }
    if(airborne.has(bot.state.po)) descend(game,bot,now,dt);
    else if(bot.sitz) fahrtBot(game,bot,now,dt,zone);
    else hunt(game,bot,now,dt,zone);
    if(bot.state.po!=='bus') list.push([bot.id,bot.state]);
  }
  if(list.length) game.broadcast({t:'states',l:list});
}
