// North is negative z. The dry wash runs west to east, below two mesa rims.
const pois = [
  ['Salzwerft', -310, -211], ['Kupfermine', -162, -323],
  ['Sonnenwarte', 40, -341], ['Hochofen', 254, -260],
  ['Windfarm', -177, -175], ['Roter Bogen', -28, -132],
  ['Zisternen', 174, -143], ['Ostklippe', 339, -95],
  ['Staubhafen', -361, 25], ['Planwagen', -178, -36],
  ['Trockental', 0, 0], ['Lehmstadt', 180, 39], ['Salzsee', 354, 10],
  ['Glutbruch', -281, 198], ['Tafelberg', -88, 186],
  ['Kakteenhof', 91, 156], ['Sandburg', 289, 178],
  ['Südlager', -157, 334], ['Oasenmarkt', 49, 321], ['Alte Raffinerie', 225, 304]
];
const levels = [10, 28, 38, 21, 24, 23, 30, 16, 5, 6, 5, 6, 5, 19, 37, 24, 23, 15, 14, 11];
const roads = [
  [0,1],[1,2],[2,3],[0,4],[1,4],[2,5],[3,6],[3,7],
  [4,5],[5,6],[6,7],[0,8],[4,9],[5,10],[6,11],[7,12],
  [8,9],[9,10],[10,11],[11,12],
  [8,13],[9,13],[10,14],[10,15],[11,15],[12,16],
  [13,14],[14,15],[15,16],[13,17],[14,17],[15,18],[16,19],[17,18],[18,19]
];

const ramps = roads.map(([a,b]) => {
  const [,x,z] = pois[a], dx = pois[b][1]-x, dz = pois[b][2]-z;
  const length = Math.hypot(dx,dz);
  return {x,z,ux:dx/length,uz:dz/length,length,base:levels[a],rise:levels[b]-levels[a]};
});

function smooth(lo,hi,n) {
  const t = Math.max(0,Math.min(1,(n-lo)/(hi-lo)));
  return t*t*(3-2*t);
}

function heightAt(x,z) {
  const r = Math.cbrt(Math.abs(x)**3 + Math.abs(z)**3);
  const shore = smooth(387,464,r + 9*Math.sin(x/45+z/62) + 6*Math.sin(z/22-x/35));
  if (shore === 1) return -5;
  const wash = Math.abs(z - 41*Math.sin(x/99) - 9*Math.sin(x/43));
  const strata = wash + 10*Math.sin(x/17+z/23);
  const rim = 14*smooth(22,79,strata) + 12*smooth(86,135,strata);
  const spur = 18*smooth(-0.2,1.3,Math.sin(x/62-z/58)+Math.cos(z/46+x/67));
  const dunes = 1.8*Math.sin(x/20+z/11) + 1.1*Math.cos(z/13-x/29);
  let h = 5 + dunes + (rim + spur*smooth(46,102,wash))*(1-smooth(259,416,r));

  // Flat pads for buildings. Road grades start at the outer edge of each pad.
  for (let i=0;i<pois.length;i++) {
    const [,px,pz] = pois[i];
    const d2 = (x-px)**2+(z-pz)**2;
    if (d2 <= 26**2) return levels[i];
    if (d2 < 63**2) h += (levels[i]-h)*(1-smooth(26,63,Math.sqrt(d2)));
  }
  for (const {x:px,z:pz,ux,uz,length,base,rise} of ramps) {
    const dx = x-px, dz = z-pz;
    const cross = Math.abs(dx*uz-dz*ux);
    if (cross >= 29) continue;
    const along = dx*ux+dz*uz;
    const distance = along < 0 || along > length ? Math.hypot(cross, Math.max(-along,along-length)) : cross;
    const grade = base + rise*smooth(26,length-26,along);
    h += (grade-h)*(1-smooth(6,29,distance));
  }
  return h*(1-shore) - 5*shore;
}

export default {
  id:'mesa', name:'Rotfels',
  description:'Folge dem trockenen Flussbett oder sichere dir die Höhen über der Schlucht.',
  colors:['#1b6575','#f7da99','#d79554','#bc5330','#793128'],
  heightAt, pois, roads
};
