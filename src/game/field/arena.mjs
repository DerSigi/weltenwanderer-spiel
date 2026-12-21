import {active,damage,tickCare,startCare} from './vitals.mjs'
import {spawn,openChest,armed,distance} from './loot.mjs'
import {think,shoot,cast} from './tactics.mjs'

// Offline test arena. Large symbols use a wider pickup radius than the 3D game.
export function arena(world){
  const boxes=world.pois.map(([name,x,z],i)=>({name,x,z,i,weapon:'Karabiner',ammo:45,supplies:3}))
  const selected=[]
  const actors=Array.from({length:9},(_,id)=>{
    const score=b=>Math.min(...selected.map(o=>distance(b,o)))
    const b=boxes.reduce((best,c)=>score(c)>score(best)?c:best)
    selected.push(b)
    const node=b.i
    return {...spawn(id,b.x+15,b.z),node}
  })
  const player=actors[0],rays=[]
  const paths=boxes.map((_,i)=>boxes.map((_,j)=>i===j?0:Infinity))
  const step=boxes.map(()=>[])
  for(const [a,b] of world.roads){
    paths[a][b]=paths[b][a]=distance(boxes[a],boxes[b])
    step[a][b]=b;step[b][a]=a
  }
  for(const k of boxes.keys())for(const i of boxes.keys())for(const j of boxes.keys()){
    const n=paths[i][k]+paths[k][j]
    if(n<paths[i][j]){paths[i][j]=n;step[i][j]=step[i][k]}
  }
  const rules={range:145,sight:175,interval:830,power:17,clear:(p,target)=>target.i!==undefined||now>=4000,reach:19,
    cost:(p,b)=>paths[p.node][b.i]+distance(p,b)*0.1}
  let now=0,stormAt=25000,ring=640,over='',message='Öffne die goldene Kiste mit E',skills=0
  function move(p,dx,dz,limit){
    const len=Math.hypot(dx,dz)
    if(!len)return
    const scale=Math.min(1,limit/len)
    const x=p.x+dx*scale,z=p.z+dz*scale
    if(world.heightAt(x,p.z)>0)p.x=x
    if(world.heightAt(p.x,z)>0)p.z=z
  }
  function navigate(p,goal,dt){
    const at=boxes[p.node]
    if(distance(p,at)<1&&goal!==at){
      p.node=step[p.node][goal.i]??p.node
    }
    const b=boxes[p.node]
    move(p,b.x-p.x,b.z-p.z,dt*.033)
  }
  function ray(p,t,hit){
    rays.push({x:p.x,z:p.z,u:t.x,v:t.z,until:now+155,shield:hit.shield>0})
    if(t===player)message=hit.broken?'Schild gebrochen!':'Treffer · −'+(hit.hp+hit.shield)
    if(p===player)message=hit.lethal?'Bot ausgeschaltet':hit.broken?'Gegnerschild gebrochen':'Treffer · '+(hit.hp+hit.shield)
  }
  function nearest(p,list){
    return list.reduce((best,b)=>!best||distance(p,b)<distance(p,best)?b:best,null)
  }
  function command(key){
    if(over||!active(player))return
    if(key==='e'){
      const box=nearest(player,boxes.filter(b=>!b.opened))
      message=openChest(player,box,rules)?'Karabiner aufgenommen · H für Schild':'Keine freie Kiste in Reichweite'
    }
    if(key==='h')message=startCare(player,now)?'Versorgung läuft …':'Keine Versorgung möglich'
    if(key==='1'||key==='2'){
      const skill=key==='1'?'barrier':'focus'
      message=cast(player,skill,now)?(key==='1'?'Barriere aktiviert':'Fokus aktiviert'):'Fähigkeit nicht bereit'
    }
  }
  function tick(dt,keys){
    if(over)return
    now+=dt
    ring=Math.max(0,640-Math.max(0,now-20000)*.006)
    while(rays.length&&rays[0].until<now)rays.shift()
    const storm=now>=stormAt
    if(storm)stormAt+=1000
    for(const p of actors){
      if(!active(p))continue
      const radius=Math.hypot(p.x,p.z)
      if(storm&&radius>=ring){
        damage(p,ring===0?25:6,'storm')
        if(p===player)message='Sturm! Lauf in den Kreis.'
        if(!active(p))continue
      }
      if(p===player){
        const result=tickCare(p,now)
        if(result)message='+'+result.hp+' Leben · +'+result.shield+' Schild'
        const held=(k,a)=>Number(keys.has(k)||keys.has(a))
        move(p,held('d','arrowright')-held('a','arrowleft'),held('s','arrowdown')-held('w','arrowup'),dt*.061)
        if(keys.has(' ')){
          const t=nearest(p,actors.filter(a=>a!==p&&active(a)))
          if(t){
            const hit=shoot(p,t,now,{...rules,interval:390,power:21})
            if(hit)ray(p,t,hit)
            else if(!armed(p))message='Suche eine goldene Kiste'
            else if(distance(p,t)>rules.range)message='Kein Ziel in Reichweite'
          }
        }
        continue
      }
      const action=think(p,actors,boxes,now,rules)
      if(action.type==='shot')ray(p,action.target,action.hit)
      if(['barrier','focus'].includes(action.type)){skills++;p.flash=now+1200}
      if(action.type==='move'&&action.target.i!==undefined)navigate(p,action.target,dt)
      else if(['patrol','move','seek'].includes(action.type)){
        const goal=radius>ring-90?{x:0,z:0}:nearest(p,actors.filter(a=>a!==p&&active(a)))
        if(goal)navigate(p,nearest(goal,boxes),dt)
      }
    }
    if(!active(player))over='Ausgeschieden'
    else if(actors.filter(active).length===1)over='Insel gesichert!'
  }
  return {player,actors,boxes,rays,tick,command,get state(){return {now,ring,over,message,skills}}}
}
