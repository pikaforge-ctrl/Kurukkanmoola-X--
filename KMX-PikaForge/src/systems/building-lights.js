import {WARM, TUBE} from './night-lights.js';
import {cobraHead, tubeBar, wallBulb, hangBulb, lantern, floodLight, mast, lampPost} from './lamp-fixtures.js';
import {BAY} from '../kit/kit.js';

/** Share of windows that are lit at night, per building type (people are home in houses, offices and shops upstairs are dark more often). */
export const LIT_CHANCE = {shopHouse: .42, villa: .55, traditionalHouse: .55, hut: .4, hotel: .65, institution: .5, church: .45, mosque: .4, supermarket: .3, teaShop: .3};
const ORANGE = [1, .56, .2], GREEN = [.3, 1, .5], WHITE = [1, .93, .75];

/**
 * Wraps the building builders in `bk` so that every building is lit the moment it is placed: porch bulbs on houses, tube lights under shop
 * awnings, floodlights on hotels and colleges, canopy lights on petrol stations, lamps at temples, churches and mosques, bulbs in stalls
 * and bus shelters. Each fixture is real geometry (housing + glowing lens) plus an entry in the light registry (ground pool + glow).
 * Call before buildRoadside/buildTown. Returns {afterTown(town)} for things that are not made by a builder (bus-stand masts).
 */
