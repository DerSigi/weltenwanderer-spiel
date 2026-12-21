import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from './loot.mjs'
import {think,shoot,cast,COOLDOWN} from './tactics.mjs'
const rules={clear:()=>true,range:20,sight:50,interval:600,power:20}
test('bot finds and opens a chest, uses care, then focus and fires',()=>{
  const p=spawn(1,0,0),e=spawn(2,70,0)
  const c={x:4,z:0,weapon:'carbine',ammo:2,supplies:1}
  const tick=t=>think(p,[p,e],[c],t,rules).type
  assert.equal(tick(0),'move')
  assert.equal(shoot(p,e,1,rules),null)
  p.x=3
  assert.equal(tick(100),'opened')
  assert.equal(tick(200),'use')
  assert.equal(tick(2000),'care')
  assert.equal(p.shield,50)
  e.x=10
  assert.equal(tick(2100),'focus')
  assert.equal(tick(2200),'shot')
  assert.equal(e.hp,73)
  assert.equal(tick(2300),'wait')
  assert.equal(tick(2800),'shot')
  assert.equal(tick(3400),'seek')
})
test('unarmed bot uses barrier, cooldown shared, no free weapon or friendly fire',()=>{
  const p=spawn(1,0,0),e=spawn(2,12,0)
  assert.equal(think(p,[p,e],[],0,rules).type,'barrier')
  assert.equal(p.shield,30)
  assert.equal(cast(p,'barrier',100),false)
  assert.equal(cast(p,'focus',COOLDOWN),false)
  assert.equal(think(p,[p,e],[],COOLDOWN,rules).type,'seek')
  assert.equal(p.weapon,null)
  p.weapon='test';p.ammo=1;e.team=p.team
  assert.equal(shoot(p,e,13000,rules),null)
  assert.equal(p.ammo,1)
  p.downed=true
  assert.equal(cast(p,'barrier',14000),false)
  assert.equal(think(p,[p,e],[],14000,rules).type,'wait')
})
