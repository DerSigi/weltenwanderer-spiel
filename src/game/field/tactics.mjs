import {active,startCare,tickCare,damage} from './vitals.mjs'
import {armed,canShoot,distance,lootTarget,openChest} from './loot.mjs'

// The same server commands are used for players and bots. No client time
// or client-supplied damage value is required.
export const COOLDOWN=12000
export function cast(p,skill,now){
  if(!active(p)||p.usingUntil||!Number.isFinite(now)||now<(p.skillAt??0))return false
  if(skill==='barrier'){
    if(p.shield>=100)return false
    p.shield=Math.min(100,p.shield+30)
  }else if(skill==='focus'){
    if(!armed(p))return false
    p.focusUntil=now+3500
  }else return false
  p.skillAt=now+COOLDOWN
  p.lastSkill=skill
  return true
}

export function hostile(p,t){
  return active(t)&&t.id!==p.id&&t.team!==p.team
}
export function shoot(p,t,now,rules){
  if(!canShoot(p,now)||!hostile(p,t)||!(distance(p,t)<=rules.range)||!rules.clear(p,t))return null
  const focused=now<p.focusUntil
  --p.ammo
  p.readyAt=now+rules.interval
  return damage(t,Math.round(rules.power*(focused?1.35:1)))
}

// Execute one decision, returning a movement goal or an event for replication.
// Run after landing. The caller integrates pathfinding/physics, not a teleport.
export function think(p,actors,boxes,now,rules){
  const recovery=tickCare(p,now)
  if(!active(p)||p.usingUntil)return {type:'wait'}
  if(recovery)return {type:'care',recovery}
  let enemy=null,d=Infinity
  for(const other of actors){
    if(!hostile(p,other))continue
    const dist=distance(p,other)
    if(dist<d&&dist<=rules.sight&&rules.clear(p,other)){enemy=other;d=dist}
  }
  const danger=d<=rules.range
  if(danger&&p.shield<25&&cast(p,'barrier',now))return {type:'barrier'}
  if(!armed(p)){
    const target=lootTarget(p,boxes,rules.cost)
    if(target)return approach(p,target,rules)
    if(!danger&&startCare(p,now))return {type:'use'}
    return {type:'seek'} // e.g. search for drops, never generate a weapon
  }
  if(danger){
    if(canShoot(p,now)&&cast(p,'focus',now))return {type:'focus'}
    const hit=shoot(p,enemy,now,rules)
    if(hit)return {type:'shot',target:enemy,hit}
    return {type:'wait'}
  }
  if((p.hp<100||p.shield<=50)&&startCare(p,now))return {type:'use'}
  if(enemy)return {type:'move',target:enemy}
  if(!p.supplies||p.ammo<12){
    const target=lootTarget(p,boxes,rules.cost)
    if(target)return approach(p,target,rules)
  }
  return {type:'patrol'}
}
function approach(p,target,rules){
  if(openChest(p,target,rules))return {type:'opened',target}
  return {type:'move',target}
}
