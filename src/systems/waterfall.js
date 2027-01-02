/* Kurinji Falls and planar water reflection.
 * - turbulenceTexture(): tileable fractal turbulence, shared by the fall, the pool foam, the mist and the rock splat.
 * - PlanarReflection: renders the scene mirrored about the flat water level nearest the viewer.
 * - createKurinjiFalls(): splatted rock cliff, ballistic water sheets, plunge pool, boulders, shore and mist. */
import * as THREE from 'three';
import {mulberry32, clamp, TAU} from '../kit/util.js';
import {FALLS, lakes, waterInfo} from '../world-layout.js';

export function turbulenceTexture(size = 256) {
  const rnd = mulberry32(9137), data = new Uint8Array(size * size * 4);
  const lattice = period => { const g = Array.from({length: period * period}, () => rnd() * 2 - 1); return (u, v) => {
    const x = u * period, y = v * period, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, s = fx * fx * (3 - 2 * fx), t = fy * fy * (3 - 2 * fy);
    const at = (a, b) => g[(b % period) * period + (a % period)];
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t; }; };
  for (let c = 0; c < 3; c++) {
    const oct = [4, 8, 16, 32, 64].map(p => lattice(p * (c === 2 ? 2 : 1)));
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let sum = 0, amp = .5; for (const n of oct) { sum += Math.abs(n(x / size, y / size)) * amp; amp *= .55; }
      data[(y * size + x) * 4 + c] = clamp(sum * 420, 0, 255); data[(y * size + x) * 4 + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export class PlanarReflection {
  constructor() {
    this.target = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType});
    this.camera = new THREE.PerspectiveCamera(); this.matrix = new THREE.Matrix4(); this.quality = 'medium';
    this.uniforms = {uReflect: {value: this.target.texture}, uReflectMatrix: {value: this.matrix}, uPlaneY: {value: 0}, uReflectOn: {value: 0}};
  }
  setQuality(quality) {
    if(quality==='low'){
      this.uniforms.uReflectOn.value=0;
      if(this.quality!=='low')this.target.setSize(4,4);
    }
    this.quality=quality;
  }
  /** Mirror about the flat water body (lake, backwater, reservoir, plunge pool) nearest the camera. */
  render(renderer, scene, camera, hide) {
    if (this.quality==='low' || !camera.isPerspectiveCamera || camera === this.camera) return;
    const eye = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
    let best = 700, y = null;
    for (const l of lakes) { const d = (Math.hypot((eye.x - l.cx) / l.rx, (eye.z - l.cz) / l.rz) - 1) * Math.min(l.rx, l.rz); if (d < best && eye.y > l.level + .3) { best = d; y = l.level; } }
    const local=waterInfo(eye.x,eye.z)
    if(local.distance<Math.min(best,55)&&eye.y>local.level+.12)y=local.level
    const fieldY=this.fieldLevel?.(eye.x,eye.z)
    if(fieldY!=null&&eye.y>fieldY+.08&&local.distance>0){best=0;y=fieldY}
    if (y === null) { this.uniforms.uReflectOn.value = 0; return; }
    this.uniforms.uPlaneY.value = y;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2()), scale = this.quality === 'high' ? .6 : .45;
    const w = Math.max(4, Math.round(size.x * scale)), h = Math.max(4, Math.round(size.y * scale));
    if (this.target.width !== w || this.target.height !== h) this.target.setSize(w, h);
    const dir = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld), up = new THREE.Vector3(0, 1, 0).transformDirection(camera.matrixWorld);
    const v = this.camera; v.position.set(eye.x, 2 * y - eye.y, eye.z); v.up.set(up.x, -up.y, up.z);
    v.lookAt(v.position.x + dir.x, v.position.y - dir.y, v.position.z + dir.z); v.far = camera.far; v.updateMatrixWorld(); v.projectionMatrix.copy(camera.projectionMatrix);
    this.matrix.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // oblique near plane: clip everything under the water out of the mirrored view
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y).applyMatrix4(v.matrixWorldInverse), c = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), e = v.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
    const old = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate, shown = hide.map(o => o.visible);
    hide.forEach(o => { o.visible = false; }); renderer.shadowMap.autoUpdate = false; this.uniforms.uReflectOn.value = 0;
    try {
      renderer.setRenderTarget(this.target); renderer.state.buffers.depth.setMask(true); renderer.clear(); renderer.render(scene, v);
    } finally {
      renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = shadows; hide.forEach((o, i) => { o.visible = shown[i]; });
    }
    this.uniforms.uReflectOn.value = 1;
  }
}

