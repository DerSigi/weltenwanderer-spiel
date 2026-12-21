import {active,freshVitals,MAX_SUPPLIES} from './vitals.mjs'

export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,(a.y??0)-(b.y??0))

// Construct a new state at the beginning of each match, even for returning bots.
export function spawn(id,x,z,team=id){
  return {...freshVitals(),id,team,x,z,weapon:null,ammo:0,readyAt:0}
}
export const armed=p=>!!p.weapon&&p.ammo>0
export const canShoot=(p,now)=>active(p)&&armed(p)&&!p.usingUntil&&now>=p.readyAt

export function wantsLoot(p,box){
  if(box.opened||!active(p))return false
  if(!armed(p))return !!box.weapon&&box.ammo>0
  return (p.supplies<MAX_SUPPLIES&&box.supplies>0)||
    (p.weapon===box.weapon&&p.ammo<18&&box.ammo>0)
}

// Resolve IDs to authoritative objects before calling. The caller supplies
// the same collision check and interaction radius as for human players.
export function openChest(p,box,{reach=2.5,clear}){
  if(!box||box.opened||!active(p)||p.usingUntil||!(distance(p,box)<=reach)||!clear(p,box))return false
  if(box.weapon&&Number.isInteger(box.ammo)&&box.ammo>0){
    if(!armed(p)){p.weapon=box.weapon;p.ammo=0}
    if(p.weapon===box.weapon)p.ammo+=box.ammo
  }
  if(Number.isInteger(box.supplies)&&box.supplies>0){
    p.supplies=Math.min(MAX_SUPPLIES,p.supplies+box.supplies)
  }
  box.opened=true
  box.openedBy=p.id
  return true
}

// Navigation may supply a path cost (Infinity = unreachable), including
// temporary penalties for a route that the movement system found blocked.
export function lootTarget(p,boxes,cost=distance){
  let target=null,best=Infinity
  for(const box of boxes){
    if(!wantsLoot(p,box))continue
    const d=cost(p,box)
    if(d<best){best=d;target=box}
  }
  return target
}
