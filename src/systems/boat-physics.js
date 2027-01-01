/* Boat motion with four-point buoyancy. The bow points along -z of the mesh, like the road vehicles. */
export const HULL = [[0, -5.6], [0, 5.6], [-1.8, 0], [1.8, 0]];
export const DRAFT = .75;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const at = (b, x, z, yaw, lx, lz) => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];

/** True when every hull point has enough water. ground(x, z, level) may veto for bridge decks. */
export function canFloat(manager, x, z, yaw, obstructed = () => false) {
  return [...HULL, [-1.5, -3.6], [1.5, -3.6], [-1.5, 3.6], [1.5, 3.6]].every(([lx, lz]) => {
    const [px, pz] = at(null, x, z, yaw, lx, lz), w = manager.sample(px, pz);
    return w && w.depth > DRAFT && !obstructed(px, pz, w.level);
  });
}

// Oriented hull footprint. Return minimum separating depth (zero if clear).
export function hullOverlap(a,b){
  if(a===b||!a||!b||Math.abs((a.y??0)-(b.y??0))>2.8)return 0;
  const axis=yaw=>[[Math.cos(yaw),-Math.sin(yaw)],[Math.sin(yaw),Math.cos(yaw)]];
  const A=axis(a.yaw),B=axis(b.yaw),dx=b.x-a.x,dz=b.z-a.z;
  let overlap=Infinity;
  for(const [x,z] of [...A,...B]){
    const radius=axes=>1.8*Math.abs(x*axes[0][0]+z*axes[0][1])+5.6*Math.abs(x*axes[1][0]+z*axes[1][1]);
    const d=radius(A)+radius(B)-Math.abs(x*dx+z*dz);
    if(d<=0)return 0;overlap=Math.min(overlap,d);
  }
  return overlap;
}

export function stepBoat(b, {forward = false, backward = false, left = false, right = false, manned = true}, manager, dt, obstructed, otherBoats=[]) {
  const push = manned ? (forward ? 1 : 0) - (backward ? .55 : 0) : 0;
  b.speed += push * 3.6 * dt;
  b.speed -= b.speed * (push ? .28 : .65) * dt;                 // hull drag; coasts to a stop
  b.speed = clamp(b.speed, -4, 12);
  const steer = manned ? (left ? 1 : 0) - (right ? 1 : 0) : 0;
  b.turn += (steer * .7 * clamp(b.speed / 5, -1, 1) - b.turn) * Math.min(1, dt * 1.8);   // no rudder authority when stopped
  const here = manager.sample(b.x, b.z), flow = here?.flow ?? [0, 0];
  const yaw = b.yaw + b.turn * dt, x = b.x + (-Math.sin(yaw) * b.speed + flow[0] * .5) * dt, z = b.z + (-Math.cos(yaw) * b.speed + flow[1] * .5) * dt;
  b.grounded = false;b.contact=null;
  const predicted={...b,x,z,yaw,y:here?.surface??b.y};
  // Already-overlapping remote states may separate, but cannot overlap further.
  const hullHit=otherBoats.some(other=>other!==b&&hullOverlap(predicted,other)>hullOverlap(b,other)+.0001);
  if(hullHit){b.contact='boat';b.speed*=-.18;b.turn=0;}
  else if (canFloat(manager, x, z, yaw, obstructed)) Object.assign(b, {x, z, yaw});
  else { b.contact='bank';b.grounded = true; b.speed *= -.2; b.turn = 0; }
  const p = HULL.map(([lx, lz]) => { const [px, pz] = at(null, b.x, b.z, b.yaw, lx, lz); return manager.sample(px, pz)?.surface ?? here?.surface ?? b.y; });
  const k = Math.min(1, dt * 4);
  b.y += ((p[0] + p[1] + p[2] + p[3]) / 4 + .12 - b.y) * k;
  b.pitch += (Math.atan2(p[0] - p[1], 11.2) + b.speed * .004 - b.pitch) * k;
  b.roll += (Math.atan2(p[3] - p[2], 3.6) + b.turn * b.speed * .012 - b.roll) * k;
  return b;
}