/* Triplanar texture splatting: wet rock -> dry rock -> moss, chosen by slope, height above the pool and turbulence noise. */
function splatMaterial(turb, fade = false) {
  const loader = new THREE.TextureLoader(), load = file => { const t = loader.load('./assets/textures/' + file); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const uniforms = {uTurb: {value: turb}, uRock: {value: load('plaster-Diffuse.jpg')}, uMoss: {value: load('grass-Diffuse.jpg')}, uPool: {value: FALLS.pool}};
  const m = new THREE.MeshStandardMaterial({roughness: .9, side: THREE.DoubleSide, alphaHash: fade});
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
varying vec3 sW; varying vec3 sN;${fade ? '\nattribute float aFade; varying float sF;' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 wp = vec4(transformed, 1.); vec3 wn = objectNormal;
#ifdef USE_INSTANCING
  wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;
#endif
  sW = (modelMatrix * wp).xyz; sN = normalize(mat3(modelMatrix) * wn); ${fade ? 'sF = aFade; ' : ''}}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uTurb; uniform sampler2D uRock; uniform sampler2D uMoss; uniform float uPool; varying vec3 sW; varying vec3 sN;${fade ? '\nvarying float sF;' : ''}
vec3 tri(sampler2D t, vec3 p, vec3 w) { return texture2D(t, p.zy).rgb * w.x + texture2D(t, p.xz).rgb * w.y + texture2D(t, p.xy).rgb * w.z; }`).replace('#include <color_fragment>', `#include <color_fragment>
vec3 tw = pow(abs(normalize(sN)), vec3(4.)); tw /= tw.x + tw.y + tw.z;
float nBig = tri(uTurb, sW * .017, tw).r, nSmall = tri(uTurb, sW * .11, tw).g;
float strata = tri(uTurb, vec3(sW.x * .011, sW.y * .032, sW.z * .011), tw).b;
vec3 rock = tri(uRock, sW * .09, tw) * mix(vec3(.11, .10, .09), vec3(.40, .34, .27), clamp(strata * 1.7, 0., 1.)) * (.55 + nSmall * 1.1) * 1.6;
vec3 moss = tri(uMoss, sW * .16, tw) * vec3(.62, .85, .42);
float mossK = smoothstep(.42, .6, nBig + nSmall * .25 + max(normalize(sN).y, 0.) * .42 - .16);
float wet = clamp((1. - smoothstep(1., 9., sW.y - uPool)) + (1. - smoothstep(20., 46., abs(sW.x - ${FALLS.x.toFixed(1)}))) * .8, 0., 1.);
diffuseColor.rgb = mix(rock, moss, mossK * (1. - wet * .45)) * (1. - wet * .5);${fade ? ' diffuseColor.a = sF;' : ''}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(.95, .28, wet * (1. - mossK));`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float hb = tri(uTurb, sW * .11, tw).g * 1.3 + tri(uTurb, sW * .037, tw).r * 3.;
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
  normal = normalize(abs(det) * normal - sign(det) * (dFdx(hb) * r1 + dFdy(hb) * r2)); }`);
  };
  m.customProgramCacheKey = () => 'kx-splat' + fade;
  return m;
}

