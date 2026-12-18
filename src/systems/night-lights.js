import * as THREE from 'three';
import {mulberry32} from '../kit/util.js';

/**
 * NIGHT LIGHTING (V25)
 *
 * Every light in the world (Kerala street lights on the electric poles, steel lamp posts, gate-pillar and porch lamps, shop-front
 * tubes, lit windows ...) registers itself in a LightRegistry while the town is being built. After the build, LightField turns the
 * registry into three cheap layers, and drives all of them from one night factor so everything switches on by itself at dusk:
 *
 *  1. DYNAMIC LIGHT (street lamps only): the 3-8 street lamps nearest to the camera are fed to every lit material through a patch of
 *     three.js's shared light chunk (same trick as the hill mist). Roads, pavements, walls, cars and people are really lit by warm yellow
 *     point lights with inverse-square falloff - no PointLight objects, no extra shader variants, no shadows.
 *  2. GROUND POOLS + HALOS (batched, one draw call per 320 m cell): a flat additive pool on the ground under every lamp and a
 *     camera-facing glow sprite on every lamp head / porch bulb / lit window. Far lamps are shown only by these, near lamps by (1);
 *     the two cross-fade between 13 m and 21 m so there is no seam and no double brightness.
 *  3. EMISSIVE LAMP HEADS ('lamp' material): the yellow lens of each fixture. Each fixture has its own switch-on threshold (stored in the
 *     vertex alpha), so at dusk the street lights come on one after another rather than all at once.
 */
export const MAX_DYN = 8;
export const SODIUM = [1.0, .70, .24];    // high-pressure sodium street lamp: golden yellow
export const WARM = [1.0, .76, .38];      // filament bulbs: porches, gates, tea shops
export const TUBE = [1.0, .86, .55];      // warm-white shop tubes and floodlights
export const lampNight = {value: 0};      // shared uniform of the 'lamp' material

const CELL = 320, GRID = 40, HAND0 = 13, HAND1 = 21, SEL = 26;

/* shared uniform storage: three.js copies uniform values per program except typed arrays, so one write per frame feeds every material */
export const lampPos = new Float32Array(MAX_DYN * 4);   // view-space xyz + radius
export const lampCol = new Float32Array(MAX_DYN * 4);   // rgb * intensity (candela)
export const lampInfo = new Float32Array(4);            // x: enabled, y: active count

let patched = false;
export function patchLampChunks() {
  if (patched) return; patched = true;
  const C = THREE.ShaderChunk;
  C.lights_pars_begin += `
#define KX_LAMPS
#define KX_MAX_LAMPS ${MAX_DYN}
uniform vec4 kxLampPos[ KX_MAX_LAMPS ];
uniform vec4 kxLampCol[ KX_MAX_LAMPS ];
uniform vec4 kxLampInfo;
`;
  const block = `IncidentLight directLight;
#if defined( RE_Direct ) && defined( KX_LAMPS )
	if ( kxLampInfo.x > 0.5 ) {
		for ( int kxi = 0; kxi < KX_MAX_LAMPS; kxi ++ ) {
			if ( float( kxi ) >= kxLampInfo.y ) break;
			vec4 kxP = kxLampPos[ kxi ];
			vec3 kxV = kxP.xyz - geometryPosition;
			float kxD2 = dot( kxV, kxV );
			if ( kxD2 >= kxP.w * kxP.w ) continue;
			float kxD = sqrt( kxD2 );
			float kxWin = saturate( 1.0 - pow4( kxD / kxP.w ) );
			directLight.direction = kxV / max( kxD, 0.001 );
			directLight.color = kxLampCol[ kxi ].rgb * ( kxWin * kxWin / max( kxD2, 36.0 ) );
			directLight.visible = true;
			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		}
	}
#endif`;
  if (!C.lights_fragment_begin.includes('IncidentLight directLight;')) throw new Error('night-lights: three.js light chunk changed, patch needs updating');
  C.lights_fragment_begin = C.lights_fragment_begin.replace('IncidentLight directLight;', () => block);
  for (const k of ['lambert', 'phong', 'standard', 'physical', 'toon']) {
    const U = THREE.ShaderLib[k] && THREE.ShaderLib[k].uniforms; if (!U) continue;
    U.kxLampPos = {value: lampPos}; U.kxLampCol = {value: lampCol}; U.kxLampInfo = {value: lampInfo};
  }
}

