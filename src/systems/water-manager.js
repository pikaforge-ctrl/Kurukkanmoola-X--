/* One source of truth for water: level, depth, waves and current. The wave shader and all physics use these numbers. */
import {waterInfo, terrainHeight, watercourses, FALLS} from '../world-layout.js';

export const WAVES = [[.82, .57, 61, .65, .9], [-.35, .94, 37, .35, 1.25]];   // direction x, z, wavelength (m), share, rad/s
export const STORM = {sun: 1, cloud: 1.35, rain: 2.3};
const HEIGHT = {backwater: .2, sea: .24, lake: .14, pond: .06, river: .05, pool: .03};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = v => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
const rivers = new Set(watercourses.map(w => w.name));

export function waterType(name) {
  if (rivers.has(name)) return 'river';
  if (/pool/i.test(name)) return 'pool';
  if (/backwater/i.test(name)) return 'backwater';
  if (/southern/i.test(name)) return 'sea';
  if (/pond/i.test(name)) return 'pond';
  return 'lake';
}

/** Still-water level (no waves), bed height and type, or null on dry ground. */
export function baseWater(x, z) {
  const w = waterInfo(x, z);
  if (w.distance >= 0) return null;
  let level = w.level;
  if (Math.abs(x - FALLS.x) < 130 && z < -2990 && z > -3140) level = Math.min(level, FALLS.pool - .08);   // same clamp as the mesh
  const bed = terrainHeight(x, z);
  return level > bed ? {level, bed, type: waterType(w.name), name: w.name} : null;
}

export const waveHeightScale = (type, depth) => (HEIGHT[type] ?? .08) * smooth(depth / 2.5);

/** Gerstner offset of the surface point whose rest position is (x, z). */
export function gerstner(x, z, t, amp) {
  let dx = 0, dy = 0, dz = 0;
  for (const [ux, uz, len, share, speed] of WAVES) {
    const k = Math.PI * 2 / len, p = (ux * x + uz * z) * k - t * speed, a = amp * share;
    dx += ux * a * .8 * Math.cos(p); dz += uz * a * .8 * Math.cos(p); dy += a * Math.sin(p);
  }
  return [dx, dy, dz];
}

export class WaterManager {
  constructor() { this.time = 0; this.storm = 1; this.flow = () => [0, 0]; }
  update(t, weather, dt = .016) { this.time = t; this.storm += ((STORM[weather] ?? 1) - this.storm) * Math.min(1, dt * .5); }
  /** Surface height at a world position (Gerstner moves points sideways, so solve for the rest point first). */
  sample(x, z) {
    const w = baseWater(x, z);
    if (!w) return null;
    const depth = w.level - w.bed, amp = waveHeightScale(w.type, depth) * this.storm;
    let qx = x, qz = z;
    for (let i = 0; i < 3; i++) { const [dx, , dz] = gerstner(qx, qz, this.time, amp); qx = x - dx; qz = z - dz; }
    const wave = gerstner(qx, qz, this.time, amp)[1];
    const raw = w.type === 'river' ? this.flow(x, z) : [0, 0], k = w.type === 'river' ? (this.storm > 1.6 ? 1.3 : .8) : 0;
    return {...w, surface: w.level + wave, depth: depth + wave, wave, flow: [raw[0] * k, raw[1] * k]};
  }
  submersion(x, y, z, height = 1.7) { const w = this.sample(x, z); return w ? clamp((w.surface - y) / height, 0, 1) : 0; }
}
