import { SKIN_IDS, GLIDER_IDS, SIEGPOSE_IDS } from './skinIds.js';
// Gegner werden genau einmal auf dem Server simuliert, auch im lokalen Spiel.
import { Vector3 } from 'three';
import { heightAt, LOBBY, WORLD_SIZE } from '../world/terrain.js';
import { WEAPONS, fullReloadTime } from '../game/weapons.js';
import { startRevive, stopHelping, REVIVE_RANGE } from './revive.js';
import { botTuer } from './interaktiv.js';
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
  const N=col.navi; if (N) { const dach=Math.random()<.65?N.dach(x,z,80):-1; return N.punkt(dach>=0?dach:N.zufall(x,z,70,'frei')); } // Stadt: auf Dächern, Straßen und Höfen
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
  // Ab 100 Bots landen sie weiter gestreut, sonst stehen alle in einem Streifen unter der Flugroute und sind nach einer Minute aufgerieben
  const weite=Math.max(1,Math.min(WORLD_SIZE/420,Math.sqrt(game.botCount/99)*1.4-.4));
  for (let i=0;i<game.botCount;i++) {
    const id=game.nextId++;
    const k=.23+.54*(i+.5)/game.botCount, [x,z]=at(game.bus,k);
    const a=i*2.4, radius=65+Math.random()*115*weite;
    let dest=landing(x+radius*Math.cos(a),z+radius*Math.sin(a),game.collision);
    // Ein Teil der Teams landet bei einem freien Fahrzeug, damit gefahren und geflogen wird (nicht in der Stadt: dort gehen Bots zu Fuß).
    const gruppe=Math.floor(i/game.teamSize);
    if (i%game.teamSize===0) { treff=null; if (gruppe%5<2 && !game.collision.navi) treff=wagenBei(game,x,z,belegt); }
    if (treff) dest=landing(treff.x,treff.z,game.collision);
    const w=weapons[i%weapons.length];
    const state={p:[x,game.bus.y,z],po:'bus',w:null,y:0,pi:0,inv:[],am:{}};
    const bot={id,bot:true,name:botName(i),color:colors[i%colors.length],skin:SKIN_IDS[(id*7+i)%SKIN_IDS.length],glider:GLIDER_IDS[(id*3+i)%GLIDER_IDS.length],siegpose:SIEGPOSE_IDS[(id * 7 + i) % SIEGPOSE_IDS.length],
      team:maxTeam+1+Math.floor(i/game.teamSize),hp:100,shield:0,alive:true,inMatch:true,kills:0,
      bleed:{},state,conn:{send(){}},ai:{dest,k,w,nextShot:0,turn:i%2?1:-1,mag:WEAPONS[w].mag}};
    game.players.set(id,bot);
    game.broadcast({t:'join',id,name:bot.name,bot:true,color:bot.color,skin:bot.skin,glider:bot.glider,siegpose:bot.siegpose,team:bot.team,alive:true,state});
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
  const frac=Math.min(1,dt*speed/Math.max(.1,y-ty-(game.collision.navi && y-ty>8 ? Math.min(45,(y-ty)*.6) : 0))); // Stadt: erst über die Straße, dann hinunter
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
    // Kapsel ab Stufenhöhe: Schwellen und Stufen halten nicht auf (Bots kommen so durch Haustüren)
    const hit=col.capsule(new Vector3(px,py+.45,pz),1.36,.36);
    if (Math.hypot(hit.dx,hit.dz)>.04 || Math.abs(hit.dy)>.04) continue;
    pos[0]=px; pos[1]=py; pos[2]=pz;
    return true;
  }
  ai.turn*=-1;
  return false;
}

