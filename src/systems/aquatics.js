/* Glue between the water model, the player controller and the boats. */
import {WaterManager} from './water-manager.js';
import {newSwimState, stepSwim} from './swim.js';
import {stepBoat, canFloat, hullOverlap} from './boat-physics.js?v=28';

export function createAquatics({boats, ground, deck, watercourses, water = new WaterManager(), exitClear = () => true, boardClear = () => true}) {
  const swim = newSwimState();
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
      const candidate={x,z,yaw,speed:0,turn:0,y:water.sample(x,z).level+.12,pitch:0,roll:0};
      if(boats.some(other=>other!==b&&other.state&&hullOverlap(candidate,other.state)>0))continue;
      b.state=candidate;break search;
    }
    b.mesh.rotation.order = 'YXZ';
    if(!b.state)b.mesh.visible=false;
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
      const hulls=fleet.map(b=>b.state);
      for (const b of fleet) {
        const manned = b === this.boat;
        if (!manned && b.remote && water.time < b.remote.until) {   // another player is driving: glide to their position
          const s = b.state, r = b.remote, k = Math.min(1, dt * 3);
          s.x += (r.x - s.x) * k; s.y += (r.y - s.y) * k; s.z += (r.z - s.z) * k; s.yaw += Math.atan2(Math.sin(r.yaw - s.yaw), Math.cos(r.yaw - s.yaw)) * k; s.speed = 0;
          place(b); continue;
        }
        if (!manned && Math.hypot(b.state.x - focus.x, b.state.z - focus.z) > 700) continue;
        const moving = manned || Math.abs(b.state.speed) > .05;
        if (moving) stepBoat(b.state, manned ? {...input, manned} : {manned}, water, dt, obstructed,hulls);
        else { const w = water.sample(b.state.x, b.state.z); if (w) { const s = b.state; s.y = w.surface + .12; s.pitch = Math.sin(water.time * .9 + s.x) * .012 * water.storm; s.roll = Math.sin(water.time * .7 + s.z) * .022 * water.storm; } }
        place(b);
      }
    },
    remoteBoat(v) { const b = fleet[v.id]; if (b && b !== this.boat && [v.x, v.y, v.z, v.yaw].every(Number.isFinite)) b.remote = {x: v.x, y: v.y, z: v.z, yaw: v.yaw, until: water.time + 3}; },
    boardable(p) {
      let best=null,dist=Infinity;
      for(const b of fleet){
        const s=b.state,dy=Math.abs(s.y+.5-p.y),d=Math.hypot(s.x-p.x,s.z-p.z);
        if(b.mesh.visible===false||(b.remote&&water.time<b.remote.until)||d>=9||dy>2.8||!boardClear(p,s))continue;
        const score=Math.hypot(d,dy);
        if(score<dist){best=b;dist=score;}
      }
      return best;
    },
    board(b) { this.boat = b; swim.mode = 'boating'; swim.oxygen = 1; swim.vy = 0; },
    /** Leave the boat: onto land if a bank is close, otherwise into the water beside the hull. */
    disembark() {
      if(!this.boat)return null;
      const s=this.boat.state;
      let spot=null;
      // Prefer clear land or a jetty/deck at a reachable height.
      for(let r=3;r<=11&&!spot;r+=1.5)for(let a=0;a<6.28;a+=.4){
        const x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r,y=deck(x,z),w=water.sample(x,z);
        if(Number.isFinite(y)&&(!w||y>w.surface+.22)&&y<s.y+2.4&&y>s.y-1.5&&exitClear(x,z,y,true)){spot={x,z,y,land:true};break;}
      }
      // Fall back to either side of the hull only if there is real water and room.
      for(const r of [3,4.5,6])for(const side of [-1,1]){
        if(spot)break;
        const x=s.x+Math.cos(s.yaw)*r*side,z=s.z-Math.sin(s.yaw)*r*side,w=water.sample(x,z);
        if(!w||w.depth<.7)continue;
        const y=Math.max(ground(x,z)+.05,w.surface-1.4);
        if(exitClear(x,z,y,false))spot={x,z,y,land:false};
      }
      if(!spot)return null; // Stay aboard instead of teleporting into a solid or dry bank.
      s.speed*=.3;this.boat=null;swim.vy=0;swim.mode=spot.land?'grounded':'swimming';return spot;
    }
  };
}
