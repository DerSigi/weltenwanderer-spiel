import delta from './delta.mjs'
import fjord from './fjord.mjs'
import mesa from './mesa.mjs'

export const maps = [fjord,mesa,delta]

// Terrain shared by the server, movement and the terrain mesh. Causeways
// have a 10 m driving surface, plus 5 m of bank on either side.
export function makeWorld(id) {
  const map = maps.find(m=>m.id===id)
  if(!map) throw new RangeError('Unbekannte Karte')
  const roads = map.roads.map(([a,b])=>{
    const [,x,z]=map.pois[a], [,u,v]=map.pois[b]
    const dx=u-x,dz=v-z
    return {x,z,dx,dz,length2:dx*dx+dz*dz}
  })
  function heightAt(x,z) {
    let h=map.heightAt(x,z)
    if(h>=2) return h
    let d2=100
    for(const r of roads){
      const t=Math.max(0,Math.min(1,((x-r.x)*r.dx+(z-r.z)*r.dz)/r.length2))
      const a=x-r.x-t*r.dx,b=z-r.z-t*r.dz
      d2=Math.min(d2,a*a+b*b)
    }
    const w=Math.min(1,(10-Math.sqrt(d2))/5)
    return h+(2-h)*w*w*(3-2*w)
  }
  return {...map,heightAt}
}
