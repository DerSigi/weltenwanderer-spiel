import { laubGeometrie, laubMaterial } from './laub.js';
// Vegetation und Felsen – optimiert für InstancedMesh.
// Regeln: max. 3 Meshes (eins pro Material), Nah- und Fernstufe, alle Meshes direkte Kinder,
// Transformationen in die Geometrie gebacken, footprint = 0, kein update.

// ---------- Hilfsfunktionen ----------

/** Nicht-indizierte Kopie, nur Position (Normalen werden später neu berechnet). */
function flat(THREE, geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', g.getAttribute('position').clone());
  if (g.getAttribute('color')) out.setAttribute('color', g.getAttribute('color').clone());
  return out;
}

/** Fügt mehrere Geometrien zu einer flach schattierten Geometrie zusammen. */
export function merge(THREE, geos, { normals = 'flat' } = {}) {
  const parts = geos.map(g => flat(THREE, g));
  const total = parts.reduce((n, p) => n + p.getAttribute('position').array.length, 0);
  const pos = new Float32Array(total);
  const hasColor = parts.some(p => p.getAttribute('color'));
  const col = hasColor ? new Float32Array(total) : null;
  let o = 0;
  for (const p of parts) {
    const a = p.getAttribute('position').array;
    pos.set(a, o);
    if (col) {
      const c = p.getAttribute('color');
      if (c) col.set(c.array, o); else col.fill(1, o, o + a.length);
    }
    o += a.length;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeVertexNormals();
  if (normals === 'glatt') { // Normalen gleicher Punkte mitteln → runde Formen ohne Facetten
    const n = out.getAttribute('normal'), m = new Map(), key = i => `${pos[i*3].toFixed(3)},${pos[i*3+1].toFixed(3)},${pos[i*3+2].toFixed(3)}`;
    for (let i = 0; i < n.count; i++) { const k = key(i), v = m.get(k) || [0,0,0]; v[0]+=n.getX(i); v[1]+=n.getY(i); v[2]+=n.getZ(i); m.set(k, v); }
    for (let i = 0; i < n.count; i++) { const v = m.get(key(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0]/l, v[1]/l, v[2]/l); }
  }
  if (normals === 'up') {
    // Für dünne Blätter/Halme: Normalen nach oben kippen → keine dunklen Rückseiten.
    const n = out.getAttribute('normal');
    for (let i = 0; i < n.count; i++) {
      const x = n.getX(i) * 0.35, y = Math.abs(n.getY(i)) * 0.35 + 0.9, z = n.getZ(i) * 0.35;
      const l = Math.hypot(x, y, z);
      n.setXYZ(i, x / l, y / l, z / l);
    }
  }
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

/** Verformt Vertices konsistent (gleiche Position → gleicher Versatz), auch bei nicht-indizierter Geometrie. */
function jitter(geo, rng, amount, { yScale = 1 } = {}) {
  const p = geo.getAttribute('position');
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let d = map.get(key);
    if (!d) {
      d = [(rng() - 0.5) * 2 * amount, (rng() - 0.5) * 2 * amount * yScale, (rng() - 0.5) * 2 * amount];
      map.set(key, d);
    }
    p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  p.needsUpdate = true;
  return geo;
}

/** Verformter Laub-Ballen: Ikosaeder, verzerrt, skaliert, verschoben. */
function blob(THREE, rng, r, x, y, z, { detail = 1, sy = 0.85, amt = 0.13 } = {}) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  jitter(g, rng, amt);
  g.rotateY(rng() * Math.PI * 2);
  g.scale(r, r * sy, r);
  g.translate(x, y, z);
  return g;
}

/** Leicht geneigter, verjüngter Ast/Stamm von a nach b. */
export function limb(THREE, r0, r1, a, b, seg = 6) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  g.applyQuaternion(q);
  g.translate(a.x, a.y, a.z);
  return g;
}

export function group(THREE, mesh, name, parts, { shadows = true } = {}) {
  const g = new THREE.Group();
  for (const [geo, mat] of parts) {
    const m = mesh(geo, mat);
    if (!shadows) m.castShadow = m.receiveShadow = false;
    g.add(m);
  }
  g.userData = { name, footprint: 0 };
  return g;
}

