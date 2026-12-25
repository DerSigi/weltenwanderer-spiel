// Portal zwischen den Welten: leuchtender Ring mit wirbelndem Spiegel darin, auf Wunsch mit dem Bild der Welt dahinter. Braucht nur three.js,
// keine Lichtquelle, zwei Zeichenaufrufe (mit Funken drei). Steht für Hauptmenü, Rundenstart, Händler, Beuteportale und Rückkehrstationen.
//   const p = createPortal({ farbe: '#6fe0cf', breite: 2.2, hoehe: 3 }); scene.add(p); p.position.set(x, bodenhoehe, z); je Bild p.update(sekunden);
// Der Ursprung liegt unten in der Mitte auf dem Boden, die Öffnung schaut nach +Z und ist von beiden Seiten zu sehen.
import * as THREE from 'three';

const RAUSCH = `float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15; }`;
const RAND = 1.42; // die Fläche ist größer als der Ring, damit der Schein ausläuft

/** farbe = Licht (Zahl oder '#rrggbb', z. B. welt(id).licht) · breite, hoehe = Öffnung in Metern · bild = Textur der Welt dahinter · funken = Zahl der Teilchen
 *  offen = 0 (zu) … 1 (offen) · hell = Leuchtkraft (HDR, das Spiel macht daraus den Schein) */