/** Emissive yellow lens/bulb material. Vertex alpha = this fixture's switch-on threshold (0..1 of the dusk ramp). */
export function makeLampMaterial(nightUniform, intensity = 2.6, glow = [1, .72, .26]) {
  const m = new THREE.MeshStandardMaterial({color: 0xffffff, vertexColors: true, roughness: .4, metalness: 0, emissive: new THREE.Color(...glow), emissiveIntensity: intensity});
  m.onBeforeCompile = sh => {
    sh.uniforms.kxNight = nightUniform;
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float kxNight;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef USE_COLOR_ALPHA
	totalEmissiveRadiance *= smoothstep( vColor.a, vColor.a + 0.2, kxNight );
#else
	totalEmissiveRadiance *= kxNight;
#endif`);
  };
  m.customProgramCacheKey = () => 'kxlamp' + (nightUniform === lampNight ? 'N' : 'A');
  return m;
}

/* ------------------------------------------------------------------------------------------------------------- registry */
export class LightRegistry {
  constructor(seed = 8801) { this.rnd = mulberry32(seed); this.main = []; this.win = []; this.streets = []; }
  threshold() { return this.rnd() * .72; }
  /** Street lamp: eligible for real per-pixel light near the camera. Returns its switch-on threshold. */
  street(x, y, z, o = {}) {
    const s = {x, y, z, street: true, I: o.I ?? 420, R: o.R ?? 26, col: o.col || SODIUM, pool: o.pool ?? 10.5, poolA: o.poolA ?? .8, halo: o.halo ?? 1.15, haloA: o.haloA ?? 1, thr: o.thr ?? this.threshold(), gy: o.gy, px: o.px, pz: o.pz};
    this.main.push(s); this.streets.push(s); return s.thr;
  }
  /** Small static light (porch, shop front, gate pillar ...): ground pool + halo only. */
  lamp(x, y, z, o = {}) {
    const s = {x, y, z, street: false, col: o.col || WARM, pool: o.pool ?? 4.5, poolA: o.poolA ?? .5, halo: o.halo ?? .6, haloA: o.haloA ?? .9, thr: o.thr ?? this.threshold(), gy: o.gy, px: o.px, pz: o.pz};
    this.main.push(s); return s.thr;
  }
  /** Soft glow behind a lit window (about half of the lit windows get one). */
  window(x, y, z) { if (this.rnd() < .5) this.win.push({x, y, z, col: WARM, pool: 0, halo: 1.35, haloA: .55, thr: this.rnd() * .3}); }
  get count() { return this.main.length + this.win.length; }
}

