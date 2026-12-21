import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,openChest,lootTarget,canShoot} from './loot.mjs'
const box=x=>({x,z:0,ammo:30,weapon:'carbine',supplies:3})
const rules={clear:()=>true}

test('empty spawn, reachable loot only, no weapon from waiting or a wall',()=>{
  const bot=spawn('bot',0,0),a=box(2),b=box(8)
  assert.equal(bot.weapon,null)
  assert.equal(canShoot(bot,90000),false)
  assert.equal(lootTarget(bot,[a,b],(p,t)=>t===a?Infinity:8),b)
  assert.equal(openChest(bot,b,rules),false)
  assert.equal(openChest(bot,a,{clear:()=>false}),false)
  assert.equal(openChest(bot,{...a,y:5},rules),false)
  assert.equal(canShoot(bot,99000),false)
  bot.x=7
  assert.ok(openChest(bot,b,rules))
  assert.ok(canShoot(bot,99000))
  assert.equal(bot.ammo,30)
})
test('contested chest gives loot once, other bot retargets',()=>{
  const a=spawn(1,0,0),b=spawn(2,0,0),c=box(1),d=box(2)
  assert.ok(openChest(a,c,rules))
  assert.equal(openChest(b,c,rules),false)
  assert.equal(lootTarget(b,[c,d]),d)
  assert.equal(b.ammo,0)
  b.downed=true
  assert.equal(openChest(b,d,rules),false)
  assert.equal(d.opened,undefined)
  assert.equal(lootTarget(b,[c,d]),null)
})
