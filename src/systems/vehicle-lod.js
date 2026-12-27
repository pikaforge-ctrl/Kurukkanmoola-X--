import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Vehicle level of detail. A detailed vehicle is ~34 separate meshes (wheels, lamps, glass, doors...), i.e. ~34 draw calls, so a street
 * with 30 vehicles in view would cost 1000+ calls. Beyond ~80 m a vehicle is swapped for ONE merged box model in the vehicle's paint colour.
 */
const HEIGHT = {mm540:1.94,bolero:1.81,tea:2.66,milk:2.47,timber:2.85,post:2,hatch: 1.5, taxi: 1.5, suv: 1.75, jeep: 1.75, van: 2.1, bus: 3.4, swift: 3.1, private: 3.0, truck: 2.8, mini: 2.4, load: 2.8, tanker: 2.8, garbage: 2.8, tractor: 2.4, auto: 1.8, goodsauto: 1.8};
const TWO = ['bike', 'sport', 'scooter', 'moped', 'bicycle'], cache = new Map();
let material = null;

function paint(geo, color) { const c = new THREE.Color(color), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; }
function box(w, h, d, x, y, z, color) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return paint(g, color); }

function tire(x,y,z,width,color){
 const shape=new THREE.CylinderGeometry(y,y,width,12);
 shape.rotateZ(Math.PI/2);shape.translate(x,y,z);
 return paint(shape,color);
}
function oval(x,y,z,w,h,d,color,tilt=0){
 const shape=new THREE.SphereGeometry(1,8,6);
 shape.scale(w,h,d);shape.rotateX(tilt);shape.translate(x,y,z);
 return paint(shape,color);
}
function proxyGeometry(kind, spec, occupied) {
  const key=kind+(occupied?'_occupied':'');
  let g = cache.get(key); if (g) return g;
  const L = spec.length, W = spec.width, H = HEIGHT[kind] || 1.6, body = spec.color, glass = '#26363c', dark = '#1a1a1c', parts = [];
  if(TWO.includes(kind)){
    parts.push(oval(0,.65,0,.205,.29,L*.37,body),tire(0,.31,-L*.36,.13,dark),tire(0,.31,L*.36,.13,dark),box(.55,.06,.07,0,1.04,-L*.24,dark));
    if(occupied){
      parts.push(oval(0,1.22,.13,.21,.36,.16,'#365459',-.25),oval(0,1.67,.035,.14,.16,.15,dark));
      for(const side of [-1,1])parts.push(oval(side*.21,.75,.04,.09,.35,.14,dark),oval(side*.2,1.23,-.18,.061,.29,.069,'#365459',.95));
    }
  }
  else {
    parts.push(box(W, H * .52, L, 0, .35 + H * .26, 0, body));                                   // body
    if (['bus', 'swift', 'private','post', 'van'].includes(kind)) parts.push(box(W * .96, H * .22, L * .96, 0, H * .72, 0, glass));
    else if (['tea','milk','timber','truck', 'mini', 'load', 'tanker', 'garbage'].includes(kind)) parts.push(box(W * .92, H * .38, L * .26, 0, H * .74, -L * .31, glass));
    else if (kind === 'tractor' || kind === 'auto' || kind === 'goodsauto') parts.push(box(W * .8, H * .3, L * .5, 0, H * .78, L * .05, kind === 'tractor' ? dark : '#222'));
    else parts.push(box(W * .84, H * .3, L * .5, 0, H * .78, L * .06, glass));                    // car cabin
    for (const sx of [-1, 1]) for (const sz of [-.34, .34]) parts.push(tire(sx * (W / 2 - .05), .3, sz * L,.2,dark));   // wheels
  }
  g = mergeGeometries(parts, false); parts.forEach(p => p.dispose()); cache.set(key,g); return g;
}
export function makeProxy(v) {
  material = material || new THREE.MeshStandardMaterial({vertexColors: true, roughness: .6, metalness: .1});
  const m = new THREE.Mesh(proxyGeometry(v.kind, v.spec,!!v.driver), material); m.visible = false; m.castShadow = false; v.mesh.add(m); return m;
}
/** Switch a vehicle between its detailed model and the single-mesh proxy. d = distance to the camera/player. */
export function lodVehicle(v, d, near = 80) {
  if (!v.visual || typeof v.mesh.add !== 'function') return; const far = d > near;
  if (far && !v.proxy) v.proxy = makeProxy(v);
  v.visual.visible = !far; if (v.proxy) v.proxy.visible = far;
}