export function installBuildingLights({bk, K, B, L, collision = null}) {
  const A = B.world('atlasS');
  const P = (x, z, r, lx, lz) => [x + lx * Math.cos(r) + lz * Math.sin(r), z - lx * Math.sin(r) + lz * Math.cos(r)];
  const wrap = (name, fn) => {
    const orig = bk[name]; if (!orig) return;
    bk[name] = (x, y, z, r, o = {}) => {
      const k0 = K.litChance; if (LIT_CHANCE[name] !== undefined) K.litChance = LIT_CHANCE[name];
      const info = orig(x, y, z, r, o); K.litChance = k0;
      if (fn) fn({x, y, z, r, o, info, w: (lx, ly, lz) => { const [wx, wz] = P(x, z, r, lx, lz); return [wx, y + ly, wz]; }});
      return info;
    };
  };
  /** One fixture-lamp pair: `fix(wx, wy, wz, thr)` draws the fixture, the registry gets the light (pool centred in front at (plx, plz)). */
  const light = (w, lx, ly, lz, fix, o = {}) => {
    const thr = L.threshold(), [wx, wy, wz] = w(lx, ly, lz); fix(wx, wy, wz, thr);
    const [px, , pz] = o.pl ? w(o.pl[0], 0, o.pl[1]) : [undefined, 0, undefined];
    L.lamp(wx, wy - (o.dy ?? 0), wz, {col: o.col || WARM, pool: o.pool ?? 4.8, poolA: o.poolA ?? .5, halo: o.halo ?? .6, haloA: o.haloA ?? .9, thr, px, pz});
    return [wx, wy, wz, thr];
  };

  /* ------------------------------------------------------------- shops: a tube light under each awning (or above each shutter) */
  wrap('shopHouse', ({r, info, w}) => {
    const {hd, units} = info;
    for (const u of units) {
      if (L.rnd() > .8 || u.x0 === undefined) continue;   // some shops are shut and dark
      const cx = (u.x0 + u.x1) / 2, width = Math.min(1.3, (u.x1 - u.x0) * .45), under = u.awning;
      light(w, cx, under ? 2.17 : 2.78, hd + (under ? .72 : .1), (x, y, z, t) => tubeBar(A, K, x, y, z, r, t, width), {col: TUBE, pool: Math.min(6.4, 3.4 + u.n * 1.2), poolA: .52, halo: .55, haloA: .85, pl: [cx, hd + 2.4], dy: .05});
    }
  });

  /* ------------------------------------------------------------- houses: porch bulb */
  wrap('villa', ({r, info, w}) => light(w, 0, 3.15, info.hd - 1.25, (x, y, z, t) => hangBulb(A, K, x, y, z, t, .3), {pool: 5.4, pl: [0, info.hd + 1.4]}));
  wrap('traditionalHouse', ({r, info, w}) => light(w, 0, 3.0, info.door.z - 1.7, (x, y, z, t) => hangBulb(A, K, x, y, z, t, .45), {pool: 5.2, pl: [0, info.door.z + 1.2]}));
  wrap('hut', ({r, info, w}) => light(w, info.door.x + 1.1, 2.25, info.door.z - .48, (x, y, z, t) => wallBulb(A, K, x, y, z, r, t), {pool: 4.2, halo: .55, pl: [info.door.x + 1.1, info.door.z + 1.3]}));

  /* ------------------------------------------------------------- hotel and colleges: floodlights above the entrance level */
  wrap('hotel', ({r, info, w}) => {
    const W = info.hw * 2;
    for (let i = 0; i < 4; i++) { const lx = -W / 2 + (i + .5) * W / 4; light(w, lx, 4.5, info.hd + .1, (x, y, z, t) => floodLight(A, K, x, y, z, r, t), {col: WHITE, pool: 8, poolA: .75, halo: 1.0, haloA: 1, pl: [lx, info.hd + 3.8]}); }
  });
  wrap('institution', ({r, info, w}) => {
    const hd = info.hd - 1, hw = info.hw - .9;
    for (const lx of [-.8, -.35, .35, .8].map(k => k * hw)) light(w, lx, 3.2, hd + .1, (x, y, z, t) => floodLight(A, K, x, y, z, r, t), {col: WHITE, pool: 8, poolA: .7, halo: .9, haloA: 1, pl: [lx, hd + 3.6]});
    for (const lx of [-3.3, 3.3]) light(w, lx, 2.55, hd + .55, (x, y, z, t) => wallBulb(A, K, x, y, z, r, t), {pool: 4.6, pl: [lx, hd + 2.6]});
  });

  /* ------------------------------------------------------------- supermarket: tubes under the canopy and four car-park masts */
  wrap('supermarket', ({r, info, w}) => {
    const hd = info.hd - 20;
    for (const lx of [-3.7, 3.7]) light(w, lx, 4.16, hd + 1.8, (x, yy, z, t) => tubeBar(A, K, x, yy, z, r, t, 2.4), {col: WHITE, pool: 7, poolA: .55, halo: .7, pl: [lx, hd + 4.2], dy: .05});
  });
  const superOrig = bk.supermarket;   // second wrapper: the four car-park masts
  bk.supermarket = (x, y, z, r, o = {}) => {
    const info = superOrig(x, y, z, r, o), hd = info.hd - 20;
    for (const [lx, lz, d] of [[-12.2, hd + 7.5, 1], [12.2, hd + 7.5, -1], [-12.2, hd + 15.5, 1], [12.2, hd + 15.5, -1]]) {
      const [wx, wz] = P(x, z, r, lx, lz), dx = Math.cos(r) * d, dz = -Math.sin(r) * d, thr = L.threshold();
      const heads = mast(A, K, wx, y, wz, 7.4, [[dx, dz]], thr);
      for (const [hx, hy, hz] of heads) L.street(hx, hy, hz, {thr, I: 380, pool: 8.5, poolA: .55});
      if (collision) collision.add({x: wx, z: wz, w: .35, d: .35, baseY: y, height: 7.4, kind: 'pole'});
    }
    return info;
  };

  /* ------------------------------------------------------------- petrol station: bright tubes under the canopy */
  wrap('petrol', ({r, w}) => {
    for (const [lx, lz] of [[-4.1, 4], [4.1, 4], [-4.1, 8.4], [4.1, 8.4]]) light(w, lx, 5.33, lz, (x, y, z, t) => tubeBar(A, K, x, y, z, r, t, 2.4), {col: WHITE, pool: 6.6, poolA: .62, halo: .8, haloA: 1, dy: .05});
  });

  /* ------------------------------------------------------------- tea shop, workshop, stall, bus shelter */
  wrap('teaShop', ({r, info, w}) => { for (const lx of [-1.3, 1.3]) light(w, lx, 2.6, info.hd - 1.1, (x, y, z, t) => hangBulb(A, K, x, y, z, t, .5), {pool: 4.8, pl: [lx, info.hd + 1.4]}); });
  wrap('workshop', ({r, info, w}) => light(w, 0, 2.95, info.hd - .5 + .08, (x, y, z, t) => tubeBar(A, K, x, y, z, r, t, 1.4), {col: TUBE, pool: 5.4, pl: [0, info.hd + 1.8], dy: .05}));
  wrap('stall', ({r, info, w}) => light(w, 0, 1.78, info.hd - .6, (x, y, z, t) => hangBulb(A, K, x, y, z, t, .3), {pool: 3.6, halo: .5, pl: [0, info.hd + .9]}));
  wrap('busShelter', ({r, w}) => light(w, 0, 2.44, 0, (x, y, z, t) => tubeBar(A, K, x, y, z, r, t, 1.8), {col: TUBE, pool: 5, poolA: .5, pl: [0, 2.2], dy: .05}));

  /* ------------------------------------------------------------- Hindu temple: lamps on the gate pillars and in front of the shrine */
  wrap('temple', ({r, o, w}) => {
    const S = o.small ? .62 : 1, CD = 26 * S;
    for (const lx of [-2.1, 2.1]) light(w, lx, 3.8, CD / 2, (x, y, z, t) => lantern(A, K, x, y, z, t), {col: ORANGE, pool: 5.2, poolA: .6, halo: .85, haloA: 1, dy: -.2, pl: [lx, CD / 2 + 1.8]});
    light(w, 0, 3.7, 1.5 * S + .9, (x, y, z, t) => hangBulb(A, K, x, y, z, t, .5), {col: ORANGE, pool: 6.2, poolA: .6, halo: 1, haloA: 1, pl: [0, 1.5 * S + 3.2]});
  });

  /* ------------------------------------------------------------- church and mosque */
  wrap('church', ({r, info, w}) => { for (const lx of [-3.2, 3.2]) light(w, lx, 2.7, info.door.z + .5, (x, y, z, t) => lampPost(A, K, x, y - 2.7, z, 2.7, t), {col: WHITE, pool: 6.5, poolA: .55, halo: .7, dy: -.1, pl: [lx * .4, info.door.z - 1.8]}); });
  wrap('mosque', ({r, info, w}) => {
    for (const lx of [-3.6, 3.6]) light(w, lx, 2.7, info.door.z + .8, (x, y, z, t) => lampPost(A, K, x, y - 2.7, z, 2.7, t), {col: WHITE, pool: 5.8, poolA: .55, halo: .7, dy: -.1, pl: [lx * .5, info.door.z - .5]});
    for (const sx of [-1, 1]) { const [wx, wy, wz] = w(sx * 6.9, .6 + 16 + 1.7, 6.9); L.lamp(wx, wy, wz, {col: GREEN, pool: 0, halo: 1.5, haloA: 1, thr: .05}); }
  });

  return {
    /** the bus & taxi stand next to the roundabout: three tall masts along its front edge */
    afterTown(town) {
      const bus = town.bus; if (!bus) return;
      for (const lx of [-15, 0, 15]) {
        const [wx, wz] = P(bus.x, bus.z, bus.rot, lx, 11.5), y = bus.y ?? 0, dx = -Math.sin(bus.rot), dz = -Math.cos(bus.rot), thr = L.threshold();
        for (const [hx, hy, hz] of mast(A, K, wx, y, wz, 7.6, [[dx, dz]], thr)) L.street(hx, hy, hz, {thr, I: 400, pool: 9, poolA: .58});
        if (collision) collision.add({x: wx, z: wz, w: .35, d: .35, baseY: y, height: 7.6, kind: 'pole'});
      }
    },
  };
}