/* One falling sheet. s runs 0..1 in fall time, so height goes with s*s and the texture accelerates like real water. */
function sheet(turb, shared, {spread, forward, lift, speed, density, seed}) {
  const NU = 48, NS = 70, TOP = 6, pos = [], uv = [], idx = [], drop = FALLS.lip - FALLS.pool;
  for (let j = 0; j <= NS + TOP; j++) for (let i = 0; i <= NU; i++) {
    const u = i / NU, s = Math.max(0, (j - TOP) / NS), a = (u - .5) * 2;
    const width = spread[0] + (spread[1] - spread[0]) * s;
    const x = FALLS.x + a * width + Math.sin(a * 9 + seed) * s * 1.4;
    const z = j < TOP ? FALLS.lipZ + 14 * (1 - j / TOP) : FALLS.lipZ - forward * s - lift * Math.min(1, s * 6) + Math.sin(a * 6.5 + seed) * 1.6 * s + Math.sin(a * 15) * .7 + a * a * 3 * s;
    const y = FALLS.lip + .12 + lift * .2 - drop * s * s - (j < TOP ? 0 : a * a * .5);
    pos.push(x, y, z); uv.push(u, j < TOP ? (j / TOP - 1) * .08 : s);
  }
  for (let j = 0; j < NS + TOP; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .55, transparent: true, depthWrite: false, side: THREE.DoubleSide});
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, shared, {uTurb: {value: turb}});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 fUv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfUv = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uTurb; uniform float uTime; uniform float uLight; varying vec2 fUv;').replace('#include <color_fragment>', `#include <color_fragment>
float t = uTime * ${speed.toFixed(3)};
vec2 warp = (texture2D(uTurb, vec2(fUv.x * 1.3, fUv.y * .7 - t * .6)).rg - .4) * .09;
float streak = texture2D(uTurb, vec2(fUv.x * 3.1 + warp.x + ${(seed * .13).toFixed(3)}, fUv.y * .55 - t)).r;
float fine = texture2D(uTurb, vec2(fUv.x * 9. + warp.x * 2., fUv.y * 1.6 - t * 1.9)).g;
float clump = texture2D(uTurb, vec2(fUv.x * 2. + warp.y, fUv.y * 2.4 - t * 2.3)).b;
float body = (streak - .3) * 1.6 + (fine - .3) * .9 + clump * .3 * fUv.y + .45;
float edge = smoothstep(0., .16 + fUv.y * .1, fUv.x + warp.x * 1.5) * smoothstep(0., .16 + fUv.y * .1, 1. - fUv.x - warp.x * 1.5);
float lipK = smoothstep(.02, .2, fUv.y);
float alpha = smoothstep(${density.toFixed(3)} - .17, ${density.toFixed(3)} + .2, body + (1. - lipK) * .25) * edge;
diffuseColor.rgb = mix(vec3(.11, .24, .21), vec3(.93, .96, .97), clamp(smoothstep(.4, 1.15, body) * .85 + lipK * .18, 0., 1.));
diffuseColor.a = alpha * mix(.8, .97, lipK) * smoothstep(-.08, -.02, fUv.y);`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * .22 * uLight;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal = normalize((viewMatrix * vec4(warp.x * 4., .75, -.65, 0.)).xyz);`);
  };
  m.customProgramCacheKey = () => 'kx-fall-' + seed;
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 4; return mesh;
}

/* Flat plunge pool: flow map pushes outward from the impact and drains downstream. Uses the shared water material.
 * Its edges sit on the 10 m water raster (see water.js) so the two meet without overlapping. */
function pool(W, material) {
  const NX = 40, NZ = 36, pos = [], flow = [], depth = [], idx = [], y = FALLS.pool - .08;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = FALLS.x - 60 + i * 3, z = -3108 + j * 3 - (j === 0 ? 2 : 0);
    const dx = x - FALLS.x, dz = z - (FALLS.lipZ - 36), d = Math.hypot(dx, dz) || 1, push = .95 * Math.exp(-d / 38);
    pos.push(x, y, z); flow.push(dx / d * push + .3 * clamp((x - FALLS.x + 60) / 120, 0, 1), dz / d * push - .16); depth.push(clamp(y - W.terrainHeight(x, z), 0, 7));
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 2)); g.setAttribute('aDepth', new THREE.Float32BufferAttribute(depth, 1));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, k) => k % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, material); mesh.renderOrder = 2; return mesh;
}

/* Cliff laid just in front of the steep terrain band between z=-3000 and z=-2975, with ledges and buttresses. */
function cliff(W, material, turb) {
  const NU = 180, NV = 72, HALF = 135, pos = [], idx = [], data = turb.image.data, S = turb.image.width;
  const noise = (u, v, c) => data[((Math.floor(v * S) % S + S) % S * S + (Math.floor(u * S) % S + S) % S) * 4 + c] / 255;
  for (let j = 0; j <= NV + 1; j++) for (let i = 0; i <= NU; i++) {
    const x = FALLS.x - HALF + i / NU * HALF * 2, v = Math.min(1, j / NV), top = W.terrainHeight(x, -2975), bot = W.terrainHeight(x, -3000), y = bot + (top - bot) * v;
    const fade = clamp((HALF - Math.abs(x - FALLS.x)) / 25, 0, 1), behind = clamp((Math.abs(x - FALLS.x) - 24) / 20, 0, 1);
    const horseshoe = clamp((Math.abs(x - FALLS.x) - 36) / 75, 0, 1) ** 1.6 * 30 * (1 - v * .75);
    const buttress = clamp((noise(x / 120, y / 420, 0) - .2) * 2.4, 0, 1) * 13, cleft = Math.max(0, .2 - noise(x / 55, y / 260, 1)) * 16;
    const ledge = Math.abs(Math.sin(y * .16 + noise(x / 130, y / 90, 2) * 7)) ** 3 * 3.5;
    const bulge = horseshoe + (buttress - cleft + noise(x / 70, y / 55, 0) * 7 + noise(x / 26, y / 30, 1) * 4 + ledge) * (.2 + .8 * behind) * Math.sin(Math.PI * clamp(v * .92 + .04, 0, 1));
    if (j > NV) pos.push(x, top - .4, -2968);   // tuck the top edge into the bank
    else pos.push(x, y + (noise(x / 23, y / 19, 2) - .3) * 2 * fade, -3000 + 25 * v - 1.4 - Math.max(-1, bulge) * fade);
  }
  for (let j = 0; j <= NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material); mesh.receiveShadow = true; return mesh;
}

