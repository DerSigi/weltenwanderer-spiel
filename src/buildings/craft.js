import { verwandt } from './baukasten.js';
// Versetzte Reihen mit halben Endsteinen und vier wiederverwendbaren Farbtönen.
export function courses(T, width, height, pitch, step, color, add) {
  const n = Math.max(1, Math.round(height / step)), h = height/n;
  const tones = [.72,.85,.98,1.08].map(f => verwandt(new T.Color(color).multiplyScalar(f).getHex(), color));
  for (let row=0;row<n;row++) {
    const w=width/Math.max(1,Math.round(width/pitch));
    for (let j=0, x=-width/2;x<width/2-.01;j++) {
      const span=Math.min(width/2-x,!j && row%2 ? w/2 : w);
      const ix=(j*7+row*13+(j+row)**2*3)%11;
      add(x+span/2,(row+.5)*h,span-.012,h-.012,tones[ix%4]);
      x+=span;
    }
  }
}

// Mauersegmente bilden die Laibung. Der Bereich unter dem Sturz bleibt frei.
export function shell(box, w,d,base,top,doorX,doorWidth,doorHeight,material) {
  const wall=.22, mid=(top+base)/2;
  for(const s of [-1,1]) {
    const side=w/2-s*doorX-doorWidth/2;
    box(side,top-base,wall,material,[s*(w-side)/2,mid,(d-wall)/2]);
    box(wall,top-base,d-2*wall,material,[s*(w-wall)/2,mid,0]);
  }
  box(w,top-base,wall,material,[0,mid,(wall-d)/2]);
  const lintel=top-base-doorHeight;
  if(lintel>0) box(doorWidth,lintel,wall,material,[doorX,top-lintel/2,(d-wall)/2]);
  box(w,.12,d,material,[0,top-.06,0]);
}
