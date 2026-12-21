import test from 'node:test'
import assert from 'node:assert/strict'
import {freshVitals,startCare,tickCare,damage,USE_TIME} from './vitals.mjs'
test('shield and overflow, break once, fall and storm bypass',()=>{
  const p=freshVitals()
  assert.deepEqual([p.hp,p.shield],[100,0])
  p.shield=50
  assert.equal(damage(p,10).hp,0)
  assert.equal(damage(p,5,'fall').hp,5)
  assert.equal(damage(p,5,'storm').hp,5)
  assert.equal(damage(p,1,'bleed').hp,1)
  p.hp+=1
  assert.deepEqual(damage(p,60),{hp:20,shield:40,broken:true,lethal:false})
  assert.equal(damage(p,NaN),null)
  assert.equal(damage(p,-2),null)
  assert.equal(damage(p,500).lethal,true)
  assert.equal(damage(p,500),null)
})
test('one action, health first, no waste at cap or on duplicate commands',()=>{
  const p=freshVitals()
  assert.equal(startCare(p,0),false)
  p.supplies=4
  damage(p,20)
  assert.ok(startCare(p,0))
  assert.equal(startCare(p,1),false)
  assert.equal(tickCare(p,USE_TIME-1),null)
  assert.deepEqual(tickCare(p,USE_TIME),{hp:20,shield:30})
  assert.equal(tickCare(p,USE_TIME),null)
  for(let i=1;i<=2;i++){startCare(p,i*2000);tickCare(p,i*2000+USE_TIME)}
  assert.deepEqual([p.hp,p.shield,p.supplies],[100,100,1])
  assert.equal(startCare(p,9000),false)
})
test('hits or knockdowns interrupt care without consuming a pack',()=>{
  const p={...freshVitals(),shield:30,supplies:1}
  startCare(p,0);damage(p,5)
  assert.equal(tickCare(p,4000),null)
  startCare(p,5000);p.downed=true
  assert.equal(tickCare(p,8000),null)
  assert.equal(p.supplies,1)
  assert.equal(startCare(p,9000),false)
})
