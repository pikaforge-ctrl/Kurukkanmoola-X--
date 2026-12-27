/* Glue between the water model, the player controller and the boats. */
import {WaterManager} from './water-manager.js';
import {newSwimState, stepSwim} from './swim.js';
import {stepBoat, canFloat} from './boat-physics.js';

export function createAquatics({boats, ground, deck, watercourses}) {
  const water = new WaterManager(), swim = newSwimState();
  water.flow = (x, z) => {
    let best = Infinity, out = [0, 0];
    for (const c of watercourses) for (let i = 1; i < c.points.length; i++) {
      const a = c.points[i - 1], b = c.points[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (l * l))), d = Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u);
      if (d < best) { best = d; const s = Math.min(2.1, .45 + Math.max(0, a[2] - b[2]) / l * 55); out = [dx / l * s, dz / l * s]; }
    }
    return out;
  };
  const obstructed = (x, z, level) => { const h = deck(x, z); return h > level - .4 && h < level + 3; };   // low bridge deck
  // Boats that were placed aground are moved to the nearest water deep enough to float them.
  for (const b of boats) {
    const yaw = b.mesh.rotation.y;
    search: for (let r = 0; r <= 600; r += 8) for (let a = 0; a < 6.28; a += r ? 8 / r : 7) {
      const x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r;
      if (!canFloat(water, x, z, yaw, obstructed)) continue;
      b.state = {x, z, yaw, speed: 0, turn: 0, y: water.sample(x, z).level + .12, pitch: 0, roll: 0}; break search;
    }
    b.mesh.rotation.order = 'YXZ';
  }
  const fleet = boats.filter(b => b.state);
  const place = b => { const s = b.state; b.mesh.position.set(s.x, s.y, s.z); b.mesh.rotation.set(s.pitch, s.yaw, s.roll); };
  fleet.forEach(place);
  return {
    water, swim, fleet, boat: null,
    sampleAt(x, z, y) {
      const w = water.sample(x, z); if (!w) return null;
      const d = deck(x, z), onBridge = d > w.surface + .5 && y > d - 1.2;
      return onBridge ? null : {surface: w.surface, floor: d < w.surface - .2 || y < d - 1.2 ? Math.max(ground(x, z), d < y ? d : -Infinity) : d, flow: w.flow};
    },
    step(position, input, dt) { const w = this.sampleAt(position.x, position.z, position.y); return {...stepSwim(swim, {y: position.y, water: w, ...input}, dt), water: w}; },
    /** Drifting and moored boats bob; the manned one is driven. */
    updateBoats(input, dt, focus) {
      for (const b of fleet) {
        const manned = b === this.boat;
        if (!manned && b.remote && water.time < b.remote.until) {   // another player is driving: glide to their position
          const s = b.state, r = b.remote, k = Math.min(1, dt * 3);
          s.x += (r.x - s.x) * k; s.y += (r.y - s.y) * k; s.z += (r.z - s.z) * k; s.yaw += Math.atan2(Math.sin(r.yaw - s.yaw), Math.cos(r.yaw - s.yaw)) * k; s.speed = 0;
          place(b); continue;
        }
        if (!manned && Math.hypot(b.state.x - focus.x, b.state.z - focus.z) > 700) continue;
        const moving = manned || Math.abs(b.state.speed) > .05;
        if (moving) stepBoat(b.state, manned ? {...input, manned} : {manned}, water, dt, obstructed);
        else { const w = water.sample(b.state.x, b.state.z); if (w) { const s = b.state; s.y = w.surface + .12; s.pitch = Math.sin(water.time * .9 + s.x) * .012 * water.storm; s.roll = Math.sin(water.time * .7 + s.z) * .022 * water.storm; } }
        place(b);
      }
    },
    remoteBoat(v) { const b = fleet[v.id]; if (b && b !== this.boat && [v.x, v.y, v.z, v.yaw].every(Number.isFinite)) b.remote = {x: v.x, y: v.y, z: v.z, yaw: v.yaw, until: water.time + 3}; },
    boardable(p) { return fleet.find(b => !(b.remote && water.time < b.remote.until) && Math.hypot(b.state.x - p.x, b.state.z - p.z) < 9 && Math.abs(b.state.y - p.y) < 5); },
    board(b) { this.boat = b; swim.mode = 'boating'; swim.oxygen = 1; swim.vy = 0; },
    /** Leave the boat: onto land if a bank is close, otherwise into the water beside the hull. */
    disembark() {
      const s = this.boat.state; let spot = null;
      for (let r = 3; r <= 11 && !spot; r += 1.5) for (let a = 0; a < 6.28; a += .4) {
        const x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r, y = deck(x, z);
        if (!water.sample(x, z) && y < s.y + 3 && y > s.y - 1.5) { spot = {x, z, y, land: true}; break; }
      }
      spot ??= {x: s.x + Math.cos(s.yaw) * 3, z: s.z - Math.sin(s.yaw) * 3, y: s.y - 1.4, land: false};
      s.speed *= .3; this.boat = null; swim.mode = spot.land ? 'grounded' : 'swimming'; return spot;
    }
  };
}
