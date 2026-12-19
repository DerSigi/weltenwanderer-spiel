// Eine kachelbare Detailkarte mit getrennten Kanälen für Halme, Kies und
// Holzmaserung. Mipmaps filtern strukturierten Boden auch in flachen Winkeln.
import * as THREE from 'three';
import { makeRng } from './noise.js';

let texture;
export function detailTexture() {
  if (texture) return texture;
  const n=512, pixels=new Uint8Array(n*n*4), rand=makeRng(805);
  const index=(x,y)=>4*((x & (n-1))+n*(y & (n-1)));
  for (let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const j=index(x,y), phase=x*2*Math.PI/n;
    const ring=2*Math.PI*y/n*42+2.7*Math.sin(phase*2)+1.4*Math.cos(phase*5+y*.02454);
    const grain=Math.sin(ring)+.55*Math.cos(3*ring)+.3*Math.sin(ring*6+phase*9);
    pixels[j]=75+rand()*74;
    pixels[j+1]=85+rand()*80;
    pixels[j+2]=128+grain*35+rand()*22;
    pixels[j+3]=255;
  }
  for(let i=0;i<46000;i++) {
    const x=rand()*n,y=rand()*n, a=rand()*6.28, len=3+rand()*10;
    const dx=Math.cos(a),dy=Math.sin(a), tone=rand()*146+58;
    for(let k=0;k<len;k++) {
      const j=index(Math.floor(x+dx*k),Math.floor(y+dy*k));
      pixels[j]=tone*(.78+.38*k/len);
    }
    if(i%4) continue;
    const r=1+rand()**3*5;
    for(let u=-Math.floor(r);u<=r;u++) for(let v=-Math.floor(r);v<=r;v++) {
      if(u*u+v*v*1.6>r*r) continue;
      pixels[index(x+u,y+v)+1]=Math.min(255,tone+30*(v-u)/r);
    }
  }
  texture=new THREE.DataTexture(pixels,n,n);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.anisotropy=8;
  texture.needsUpdate=true;
  return texture;
}

// Die Modell-Baukästen fassen Geometrien ohne UVs zusammen. Lokale Projektion
// entlang der dominanten Flächennormale hält Details fest am jeweiligen Objekt.
export function finishSurface(mat,wood) {
  mat.customProgramCacheKey=()=>wood?'wood-v1':'stone-v1';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uDetail={value:detailTexture()};
    shader.vertexShader='varying vec3 localP; varying vec3 localN;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position; localN=normal;');
    shader.fragmentShader='uniform sampler2D uDetail; varying vec3 localP; varying vec3 localN;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 orient=abs(localN);
        vec2 faceUV=orient.y>max(orient.x,orient.z)?localP.xz:(orient.x>orient.z?localP.zy:localP.xy);
        vec3 detail=texture2D(uDetail,faceUV*vec2(.52,.89)).rgb;
        diffuseColor.rgb *= ${wood?'0.61+detail.b*.72':'0.68+detail.g*.64'};
      `);
  };
}