// Vertexfarben halten Rindenschattierungen, Blattfarben und Flechten in einem Drawcall.
export function tint(T, geo, hex, shade) {
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const c = new T.Color(hex);
  for (let i = 0; i < pos.count; i++) {
    const f = typeof shade === 'function' ? shade(pos.getX(i), pos.getY(i), pos.getZ(i), i) : shade;
    c.clone().multiplyScalar(f).toArray(col, 3 * i);
  }
  return geo.setAttribute('color', new T.BufferAttribute(col, 3));
}
const tau = 2 * Math.PI;
const spiral = 2.399963;

function tree({ THREE: T, toon, mesh, rng, far = false }, name, base, radius, fork, h, bark, leaf) {
  const V = T.Vector3, birch = name === 'Birke', pine = name === 'Kiefer';
  const wood = [], leaves = [], tips = [];
  const lean = (rng() - .5) * .32;
  const at = y => new V(lean*y/h, y, -lean*.55*y/h);
  function branch(a,b,r,s,n) {
    const g = limb(T,r,s,a,b,far ? 5 : n);
    tint(T,g,bark,(x,y,z,i) => .86 + .15*Math.sin(i * 5 + y*.8) + .08 * Math.cos(9*x+z));
    wood.push(g);
  }
  branch(at(-.4),at(fork),base,radius,18);
  branch(at(fork),at(h),radius,.035,12);
  for (let i=0; i<7; i++) {
    const a = i*spiral, l = base*(1.6+rng());
    branch(at(.6),new V(l*Math.cos(a),-.13,l*Math.sin(a)),base*.54,.055,7);
  }
  if (birch) for(let i=0;i<36;i++) {
    const y = .2+i*.19, r = y<fork ? base+(radius-base)*(y+.4)/(fork+.4) : radius+(.035-radius)*(y-fork)/(h-fork);
    const mark = new T.CylinderGeometry(r+.005,r+.006,.018+rng()*.065,6,1,true,rng()*tau,.3+rng()*1.7);
    if(!far) wood.push(tint(T,mark.translate(...at(y).toArray()),0x473e36,1));
  }
  const count = pine ? 57 : birch ? 14 : 17;
  for(let i=0;i<count;i++) {
    const t=i/count, a=i*spiral+rng()*.43;
    const y = pine ? 2.85+t*9.65 : birch ? 3.65+t*4.65 : 2.72+t*4.55;
    const len = (pine ? 2.27*(1-t)+.21 : birch ? 1.32-.8*t*t : 2.48-1.6*t*t) * (.79+.28*rng());
    const rise = pine ? -.25+rng()*.44 : 1.37+rng()*.79;
    const start=at(y), mid=start.clone().add(new V(Math.cos(a)*len*.53,rise*.46,Math.sin(a)*len*.53));
    const point = (angle,up) => mid.clone().add(new V(Math.cos(angle)*len*.51,rise*.54+up,Math.sin(angle)*len*.51));
    const end = point(a+.25,0), thick=(pine ? .063 : birch ? .078:.172)*(1-.7*t);
    if(!far || !pine) {
      branch(start,mid,thick,thick*.69,8);
      branch(mid,end,thick*.7,.015,6);
    }
    const r = pine ? .71*(1-t)+.29 : birch ? .42+rng()*.3 : .70+rng()*.62;
    tips.push([end,r,pine?r*.52:birch?r*1.35:r*.78]);
    if(!pine){
      const other = point(a-.69,rng()*.84-.25);
      branch(mid,other,thick*.58,.017,6);
      tips.push([other,r*.78,r*.78]);
    } else tips.push([mid,r*.94,r*.74]);
  }
  tips.push([at(h),pine ? .4:birch ? .77:1.26,pine ? .84:1.05]);
  const mitte = tips.reduce((v,[p]) => v.add(p), new V()).divideScalar(tips.length);
  const wahl = far && pine ? tips.filter((_,i) => i % 2 === 0).map(([p,r,ry]) => [p,r*1.35,ry]) : tips;
  const krone = laubGeometrie(T, rng, wahl, mitte, name, far ? (pine ? 2 : 3) : pine ? 5 : 10, far ? 1.25 : pine ? 1.2 : .95, birch ? 1.1 : pine ? 1.25 : 1.05);
  return group(T,mesh,name,[
    [merge(T,wood,{normals:'glatt'}),toon(0xffffff,{vertexColors:true,surf:'rinde',kachel:birch?.5:.9,staerke:birch?.5:1.2,farbe:birch?.35:.9,roughness:.95})],
    [krone,laubMaterial(T)],
  ]);
}
export function buildOakTree(ctx) { return tree(ctx,'Eiche',.55,.32,4.2,8.35,0x5a5146,0x597539); }
export function buildPineTree(ctx) { return tree(ctx,'Kiefer',.42,.16,3.8,12.32,0x5e4c3e,0x315640); }
export function buildBirchTree(ctx) { return tree(ctx,'Birke',.24,.17,4,8.85,0xdedacc,0x849949); }

