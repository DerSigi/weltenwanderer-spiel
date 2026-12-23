// Sichtbare Dinge der Spielarten in der Welt: Flaggen, Zonen (Hügel, Punkte A/B/C) und Erkennungsmarken.
import * as THREE from 'three';
import { raubWelt } from './geldraubClient.js';
import { toon, mesh } from '../world/materials.js';

const NEUTRAL = 0xd8d2c4;
/** Farbiger Bodenring mit weichem Lichtschleier nach oben. */
export function ring(r) {
  const g = new THREE.Group(), u = { f: { value: new THREE.Color(NEUTRAL) }, k: { value: 0 }, t: { value: 0 } };
  const leucht = (frag, seite = THREE.DoubleSide) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: seite, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: 'varying vec2 q; varying vec3 o; void main(){ q=uv; o=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'uniform vec3 f; uniform float k,t; varying vec2 q; varying vec3 o; void main(){' + frag + '}' });
  const boden = new THREE.Mesh(new THREE.RingGeometry(r - 0.16, r, 72).rotateX(-Math.PI / 2), leucht('float w=atan(o.z,o.x)/6.2832+.5; gl_FragColor=vec4(f*(k>0.0&&w<k?1.5:.55),1.0);')); boden.position.y = 0.05;
  const wand = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.5, 72, 1, true).translate(0, 0.75, 0), leucht('gl_FragColor=vec4(f*pow(1.0-q.y,2.2)*(.20+.05*sin(t*2.0)),1.0);')); wand.position.y = 0.04;
  g.add(boden, wand); g.userData = { u }; g.traverse(o => { o.renderOrder = 4; }); return g;
}
function flaggenmodell(farbe) {
  const g = new THREE.Group(), stange = mesh(new THREE.CylinderGeometry(0.022, 0.026, 2.5, 10).translate(0, 1.25, 0), toon(0x8d9296, { metalness: 0.8, roughness: 0.4 }));
  const knauf = mesh(new THREE.SphereGeometry(0.045, 12, 8).translate(0, 2.52, 0), stange.material);
  const geo = new THREE.PlaneGeometry(1.15, 0.72, 14, 6).translate(0.6, 2.08, 0), tuch = mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color(farbe).multiplyScalar(0.42), roughness: 0.9, side: THREE.DoubleSide }));
  const basis = geo.attributes.position.array.slice(); g.add(stange, knauf, tuch);
  g.userData.weht = (t) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = basis[i * 3], y = basis[i * 3 + 1]; p.setZ(i, Math.sin(x * 5.2 - t * 6 + y) * 0.09 * x); p.setY(i, y - x * x * 0.07 + Math.sin(x * 3 - t * 5) * 0.015 * x); } p.needsUpdate = true; geo.computeVertexNormals(); };
  return g;
}
const markeGeo = new THREE.CapsuleGeometry(0.075, 0.09, 4, 12).scale(1, 1, 0.14);

/** farbe(team) → CSS-Farbe aus Sicht des Spielers (0 = niemand). */
export function createModusWelt(scene, farbe) {
  const gruppe = new THREE.Group(); gruppe.name = 'Spielart'; scene.add(gruppe);
  const flaggen = new Map(), marken = new Map(); let huegel = null, orte = [], raub = null;
  const weg = (o) => { gruppe.remove(o); o.traverse(m => { if (m.geometry && m.geometry !== markeGeo) m.geometry.dispose(); if (m.material?.isShaderMaterial) m.material.dispose(); }); };
  const leeren = () => { for (const o of [...gruppe.children]) weg(o); flaggen.clear(); marken.clear(); huegel = null; orte = []; raub = null; };
  const stelle = (o, p, dy = 0) => o.position.set(p[0], p[1] + dy, p[2]);
  return {
    leeren,
    aufbauen(m) {
      leeren();
      for (const f of m.flaggen || []) { const g = flaggenmodell(farbe(f.team)), s = ring(1.1); s.userData.u.f.value.set(farbe(f.team)); stelle(s, f.p); gruppe.add(g, s); flaggen.set(f.team, g); }
      if (m.raub) { raub = raubWelt(m.raub, ring); gruppe.add(raub); }
      if (m.huegel) { huegel = ring(m.huegel.p[3]); huegel.userData.r = m.huegel.p[3]; gruppe.add(huegel); }
      orte = (m.orte || []).map(o => { const g = ring(o.p[3]); stelle(g, o.p); gruppe.add(g); return g; });
      for (const k of m.marken || []) this.marke(k);
    },
    marke(k) {
      const g = new THREE.Group(), u = mesh(markeGeo, toon(0xb9bdc0, { metalness: 0.9, roughness: 0.3 })), s = ring(0.42); u.position.y = 0.75; u.scale.setScalar(1.7);
      s.userData.u.f.value.set(farbe(k.team)); g.add(u, s); g.userData.platte = u; stelle(g, k.p); gruppe.add(g); marken.set(k.id, g);
    },
    markeWeg(id) { const g = marken.get(id); if (g) { weg(g); marken.delete(id); } },
    /** traeger(id) → Position der Person, die eine Flagge trägt (oder null, wenn man es selbst ist). */
    update(t, m, traeger) {
      for (const f of m.flaggen || []) {
        const g = flaggen.get(f.team), q = f.st === 'weg' ? traeger(f.by) : null; g.visible = f.st !== 'weg' || !!q; if (!g.visible) continue;
        if (q) { g.position.set(q.x + Math.sin(q.yaw) * 0.22, q.y + 0.75, q.z + Math.cos(q.yaw) * 0.22); g.rotation.set(0, q.yaw, 0); g.rotateX(0.22); g.scale.setScalar(0.8); }
        else { stelle(g, f.p); g.rotation.set(f.st === 'liegt' ? 0.5 : 0, 0.6, 0); g.scale.setScalar(1); }
        g.userData.weht(t);
      }
      raub?.userData.update(t, m.raub, traeger);
      if (huegel) {
        const h = m.huegel; if (huegel.userData.r !== h.p[3]) { weg(huegel); huegel = ring(h.p[3]); huegel.userData.r = h.p[3]; gruppe.add(huegel); }
        stelle(huegel, h.p); const u = huegel.userData.u; u.t.value = t; u.f.value.set(h.streit && Math.sin(t * 8) > 0 ? '#ffffff' : farbe(h.team));
      }
      orte.forEach((g, i) => { const o = m.orte[i], u = g.userData.u; u.t.value = t; u.k.value = o.k; u.f.value.set(farbe(o.k > 0 && Math.sin(t * 7) > 0 ? o.von : o.team)); });
      for (const g of marken.values()) { const p = g.userData.platte; p.rotation.y = t * 1.8; p.position.y = 0.75 + Math.sin(t * 2.2) * 0.06; }
    },
  };
}