/* Splatted ground over the basin floor (rock and wet stone near the water, moss further out), dithered at its edge. */
function shore(W, material) {
  const NX = 100, NZ = 60, pos = [], fade = [], idx = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = FALLS.x - 130 + i / NX * 260, z = -3160 + j / NZ * 160;
    pos.push(x, W.terrainHeight(x, z) + .22, z); fade.push(clamp(Math.min(130 - Math.abs(x - FALLS.x), z + 3160) / 30, 0, 1));
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFade', new THREE.Float32BufferAttribute(fade, 1)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material); mesh.receiveShadow = true; return mesh;
}

function boulders(W, material) {
  const rnd = mulberry32(5150), geo = new THREE.IcosahedronGeometry(1, 3), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(.82 + Math.sin(v.x * 4.1 + v.y * 2.3) * .13 + Math.sin(v.z * 5.7 - v.y * 3.1) * .11 + Math.sin((v.x + v.z) * 11) * .04); p.setXYZ(i, v.x, v.y * .72, v.z); }
  geo.computeVertexNormals();
  const list = [], put = (x, z, s, y = W.terrainHeight(x, z)) => list.push([x, y, z, s]);
  for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + rnd() * .1, r = FALLS.poolR - 2 + rnd() * 13, x = FALLS.x + Math.cos(a) * r, z = FALLS.poolZ + Math.sin(a) * r; if (z < -3004 && waterInfo(x, z).name !== 'Kurinji River' || z < -3004 && x < FALLS.x) if (Math.hypot(x + 4943, z + 3101) > 22) put(x, z, x > FALLS.x + 30 ? .7 + rnd() * 1.3 : 1 + rnd() ** 2 * 4.5, Math.max(W.terrainHeight(x, z), FALLS.pool - 1.2)); }
  for (let i = 0; i < 16; i++) { const a = (i % 2 ? -1 : 1) * (19 + rnd() * 20); put(FALLS.x + a, FALLS.lipZ - 28 - rnd() * 14, 2 + rnd() * 3.5, FALLS.pool - .8); }   // splash rocks
  for (let i = 0; i < 10; i++) { const side = i % 2 ? -1 : 1; put(FALLS.x + side * (27 + rnd() * 9), FALLS.lipZ - rnd() * 4, 2 + rnd() * 3, Math.min(W.terrainHeight(FALLS.x + side * (27 + rnd() * 9), FALLS.lipZ), FALLS.lip - 1.5)); }   // lip rocks
  const mesh = new THREE.InstancedMesh(geo, material, list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, s], i) => { o.position.set(x, y + s * .15, z); o.rotation.set(rnd() * .4, rnd() * TAU, rnd() * .4); o.scale.set(s, s * (.7 + rnd() * .5), s * (.8 + rnd() * .5)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
  mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); return mesh;
}