// ---------- Stadtkarten: Bots gehen auf dem Wegenetz (navnetz.js) durch Haustüren, über Treppen und Höfe ----------
/** Zum Netzpunkt ziel laufen. Gibt true zurück, wenn der Bot dort steht. */
function folge(game,bot,ziel,now,dt,N,tempo=4.5) {
  const {ai,state:s}=bot;
  if (ai.zielPunkt!==ziel || !ai.weg) {
    const von=N.naechster(s.p[0],s.p[1],s.p[2],{sicht:true,weit:1}), a=von<0?N.naechster(...s.p):von;
    ai.weg=a<0?null:N.weg(a,ziel); ai.schritt=0; ai.zielPunkt=ziel; if (!ai.weg) { ai.zielPunkt=-1; ai.plan=null; return false; }
    // Nicht erst zurücklaufen, wenn der zweite Punkt schon frei erreichbar ist
    if (ai.weg.length>1 && Math.abs(N.p[ai.weg[1]*3+1]-s.p[1])<.3 && N.freieLinie(...s.p,ai.weg[1])) ai.schritt=1;
  }
  let rest=Math.min(.8,dt*tempo);
  while (rest>1e-3) {
    if (ai.schritt>=ai.weg.length) { s.po='idle'; return true; }
    const k=ai.weg[ai.schritt], tx=N.p[k*3], ty=N.p[k*3+1], tz=N.p[k*3+2], [x,y,z]=s.p, d=Math.hypot(tx-x,tz-z);
    if (d<.02) { s.p=[tx,ty,tz]; ai.schritt++; continue; }
    const m=Math.min(d,rest), px=x+(tx-x)*m/d, pz=z+(tz-z)*m/d; rest-=m;
    botTuer(game,bot,Math.atan2(x-tx,z-tz)); s.p=[px,N.col.floorBelow(px,y+.75,pz,1.7)??y+(ty-y)*m/d,pz]; s.y=Math.atan2(x-tx,z-tz);
  }
  s.po=tempo>3?'run':'walk'; return false;
}
/** Nächstes Vorhaben: Lauerplatz am Fenster (gern in der Nähe eines Gegners), sonst Straße oder Dach. */
function vorhaben(game,bot,now,N) {
  const {ai,state:s}=bot, Z=game.zone, r=Math.max(20,Math.min(Z.nr*.75,130)); let x=s.p[0], z=s.p[2];
  if (ai.auftrag) { x=ai.auftrag.x; z=ai.auftrag.z; } else if (Math.random()<.45) { // Unruhe in der Nachbarschaft: dorthin, wo der nächste Gegner ist
    let bd=220; for (const o of kaempfer(game)) { if (o.team===bot.team || !steht(o)) continue; const d=Math.hypot(o.state.p[0]-s.p[0],o.state.p[2]-s.p[2]); if (d<bd) { bd=d; x=o.state.p[0]; z=o.state.p[2]; } }
  }
  if (Math.hypot(x-Z.ncx,z-Z.ncz)>Z.nr*.85) { const a=Math.random()*6.283, q=Math.sqrt(Math.random())*Z.nr*.7; x=Z.ncx+q*Math.cos(a); z=Z.ncz+q*Math.sin(a); }
  const art=Math.random(); const hier=N.haus[N.naechster(...s.p,{weit:1})]; let k=hier && art<.4 && !ai.auftrag?N.imHaus(hier):N.zufall(x,z,ai.auftrag?.r||Math.min(r,60),art<.7?'fenster':art<.9?'haus':'frei'); if (k<0) k=N.zufall(x,z,r,'frei');
  ai.plan={k,bis:now+60000}; ai.wache=0;
}
function haeuserkampf(game,bot,now,dt,zone,target,distance,flee,mate,N) {
  const {ai,state:s}=bot, [x,y,z]=s.p;
  if (mate) {
    const [mx,my,mz]=mate.state.p; if (Math.hypot(x-mx,z-mz)<REVIVE_RANGE*.7 && Math.abs(my-y)<1.2) { s.po='crouch'; s.y=Math.atan2(x-mx,z-mz); if (bot.helping!==mate.id) startRevive(game,bot,mate.id); return; }
    if (bot.helping) stopHelping(game,bot);
    if (now>=(ai.mateAb||0)) { ai.mateAb=now+1500; ai.matePunkt=N.naechster(mx,my,mz,{weit:1}); }
    if (ai.matePunkt>=0) { if (folge(game,bot,ai.matePunkt,now,dt,N)) { if (!walk(s.p,Math.atan2(s.p[0]-mx,s.p[2]-mz),Math.min(.25,dt*3),game.collision,ai)) ai.mateSince-=dt*4000; } return; }
  }
  if (bot.helping) stopHelping(game,bot);
  if (flee) { if (!ai.flucht) { ai.flucht=true; ai.plan={k:N.zufall(zone.x+(game.zone.ncx-zone.x)*.8,zone.z+(game.zone.ncz-zone.z)*.8,Math.max(25,game.zone.nr*.5),Math.random()<.7?'fenster':'frei'),bis:now+90000}; if (ai.plan.k<0) ai.plan=null; } }
  else ai.flucht=false;
  if (target && !flee) {
    const [tx,ty,tz]=target.other.state.p; if (Math.random()<.5 || distance<25) ai.spur={p:[tx,ty,tz],bis:now+7000};
    if (distance>13 && !(ai.wache>now)) { // näher heran, über Türen und Treppen; ab und zu stehen bleiben und schießen
      if (now>=(ai.neuAb||0)) { // auf offener Straße ins nächste Haus, im Haus meist die Stellung halten, sonst nachsetzen
        const drin=N.haus[N.naechster(...s.p,{weit:1})]>0, wurf=Math.random(); ai.neuAb=now+1600; ai.halt=0;
        if (drin ? wurf<.6 : wurf<.25) ai.halt=now+1100;
        else { const deckung=!drin && wurf<.85, k=deckung?N.zufall(x,z,40,'fenster'):N.naechster(tx,ty,tz,{weit:1}); if (deckung) ai.neuAb=now+7000; if (k>=0) ai.plan={k,bis:now+8000}; }
      }
      if (ai.plan && !(ai.halt>now)) folge(game,bot,ai.plan.k,now,dt,N,distance>35?4.5:3.2); else s.po='idle';
    } else if (distance<=13) { // Nahkampf: zur Seite ausweichen
      const side=Math.sin(now*.0016+bot.id)>0?1:-1; ai.weg=null; s.po=walk(s.p,Math.atan2(x-tx,z-tz)+side*1.67,Math.min(.31,dt*2.1),game.collision,ai)?'walk':'idle';
    } else s.po='idle';
    s.y=Math.atan2(s.p[0]-tx,s.p[2]-tz); return;
  }
  if (ai.spur && !flee) { // Gegner gerade verloren: nachsetzen
    if (now>ai.spur.bis) { ai.spur=null; ai.plan=null; } else if (ai.spur.k==null) { ai.spur.k=N.naechster(...ai.spur.p,{weit:1}); if (ai.spur.k<0) ai.spur=null; else { ai.plan={k:ai.spur.k,bis:ai.spur.bis}; ai.wache=0; } }
  }
  if (ai.wache>now && !flee) { s.po='idle'; s.y=ai.blick+Math.sin(now*.0007+bot.id)*.5; return; }
  if (!ai.plan || ai.plan.k<0 || now>=ai.plan.bis || ai.wache) vorhaben(game,bot,now,N);
  if (ai.plan?.k>=0 && folge(game,bot,ai.plan.k,now,dt,N)) { const b=N.fenster.get(ai.plan.k); ai.spur=null; ai.blick=b??s.y; ai.wache=now+(b!=null?4000+Math.random()*7000:700); }
}