export function buildBush({ THREE:T, toon, mesh, rng, far=false }) {
  // Mehrere ungleich hohe Triebe statt einer Kugel; unten bis zum Boden belaubt, oben lockere Spitzen
  const tips=[], lappen=4+Math.floor(rng()*3), schief=rng()*tau;
  for(let i=0;i<lappen;i++) {
    const a=schief+i*tau/lappen+rng()*.7, R=.25+rng()*.55, hoch=.55+rng()*.85, x=Math.cos(a)*R, z=Math.sin(a)*R*.8;
    tips.push([new T.Vector3(x,hoch*.32,z),.40+rng()*.12,.34],[new T.Vector3(x*.8,hoch*.78,z*.8),.30+rng()*.12,.36]);
    if(rng()<.6) tips.push([new T.Vector3(x*1.05+.1*rng(),hoch*1.08,z),.18+rng()*.08,.24]);
  }
  tips.push([new T.Vector3(0,.42,0),.5,.45]);
  return group(T,mesh,'Busch',[[laubGeometrie(T,rng,tips,new T.Vector3(0,.3,0),'Busch',far?3:7,far?1.3:1.0,1.0),laubMaterial(T)]]);
}

// Abgerundete Bruchflächen mit schrägen Sedimentschichten. Gleiche Punkte
// benachbarter Würfelseiten erhalten exakt dieselbe Verformung.
function stones({THREE:T,toon,mesh,rng,far=false,gestein},large) {
  const { farbe=0x89857a, flechten=1 } = gestein || {};
  function block(r,sy,x,z,segments) {
    const n=far?4:segments, g=new T.BoxGeometry(2,2,2,n,n,n);
    const p=g.attributes.position, phase=rng()*tau, angle=rng()*tau;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i);
      const norm=Math.hypot(a,b,c);
      const wave=Math.sin(4*a+phase+2*c)*.074 + .042*Math.sin(11*b+3*c+phase)+.019*Math.sin(22*a-13*c+7*b);
      const k=.23+.77/norm+wave;
      p.setXYZ(i,(a*k+.19*b)*r,(b*k+.13*a-.07*c+.39)*sy*r,c*k*r*.84);
    }
    tint(T,g,farbe,(a,b,c)=>{
      const layer=b/r*17-a/r*3+phase;
      return .85+.15*Math.sin(layer)+.12*Math.cos(3*layer)+.12*b/r;
    });
    const color=g.attributes.color;
    for(let i=0;i<p.count;i++) {
      const lichen=Math.sin(6*p.getX(i)/r+phase)+Math.sin(7*p.getZ(i)/r);
      if(p.getY(i)>r*sy*(.83+.24*lichen)) color.setXYZ(i,color.getX(i)*(1-.28*flechten),color.getY(i)*(1-.22*flechten),color.getZ(i)*(1-.50*flechten));
    }
    return g.rotateY(angle).translate(x,0,z);
  }
  const pieces=large?[block(2.1,1,0,0,18),block(1,.75,1.8,.9,10),block(.5,.7,-1.6,1.3,6)]
    :[block(.45,.75,0,0,18),block(.18,.7,.45,.2,10)];
  return group(T,mesh,large?'Großer Fels':'Kleiner Stein',[[merge(T,pieces,{normals:'glatt'}),toon(0xffffff,{vertexColors:true,surf:'fels',kachel:large?.3:.9,staerke:1.3,roughness:.92})]]);
}
export function buildRockLarge(ctx) { return stones(ctx,true); }
export function buildRockSmall(ctx) { return stones(ctx,false); }