/* ------------------------------------------------------------------------------------------------------------- sprites */
const VS = `
attribute vec3 aCenter;
attribute vec2 aCorner;
attribute vec4 aParam;
attribute vec4 aColor;
uniform float uNight;
uniform float uHaze;
uniform float uMinSize;
uniform vec2 uFade;
uniform vec2 uHand;
varying vec2 vUv;
varying vec3 vCol;
varying float vKind;
void main() {
	float on = smoothstep( aParam.z, aParam.z + 0.2, uNight );
	float dC = distance( aCenter, cameraPosition );
	float k = on * ( 1.0 - smoothstep( uFade.x, uFade.y, dC ) );
	vKind = aParam.x; vUv = aCorner;
	if ( aParam.x < 0.5 ) {
		k *= mix( 1.0, smoothstep( uHand.x, uHand.y, distance( aCenter.xz, cameraPosition.xz ) ), aParam.y );
		gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 );
	} else {
		vec4 mv = viewMatrix * vec4( aCenter, 1.0 );
		float dist = max( - mv.z, 0.01 );
		float size = max( aParam.y * uHaze, dist * uMinSize );
		mv.xy += aCorner * size;
		mv.z += min( 1.2, dist * 0.06 );
		k *= smoothstep( 1.0, 4.0, dist );
		gl_Position = projectionMatrix * mv;
	}
	if ( k < 0.002 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
	vCol = aColor.rgb * k;
}`;
const FS = `
varying vec2 vUv;
varying vec3 vCol;
varying float vKind;
void main() {
	float r2 = dot( vUv, vUv );
	if ( r2 >= 1.0 ) discard;
	float r = sqrt( r2 ), a;
	if ( vKind < 0.5 ) a = pow( 1.0 - r, 2.2 ) * ( 0.5 + 0.5 * ( 1.0 - r ) );
	else a = exp( - r2 * 15.0 ) * 1.25 + pow( 1.0 - r, 3.2 ) * 0.5;
	gl_FragColor = vec4( vCol * a, 1.0 );
}`;
function glowMaterial(minSize, fade) {
  return new THREE.ShaderMaterial({
    uniforms: {uNight: {value: 0}, uHaze: {value: 1}, uMinSize: {value: minSize}, uFade: {value: new THREE.Vector2(...fade)}, uHand: {value: new THREE.Vector2(HAND0, HAND1)}},
    vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
}
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
function cellGeometry(items, groundAt) {
  let nq = 0; for (const s of items) { if (s.pool > 0) nq++; if (s.halo > 0) nq++; }
  const pos = new Float32Array(nq * 12), cen = new Float32Array(nq * 12), cor = new Float32Array(nq * 8), par = new Float32Array(nq * 16), col = new Float32Array(nq * 16), idx = new Uint32Array(nq * 6);
  let q = 0;
  const quad = (p, s, kind, py, thr, color, a) => {
    for (let c = 0; c < 4; c++) {
      const v = q * 4 + c; pos.set(p[c], v * 3); cen.set([s.x, s.y, s.z], v * 3); cor.set(CORNERS[c], v * 2);
      par.set([kind, py, thr, 0], v * 4); col.set([color[0] * a, color[1] * a, color[2] * a, 1], v * 4);
    }
    const b = q * 4; idx.set([b, b + 1, b + 2, b, b + 2, b + 3], q * 6); q++;
  };
  for (const s of items) {
    if (s.pool > 0) {
      const px = s.px ?? s.x, pz = s.pz ?? s.z, gy = s.gy ?? groundAt(px, pz), r = s.pool, P = CORNERS.map(([cx, cz]) => { const x = px + cx * r, z = pz + cz * r; return [x, Math.min(gy + 1.3, Math.max(gy - 1.3, groundAt(x, z))) + .08, z]; });
      quad(P, {x: px, y: gy + .08, z: pz}, 0, s.street ? 1 : 0, s.thr, s.col, s.poolA);
    }
    if (s.halo > 0) quad([[s.x, s.y, s.z], [s.x, s.y, s.z], [s.x, s.y, s.z], [s.x, s.y, s.z]], s, 1, s.halo, s.thr, s.col, s.haloA);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCenter', new THREE.BufferAttribute(cen, 3)); g.setAttribute('aCorner', new THREE.BufferAttribute(cor, 2));
  g.setAttribute('aParam', new THREE.BufferAttribute(par, 4)); g.setAttribute('aColor', new THREE.BufferAttribute(col, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere(); return g;
}

/* ------------------------------------------------------------------------------------------------------------- runtime */
export class LightField {
  constructor(registry) {
    this.reg = registry; this.night = 0; this.meshes = []; this.grid = new Map(); this.nDyn = 6; this.interior = null; this.cam = new THREE.Vector3();
    this.matMain = glowMaterial(.0055, [330, 500]); this.matWin = glowMaterial(0, [70, 170]);
    this._sel = new Array(MAX_DYN).fill(null); this._selD = new Float32Array(MAX_DYN);
  }
  /** Turn the registry into batched sprite meshes (one per 320 m cell) and the street-lamp lookup grid. */
  finish(scene, {groundAt}) {
    const build = (list, mat, limit) => {
      const cells = new Map(); for (const s of list) { const k = Math.floor(s.x / CELL) + ':' + Math.floor(s.z / CELL); (cells.get(k) || cells.set(k, []).get(k)).push(s); }
      for (const items of cells.values()) {
        const m = new THREE.Mesh(cellGeometry(items, groundAt), mat); m.matrixAutoUpdate = false; m.frustumCulled = true; m.visible = false; m.renderOrder = 6;
        m.userData.limit = limit; scene.add(m); this.meshes.push(m);
      }
    };
    build(this.reg.main, this.matMain, 560); build(this.reg.win, this.matWin, 190);
    for (const s of this.reg.streets) { const k = Math.floor(s.x / GRID) + ':' + Math.floor(s.z / GRID); (this.grid.get(k) || this.grid.set(k, []).get(k)).push(s); }
    scene.onBeforeRender = (renderer, sc, camera) => this.beforeRender(camera);
    patchLampChunks();
    return this;
  }
  /** night: 0..1 dusk ramp, weather: sun|cloud|rain|night, quality: low|medium|high */
  update(t, night, weather, quality) {
    this.night = night; lampNight.value = night;
    for (const m of [this.matMain, this.matWin]) { m.uniforms.uNight.value = night; m.uniforms.uHaze.value = weather === 'rain' ? 1.5 : weather === 'cloud' ? 1.15 : 1; }
    this.nDyn = quality === 'low' ? 3 : quality === 'high' ? 8 : 6;
  }
  /** Replace the street lamps by a few fixed lights (tea shop interior); null = back to the town. */
  setInterior(list) { this.interior = list; }
  beforeRender(camera) {
    const e = camera.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14], night = this.night, inside = !!this.interior;
    const on = inside || night > .002;
    for (const m of this.meshes) { if (!on || inside) { m.visible = false; continue; } const c = m.geometry.boundingSphere; m.visible = Math.hypot(c.center.x - cx, c.center.z - cz) - c.radius < m.userData.limit; }
    lampInfo[0] = 0; lampInfo[1] = 0; if (!on) return;
    const V = camera.matrixWorldInverse.elements; let n = 0;
    const put = (x, y, z, R, r, g, b) => {
      const o = n * 4; lampPos[o] = V[0] * x + V[4] * y + V[8] * z + V[12]; lampPos[o + 1] = V[1] * x + V[5] * y + V[9] * z + V[13]; lampPos[o + 2] = V[2] * x + V[6] * y + V[10] * z + V[14]; lampPos[o + 3] = R;
      lampCol[o] = r; lampCol[o + 1] = g; lampCol[o + 2] = b; n++;
    };
    if (inside) { for (const l of this.interior) if (n < MAX_DYN) put(l.x, l.y, l.z, l.R, l.col[0] * l.I, l.col[1] * l.I, l.col[2] * l.I); lampInfo[0] = n ? 1 : 0; lampInfo[1] = n; return; }
    const K = Math.min(this.nDyn, MAX_DYN), sel = this._sel, selD = this._selD; let cnt = 0;
    const gx = Math.floor(cx / GRID), gz = Math.floor(cz / GRID);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const arr = this.grid.get((gx + i) + ':' + (gz + j)); if (!arr) continue;
      for (const s of arr) {
        const dx = s.x - cx, dy = s.y - cy, dz = s.z - cz, d2 = dx * dx + dy * dy + dz * dz; if (d2 > SEL * SEL) continue;
        let p = cnt < K ? cnt : K - 1; if (cnt >= K && d2 >= selD[K - 1]) continue;
        while (p > 0 && selD[p - 1] > d2) { selD[p] = selD[p - 1]; sel[p] = sel[p - 1]; p--; }
        selD[p] = d2; sel[p] = s; if (cnt < K) cnt++;
      }
    }
    for (let i = 0; i < cnt; i++) {
      const s = sel[i], dx = s.x - cx, dz = s.z - cz, d = Math.hypot(dx, dz);
      const x1 = Math.min(1, Math.max(0, (night - s.thr) / .2)), onK = x1 * x1 * (3 - 2 * x1);
      const t2 = Math.min(1, Math.max(0, (d - HAND0) / (HAND1 - HAND0))), hand = 1 - t2 * t2 * (3 - 2 * t2), f = onK * hand * s.I; if (f <= .5) continue;
      put(s.x, s.y - 1.3, s.z, s.R, s.col[0] * f, s.col[1] * f, s.col[2] * f);   // light centre sits below the fixture so a lamp never floods its own housing
    }
    lampInfo[0] = n ? 1 : 0; lampInfo[1] = n;
  }
}