/** Wer gerade am Boden mitspielt. Während updateBots einmal je Takt gesammelt, damit nicht jeder Bot alle Spieler durchgeht. */
const steht=o=>o.alive && o.inMatch && o.state?.p && !airborne.has(o.state.po);
const kaempfer=game=>game.kaempfer||[...game.players.values()].filter(steht);
const zielpunkt=o=>{ const [x,y,z]=o.state.p, po=String(o.state.po); return new Vector3(x,y+(po==='sitz' ? .5 : po==='prone' || po.startsWith('down') ? .35 : po.startsWith('crouch') ? .9 : 1.2),z); };
const SICHT=125, PRUEFEN=10; // Meter; höchstens so viele Sichtstrahlen je Bot und Blick
const kandidaten=[];
/** Nächster sichtbarer Gegner: { other, aim, real } oder null. hoch = Augenhöhe über dem Standpunkt (im Fahrzeug über dem Sitz). */
export function sicht(game,bot,hoch=1.48) {
  const {ai}=bot, [x,y,z]=bot.state.p, now=game.now();
  const eye=new Vector3(x,y+hoch,z);
  const N=game.collision.navi, liste=kaempfer(game), selten=N || liste.length>120; // in der Stadt und im Gedränge stehen viele im Umkreis: seltener suchen
  if (selten && now<(ai.sehAb||0)) {
    const o=ai.ziel; if (!o || !steht(o)) return null;
    const aim=zielpunkt(o); return {other:o,aim,real:aim.distanceTo(eye)};
  }
  ai.sehAb=now+200+Math.random()*120;
  // Erst alle in Reichweite nach Abstand ordnen, dann der Reihe nach die Sicht prüfen: der erste freie Strahl ist das Ziel
  const l=kandidaten; l.length=0;
  for(const other of liste) {
    if (other.team===bot.team || !steht(other)) continue;
    const p=other.state.p, dx=p[0]-x, dz=p[2]-z; if (dx*dx+dz*dz>SICHT*SICHT) continue;
    const real=Math.hypot(dx,p[1]-y,dz); if (real<SICHT) l.push({other,d:real+(other.down?30:0)}); // Stehende Gegner zuerst
  }
  l.sort((a,b)=>a.d-b.d);
  for (let i=0;i<l.length && i<PRUEFEN;i++) {
    // Die letzten Prüfungen gehen reihum an die Entfernteren, damit in einer Menge hinter Wänden keiner dauerhaft übersehen wird
    const k=i<PRUEFEN-3 || l.length<=PRUEFEN ? i : PRUEFEN-3+Math.floor(Math.random()*(l.length-PRUEFEN+3));
    const other=l[k].other, aim=zielpunkt(other), dir=aim.clone().sub(eye), real=dir.length();
    if (real<.01 || real>SICHT || game.collision.raycast(eye,dir.divideScalar(real),real)) continue;
    return {other,aim,real};
  }
  return null;
}