// ---------- Kleinzeug ----------

/** Spitzer, gebogener Halm aus 3 Dreiecken (Halme stehen gekreuzt im Büschel). */
function blade(THREE, rng, x, z, h, w, ang, bend) {
  const dx = Math.cos(ang), dz = Math.sin(ang);     // Biegerichtung
  const px = -dz * w / 2, pz = dx * w / 2;          // Breitenrichtung
  const midH = h * 0.55, mb = bend * 0.35;
  const v = [
    [x - px, 0, z - pz], [x + px, 0, z + pz],
    [x - px * 0.6 + dx * mb, midH, z - pz * 0.6 + dz * mb], [x + px * 0.6 + dx * mb, midH, z + pz * 0.6 + dz * mb],
    [x + dx * bend, h, z + dz * bend],
  ];
  const tri = [0, 1, 3, 0, 3, 2, 2, 3, 4];
  const pos = new Float32Array(tri.length * 3);
  tri.forEach((k, i) => pos.set(v[k], i * 3));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return tint(THREE,g,0x91aa52,(_,y) => .25 + .92*y/h);
}

export function buildFlowers({ THREE, toon, palette, mesh, rng }) {
  const stems = [], heads = [];
  const colors = [[1, 1, 0.96], [1, 0.85, 0.25], [0.65, 0.45, 0.85]];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.5, r = 0.06 + rng() * 0.12;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = 0.25 + rng() * 0.15;
    const tilt = 0.04 + rng() * 0.05;
    const tx = x + Math.cos(a) * tilt, tz = z + Math.sin(a) * tilt;
    stems.push(blade(THREE, rng, x, z, h, 0.012, a, tilt));
    for(let j=0;j<6;j++) {
      const petal = new THREE.SphereGeometry(.026,6,4).scale(.49,.16,1)
        .rotateX(-.32).translate(0,.012,.029).rotateY(a+j*tau/6).translate(tx,h,tz);
      heads.push(tint(THREE,petal,new THREE.Color(...colors[i%3]),(_,y)=>.64+18*(y-h)));
    }
    const center = new THREE.OctahedronGeometry(0.018, 0);
    center.translate(tx, h + 0.012, tz);
    const cc = new Float32Array(center.getAttribute('position').count * 3);
    const cCol = i % 3 === 1 ? [0.85, 0.5, 0.15] : [1, 0.82, 0.2];
    for (let k = 0; k < cc.length; k += 3) cc.set(cCol, k);
    center.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    heads.push(center);
  }
  // ein paar Blätter am Boden
  for (let i = 0; i < 4; i++) {
    const a = rng() * 6.28;
    stems.push(blade(THREE, rng, Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.14, 0.07, a, 0.12));
  }
  return group(THREE, mesh, 'Blumen', [
    [merge(THREE, stems, { normals: 'up' }), toon(0xffffff, { vertexColors:true, side: THREE.DoubleSide })],
    [merge(THREE, heads), toon(0xffffff, { vertexColors: true })],
  ], { shadows: false });
}

export function buildGrassTuft({ THREE, toon, palette, mesh, rng }) {
  const blades=[];
  for(let i=0;i<15;i++) {
    const a=i*spiral+rng()*.45, r=.12*rng();
    blades.push(blade(THREE,rng,Math.cos(a)*r,Math.sin(a)*r,.29+rng()*.36,.015+rng()*.022,a,.08+rng()*.24));
  }
  return group(THREE,mesh,'Grasbüschel',[
    [merge(THREE,blades,{normals:'up'}),toon(0xffffff,{vertexColors:true,side:THREE.DoubleSide})],
  ],{shadows:false});
}