export function createPortal({ farbe = 0x6fe0cf, breite = 2.2, hoehe = 3, bild = null, funken = 60, offen = 1, hell = 1 } = {}) {
  const g = new THREE.Group(); g.name = 'portal';
  const U = { uT: { value: 0 }, uF: { value: new THREE.Color(farbe) }, uO: { value: offen }, uH: { value: hell }, uB: { value: bild }, uMit: { value: bild ? 1 : 0 }, uV: { value: new THREE.Vector2(breite, hoehe) }, uBa: { value: 16 / 9 }, uG: { value: breite } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 q; varying vec3 b; void main(){ q=(uv-.5)*2.0*' + RAND.toFixed(2) + '; vec4 p=modelViewMatrix*vec4(position,1.0); b=normalize((vec4(p.xyz,0.0)*viewMatrix).xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying vec2 q; varying vec3 b; uniform float uT,uO,uH,uMit,uBa; uniform vec3 uF; uniform vec2 uV; uniform sampler2D uB; ${RAUSCH}
    void main(){
      float a=atan(q.x,q.y), r=length(q), o=max(uO,.001);
      vec2 kr=vec2(cos(a),sin(a));                                   // Rauschen auf dem Kreis, sonst sieht man die Naht
      float w=fbm(kr*2.2+vec2(uT*.35,-uT*.22))-.46, zack=fbm(kr*5.5-vec2(uT*.9,uT*.4))-.46;
      float R=o*(1.0+w*.10+zack*.035), d=r-R;                          // Abstand zum Ring
      float innen=smoothstep(.02,-.03,d);
      // Spiegel: Wirbel, der nach innen läuft
      float s=a*1.0+2.6/(r+.45)-uT*.35; vec2 z=vec2(cos(s),sin(s))*r*1.7; float wi=fbm(z+vec2(uT*.10,0.0)), wj=fbm(z*2.3-vec2(0.0,uT*.16)+wi*1.6);
      vec3 tief=uF*uF*.035+vec3(.003,.007,.010), c=mix(tief,uF*.55,pow(wj,2.6)*1.5*smoothstep(.0,1.0,r/o)); 
      if(uMit>.5){ // Blick in die Welt, am Rand vom Wirbel verzogen
        vec2 v=q*.5*vec2(uV.x/uV.y,1.0)/uBa*vec2(1.0,uBa)+b.xy*-.16; float rand=smoothstep(.35,1.0,r/o); v+=(vec2(wi,wj)-.4)*.11*rand; v=clamp(v*.92+.5,.01,.99);
        vec3 t=texture2D(uB,v).rgb; t=pow(t,vec3(2.0))*1.15; c=mix(t,c+uF*.10*wj,smoothstep(.55,1.02,r/o)*.85); c+=uF*pow(max(wj-.42,0.0),2.0)*1.4*rand; }
      float ring=exp(-abs(d)*62.0)*(1.0+zack*2.2), hof=exp(-max(d,0.0)*7.5)*.34*step(-.02,d), saum=exp(d*9.0)*.75*innen;
      float strahl=pow(max(fbm(kr*7.0+uT*.12)-.28,0.0)*1.9,2.0)*exp(-max(d,0.0)*5.0)*step(0.0,d)*.5;
      vec3 licht=(uF*3.2+vec3(1.1))*ring*2.0+uF*(saum*(.5+wj)+hof+strahl); float kante=smoothstep(${RAND.toFixed(2)},1.12,max(abs(q.x),abs(q.y))), auf=smoothstep(0.0,.12,uO);
      float al=innen*auf; gl_FragColor=vec4((c*innen+licht*uH*kante)*auf,al);
    }` });
  const flaeche = new THREE.Mesh(new THREE.PlaneGeometry(breite * RAND, hoehe * RAND), mat); flaeche.position.y = hoehe / 2; flaeche.renderOrder = 4; flaeche.castShadow = false; g.add(flaeche);
  // Schein auf dem Boden davor und dahinter
  const bodenMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: U,
    vertexShader: 'varying vec2 q; void main(){ q=(uv-.5)*2.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec2 q; uniform float uO,uT,uH; uniform vec3 uF; void main(){ float r=length(q*vec2(1.0,.9)); gl_FragColor=vec4(uF*pow(max(1.0-r,0.0),2.4)*.34*uO*uH*(.92+.08*sin(uT*2.3)),1.0); }' });
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(breite * 2.6, breite * 2.6).rotateX(-Math.PI / 2), bodenMat); boden.position.y = 0.02; boden.renderOrder = 3; g.add(boden);
  if (funken) {
    const n = funken, sa = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const h = (k) => { const s = Math.sin((i + 1) * k) * 43758.5; return s - Math.floor(s); }; sa.set([h(12.9), h(78.2), h(37.7)], i * 3); }
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sa, 3)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, hoehe / 2, 0), hoehe * 1.2);
    const pt = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
      vertexShader: `uniform float uT,uO; uniform vec2 uV; varying float k; void main(){ float l=fract(uT*(.10+.12*position.y)+position.x), w=position.x*6.283+uT*(.25+.3*position.z)+l*.9; float r=(1.0+(1.0-l)*.05+l*l*.42*(position.z*1.3-.35))*uO;
        vec3 p=vec3(sin(w)*r*uV.x*.5,uV.y*.5+cos(w)*r*uV.y*.5+l*l*.25,(position.y-.5)*l*uV.x*.7); vec4 v=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*v; k=smoothstep(0.0,.08,l)*(1.0-l)*uO; gl_PointSize=clamp(projectionMatrix[1][1]*(6.0+10.0*position.z)/-v.z,1.0,9.0); }`,
      fragmentShader: 'varying float k; uniform vec3 uF; uniform float uH; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4((uF*2.4+.6)*smoothstep(.5,.05,r)*k*uH,1.0); }' })); pt.renderOrder = 5; g.add(pt);
  }
  /** t = Sekunden (darf groß sein) */
  g.update = (t) => { U.uT.value = t % 3600; };
  const ziel = new THREE.Color(farbe);
  /** Etwas ändern: { farbe, offen, hell, bild }. Farben wechseln sofort, wer überblenden will, ruft es je Bild mit Zwischenwerten auf. */
  g.setze = ({ farbe: f, offen: o, hell: h, bild: b } = {}) => { if (f != null) U.uF.value.copy(ziel.set(f)); if (o != null) { U.uO.value = Math.max(0, o); g.visible = o > 0.002; } if (h != null) U.uH.value = h; if (b !== undefined) { U.uB.value = b; U.uMit.value = b ? 1 : 0; const i = b?.image; if (i?.width) U.uBa.value = i.width / i.height; } };
  g.offen = () => U.uO.value;
  g.dispose = () => { g.removeFromParent(); g.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); };
  if (bild) g.setze({ bild }); g.visible = offen > 0.002; return g;
}
