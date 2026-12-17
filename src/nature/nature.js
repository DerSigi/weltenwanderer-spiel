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
function merge(THREE, geos, { normals = 'flat' } = {}) {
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
function limb(THREE, r0, r1, a, b, seg = 6) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  g.applyQuaternion(q);
  g.translate(a.x, a.y, a.z);
  return g;
}

function group(THREE, mesh, name, parts, { shadows = true } = {}) {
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
function tint(T, geo, hex, shade) {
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

// Gebogene Blattbüschel mit gefalteten Blattspreiten an den äußeren Trieben.
function spray(T, rng, parts, tip, radius, height, color, far, pine = false) {
  const geo = blob(T, rng, radius, 0, 0, 0, { detail: far || pine ? 0 : 1, sy: height / radius, amt: .21 });
  tint(T, geo, color, (x,y) => .81 + .3 * y / height + .09 * Math.sin(x * 13));
  parts.push(geo.translate(...tip.toArray()));
  if (far) return;
  const verts = [], colors = [], c = new T.Color(color);
  for (let i = 0; i < (pine ? 40 : 92); i++) {
    const a = i * spiral, y = 2 * rng() - 1, s = Math.sqrt(1 - y*y);
    const dir = new T.Vector3(Math.cos(a)*s*radius, y*height, Math.sin(a)*s*radius);
    const side = new T.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(radius * (.04 + rng() * .076));
    const stem = tip.clone().addScaledVector(dir, .68);
    const end = tip.clone().addScaledVector(dir, 1.04 + rng() * .26);
    end.y -= height * (pine ? .81 : .17);
    const mid = stem.clone().lerp(end, .55);
    mid.y += height * .17;
    const left = mid.clone().sub(side), right = mid.clone().add(side);
    const tone = .88 + y * .21 + rng() * .34;
    for (const v of [stem,left,end,stem,end,right]) {
      verts.push(v.x,v.y,v.z);
      colors.push(...c.clone().multiplyScalar(tone * (v === stem ? .54 : v === end ? 1.38 : 1)).toArray());
    }
  }
  parts.push(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(verts,3))
    .setAttribute('color',new T.Float32BufferAttribute(colors,3)));
}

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
    const r = pine ? .71*(1-t)+.29 : birch ? .48+rng()*.22 : .91+rng()*.42;
    tips.push([end,r,pine?r*.52:birch?r*1.35:r*.78]);
    if(!pine){
      const other = point(a-.69,rng()*.84-.25);
      branch(mid,other,thick*.58,.017,6);
      tips.push([other,r*.78,r*.78]);
    } else tips.push([mid,r*.94,r*.74]);
  }
  tips.push([at(h),pine ? .4:birch ? .77:1.26,pine ? .84:1.05]);
  for(const [i,[tip,r,ry]] of tips.entries()) {
    if (far && pine && i % 2) continue;
    const color=new T.Color(leaf).multiplyScalar(.62+.52*tip.y/h+rng()*.18);
    spray(T,rng,leaves,tip,far && pine ? r*1.35 : r,ry,color,far,pine);
  }
  return group(T,mesh,name,[
    [merge(T,wood),toon(0xffffff,{vertexColors:true})],
    [merge(T,leaves,{normals:'up'}),toon(0xffffff,{vertexColors:true,side:T.DoubleSide})],
  ]);
}
export function buildOakTree(ctx) { return tree(ctx,'Eiche',.55,.32,4.2,8.35,0x635043,0x597539); }
export function buildPineTree(ctx) { return tree(ctx,'Kiefer',.42,.16,3.8,12.32,0x674a38,0x315640); }
export function buildBirchTree(ctx) { return tree(ctx,'Birke',.24,.17,4,8.85,0xdedacc,0x849949); }

export function buildBush({ THREE:T, toon, mesh, rng, far=false }) {
  const leaves=[], berries=[];
  for(let i=0;i<11;i++) {
    const a=i*spiral, r=.58*Math.sqrt(i/11);
    const tip=new T.Vector3(Math.cos(a)*r,.82-r*.7,Math.sin(a)*r);
    spray(T,rng,leaves,tip,.45,.43,i%2 ? 0x4b682e : 0x607d3e,far);
    const b=tip.clone().add(new T.Vector3(Math.cos(a)*.37,.19,Math.sin(a)*.37));
    if (!far) for(let j=0;j<3;j++) berries.push(new T.SphereGeometry(.034,6,4).translate(b.x+.05*Math.sin(j*2),b.y-.05*j,b.z+.05*Math.cos(j*2)));
  }
  return group(T,mesh,'Busch',[[merge(T,leaves,{normals:'up'}),toon(0xffffff,{vertexColors:true,side:T.DoubleSide})],...far ? [] : [[merge(T,berries),toon(0x922d29)]]]);
}

// Abgerundete Bruchflächen mit schrägen Sedimentschichten. Gleiche Punkte
// benachbarter Würfelseiten erhalten exakt dieselbe Verformung.
function stones({THREE:T,toon,mesh,rng,far=false},large) {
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
    tint(T,g,0x89857a,(a,b,c)=>{
      const layer=b/r*17-a/r*3+phase;
      return .85+.15*Math.sin(layer)+.12*Math.cos(3*layer)+.12*b/r;
    });
    const color=g.attributes.color;
    for(let i=0;i<p.count;i++) {
      const lichen=Math.sin(6*p.getX(i)/r+phase)+Math.sin(7*p.getZ(i)/r);
      if(p.getY(i)>r*sy*(.83+.24*lichen)) color.setXYZ(i,color.getX(i)*.56,color.getY(i)*.81,color.getZ(i)*.38);
    }
    return g.rotateY(angle).translate(x,0,z);
  }
  const pieces=large?[block(2.1,1,0,0,18),block(1,.75,1.8,.9,10),block(.5,.7,-1.6,1.3,6)]
    :[block(.45,.75,0,0,18),block(.18,.7,.45,.2,10)];
  return group(T,mesh,large?'Großer Fels':'Kleiner Stein',[[merge(T,pieces),toon(0xffffff,{vertexColors:true})]]);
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
