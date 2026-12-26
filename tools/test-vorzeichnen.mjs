// Vorzeichnen beim Laden: je Shader-Bauart genau ein Stellvertreter, danach ist die Szene wie vorher, und alle Gleiter teilen sich wenige Shader.
import assert from 'node:assert/strict'; import * as THREE from 'three';
import { sichtbarFuer, vertreter } from '../src/render/vorzeichnen.js';
import { gewebe, gewebeProben } from '../src/vehicles/schirm.js';

const szene = new THREE.Scene(), haus = new THREE.Group(), geo = new THREE.BoxGeometry(), rot = new THREE.MeshStandardMaterial(), blau = new THREE.MeshStandardMaterial();
const netz = (m, wo = haus) => { const o = new THREE.Mesh(geo, m); wo.add(o); return o; };
haus.visible = false; szene.add(haus); const a = netz(rot), b = netz(rot), c = netz(blau), kisten = new THREE.InstancedMesh(geo, rot, 3); haus.add(kisten); const schatten = netz(rot); schatten.castShadow = true; c.visible = false;
const l = vertreter([szene]); assert.deepEqual(new Set(l), new Set([a, c, kisten, schatten])); assert.ok(!l.includes(b));
assert.equal(sichtbarFuer(l, () => { assert.ok(haus.visible && c.visible && !c.frustumCulled); return 7; }), 7);
assert.deepEqual([haus.visible, a.visible, c.visible, c.frustumCulled, szene.visible], [false, true, false, true, true]);
assert.throws(() => sichtbarFuer(l, () => { throw new Error('Absturz'); })); assert.deepEqual([haus.visible, c.visible], [false, false]);

// Durchlass und Raster dürfen keine eigenen Shader ergeben, der Anteil des Lichts muss trotzdem je Stoff ankommen
const x = gewebe('test-x', { durch: 0.2, kaestchen: 0.01 }), y = gewebe('test-y', { durch: 0.9, kaestchen: 0.02 }); assert.equal(x.customProgramCacheKey(), y.customProgramCacheKey());
const bau = m => { const s = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader }; m.onBeforeCompile(s); return s; }, sx = bau(x), sy = bau(y);
assert.equal(sx.fragmentShader, sy.fragmentShader); assert.notEqual(sx.uniforms.uDurch.value, sy.uniforms.uDurch.value); assert.match(sx.fragmentShader, /uniform float uDurch,uRaster;/);
assert.equal(new Set(gewebeProben().map(m => [m.material.customProgramCacheKey(), !!m.material.map, m.material.vertexColors].join())).size >= 8, true);
console.log('OK · Vorzeichnen');
