// Bildwinkel über die Projektion eines festen Ziels prüfen, unabhängig vom Renderer.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { AimView, BASE_FOV, canAim, weaponOffsets } from '../src/game/aim.js';
import { WEAPONS, weaponModel } from '../src/game/weapons.js';

const close = (a,b) => assert(Math.abs(a-b) < 1e-6, a+' statt '+b);
const person = {alive:true, vel:new Vector3(), reloadT:0, sprint:false, ads:true};
const sample = new Vector3(1,1,-20);
let checks = 0;
for (const [id, def] of Object.entries(WEAPONS)) {
  const model = weaponModel(id);
  const offsets = weaponOffsets(model,def.zoom);
  model.position.copy(offsets.aim);
  model.updateMatrixWorld(true);
  for (const aspect of [4/3,16/9,21/9,9/16]) {
    const cam = new PerspectiveCamera(BASE_FOV,aspect,.05,6000);
    const original = sample.clone().project(cam);
    for (const fps of [20,60,144]) {
      const view = new AimView();
      for (let i=0;i<fps;i++) {
        const last=view.factor;
        cam.fov=view.update(1/fps,person,def);
        cam.updateProjectionMatrix();
        const projected=sample.clone().project(cam);
        close(projected.x/original.x,view.factor);
        close(projected.y/original.y,view.factor);
        assert(view.factor >= last && view.factor <= def.zoom);
      }
      close(view.factor,def.zoom);
      assert.equal(view.scoped,!!def.scope);
      for (let i=0;i<fps;i++) view.update(1/fps,{...person,ads:false},def);
      close(view.factor,1);
      assert.equal(view.scoped,false);
      checks++;
    }
    if (!def.scope) {
      const p=new Vector3();
      let top=-Infinity;
      model.traverse(o=>{
        if (!o.isMesh) return;
        const vertices=o.geometry.attributes.position;
        for(let i=0;i<vertices.count;i++){
          p.fromBufferAttribute(vertices,i).applyMatrix4(o.matrixWorld);
          assert(p.z < -cam.near,id+' ragt in die Kamera');
          top=Math.max(top,p.project(cam).y);
        }
      });
      close(top,-.07);
    }
  }
  assert(canAim({...person,sprint:true},true,def));
  for (const state of [{reloadT:1},{alive:false},{using:{}},{air:'glide'},{sliding:true},{swimming:true},{mantle:{}},{fly:true}])
    assert(!canAim({...person,...state},true,def));
  assert(!canAim(person,false,def));
  assert(!canAim(person,true,null));
}
const v=new AimView();
v.update(1,person,WEAPONS.falkenauge);
close(v.factor,5);
v.update(1/60,person,WEAPONS.stechling);
assert(!v.scoped && v.factor<=1.2);
v.update(1/60,{...person,ads:false},undefined);
close(v.factor,1);
console.log('OK · '+checks+' Zoomtests, alle Waffen, Visierabstand, Wechsel und Unterbrechungen');
