// Kleine Fasen fangen Streiflicht. Das Außenmaß bleibt auf allen Achsen erhalten.
export function bevel(T, w, h, d, radius = .018) {
  const r = Math.min(radius, Math.min(w,h,d) * .28);
  const g = new T.BoxGeometry(w,h,d,3,3,3);
  const pos = g.attributes.position, normal = g.attributes.normal;
  const half = [w/2,h/2,d/2];
  const v = new T.Vector3(), core = new T.Vector3();
  for (let i=0; i<pos.count; i++) {
    v.fromBufferAttribute(pos,i);
    for (let k=0;k<3;k++) {
      const t = v.getComponent(k);
      const sign = Math.sign(t);
      core.setComponent(k,sign*(half[k]-r));
      v.setComponent(k,Math.abs(t) > half[k]*.8 ? sign : 0);
    }
    v.normalize();
    normal.setXYZ(i,v.x,v.y,v.z);
    core.addScaledVector(v,r);
    pos.setXYZ(i,core.x,core.y,core.z);
  }
  return g;
}

// Auch vor der Umstellung auf PBR ohne unbekannte Materialparameter laden.
export function surface(toon, color, metalness, roughness, opts) {
  const base = toon(color, opts);
  return base.isMeshStandardMaterial ? toon(color,{metalness,roughness,...opts}) : base;
}
