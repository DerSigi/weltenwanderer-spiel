import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {existsSync} from 'node:fs'
const path=new URL('../../world/extra-maps/index.mjs',import.meta.url)
if(existsSync(path)){
  const {maps,makeWorld}=await import(path)
  for(const map of maps)test(map.name+' full offline match',()=>{
    const a=arena(makeWorld(map.id)),keys=new Set()
    assert.ok(a.actors.every(p=>!p.weapon&&!p.ammo))
    a.command('e');a.command('h')
    for(let i=0;i<40;i++)a.tick(50,keys)
    assert.ok(a.actors.every(p=>a.boxes.some(b=>b.openedBy===p.id)))
    assert.equal(a.player.shield,50)
    assert.ok(a.actors.every(p=>p.weapon))
    keys.add(' ')
    for(let i=0;i<3000&&!a.state.over;i++)a.tick(50,keys)
    assert.ok(a.state.skills>0)
    assert.ok(a.state.over)
    assert.ok(a.actors.every(p=>p.ammo>=0&&p.hp>=0&&p.shield<=100))
  })
}
