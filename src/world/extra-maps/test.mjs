import assert from 'node:assert/strict'
import {maps,makeWorld} from './index.mjs'
assert.throws(()=>makeWorld('invalid'))
assert.equal(new Set(maps.map(m=>m.id)).size,maps.length)
for(const m of maps){
  const w=makeWorld(m.id)
  assert.ok(w.pois.length>=12)
  assert.equal(new Set(w.pois.map(p=>p[0])).size,w.pois.length)
  assert.ok(w.heightAt(0,0)>0)
  const reached=new Set([0])
  for(let i=0;i<w.pois.length;i++){
    for(const [a,b] of w.roads) if(reached.has(a)||reached.has(b)){reached.add(a);reached.add(b)}
    const [name,x,z]=w.pois[i]
    for(let dx=-25;dx<=25;dx++)for(let dz=-25;dz<=25;dz++){
      if(dx*dx+dz*dz<=625)assert.ok(m.heightAt(x+dx,z+dz)>=2,name)
    }
  }
  assert.equal(reached.size,w.pois.length)
  for(const [a,b] of w.roads){
    const [,x,z]=w.pois[a],[,u,v]=w.pois[b]
    for(let i=0;i<=1000;i++)assert.ok(w.heightAt(x+(u-x)*i/1000,z+(v-z)*i/1000)>0)
  }
  for(let x=-500;x<=500;x+=5)for(let z=-500;z<=500;z+=5){
    const h=w.heightAt(x,z)
    assert.ok(Number.isFinite(h))
    if(Math.max(Math.abs(x),Math.abs(z))===500)assert.ok(h<=0)
  }
  console.log(w.name,w.pois.length,'Orte,',w.roads.length,'Verbindungen OK')
}
