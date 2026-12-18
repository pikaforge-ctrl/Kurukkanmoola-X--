/**
 * Geometry of lamp fixtures. The housing goes in the 'atlasS' (small details) bucket, the glowing lens/bulb in the 'lamp' bucket whose
 * vertex alpha carries the fixture's own switch-on threshold (see makeLampMaterial). Every fixture is written in a local frame where
 * +z points away from the wall / along the arm. A = B.world('atlasS'), K = Kit.
 */
const FLAT = [0, 0, 1, 1];
const byte = t => Math.max(0, Math.min(255, Math.round(t * 255)));
const lens = (A, x, y, z, rot, thr) => { const l = A.at(x, y, z, rot, 'lamp'); l.a = byte(thr); return l; };

/** Cobra-head street luminaire (the long grey fixture on Kerala electric poles) pointing along (dx,dz). (x,y,z) = centre of the housing. */
export function cobraHead(A, K, x, y, z, dx, dz, thr) {
  const rot = Math.atan2(dx, dz), h = A.at(x, y, z, rot), l = lens(A, x, y, z, rot, thr), m = K.r('metal');
  h.box(0, .07, .05, .36, .13, .9, m, [.3, .32, .33], 'px nx py pz nz');             // main shell
  h.box(0, .17, -.18, .24, .07, .42, m, [.24, .26, .27], 'px nx py pz nz');           // driver / ballast hump
  h.box(0, .0, -.42, .3, .05, .14, m, [.26, .28, .29], 'px nx pz nz ny');             // rear collar where the bracket enters
  l.box(0, .005, .08, .3, .025, .74, FLAT, [1, .96, .72], 'ny');                      // yellow lens
  l.box(0, .03, .08, .3, .03, .74, FLAT, [1, .9, .6], 'px nx pz nz');                 // lens rim glow
}

/** Tube-light bar: housing + glowing tube. Wall mounted (+z away from wall) or hung under an awning. */
export function tubeBar(A, K, x, y, z, rot, thr, width = 1.1) {
  const h = A.at(x, y, z, rot), l = lens(A, x, y, z, rot, thr), m = K.r('metal');
  h.box(0, .02, .02, width + .08, .1, .05, m, [.7, .7, .68], 'px nx py ny pz nz');
  l.box(0, -.025, .075, width, .06, .08, FLAT, [1, .96, .8], 'px nx pz nz ny py');
}

/** Wall bracket lamp with a hooded bulb (porch / gate / shop). */
export function wallBulb(A, K, x, y, z, rot, thr) {
  const h = A.at(x, y, z, rot), l = lens(A, x, y, z, rot, thr), m = K.r('metal');
  h.box(0, 0, .03, .12, .22, .05, m, [.34, .34, .35], 'px nx py ny pz');
  h.box(0, .05, .11, .05, .05, .12, m, [.34, .34, .35], 'px nx py ny');
  h.box(0, .15, .22, .26, .04, .26, m, [.3, .3, .31], 'px nx py pz nz');
  l.box(0, -.04, .22, .13, .17, .13, FLAT, [1, .92, .62], 'px nx pz nz ny');
}

/** Bulb hanging from a cord (verandas, tea shops, stalls). (x,y,z) = bulb centre. */
export function hangBulb(A, K, x, y, z, thr, cord = .45) {
  const h = A.at(x, y, z, 0), l = lens(A, x, y, z, 0, thr);
  h.box(0, .1 + cord / 2, 0, .02, cord, .02, K.r('metal'), [.1, .1, .1], 'px nx pz nz');
  h.box(0, .075, 0, .075, .06, .075, K.r('metal'), [.5, .48, .4], 'px nx pz nz py');
  l.box(0, 0, 0, .11, .14, .11, FLAT, [1, .92, .62], 'px nx pz nz ny');
}

/** Small lantern on top of a gate pillar / wall. (x,y,z) = base centre. */
export function lantern(A, K, x, y, z, thr) {
  const h = A.at(x, y, z, 0), l = lens(A, x, y, z, 0, thr), m = K.r('metal');
  h.box(0, .02, 0, .3, .04, .3, m, [.3, .3, .31], 'px nx pz nz py');
  h.box(0, .31, 0, .34, .04, .34, m, [.3, .3, .31], 'px nx pz nz py');
  l.box(0, .17, 0, .24, .24, .24, FLAT, [1, .9, .6], 'px nx pz nz py');
}

/** Rectangular floodlight on a bracket, facing +z (hotels, colleges, churches). */
export function floodLight(A, K, x, y, z, rot, thr) {
  const h = A.at(x, y, z, rot), l = lens(A, x, y, z, rot, thr), m = K.r('metal');
  h.box(0, 0, .12, .46, .32, .16, m, [.28, .29, .3], 'px nx py ny nz pz');
  h.box(0, -.12, .02, .06, .1, .06, m, [.28, .29, .3], 'px nx pz nz');
  l.box(0, 0, .205, .38, .24, .015, FLAT, [1, .98, .88], 'pz');
}

/** Steel mast with one or two cobra heads (car parks, bus stands). Returns the head positions. */
export function mast(A, K, x, y, z, h, dirs, thr) {
  const w = A.at(x, y, z, 0), m = K.r('metal'), out = [];
  w.cyl(0, 0, 0, .13, .07, h, 8, m, [.36, .37, .37], {cap: false});
  for (const [dx, dz] of dirs) {
    const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
    w.beam([0, h - .3, 0], [ux * 1.5, h + .08, uz * 1.5], .09, m, [.3, .31, .31]);
    cobraHead(A, K, x + ux * 1.85, y + h + .02, z + uz * 1.85, ux, uz, thr); out.push([x + ux * 1.85, y + h - .1, z + uz * 1.85]);
  }
  return out;
}

/** Short post topped by a lantern (church / mosque forecourts). */
export function lampPost(A, K, x, y, z, h, thr) {
  A.at(x, y, z, 0).box(0, h / 2, 0, .14, h, .14, K.r('metal'), [.3, .31, .32], 'px nx pz nz');
  lantern(A, K, x, y + h, z, thr);
}
