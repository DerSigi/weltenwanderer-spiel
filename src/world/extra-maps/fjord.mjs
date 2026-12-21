// North is negative z. The three coves stop short of the central pass.
const pois = [
  ['Eiswacht', -244, -308], ['Nordlicht', -56, -356],
  ['Walfängerhafen', 176, -325], ['Kaltlager', 338, -196],
  ['Frostwerft', -341, -156], ['Schieferbruch', -106, -143],
  ['Signalhöhe', 101, -123], ['Passdorf', 2, 6],
  ['Westkap', -369, 64], ['Tannengrund', -177, 80],
  ['Rostkai', 197, 50], ['Ostbucht', 346, 103],
  ['Schmelzwerk', -270, 254], ['Eisfabrik', -93, 328],
  ['Almwiese', 129, 224], ['Südfeuer', 255, 321]
];

const roads = [
  [0,1],[1,2],[2,3],[0,4],[1,5],[2,6],[4,5],[5,6],
  [5,7],[6,7],[4,8],[8,9],[7,9],[7,10],[10,11],[3,11],
  [8,12],[9,12],[12,13],[9,13],[7,14],[10,14],[11,15],[14,15],[13,14]
];

function heightAt(x,z) {
  const {sin,cos,abs,min,max,hypot} = Math;
  const coast = 440 - (x**4 + z**4)**0.25
    + 9*sin(z/27)*cos(x/29) + 6*sin((z-x)/21);
  const west = hypot(max(0,x+192), z+49-24*sin(x/51)) - 40;
  const east = hypot(min(0,x-163), z+56-24*sin(x/52)) - 45;
  const south = hypot(min(0,z-151), x-9-28*sin(z/58)) - 42;
  const shore = min(coast,west,east,south);
  const ridge = abs(sin(x/103+z/167))*abs(cos(z/94-x/150));
  const relief = 12 + 37*ridge + 3*sin((x+z)/36) + 2*cos(x/21)*sin(z/18);
  let y = max(-15,min(shore*0.36,relief));
  // Flat pads keep buildings level. Blend back into the hillside over 42 m.
  for (const [,px,pz] of pois) {
    if (abs(x-px)>68 || abs(z-pz)>68) continue;
    const d = hypot(x-px,z-pz);
    if (d>=68) continue;
    const t = max(0,(d-26)/42);
    const pad = 9 + 12*abs(sin(px/104)*cos(pz/116));
    y += (pad-y)*(1-t*t*(3-2*t));
  }
  return y;
}

export default {
  id:'fjord', name:'Frostfjord',
  description:'Drei Fjorde teilen die Küste. Überquere die Brücken oder halte den zentralen Pass.',
  colors:['#133958','#b3c2c6','#628e88','#849ab0','#f3fbff'],
  heightAt, pois, roads
};
