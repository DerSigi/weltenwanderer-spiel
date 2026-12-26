// Was in der Luft treibt: Blütenblätter in Himeji, Staub in der Wüste, Schneeflocken im Norden (Auswahl je Karte in stimmung.js, `luft`).
// Ein Zeichenaufruf, bewegt wird alles im Vertex-Shader: Die Teilchen füllen einen Würfel um die Kamera und kommen auf der anderen Seite wieder herein.
// Fairness: nichts ist größer als ein Blatt, direkt vor dem Auge und in der Ferne ist alles ausgeblendet, unter Dächern auch.
import * as THREE from 'three';
import { LICHT } from './himmel.js';

const MAX = 480, WEITE = 17, ARTEN = { staub: 0, schnee: 1, blatt: 2 };
export function createLuft(scene) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const s = new Float32Array(MAX * 4); let z = 9; for (let i = 0; i < s.length; i++) { z = (z * 48271) % 2147483647; s[i] = z / 2147483647; } g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = 0;
  const U = { ...LICHT, uZ: { value: 0 }, uArt: { value: 0 }, uGross: { value: 0.02 }, uDa: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uHoehe: { value: 720 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aS; uniform float uZ,uArt,uGross,uDa,uHoehe; uniform vec3 uA,uB,uSonneR,uSonneF,uHimmelF; varying vec2 vQ; varying vec4 vF;
      void main(){ float B=${WEITE.toFixed(1)}, t=uZ*(.75+aS.w*.5); vec3 v=uArt<.5?vec3(.35,.03,.22):uArt<1.5?vec3(.5,-.85,.3):vec3(.75,-.62,.35);
        vec3 p=aS.xyz*B+v*t; p+=vec3(sin(t*1.1+aS.x*40.),.45*sin(t*1.7+aS.y*40.),cos(t*.9+aS.z*40.))*(uArt>1.5?.55:.28); p=cameraPosition+mod(p-cameraPosition,B)-B*.5;
        vec4 mv=viewMatrix*vec4(p,1.); float d=length(mv.xyz), s=uGross*(.65+aS.w*.7), px=d*2./(uHoehe*projectionMatrix[1][1]), k=min(1.,s/(px*.8)); s=max(s,px*.8); vQ=position.xy; vec2 q=position.xy; float l;
        if(uArt>1.5){ float a=t*2.3+aS.y*30., b=t*1.4+aS.z*30.; vec3 X=vec3(cos(b),sin(b)*sin(a),sin(b)*cos(a)), Y=vec3(0.,cos(a),-sin(a)); mv.xyz+=(viewMatrix*vec4(X*q.x*.7+Y*q.y,0.)).xyz*s; l=.35+.65*abs(dot(normalize(cross(X,Y)),uSonneR)); }
        else { mv.xy+=q*s; l=.4+.6*pow(max(dot(normalize(p-cameraPosition),uSonneR),0.),3.)*(uArt<.5?2.6:1.); }
        vF=vec4(mix(uA,uB,step(.5,aS.y))*(uHimmelF*.7+uSonneF*l),uDa*k*smoothstep(1.1,2.6,d)*smoothstep(B*.5,B*.32,d)*(uArt<.5?.55:.9)); gl_Position=vF.a<.01?vec4(2.,2.,2.,1.):projectionMatrix*mv; }`,
    fragmentShader: `uniform float uArt; varying vec2 vQ; varying vec4 vF; void main(){ float r=length(vQ), a=uArt>1.5?smoothstep(1.,.82,length(vec2(vQ.x/(.35+.6*sqrt(clamp(vQ.y*.5+.5,0.,1.))),vQ.y))):smoothstep(1.,.2,r); if(a<.02) discard; gl_FragColor=vec4(vF.rgb,vF.a*a); }` });
  const netz = new THREE.Mesh(g, m); netz.frustumCulled = false; netz.renderOrder = 8; netz.visible = false; scene.add(netz);
  let zahl = 0, dach = 0, unter = false;
  return {
    netz,
    setze(l, sparsam = false) { zahl = l ? Math.min(MAX, Math.round(l.zahl * (sparsam ? 0.4 : 1))) : 0; g.instanceCount = zahl; if (!l) return; U.uArt.value = ARTEN[l.art]; U.uGross.value = l.gross; U.uA.value.set(l.farben[0]); U.uB.value.set(l.farben[1]); },
    /** dachUeber(kamera) → Höhe des Dachs oder null, wird nur viermal je Sekunde gefragt. */
    update(dt, kamera, dachUeber, hoehe) {
      if (!zahl) { netz.visible = false; return; } dach -= dt; if (dach <= 0) { dach = 0.25; unter = !!dachUeber && dachUeber(kamera.position) !== null; }
      U.uDa.value += ((unter ? 0 : 1) - U.uDa.value) * Math.min(1, dt * 3); U.uZ.value += dt; U.uHoehe.value = hoehe; netz.visible = U.uDa.value > 0.02;
    },
  };
}
