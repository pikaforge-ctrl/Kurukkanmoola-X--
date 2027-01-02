import {buildNow,buildInSlices} from './loading.js';
import * as THREE from 'three';
import {FALLS} from '../world-layout.js';
import {waveHeightScale, waterType} from './water-manager.js';
import {turbulenceTexture, PlanarReflection, createKurinjiFalls} from './waterfall.js?v=29';
import {mulberry32, clamp, TAU} from '../kit/util.js';

/* Water material: MeshStandardMaterial patched with a two-phase flow-map normal animation (no visible looping), depth-based
 * shallow/deep colour and opacity (banks show the bed, rivers are dark in the middle), shoreline foam, rapids foam (fast flow)
 * and wave displacement that fades near the bank so the plane never pokes through the terrain. All of it is cheap vertex data. */
export function createWaterMaterial(waterTex, {fall = false, shared = {}} = {}) {
  const uniforms = {uStorm: {value: 1}, uTime: {value: 0}, uNormal: {value: waterTex.normal}, uFoam: {value: waterTex.foam}, uShallow: {value: new THREE.Color('#81966b')}, uDeep: {value: new THREE.Color('#114442')}, uMud: {value: 0}, ...shared};
  const m = new THREE.MeshStandardMaterial({side: THREE.DoubleSide, color: '#2a6b72', roughness: .08, metalness: 0, transparent: true, opacity: 1, depthWrite: false, envMapIntensity: 1.25});
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 aFlow; attribute float aDepth; attribute float aWave; uniform float uStorm;
uniform float uTime; varying vec2 vWXZ; varying vec2 vFlow; varying float vDepth; varying float vY; varying vec3 vWP;`).replace('#include <begin_vertex>', `#include <begin_vertex>
vWXZ = position.xz; vFlow = aFlow; vDepth = aDepth; vY = position.y;
{ vec2 d = vec2(0.82, 0.57); float p = dot(d, position.xz) * 0.1030030 - uTime * 0.9, a = aWave * uStorm * 0.65; transformed.xz += d * a * .8 * cos(p); transformed.y += a * sin(p); }
{ vec2 d = vec2(-0.35, 0.94); float p = dot(d, position.xz) * 0.1698158 - uTime * 1.25, a = aWave * uStorm * 0.35; transformed.xz += d * a * .8 * cos(p); transformed.y += a * sin(p); }
vWP = transformed;
float amp = smoothstep(0.02, 0.9, aDepth) * (${fall ? '0.0' : '1.0'});
float spd = length(aFlow);
transformed.y += (sin(position.x * .27 + uTime * 1.25 + position.z * .19) + sin(position.z * .43 - uTime * 1.6 + position.x * .11)) * .035 * amp * (1.0 + spd * .6);
transformed.y += sin(position.x*.46+position.z*.37-uTime*3.2) * .09 * amp * smoothstep(.9, 2., spd);   // standing waves in rapids`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uTime; uniform sampler2D uNormal; uniform sampler2D uFoam; uniform vec3 uShallow; uniform vec3 uDeep; uniform float uMud;
varying float vY; varying vec3 vWP;
uniform sampler2D uTurb; uniform sampler2D uReflect; uniform mat4 uReflectMatrix; uniform float uPlaneY; uniform float uReflectOn;
float kh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float kn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kh(i),kh(i+vec2(1,0)),f.x),mix(kh(i+vec2(0,1)),kh(i+1.),f.x),f.y);}
varying vec2 vWXZ; varying vec2 vFlow; varying float vDepth;
vec3 flowNormal(vec2 xz, vec2 flow, float scale, float speed, float t) {
  float p1 = fract(t * speed), p2 = fract(t * speed + .5), w = abs(2. * p1 - 1.);
  vec3 a = texture2D(uNormal, xz * scale - flow * p1 * .55).xyz * 2. - 1.;
  vec3 b = texture2D(uNormal, xz * scale - flow * p2 * .55 + .37).xyz * 2. - 1.;
  return mix(a, b, w);
}`).replace('#include <color_fragment>', `#include <color_fragment>
float depthK = smoothstep(0.0, ${fall ? '0.5' : '2.4'}, vDepth);
diffuseColor.rgb = mix(uShallow, uDeep, depthK);
// golden pebbles seen through clear shallows; silt turns the river brown in monsoon
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36,.24,.1) * (.5 + kn(vWXZ * 2.3)), (1. - smoothstep(.1, .9, vDepth)) * .7);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.25,.12,.045), uMud * .85);
float spdF = length(vFlow);
float foamTex = texture2D(uFoam, vWXZ * .07 - vFlow * uTime * .35).r * .65 + texture2D(uFoam, vWXZ * .19 + vFlow * uTime * .2 + .3).r * .35;
float shore = (1.-smoothstep(.0,.55,vDepth)) * (.35 + .65 * foamTex);
// flow-map distortion: two phase-shifted turbulence samples carried along the current
float ph1 = fract(uTime * .18), ph2 = fract(uTime * .18 + .5), phw = abs(2. * ph1 - 1.);
float turb = mix(texture2D(uTurb, vWXZ * .045 - vFlow * ph1 * .3).r, texture2D(uTurb, vWXZ * .045 - vFlow * ph2 * .3 + .41).r, phw);
float rapids = smoothstep(1.0, 1.9, spdF) * smoothstep(.42, .85, turb) * (.35 + .65 * foamTex) * .6;
float hit = (1. - smoothstep(5., 30., length((vWXZ - vec2(${FALLS.x.toFixed(1)}, ${(FALLS.lipZ - 36).toFixed(1)})) * vec2(.75, 1.25)))) * step(abs(vY - ${FALLS.pool.toFixed(1)}), .6);
float churn = hit * smoothstep(.18, .55, turb + hit * .35);
float foam = clamp(churn + shore * (.5 + turb) + rapids${fall ? ' + .55 + foamTex * .4' : ''}, 0., 1.);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .96, .96), foam * .85);
diffuseColor.a = mix(${fall ? '.55' : '.32'}, .96, smoothstep(0., ${fall ? '.6' : '1.5'}, vDepth));
diffuseColor.a = max(diffuseColor.a, foam * .9);
diffuseColor.a = max(diffuseColor.a, smoothstep(2.4, 3.6, spdF) * .94);   // fast water (falls, steep rapids) is solid whitewater
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .96, .98), smoothstep(2.4, 3.6, spdF) * .8);
// whitewater strands: long streaks stretched along the current and down the drop
float fastK = smoothstep(1.2, 3., spdF);
vec2 fd = vFlow / max(spdF, .001);
float across = dot(vWXZ, vec2(-fd.y, fd.x)), along = dot(vWXZ, fd) + (spdF > 2.2 ? -vY * 1.5 : 0.);
float strand = kn(vec2(across * 1.6, along * .16 - uTime * spdF * .55)) * .65 + kn(vec2(across * 4.5, along * .45 - uTime * spdF * 1.4)) * .35;
float white = fastK * smoothstep(.38, .72, strand);
foam = max(foam, white);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.92,.95,.93), white);
diffuseColor.a = max(diffuseColor.a, white);
diffuseColor.rgb *= mix(.7, 1., smoothstep(0., .5, vDepth) + foam);   // occlusion along the banks
diffuseColor.a *= smoothstep(0.0, 0.07, vDepth);`).replace('#include <opaque_fragment>', `// planar reflection on flat water at the mirrored level; sloped rivers keep the sky reflection
if (uReflectOn > .5) {
  float gate = 1. - smoothstep(.35, 1.2, abs(vWP.y - uPlaneY));
  vec3 wN = inverseTransformDirection(normal, viewMatrix);
  vec4 rc = uReflectMatrix * vec4(vWP, 1.0);
  vec3 refl = texture2D(uReflect, rc.xy / rc.w + wN.xz * .16 + (turb - .4) * .004).rgb;
  float fres = .04 + .96 * pow(1. - saturate(dot(normalize(cameraPosition - vWP), wN)), 4.);
  float k = gate * clamp(fres * 1.24 + .15, 0., .92) * (1. - foam);
  outgoingLight = mix(outgoingLight, refl, k);
  diffuseColor.a = max(diffuseColor.a, k * smoothstep(0., .3, vDepth));
}
outgoingLight = min(outgoingLight, vec3(1.6));   // keep sun glints soft: very bright ones bloom into blobs or turn black in the post pass
if (!gl_FrontFacing) { outgoingLight = mix(vec3(.03, .15, .14), vec3(.45, .66, .68), turb); diffuseColor.a = .42; }   // seen from below
#include <opaque_fragment>`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor + .034 + .12*smoothstep(12.,95.,length(cameraPosition-vWP)) + uMud * .1, .85, foam);`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
reflectedLight.directDiffuse += vec3(.12,.3,.14) * directionalLights[0].color * pow(saturate(dot(-normalize(vViewPosition), directionalLights[0].direction)), 3.) * (1. - foam) * .3;   // light through the water
#endif`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(.5, .62, .68) * foam * .24;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  // World-anchored ripples. Never rotate absolute coordinates with a spatially varying current.
  float riverK=smoothstep(.09,.48,spdF);
  float rangeM=length(cameraPosition-vWP);
  vec2 qW=vWXZ;
  mat2 turn=mat2(.61,.7924,-.7924,.61);
  vec2 wind=vec2(.19,.083);
  vec2 drift=mix(wind,vFlow*.64,riverK);
  vec2 bends=vec2(texture2D(uTurb,qW*.028-wind*uTime*.018).r,
                  texture2D(uTurb,turn*qW*.037+wind*uTime*.013).r)-.5;
  vec2 fieldW=qW+bends*.86;
  vec2 fineA=flowNormal(fieldW,drift,.081,.24,uTime).xy;
  vec2 fineB=flowNormal(turn*fieldW,turn*drift,.159,.31,uTime+1.84).xy;
  vec2 grain=fineA*.175+transpose(turn)*fineB*.105;
  vec2 slope=vec2(0.);
  float maskW=smoothstep(.015,.68,vDepth)*(1.-foam);
  for(int i=0;i<7;i++){
    float fi=float(i);
    float angle=fi*2.39996+.35*sin(fi*4.19);
    vec2 dir=vec2(cos(angle),sin(angle));
    float freq=1.11*exp2(fi*.62);
    float phase=dot(fieldW,dir)*freq+fi*1.53;
    float omega=sqrt(9.81*freq)*.73;
    float spread=1.-smoothstep(.42,2.45,fwidth(phase));
    float wave=cos(phase-uTime*omega);
    float shift=dot(dir,vFlow)*freq*.72;
    float cycle=fract(uTime*.22+fi*.31);
    float other=fract(cycle+.5);
    float riverWave=mix(cos(phase-uTime*omega-shift*cycle*4.545),
                         cos(phase-uTime*omega-shift*other*4.545),abs(2.*cycle-1.));
    slope+=dir*mix(wave,riverWave,riverK)*(.042-fi*.0037)*spread;
  }
  slope*=.84+riverK*.28+bends.x*.6;
  // Wind gusts in sheltered water and spreading impact waves at Kurinji.
  float gust=.79+.21*sin(dot(qW,vec2(.072,.094))+.45*uTime+2.1*bends.y);
  slope*=mix(gust,1.,riverK);
  vec2 delta=qW-vec2(${FALLS.x.toFixed(1)},${(FALLS.lipZ-36).toFixed(1)});
  float radius=length(delta);
  if(radius<94. && abs(vY-${FALLS.pool.toFixed(1)})<1.){
    float front=radius+1.15*bends.x;
    slope+=delta/max(.1,radius)*(.082*sin(front*1.82-3.4*uTime)+.043*sin(front*3.3-5.1*uTime))*(1.-smoothstep(18.,94.,radius));
  }
  vec2 tilt=(grain*(1.-smoothstep(8.,60.,rangeM))-slope)*maskW;
  vec3 nW=normalize(vec3(tilt.x,1.,tilt.y));
  normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
}`);
  };
  m.customProgramCacheKey = () => 'kx-water-' + fall;
  m.userData.uniforms = uniforms;
  return m;
}

export class WaterSystem {
  constructor(scene, assets, W) {
    this.scene = scene; this.W = W; this.root = new THREE.Group(); this.root.name = 'water'; scene.add(this.root);
    this.turb = turbulenceTexture(); this.reflection = new PlanarReflection();
    this.material = createWaterMaterial(assets.water, {shared: {uTurb: {value: this.turb}, ...this.reflection.uniforms}});
    // An invisible mesh drawn first: it renders the mirrored view once per frame, before any water is shaded.
    const probe = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(9, 3)), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}));
    probe.frustumCulled = false; probe.renderOrder = -1000;
    probe.onBeforeRender = (renderer, sc, camera) => this.reflection.quality!=='low' && camera!==this.reflection.camera && this.reflection.render(renderer, sc, camera, [...(this.paddy?.wetMeshes||[]),...this.tiles, ...this.streamMeshes, ...(this.falls ? [this.falls.basin] : [])]);   // water only: the falls must appear in the mirror
    scene.add(probe);
    this.tiles = []; this.streamMeshes = []; this.cascades = []; this.stats = {water: 0, streams: 0, streamLength: 0};
  }

  /** Lakes, backwaters, rivers and the town canal: a 10 m raster that may overlap the bank by one cell (terrain hides the overlap). */
  buildBodies() { return buildNow(this.bodyTiles()); }
  buildBodiesAsync() { return buildInSlices(this.bodyTiles()); }
  *bodyTiles() {
    const {W} = this, STEP = 10, TILE = 400, riverNames = new Set(W.watercourses.map(w => w.name));
    const flowAt = (x, z) => {
      let best = Infinity, fx = 0, fz = 0;
      for (const w of W.watercourses) for (let i = 0; i < w.points.length - 1; i++) {
        const a = w.points[i], b = w.points[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - w.width * .5;
        if (d < best) { best = d; const l = Math.sqrt(l2), drop = Math.abs((a[2] ?? 0) - (b[2] ?? 0)), sp = clamp(.45 + drop / l * 55, .45, 2.1); fx = dx / l * sp; fz = dz / l * sp; }
      }
      return [fx, fz];
    };
    const tiles = new Map(), cascades = this.cascades;
    for (let tz = -4150; tz < 4150; tz += TILE) for (let tx = -6000; tx < 6000; tx += TILE) {
      yield;
      let any = false; for (let z = tz; z <= tz + TILE && !any; z += 40) for (let x = tx; x <= tx + TILE; x += 40) if (W.waterInfo(x, z).distance < 24) { any = true; break; }
      if (any) tiles.set(tx + ':' + tz, [tx, tz]);
    }
    for (const [tx, tz] of tiles.values()) {
      const pos = [], flow = [], depth = [], wave = [], idx = [], vid = new Map(), nx = TILE / STEP + 1, infoCache = new Float32Array(nx * nx).fill(NaN);
      const dist = (i, j) => { const k = j * nx + i; if (Number.isNaN(infoCache[k])) infoCache[k] = W.waterInfo(tx + i * STEP, tz + j * STEP).distance; return infoCache[k]; };
      const vert = (i, j) => {
        const k = j * nx + i; let v = vid.get(k); if (v !== undefined) return v;
        const x = tx + i * STEP, z = tz + j * STEP, wi = W.waterInfo(x, z), th = W.terrainHeight(x, z); let level = wi.level, d = clamp(level - th, 0, 7);
        const nearFalls = Math.abs(x - FALLS.x) < 130 && z < -2940 && z > -3140;
        if (nearFalls) { if (z > -2990) { level = Math.min(level, FALLS.lip); d = clamp(level - th, 0, 6); } else { level = Math.min(level, FALLS.pool - .08); d = clamp(level - th, 0, 7); } }
        const onRiver = riverNames.has(wi.name); let fx = 0, fz = 0; if (onRiver) [fx, fz] = flowAt(x, z);
        if (nearFalls && z <= -2990) { const k = Math.min(1, .5 / (Math.hypot(fx, fz) || 1)); fx *= k; fz *= k; }   // calm water below the fall
        if (level - th > 7.5) {   // falls / steep drop: the nominal level is far above the bed -> drape a shallow, fast, foamy cascade over the terrain instead of a floating sheet
          const gx = W.terrainHeight(x + 4, z) - W.terrainHeight(x - 4, z), gz = W.terrainHeight(x, z + 4) - W.terrainHeight(x, z - 4), gl = Math.hypot(gx, gz) || 1, sp = clamp(2.2 + gl / 8 * 5, 2.2, 6.5);
          level = th + 1.1; d = .03 + .2 * clamp(-wi.distance / 14, 0, 1); fx = -gx / gl * sp; fz = -gz / gl * sp; cascades.push([x, th, z]);
        }
        v = pos.length / 3; pos.push(x, level, z); depth.push(d); wave.push(nearFalls || level !== wi.level ? 0 : waveHeightScale(waterType(wi.name), d)); flow.push(onRiver ? fx : .06 * Math.cos(z * .003), onRiver ? fz : .04 * Math.sin(x * .004)); vid.set(k, v); return v;
      };
      for (let j = 0; j < nx - 1; j++) {
       if(j%8===0)yield;
       for (let i = 0; i < nx - 1; i++) {
        const dd = Math.min(dist(i, j), dist(i + 1, j), dist(i, j + 1), dist(i + 1, j + 1)); if (dd > 9) continue;
        const cx0 = tx + i * STEP, cz0 = tz + j * STEP;
        if (Math.abs(cx0 + 5 - FALLS.x) < 90 && cz0 + 5 < -2968 && cz0 + 5 > -3012) continue;   // cliff face
        if (Math.abs(cx0 + 5 - FALLS.x) < 60 && cz0 + 5 > -3110 && cz0 + 5 < -3000) continue;   // the plunge pool mesh covers this block
        const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1);
        if (depth[a] <= 0 && depth[b] <= 0 && depth[c] <= 0 && depth[d] <= 0 && dd > 3) continue;
        idx.push(a, d, b, b, d, c);
      }
      }
      if (!idx.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 2)); g.setAttribute('aDepth', new THREE.Float32BufferAttribute(depth, 1)); g.setAttribute('aWave', new THREE.Float32BufferAttribute(wave, 1));
      const normals=new Float32Array(pos.length);
      for(let i=1;i<normals.length;i+=3)normals[i]=1;
      g.setAttribute('normal', new THREE.BufferAttribute(normals,3)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, this.material); m.renderOrder = 2; m.userData.center = {x: tx + TILE / 2, z: tz + TILE / 2}; this.root.add(m); this.tiles.push(m); this.stats.water += idx.length / 3;
    }
    return this.stats;
  }

  /** Kurinji Falls: cliff, falling water, plunge pool, boulders and mist (see waterfall.js). */
  dressFalls(veg) {
    this.falls = createKurinjiFalls({scene: this.scene, root: this.root, W: this.W, waterMaterial: this.material, turb: this.turb, veg});
  }

  /** Rain-fed hill streams: steepest descent over the heightmap, stopping at water or at a road (culvert). */
  buildStreams({field, veg, count = 22}) {
    const {W} = this, rnd = mulberry32(4242), th = W.terrainHeight, STEP = 11; let made = 0;
    for (let n = 0; n < count * 40 && made < count; n++) {
      const x0 = -5800 + rnd() * 11600, z0 = -4000 + rnd() * 8000, h0 = th(x0, z0);
      if (h0 < 190 || h0 > 620 || !W.forestZone(x0, z0) || W.waterInfo(x0, z0).distance < 60 || field.clearance(x0, z0) < 25) continue;
      let x = x0, z = z0, dirx = 0, dirz = 0, ended = false; const pts = [[x, z]];
      for (let s = 0; s < 220; s++) {
        let bestH = th(x, z), bx = null, bz = null;
        for (let a = 0; a < 16; a++) { const ang = a / 16 * TAU, nx = x + Math.cos(ang) * STEP, nz = z + Math.sin(ang) * STEP, h = th(nx, nz) + (dirx * Math.cos(ang) + dirz * Math.sin(ang) < -.2 ? 2 : 0); if (h < bestH - .05) { bestH = h; bx = nx; bz = nz; } }
        if (bx === null) break;
        dirx = (bx - x) / STEP; dirz = (bz - z) / STEP; x = bx; z = bz; pts.push([x, z]);
        if (W.waterInfo(x, z).distance < 3) { ended = true; break; }
        if (field.clearance(x, z) < 2.2) break;   // meets a road: culvert
      }
      if (pts.length < 14 || (!ended && pts.length < 30)) continue;
      this._ribbon(pts); made++;
      if (veg) for (let i = 2; i < pts.length - 2; i += 2) for (const side of [-1, 1]) if (rnd() < .45) { const p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, off = (2.6 + rnd() * 2.2) * side, x2 = p[0] - dz / l * off, z2 = p[1] + dx / l * off; veg.add(rnd() < .2 ? 'rockBig' : 'rock', x2, th(x2, z2) - .1, z2, {rot: rnd() * TAU, scale: .5 + rnd() * 1.4, variant: Math.floor(rnd() * 2)}); }
    }
    return {streams: made, length: Math.round(this.stats.streamLength)};
  }
  _ribbon(raw) {
    let pts = raw; for (let it = 0; it < 2; it++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(pts[pts.length - 1]); pts = o; }
    const th = this.W.terrainHeight, pos = [], flow = [], depth = [], idx = [], n = pts.length; let len = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, t = i / (n - 1);
      const w = 1.4 + t * 2.4 + Math.sin(i * .7) * .3, p = pts[i]; if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      const slope = Math.abs(th(b[0], b[1]) - th(a[0], a[1])) / l, sp = clamp(.7 + slope * 7, .7, 2.6), y = th(p[0], p[1]) + .1;
      pos.push(p[0] - nx * w, y, p[1] - nz * w, p[0] + nx * w, y, p[1] + nz * w, p[0], y - .02, p[1]); depth.push(.12, .12, .65); flow.push(dx / l * sp, dz / l * sp, dx / l * sp, dz / l * sp, dx / l * sp, dz / l * sp);
    }
    for (let i = 0; i < n - 1; i++) { const a = i * 3, b = a + 3; idx.push(a, a + 2, b, b, a + 2, b + 2, a + 2, a + 1, b + 2, b + 2, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 2)); g.setAttribute('aDepth', new THREE.Float32BufferAttribute(depth, 1));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, k) => k % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.material); m.renderOrder = 3; m.userData.center = {x: g.boundingSphere.center.x, z: g.boundingSphere.center.z, r: g.boundingSphere.radius};
    this.root.add(m); this.streamMeshes.push(m); this.stats.streams++; this.stats.streamLength += len;
  }

  update(t, p, quality = 'medium') {
    this.material.userData.uniforms.uTime.value = t;
    this.falls?.update(t, p, quality); this.reflection.setQuality(quality);
    const range = quality === 'low' ? 1600 : quality === 'high' ? 4200 : 2600;
    for (const m of this.tiles) m.visible = Math.hypot(m.userData.center.x - p.x, m.userData.center.z - p.z) < range + 280;
    for (const m of this.streamMeshes) m.visible = Math.hypot(m.userData.center.x - p.x, m.userData.center.z - p.z) < (quality === 'low' ? 700 : 1500) + m.userData.center.r;
  }
}