function mist(turb, shared) {
  const rnd = mulberry32(31), pos = [], seed = [];
  for (let i = 0; i < 520; i++) { pos.push(FALLS.x + (rnd() - .5) * 52, FALLS.pool + .5, FALLS.lipZ - 36 + (rnd() - .5) * 14); seed.push(rnd(), i < 300 ? 0 : 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 2));
  const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {...shared, uTurb: {value: turb}, uScale: {value: 600}},
    vertexShader: `attribute vec2 aSeed; uniform float uTime; uniform float uScale; varying float a; varying float s;
void main(){ s = aSeed.x; float spray = 1. - aSeed.y, k = fract(uTime * mix(.11, .55, spray) + s * 7.13), ang = s * 91.7;
  vec3 q = position + vec3(cos(ang) * k * mix(26., 12., spray), mix(k * 30., k * 36. - k * k * 36., spray), -abs(sin(ang)) * k * mix(30., 14., spray));
  vec4 mv = viewMatrix * vec4(q, 1.); float size = mix(8. + k * 20., .7 + s, spray);
  a = smoothstep(0., .12, k) * (1. - k) * mix(.2, .65, spray) * smoothstep(4., 30., -mv.z);
  gl_PointSize = min(size * uScale / max(-mv.z, 1.), 512.); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uTurb; uniform float uLight; varying float a; varying float s;
void main(){ vec2 c = gl_PointCoord - .5; float puff = texture2D(uTurb, gl_PointCoord * .6 + s).r;
  float al = a * smoothstep(.5, .08, length(c) + (puff - .4) * .25); if (al < .004) discard;
  gl_FragColor = vec4(vec3(.82, .87, .9) * (.12 + .88 * uLight), al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`});
  const points = new THREE.Points(g, m); points.frustumCulled = false; points.renderOrder = 5;
  points.onBeforeRender = (renderer, scene, camera) => { const t = renderer.getRenderTarget(), h = t ? t.height : renderer.domElement.height; m.uniforms.uScale.value = h * camera.projectionMatrix.elements[5] * .5; };
  return points;
}

export function createKurinjiFalls({scene, root, W, waterMaterial, turb, veg}) {
  const shared = {uTime: {value: 0}, uLight: {value: 1}}, group = new THREE.Group(); group.name = 'kurinji-falls';
  const splat = splatMaterial(turb), spray = mist(turb, shared);
  const basin = pool(W, waterMaterial);
  group.add(cliff(W, splat, turb), shore(W, splatMaterial(turb, true)), boulders(W, splat), basin,
    sheet(turb, shared, {spread: [23, 30], forward: 34, lift: 0, speed: .62, density: .56, seed: 1}),
    sheet(turb, shared, {spread: [19, 25], forward: 37, lift: 2.2, speed: .78, density: .82, seed: 2}),
    sheet(turb, shared, {spread: [6, 9], forward: 40, lift: 3.6, speed: .9, density: .76, seed: 3}), spray);
  // ferns, grass and bamboo on the ledges and around the basin; tall trees are kept out so the falls stay visible
  const rnd = mulberry32(88);
  if (veg) for (let i = 0; i < 700; i++) {
    const x = FALLS.x + (rnd() - .5) * 230, z = -3135 + rnd() * 135;
    if (waterInfo(x, z).distance < 3 || Math.hypot(x - FALLS.x, z - FALLS.poolZ) < FALLS.poolR + 7) continue;
    veg.add(rnd() < .45 ? 'fern' : rnd() < .7 ? 'grass' : 'bush', x, W.terrainHeight(x, z) - .1, z, {rot: rnd() * TAU, scale: 1 + rnd() * 1.6, variant: Math.floor(rnd() * 4)});
  }
  // palms and forest trees frame the two sides and the top of the gorge
  if (veg) for (let i = 0; i < 170; i++) {
    const side = rnd() < .5 ? -1 : 1, onTop = i % 3 === 0, x = FALLS.x + side * (onTop ? 34 + rnd() * 80 : 66 + rnd() * 65), z = onTop ? -2972 + rnd() * 30 : -3145 + rnd() * 110;
    if (waterInfo(x, z).distance < 5 || Math.hypot(x - FALLS.x, z - FALLS.poolZ) < FALLS.poolR + 14) continue;
    veg.add(rnd() < .28 ? 'coconut' : rnd() < .6 ? 'mango' : 'jackfruit', x, W.terrainHeight(x, z) - .2, z, {rot: rnd() * TAU, scale: .8 + rnd() * .5});
  }
  root.add(group);
  const sun = scene.children.find(o => o.isDirectionalLight);
  return {group, basin, update(t, p) {
    group.visible = Math.hypot(FALLS.x - p.x, FALLS.poolZ - p.z) < 2400; spray.visible = Math.hypot(FALLS.x - p.x, FALLS.poolZ - p.z) < 900;
    shared.uTime.value = t; shared.uLight.value = clamp((sun?.intensity ?? 3) / 3, .08, 1);
  }};
}
