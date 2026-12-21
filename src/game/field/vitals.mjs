// Server state. All timestamps use the same monotonic time base in milliseconds.
export const MAX_HP=100, MAX_SHIELD=100, USE_TIME=1800, MAX_SUPPLIES=5

export function freshVitals(){
  return {hp:MAX_HP,shield:0,supplies:0,usingUntil:0,downed:false}
}
export const active=p=>p.hp>0 && !p.downed
export function cancelUse(p){p.usingUntil=0}

export function careTarget(p){
  if(!active(p)||p.supplies<=0)return null
  return p.hp<MAX_HP?'hp':p.shield<MAX_SHIELD?'shield':null
}

export function startCare(p,now){
  if(!Number.isFinite(now)||now<0||p.usingUntil||!careTarget(p))return false
  p.usingUntil=now+USE_TIME
  return true
}

export function tickCare(p,now){
  if(!active(p))cancelUse(p)
  if(!p.usingUntil||!Number.isFinite(now)||now<p.usingUntil)return null
  cancelUse(p)
  const target=careTarget(p)
  if(!target)return null
  --p.supplies
  return applyCare(p)
}

// One supply pack: up to 50 points, health first, the rest as shield.
// Spare healing goes into the shield, so a scratch never costs a whole pack.
export function applyCare(p){
  const hp=Math.max(0,Math.min(50,MAX_HP-p.hp))
  const shield=Math.max(0,Math.min(50-hp,MAX_SHIELD-(p.shield||0)))
  p.hp+=hp
  p.shield=(p.shield||0)+shield
  return {hp,shield}
}

// Call only after team, range and hit validation. Knockdowns and eliminations
// remain the responsibility of the match server.
export function damage(p,amount,source='hit'){
  if(!active(p)||!Number.isFinite(amount)||amount<=0)return null
  cancelUse(p)
  // Storm, falls and bleeding bypass the shield.
  const shield=source==='storm'||source==='fall'||source==='bleed'?0:Math.min(amount,p.shield)
  const hp=Math.min(p.hp,amount-shield)
  p.shield-=shield
  p.hp-=hp
  return {hp,shield,broken:shield>0&&p.shield===0,lethal:p.hp===0}
}
