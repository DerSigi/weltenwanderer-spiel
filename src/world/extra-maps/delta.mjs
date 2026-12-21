// North is negative Z. The two tidal channels enclose a raised central island.
const pois = [
  ['Flutwarte', 0, 0],
  ['Smaragdgärten', -65, -105],
  ['Lotusmarkt', 74, -80],
  ['Palmenhof', -42, 127],
  ['Kranichkai', 75, 156],
  ['Salzspeicher', -242, -258],
  ['Reishöfe', -304, -94],
  ['Aussicht West', -365, 34],
  ['Torfhafen', -236, 107],
  ['Schilfdorf', -264, 253],
  ['Strandgut', -56, 342],
  ['Alte Schleuse', 62, 288],
  ['Korallenposten', 240, 280],
  ['Netzfabrik', 326, 132],
  ['Gezeitenwerk', 252, 7],
  ['Kap Orchidee', 341, -137],
  ['Zedernwald', 222, -260],
  ['Regenstation', -48, -320],
  ['Nebelhang', 71, -253],
];
const roads = [
  [0,1],[0,2],[0,3],[0,4],[1,2],[3,4],
  [5,6],[6,7],[7,8],[6,8],[8,9],[9,10],[10,11],[11,12],
  [12,13],[13,14],[14,15],[15,16],[16,18],[18,17],[17,5],
  [1,6],[1,17],[2,14],[3,8],[4,11],[14,16],
];
const { sin, cos, abs, min, max, hypot, exp } = Math;
function smooth(t) {
  t = max(0, min(1, t));
  return t*t*(3-2*t);
}
function hill(x,z,r) {
  return exp(-(x*x+z*z)/(r*r));
}
function terrain(x,z) {
  const rim = 438 - hypot(x,z) + 17*sin(x/43+z/61) + 9*cos(z/19-x/28)
    + 5*sin(x/12)*sin(z/10);
  const west = -156 + 33*sin(z/68) - 13*cos(z/26);
  const east = 156 + 26*sin(z/51) + 12*cos(z/28);
  const inlet = z+184 - 15*sin(x/41);
  const outlet = z-224 + 15*sin(x/49);
  const shore = min(
    rim,
    abs(x-west) - 18 - 6*sin(z/31),
    abs(x-east) - 20 - 7*cos(z/39),
    max(abs(inlet)-13, west-x, x-east),
    max(abs(outlet)-12, west-x, x-east)
  );
  // Gentle mudflats on the southern shore, with sheltered high ground upriver.
  const contour = 9 + 2*sin(x/30)*cos(z/28) + sin(z/11+x/17)
    + 34*hill(x+23,z+320,106) + 21*hill(x-273,z+189,102)
    + 24*hill(x+294,z-9,88) + 15*hill(x,z,87);
  return min(0, max(-8, shore*0.34)) + min(contour, max(0,shore)*0.34);
}
// Level each construction site and blend its perimeter into the banks.
const pads = pois.map(([,x,z]) => [x,z,max(4,terrain(x,z))]);
function heightAt(x,z) {
  const h = terrain(x,z);
  for (let i=0; i<pads.length; i++) {
    const pad = pads[i], dx = pad[0]-x, dz = pad[1]-z;
    const d2 = dx*dx+dz*dz;
    if (d2 < 48*48) return pad[2]+(h-pad[2])*smooth((Math.sqrt(d2)-26)/22);
  }
  return h;
}

export default {
  id: 'delta',
  name: 'Mangrovendelta',
  description: 'Zwei Gezeitenarme umfließen die Flutwarte. Kontrolliere die Brücken oder weiche über die südlichen Sandbänke aus.',
  colors: ['#12616c','#e5cc8e','#68ac62','#2b7450','#b1d589'],
  heightAt, pois, roads,
};