function hunt(game,bot,now,dt,zone) {
  const {ai,state:s}=bot, [x,,z]=s.p, N=game.collision.navi;
  const target=sicht(game,bot), distance=target?target.real:Infinity; ai.ziel=target?.other||null;
  const flee=Math.hypot(x-zone.x,z-zone.z)>zone.r-(N?Math.min(25,zone.r*.35):25);
  // Niedergeschlagene Teammitglieder wiederbeleben, solange kein Gegner nah ist.
  let mate=(!target || distance>30) && !flee ? downedMate(game,bot) : null;
  if (mate && ai.mateId!==mate.id) { ai.mateId=mate.id; ai.mateSince=now; }
  if (mate && now-ai.mateSince>25000 && bot.helping!==mate.id) mate=null; // unerreichbar: aufgeben
  if (N) haeuserkampf(game,bot,now,dt,zone,target,distance,flee,mate,N);
  else if (mate) {
    const [mx,,mz]=mate.state.p, md=Math.hypot(x-mx,z-mz);
    s.y=Math.atan2(x-mx,z-mz);
    if (md<REVIVE_RANGE*.7) { s.po='crouch'; if (bot.helping!==mate.id) startRevive(game,bot,mate.id); return; }
    if (bot.helping) stopHelping(game,bot);
    botTuer(game,bot,s.y); s.po=walk(s.p,s.y,Math.min(.31,dt*4.5),game.collision,ai)?'run':'idle';
    return;
  }
  const side=Math.sin(now*.0016+bot.id)>0?1:-1;
  if (!N) {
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
  const heading=s.y+(advance?0:side*1.67);
  botTuer(game,bot,heading);
  s.po=walk(s.p,heading,Math.min(.31,dt*(advance?4.5:2.1)),game.collision,ai)?(advance?'run':'walk'):'idle';
  }
  if (bot.helping || !target || flee || distance>72) return;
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
  for (const o of game.amBoden||game.players.values()) {
    if (o===bot || !o.down || !o.alive || o.team!==bot.team || !o.state?.p) continue;
    if (o.down.helper && o.down.helper!==bot.id) continue;
    const d=Math.hypot(o.state.p[0]-bot.state.p[0],o.state.p[2]-bot.state.p[2]);
    if (d<bd) { bd=d; best=o; }
  }
  return best;
}

// Nur was der Client zeichnet, und nur, wenn sich etwas geändert hat. Ausrüstung (inv, am) bleibt auf dem Server.
const rund=(v,k)=>Math.round(v*k)/k;
export function melde(list,bot,s) {
  const m={p:[rund(s.p[0],100),rund(s.p[1],100),rund(s.p[2],100)],y:rund(s.y,100),pi:rund(s.pi||0,100),po:s.po,w:s.w}; if (s.rl) m.rl=1;
  const g=bot.ai.gemeldet;
  if (g && g.p[0]===m.p[0] && g.p[1]===m.p[1] && g.p[2]===m.p[2] && g.y===m.y && g.pi===m.pi && g.po===m.po && g.w===m.w && g.rl===m.rl) return;
  bot.ai.gemeldet=m; list.push([bot.id,m]);
}

/** teil/teile: nur jeder teile-te Bot ist dran (siehe taktgeber in gamelogic.js). Jeder Bot rechnet weiter zehnmal je Sekunde. */
export function updateBots(game,now,teil=0,teile=1) {
  const uhr=game.botTakt||=[], dt=Math.min(.18,Math.max(0,(now-(teile>1?uhr[teil]??game.lastBotTick:game.lastBotTick))/1000));
  if (teile>1) uhr[teil]=now; else game.lastBotTick=now;
  game.kaempfer=[...game.players.values()].filter(steht); game.amBoden=[...game.players.values()].filter(p=>p.down);
  const zone=game.zoneNow(now);
  // Alle Bot-Zustände eines Ticks gehen gebündelt in EINER Nachricht raus (viele Bots).
  const list=[];
  for(const bot of game.players.values()) {
    if(!bot.bot || !bot.alive || game.phase!=='match' || (teile>1 && bot.id%teile!==teil)) continue;
    if(bot.down) { bot.state.po='down'; bot.state.w=null; melde(list,bot,bot.state); continue; }
    if(airborne.has(bot.state.po)) descend(game,bot,now,dt);
    else if(bot.sitz) fahrtBot(game,bot,now,dt,zone);
    else hunt(game,bot,now,dt,zone);
    if(bot.state.po!=='bus') melde(list,bot,bot.state);
  }
  game.kaempfer=game.amBoden=null;
  if(list.length) game.broadcast({t:'states',l:list});
}
