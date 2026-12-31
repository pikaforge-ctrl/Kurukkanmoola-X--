/* Swimming state machine. Pure: the game passes the water sample and input, and applies the result. */
export const SWIM = {wadeMax: 1.3, floatDepth: 1.38, head: 1.62, breath: 30};
export const newSwimState = () => ({mode: 'grounded', vy: 0, oxygen: 1});

/** water: {surface, floor} or null. Returns {y, speed, damage}; y is null while the walking code owns the height. */
export function stepSwim(s, {y, water, up = false, down = false, fast = false, moving = false}, dt) {
  const depth = water ? water.surface - water.floor : 0;
  const inWater = water && y < water.surface - .02;
  const afloat = inWater && depth > SWIM.wadeMax && y < water.surface - (s.mode === 'grounded' || s.mode === 'wading' ? SWIM.wadeMax : .7);
  const under = !!water && y + SWIM.head < water.surface;
  s.oxygen = Math.max(0, Math.min(1, s.oxygen + (under ? -dt / SWIM.breath : dt / 4)));
  const damage = under && s.oxygen <= 0 ? 12 * dt : 0;
  if (!afloat) {
    s.mode = inWater ? 'wading' : 'grounded';
    if (s.mode === 'grounded') s.vy = 0;
    return {y: null, speed: inWater ? 2.6 * (1 - .5 * Math.min(1, (water.surface - y) / SWIM.wadeMax)) : null, damage};
  }
  const rest = water.surface - SWIM.floatDepth;
  s.vy *= Math.exp(-3.2 * dt);                                  // water drag kills jump and dive momentum
  if (down) s.vy -= 9 * dt;
  else if (up) s.vy += 9 * dt;
  else if (y < rest - 1.2) s.vy += 1.6 * dt;                    // lungs make the body rise slowly
  else s.vy += (rest - y) * 14 * dt;                            // bob at the surface
  let next = y + s.vy * dt;
  if (next > rest && !(down || s.vy < -1)) { next += (rest - next) * Math.min(1, dt * 8); s.vy = Math.min(s.vy, .6); }
  if (next < water.floor) { next = water.floor; s.vy = Math.max(0, s.vy); }
  const submerged = next + SWIM.head < water.surface;
  s.mode = submerged ? (s.oxygen <= 0 ? 'drowning' : s.vy < -.4 ? 'diving' : 'underwater') : 'swimming';
  return {y: next, speed: (fast ? 3.8 : 2.2) * (moving ? 1 : 0), damage};
}
