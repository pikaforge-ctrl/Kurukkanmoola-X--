import {cabinLayout} from './cabin-layout.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Seated drivers and riders for vehicles. Each figure is ONE merged mesh with vertex colours (one draw call), authored directly in the
 * vehicle's local frame (front is -Z, the driver sits on the RIGHT = +X as in Indian right-hand-drive vehicles), so it simply becomes a child
 * of the vehicle's `visual` group. Motorcycles and scooters get helmeted riders (some with a pillion passenger), autos a khaki-shirted driver,
 * cars/vans/buses/lorries/tractors a seated driver at the wheel.
 */
const SKIN = ['#c68a5e', '#a86b44', '#d9a37a', '#8a5636', '#b87a50'];
const SHIRT = ['#2f5fa8', '#c0392b', '#e8b23a', '#f4f1ea', '#2e8b57', '#6a3d9a', '#2a2a2e', '#e07a2a', '#4aa3b0'];
const PANTS = ['#25282e', '#3b4252', '#5a4a3a', '#1f3f6a', '#6b6b60'];
const HELMET = ['#1c1c1e', '#d8d8d4', '#b3282a', '#2a5aa8', '#e8b23a'];
const SARI = ['#d8334a', '#2e6fd0', '#f0b72a', '#3aa36a', '#8a3cc2', '#e07a2a'];
export const TWO_WHEELERS = ['bike', 'sport', 'scooter', 'moped', 'bicycle'];

const UNIT_BALL = new THREE.SphereGeometry(1, 12, 8);
function contour(points){
  return new THREE.LatheGeometry(points.map(([y,r])=>new THREE.Vector2(r,y)),12);
}
const sleeve=contour([[-.56,0],[-.52,.32],[-.46,.43],[-.15,.48],[.28,.53],[.46,.49],[.53,.32],[.56,0]]);
const torso=contour([[-.55,0],[-.52,.42],[-.43,.48],[-.25,.44],[.13,.49],[.33,.56],[.44,.54],[.5,.4],[.55,.21],[.55,0]]);
const UP = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _d = new THREE.Vector3();
let MATERIAL = null;

class Builder {
  constructor() { this.parts = []; }
  add(geo, matrix, color) {
    const g = geo.clone(); g.applyMatrix4(matrix); const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); this.parts.push(g);
  }
  ball(cx, cy, cz, rx, ry, rz, color) { _m.compose(_p.set(cx, cy, cz), _q.identity(), _s.set(rx, ry, rz)); this.add(UNIT_BALL, _m, color); }
  /** a tapered limb between two points; tx/tz = thickness across the limb */
  limb(a, b, tx, tz, color) {
    _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _d.length() || .01; _q.setFromUnitVectors(UP, _d.normalize());
    _m.compose(_p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q, _s.set(tx, len, tz)); this.add(tx>.3?torso:sleeve, _m, color);
  }
  mesh() {
    const g = mergeGeometries(this.parts, false); this.parts.forEach(p => p.dispose());
    MATERIAL = MATERIAL || new THREE.MeshStandardMaterial({vertexColors: true, roughness: .88, metalness: 0});
    const m = new THREE.Mesh(g, MATERIAL); m.castShadow = false; m.userData.rider = true; return m;
  }
}

/** seat geometry per vehicle family: x (+ = right), hip height/z, torso length, steering wheel position, whether the cab is open */
export function seat(kind, spec) {
  if(kind==='kart')return {x:0,hipY:.34,hipZ:.19,torso:.42,wheelY:.6,wheelZ:-.28,shirt:'#c82136'}
  const c=cabinLayout(spec);
  if(c)return seatedPose(c,c.driver);
  const L = spec.length, W = spec.width;
  if (['bus', 'swift', 'private', 'ksrtc'].includes(kind)) return {x: W * .3, hipY: 1.25, hipZ: -L / 2 + 1.9, torso: .5, wheelY: 1.5, wheelZ: -L / 2 + 1.15, shirt: '#c9c4a8'};
  if (kind === 'van') return {x: W * .26, hipY: .95, hipZ: -L * .3, torso: .5, wheelY: 1.2, wheelZ: -L * .38};
  if (['truck', 'mini', 'load', 'tanker', 'garbage'].includes(kind)) { const small = L < 5, hipY = small ? 1.05 : 1.3; return {x: W * .24, hipY, hipZ: -L * .31 + .1, torso: .5, wheelY: hipY + .28, wheelZ: -L * .31 - .35}; }
  if (kind === 'auto' || kind === 'goodsauto') return {x: 0, hipY: .86, hipZ: -L * .08, torso: .52, wheelY: 1.15, wheelZ: -L * .3, open: true, shirt: '#9a9a62'};
  if (kind === 'tractor') return {x: 0, hipY: 1.42, hipZ: .65, torso: .55, wheelY: 1.72, wheelZ: .12, open: true};
  return {x: W * .22, hipY: .76, hipZ: .1, torso: .46, wheelY: 1.02, wheelZ: -L * .13, shirt: kind === 'taxi' ? '#f0eee6' : null, tall: ['suv', 'jeep', 'highrange'].includes(kind)};
}

