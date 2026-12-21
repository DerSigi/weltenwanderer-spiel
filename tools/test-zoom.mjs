// Bildwinkel über die Projektion eines festen Ziels prüfen, unabhängig vom Renderer.
// Dazu die Haltung der Ego-Waffe: Visierpunkt genau in der Bildmitte (auch nach Bewegung, ohne laufende Federn),
// freie Sicht über das Visier, keine von der vorderen Schnittebene aufgeschnittene Waffe, Hände liegen an.
import assert from 'node:assert/strict';
import { DoubleSide, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { AimView, BASE_FOV, angeschnitten, canAim, fovForZoom, weaponOffsets } from '../src/game/aim.js';
import { WEAPONS, weaponModel } from '../src/game/weapons.js';
import { createEgoWaffe } from '../src/game/egoWaffe.js';
import { reloadDuration, waffenteile } from '../src/game/reloadAnim.js';

const close = (a,b) => assert(Math.abs(a-b) < 1e-6, a+' statt '+b);
const person = {alive:true, vel:new Vector3(), reloadT:0, sprint:false, ads:true};
const sample = new Vector3(1,1,-20);
const egoKamera = new PerspectiveCamera(BASE_FOV,16/9,.05,6000), ego = createEgoWaffe({camera:egoKamera});
const ruhe = {zielen:0,tempo:0,sprint:0,ducken:0,boden:true,laden:null,yaw:0,pitch:0,phase:0,sichtbar:true,t:0};
const laufe = (z,n,dt=1/60) => { for (let i=0;i<n;i++) ego.update(dt,z); };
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
    // Visierpunkt auf der Blickachse, in jeder Bildform und bei jeder Zoomstufe
    cam.fov=fovForZoom(def.zoom); cam.updateProjectionMatrix();
    const mitte=offsets.sight.clone().applyMatrix4(model.matrixWorld);
    assert(mitte.z < -cam.near-.03,id+': Visier zu nah am Auge');
    mitte.project(cam); close(mitte.x,0); close(mitte.y,0);
    // Kein sichtbarer Schnitt durch die Waffe, weder beim Zielen noch in der Hüfte
    if (!def.scope) assert(!angeschnitten(model,offsets.aim,def.zoom,aspect),id+' wird beim Zielen aufgeschnitten');
    assert(!angeschnitten(model,offsets.hip,1,aspect),id+' wird in der Hüfte aufgeschnitten');
  }
  // Freie Sicht: knapp über der Visierlinie darf nichts Undurchsichtiges im Weg sein (Glas ausgenommen)
  if (!def.scope) {
    const auge=new Vector3(), ray=new Raycaster(auge,new Vector3(),.05,3);
    model.traverse(o=>{ if (o.isMesh) for (const m of [o.material].flat()) m.side=DoubleSide; });
    for (const [gx,gy] of [[0,.25],[.12,.3],[-.12,.3]]) {
      ray.ray.direction.set(Math.tan(gx*Math.PI/180),Math.tan(gy*Math.PI/180),-1).normalize();
      const t=ray.intersectObject(model,true).filter(h=>![h.object.material].flat()[0].transparent);
      assert(!t.length,id+': Sicht verdeckt bei '+t[0]?.point.toArray().map(v=>v.toFixed(3))+' ('+(t[0]?.object.parent.name||'Modell')+')');
    }
  }
  assert(offsets.auge>=.08 && offsets.auge<=.6,id+': Augenabstand '+offsets.auge);
  assert(offsets.hip.x>.08 && offsets.hip.y<-.1 && offsets.hip.z<-.25,id+': Hüfte nicht rechts unten');

  // Laufende Ansicht: nach dem Einschwingen sitzt das Visier (nur Atmen bleibt, unter 0,15°)
  ego.setWaffe(id,def,def.mag); laufe(ruhe,60);
  const w=ego.waffe, winkel=()=>{ egoKamera.updateMatrixWorld(true); const p=offsets.sight.clone().applyMatrix4(w.matrixWorld); return Math.atan2(Math.hypot(p.x,p.y),-p.z)*180/Math.PI; };
  assert(winkel()>10,id+' ist in der Hüfte schon mittig');
  for (const fps of [30,144]) {
    laufe({...ruhe,tempo:7,sprint:1,phase:1},fps,1/fps); laufe({...ruhe,zielen:1},fps*2,1/fps);
    for (let i=0;i<fps*3;i++) { ego.update(1/fps,{...ruhe,zielen:1}); assert(winkel()<.15,id+': Visier '+winkel().toFixed(3)+'° neben der Mitte'); }
  }
  ego.schuss(); laufe({...ruhe,zielen:1},2); assert(winkel()<4,id+': Rückstoß reißt das Visier aus dem Bild');
  laufe({...ruhe,zielen:1},120); assert(winkel()<.15,id+': Visier kehrt nach dem Schuss nicht zurück');
  // Nachladen bewegt die echten Teile und stellt sie danach exakt zurück
  const T=waffenteile(w), dauer=reloadDuration(def,0), n=Math.round(dauer*60); let weg=0;
  ego.nachladen(def,0); for (let i=0;i<=n;i++) { ego.update(1/60,{...ruhe,laden:i/n}); if (T.magazin) weg=Math.max(weg,T.magazin.o.position.distanceTo(T.magazin.p)); }
  if (T.magazin && def.rl!=='shell') assert(weg>.2,id+': Magazin bewegt sich nicht');
  laufe(ruhe,90); Object.values(T).forEach((t,i)=>{ if (t.o.name==='trommel') return; assert(t.o.position.distanceTo(t.p)<1e-6 && Math.abs(t.o.quaternion.dot(t.q))>1-1e-6 && t.o.visible,id+': '+t.o.name+' kehrt nicht zurück'); });
  for (const h of [ego.haende.rechts,ego.haende.links]) assert([...h.gruppe.position.toArray(),...h.gruppe.quaternion.toArray()].every(Number.isFinite),id+': Handhaltung ungültig');
  assert(ego.muendung(new Vector3()).z < -.3,id+': Mündung nicht vorn');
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
console.log('OK · '+checks+' Zoomtests, alle Waffen, Visier mittig, freie Sicht, Nachladen, Wechsel und Unterbrechungen');