function legacyFigure(b, c, skin, shirt, pants, hair) {
  const hip = [c.x, c.hipY, c.hipZ], sh = [c.x, c.hipY + c.torso, c.hipZ - .06];
  b.limb(hip, sh, .38, .22, shirt);                                       // torso
  const [x,y,z]=sh;
  b.ball(x,y+.055,z,.067,.115,.064,skin);
  b.ball(x,y+.178,z-.025,.106,.137,.112,skin);
  b.ball(x,y+.245,z-.006,.113,.084,.119,hair);
  b.ball(x,y+.167,z-.135,.023,.029,.021,skin);
  for(const side of [-1,1]){
    b.ball(x+side*.104,y+.166,z-.014,.019,.034,.021,skin);
    b.ball(x+side*.042,y+.193,z-.128,.013,.008,.008,'#251913');
  }
  for (const s of [-1, 1]) {
    const shoulder=[x+s*.185,y-.045,z],elbow=[x+s*.235,y-.276,(z+c.wheelZ)/2+.06],hand=[x+s*.14,c.wheelY,c.wheelZ];
    b.ball(...shoulder,.078,.08,.092,shirt);
    b.limb(shoulder,elbow,.13,.135,shirt);
    b.ball(...elbow,.055,.058,.053,skin);
    b.limb(elbow,hand,.093,.095,skin);
    b.ball(...hand,.046,.056,.068,skin);
    b.limb([c.x + s * .11, c.hipY, c.hipZ], [c.x + s * .12, c.hipY + (c.open ? -.1 : -.02), c.hipZ - .42], .16, .16, pants);                                                 // thighs
    if (c.open) b.limb([c.x + s * .12, c.hipY - .1, c.hipZ - .42], [c.x + s * .13, c.hipY - .55, c.hipZ - .38], .13, .13, pants);                                          // shins (open cabs only)
  }
}

function seatedFigure(b, c, skin, shirt, pants, hair) {
  if(!c.cabin)return legacyFigure(b,c,skin,shirt,pants,hair);
  const hip = [c.x, c.hipY, c.hipZ], sh = [c.x, c.hipY + c.torso, c.hipZ - .06];
  b.limb(hip, sh, .38, .22, shirt);                                       // torso
  b.ball(sh[0], sh[1] + .17 + (c.tall ? .1 : 0), sh[2] - .02, .1, .12, .1, skin); b.ball(sh[0], sh[1] + .23 + (c.tall ? .1 : 0), sh[2] + .005, .105, .07, .105, hair);   // head + hair
  if(c.cabin){
    b.ball(sh[0],sh[1]+.037,sh[2],.061,.079,.068,skin);
    for(const s of [-1,1]){
      b.ball(sh[0]+s*.038,sh[1]+.178,sh[2]-.109,.009,.006,.007,'#30231d');
      b.ball(sh[0]+s*.096,sh[1]+.154,sh[2]-.012,.016,.024,.013,skin);
    }
    b.ball(sh[0],sh[1]+.112,sh[2]-.102,.024,.004,.005,'#673c31');
    b.ball(sh[0],sh[1]+.143,sh[2]-.114,.014,.023,.014,skin);
  }
  for (const s of [-1, 1]) {
    if(c.passenger){
      const elbow=[c.x+s*.172,c.hipY+.126,c.hipZ-.127];
      b.limb([sh[0]+s*.161,sh[1]-.03,sh[2]],elbow,.092,.094,shirt);
      b.limb(elbow,[c.x+s*.108,c.hipY+.104,c.hipZ-.354],.076,.079,skin);
    }else b.limb([sh[0] + s * .2, sh[1] - .04, sh[2]], [c.x + s * .12, c.wheelY, c.wheelZ], .09, .09, shirt);                                                                      // arms to the wheel
    b.limb([c.x + s * .11, c.hipY, c.hipZ], [c.x + s * .12, c.hipY + (c.open ? -.1 : -.02), c.hipZ - .42], .16, .16, pants);                                                 // thighs
    if(c.cabin){
      b.limb([c.x+s*.112,c.hipY-.039,c.hipZ-.404],[c.x+s*.112,c.cabin.floor+.075,c.hipZ-.447],.116,.125,pants);
      b.ball(c.x+s*.112,c.cabin.floor+.054,c.hipZ-.493,.065,.042,.111,'#231e1c');
    }
    if (c.open) b.limb([c.x + s * .12, c.hipY - .1, c.hipZ - .42], [c.x + s * .13, c.hipY - .55, c.hipZ - .38], .13, .13, pants);                                          // shins (open cabs only)
  }
}

function motorRider(b, kind, spec, r, pick, skin, shirt, pants, helmet, player) {
  const L = spec.length, sport = kind === 'sport', scooter = kind === 'scooter' || kind === 'moped', seatZ = L * .12, hipY = kind==='bike'?.94:1, lean = sport ? .38 : scooter ? .1 : .22;
  const hip = [0, hipY, seatZ], sh = [0, hipY + .5 * Math.cos(lean), seatZ - .5 * Math.sin(lean) - .02];
  b.limb(hip, sh, .36, .22, shirt);                                                                   // torso
  b.ball(sh[0], sh[1]+.05, sh[2], .065,.12,.065,skin);
  b.ball(sh[0], sh[1] + .2, sh[2] - .05, .1, .115, .105, skin);                                       // head
  b.ball(sh[0], sh[1] + .225, sh[2] - .045, .15, .14, .165, helmet); b.ball(sh[0], sh[1] + .19, sh[2] - .155, .139, .056, .069, '#14181a');   // helmet + visor
  for (const s of [-1, 1]) {
    const elbow=[s*.28,sh[1]-.26,(sh[2]-L*.24)/2+.05];
    const grip=[s*.3,kind==='bike'?1.01:1.1,kind==='bike'?-.38:-L*.24];
    b.ball(s*.175,sh[1]-.045,sh[2],.075,.08,.082,shirt);
    b.limb([s*.18,sh[1]-.04,sh[2]],elbow,.108,.108,shirt);
    b.ball(...elbow,.067,.067,.067,shirt);
    b.limb(elbow,grip,.085,.085,skin);
    b.ball(...grip,.058,.06,.065,skin);
    const knee = [s * .30, hipY - .14, seatZ - (scooter ? .34 : .4)], foot = [s * .29, .37, .02];
    b.limb([s * .12, hipY, seatZ], knee, .16, .16, pants); b.ball(...knee,.095,.093,.095,pants); b.limb(knee, foot, .13, .13, pants); b.ball(foot[0], foot[1] - .04, foot[2] - .05, .067, .05, .137, '#1b1b1d');
  }
  if (!player && kind === "bike" && r() < .3) {                                                                             // pillion passenger, often in a sari
    b.passengerStart=b.parts.reduce((count,g)=>count+g.index.count,0);
    const z2 = seatZ + .37, hip2 = [0, hipY + .02, z2], sh2 = [0, hipY + .52, z2 + .03], cloth = pick(SARI), skin2 = pick(SKIN);
    b.limb(hip2, sh2, .34, .2, cloth); b.ball(sh2[0], sh2[1] + .17, sh2[2], .095, .115, .1, skin2); b.ball(sh2[0], sh2[1] + .22, sh2[2] + .02, .1, .08, .105, '#15110e');
    for (const s of [-1, 1]) { b.limb([s * .17, sh2[1] - .05, sh2[2]], [s * .2, hipY + .38, seatZ + .08], .08, .08, cloth); b.limb([s * .2, hipY, z2], [s * .24, hipY - .2, z2 - .14], .15, .15, cloth); b.limb([s * .24, hipY - .2, z2 - .14], [s * .24, .4, z2 - .1], .12, .12, skin2); }
  }
}

/** A seated driver/rider for a vehicle, as one mesh in the vehicle's local frame. `rnd` = a seeded random function (optional). */
export function createRider(kind, spec, rnd = Math.random, player = false) {
  const pick = a => a[Math.floor(rnd() * a.length) % a.length], skin = pick(SKIN), pants = pick(PANTS), b = new Builder();
  if (TWO_WHEELERS.includes(kind)) motorRider(b, kind, spec, rnd, pick, skin, pick(SHIRT), pants, pick(HELMET), player);
  else { const c = seat(kind, spec); seatedFigure(b, c, skin, c.shirt || pick(SHIRT), pants, rnd() < .15 ? '#8a8a86' : '#15110e'); }
  const rider=b.mesh();rider.userData.passengerStart=b.passengerStart??0;return rider;
}
function seatedPose(c,p){
 return {x:p.x,hipY:p.y,hipZ:p.z,torso:c.small?.419:.468,wheelY:p.y+(c.bus?.34:.292),wheelZ:p.z-.412,cabin:c,passenger:!p.driver,shirt:c.bus&&p.driver?'#4782bc':null};
}
const occupants=new Map();
export function cabinPerson(c,p,variant=0){
 const id=c.k+'-'+(p.driver?'d':'p')+'-'+variant;
 if(!occupants.has(id)){
  const b=new Builder(),pose=seatedPose(c,{...p,x:0,z:0});
  seatedFigure(b,pose,SKIN[variant%5],SHIRT[variant%9],PANTS[variant%5],variant===3?'#807569':'#1c1919');
  occupants.set(id,b.mesh());
 }
 const m=occupants.get(id).clone();m.position.set(p.x,0,p.z);return m;
}
export function populateCabin(v){
 const c=v.cabin;
 v.taken=new Set();
 if(!c.bus&&!c.van)return;
 const id=c.k+'-group';
 const indices=c.bus?[1,6,9,15,16,23,26,29]:[2,5];
 if(!occupants.has(id)){
  const b=new Builder();
  for(const i of indices){
   const p=c.seats[i];if(!p)continue;
   seatedFigure(b,seatedPose(c,p),SKIN[i%5],SHIRT[i%9],PANTS[i%5],i===15?'#94897c':'#1b1716');
  }
  occupants.set(id,b.mesh());
 }
 for(const i of indices)if(c.seats[i])v.taken.add(i);
 v.visual.add(occupants.get(id).clone());
}
