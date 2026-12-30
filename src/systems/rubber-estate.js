import * as THREE from 'three';
import {mulberry32, TAU} from '../kit/util.js';

export const ESTATE = {x0: 1200, x1: 2200, z0: 1600, z1: 1900};
export const inEstate = (x, z) => x > ESTATE.x0 - 4 && x < ESTATE.x1 + 4 && z > ESTATE.z0 - 4 && z < ESTATE.z1 + 4;
const PATH_Z = 1750, CHUNK = 50;
const HOUSE = {x: 1236, z: 1724}, LINES = {x: 1258, z: 1726};

/* procedural colour + normal + roughness set from tileable value noise */
export function texSet(base, alt, seed, sx, sy, bump = 3) {
  const N = 128, r = mulberry32(seed), g = Array.from({length: 1024}, r);
  const noise = (x, y, f, fy = f) => { const u = x / N * f, v = y / N * fy, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, at = (p, q) => g[((p % f) + (q % fy) * 37) % 1024];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; };
  const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = noise(x, y, sx, sy) * .65 + noise(x, y, sx * 4, sy * 4) * .35;
  const col = new Uint8Array(N * N * 4), nor = new Uint8Array(N * N * 4), rou = new Uint8Array(N * N * 4), A = new THREE.Color(base), B = new THREE.Color(alt), c = new THREE.Color();
  const H = (x, y) => h[((y + N) % N) * N + (x + N) % N];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, t = Math.min(1, Math.max(0, (H(x, y) - .35) * 3));
    c.copy(A).lerp(B, t).convertLinearToSRGB(); col.set([c.r * 255, c.g * 255, c.b * 255, 255], i);
    const n = new THREE.Vector3((H(x - 1, y) - H(x + 1, y)) * bump, (H(x, y - 1) - H(x, y + 1)) * bump, 1).normalize();
    nor.set([n.x * 127 + 128, n.y * 127 + 128, n.z * 127 + 128, 255], i); const q = 255 - H(x, y) * 60; rou.set([q, q, q, 255], i); }
  const tex = (d, srgb) => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return {map: tex(col, true), normalMap: tex(nor), roughnessMap: tex(rou)};
}

function merge(list) {
  const pos = [], nor = [], uv = [];
  for (const src of list) { const g = src.index ? src.toNonIndexed() : src; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}
const UP = new THREE.Vector3(0, 1, 0);
function limb(a, b, r0, r1, sides) {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), sides, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g;
}
const card = (p, s, rx, ry) => new THREE.PlaneGeometry(s, s).rotateX(rx).rotateY(ry).translate(p.x, p.y, p.z);

/* recursive branching tree; lod 1 keeps one branch level */
export function tree(v, lod) {
  const r = mulberry32(900 + v * 31), wood = [], leaf = [], top = new THREE.Vector3((r() - .5) * .5, 6 + v * .4, (r() - .5) * .5);
  wood.push(limb(new THREE.Vector3(), top, .19, .11, lod ? 4 : 8));
  const grow = (p, dir, len, rad, depth) => {
    const e = p.clone().addScaledVector(dir, len); wood.push(limb(p, e, rad, rad * .55, lod ? 3 : 5));
    if (depth === 0) { for (let k = 0; k < (lod ? 1 : 3); k++) leaf.push(card(e.clone().add(new THREE.Vector3(r() - .5, r() * .7, r() - .5)), lod ? 2.8 : 1.7, -1.2 + r() * .9, r() * TAU)); return; }
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + r() * 1.2; grow(e, dir.clone().add(new THREE.Vector3(Math.cos(a) * .8, .25, Math.sin(a) * .8)).normalize(), len * .7, rad * .55, depth - 1); }
  };
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + v; grow(top, new THREE.Vector3(Math.cos(a) * .45, 1, Math.sin(a) * .45).normalize(), 2.1, .09, lod ? 1 : 2); }
  return {wood: merge(wood), leaf: merge(leaf)};
}

export function createRubberEstate({scene, collision, W, time}) {
  const R = mulberry32(2027), th = W.terrainHeight, root = new THREE.Group(); root.name = 'rubber-estate'; scene.add(root);
  const std = o => new THREE.MeshStandardMaterial({roughness: 1, ...o});
  const barkT = texSet('#6f6c5f', '#c9c6b4', 5, 6, 10, 4), soilT = texSet('#4a2b18', '#8a6136', 9, 8, 8, 5);
  const bark = std(barkT), soil = std({...soilT, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  const flat = c => std({color: c, roughness: .85});
  const white = flat('#eee8d2'), black = flat('#241a14'), shell = flat('#5a3b24'), tarp = std({color: '#2b3340', side: THREE.DoubleSide}), sheet = std({color: '#c89a48', side: THREE.DoubleSide});

  /* leaf cluster texture (alpha mask) */
  const N = 128, px = new Uint8Array(N * N * 4), lr = mulberry32(44);
  for (let k = 0; k < 46; k++) { const cx = 16 + lr() * 96, cy = 16 + lr() * 96, a = lr() * TAU, g = 90 + lr() * 80;
    for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) { const u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a); if ((u / 14) ** 2 + (v / 6) ** 2 > 1) continue;
      const i = (Math.floor(cy + y) * N + Math.floor(cx + x)) * 4, m = Math.abs(v) < .8 ? 35 : 0; px.set([g * .55 + m, g + m, g * .28, 255], i); } }
  const leafTex = new THREE.DataTexture(px, N, N); leafTex.colorSpace = THREE.SRGBColorSpace; leafTex.magFilter = THREE.LinearFilter; leafTex.needsUpdate = true;
  const leafMat = std({map: leafTex, alphaTest: .5, side: THREE.DoubleSide, roughness: .75});
  leafMat.onBeforeCompile = sh => {   // wind + back-lit translucency
    sh.uniforms.uWind = time;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = instanceMatrix * vec4(position,1.0); transformed.x += sin(uWind*1.6 + wp.x*.3 + wp.y)*.09; transformed.z += cos(uWind*1.3 + wp.z*.3)*.07;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 sunV = normalize((viewMatrix*vec4(.4,.75,.3,0.)).xyz);
      totalEmissiveRadiance += diffuseColor.rgb * (.07 + .5*pow(max(dot(-normalize(vViewPosition), sunV),0.),3.));`);
  };
  leafMat.customProgramCacheKey = () => 'kx-rubber-leaf';
  const fallen = std({map: leafTex, color: '#e09a4a', alphaTest: .5, side: THREE.DoubleSide});

  const geo = [0, 1, 2, 3].map(v => [tree(v, 0), tree(v, 1)]);
  /* tapping panel: slanted cut, spout and coconut-shell cup of latex */
  const cutGeo = merge([new THREE.CylinderGeometry(.178, .182, .06, 10, 1, true, -1, 2).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, .9, 0, 0, 0)).translate(0, 1.3, 0),
    new THREE.BoxGeometry(.025, .02, .12).translate(0, 1.06, .22)]);
  const cupGeo = new THREE.SphereGeometry(.1, 8, 4, 0, TAU, Math.PI / 2, Math.PI / 2).translate(0, 1.04, .28);
  const latexGeo = new THREE.CircleGeometry(.085, 8).rotateX(-Math.PI / 2).translate(0, 1.035, .28);
  const guardGeo = new THREE.CylinderGeometry(.2, .36, .2, 10, 1, true).translate(0, 1.72, 0);
  const litterGeo = merge([0, 1, 2].map(i => new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2).rotateY(i * 2).translate(Math.cos(i * 2.1) * 1.3, .1 + i * .015, Math.sin(i * 2.1) * 1.3)));
  const cover = merge([0, 1, 2].map(i => new THREE.PlaneGeometry(.8, .5).rotateY(i * TAU / 3).translate(0, .2, 0)));

  /* far billboard: trunk + crown, two crossed quads */
  const farGeo = merge([0, 1].map(i => new THREE.PlaneGeometry(6.5, 5).translate(0, 8.6, 0).rotateY(i * Math.PI / 2)));
  const farTrunk = merge([0, 1].map(i => new THREE.PlaneGeometry(.35, 7).translate(0, 3.5, 0).rotateY(i * Math.PI / 2)));

  /* planting: rows 5 m apart, trees 4 m apart */
  const chunks = new Map(), free = (x, z) => !W.isWater(x, z) && W.nearestRoad(x, z).distance > 9 && Math.hypot(th(x + 4, z) - th(x, z), th(x, z + 4) - th(x, z)) < 2
    && Math.abs(z - PATH_Z) > 3.5 && !(x < 1276 && z > 1710 && z < 1742) && !collision.circleHits(x, z, 1, -Infinity, Infinity, ['wall']);
  let trees = 0;
  for (let x = ESTATE.x0 + 4; x < ESTATE.x1; x += 5) for (let z = ESTATE.z0 + 3; z < ESTATE.z1; z += 4) {
    if (!free(x, z)) continue;
    const key = Math.floor(x / CHUNK) + ':' + Math.floor(z / CHUNK); let c = chunks.get(key);
    if (!c) chunks.set(key, c = {x: (Math.floor(x / CHUNK) + .5) * CHUNK, z: (Math.floor(z / CHUNK) + .5) * CHUNK, list: [], lod: [null, null, null]});
    const t = {x, z, y: th(x, z) - .05, v: Math.floor(R() * 4), s: .9 + R() * .2, guard: R() < .18}; c.list.push(t); trees++;
    collision.add({x, z, w: .36, d: .36, baseY: t.y, height: 8, kind: 'tree'});
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  function inst(group, g, mat, list, place, shadow = false) {
    if (!list.length) return; const m = new THREE.InstancedMesh(g, mat, list.length);
    list.forEach((t, i) => { const [x, y, z, rot, s] = place(t, i); m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, rot), S.set(s, s, s))); });
    m.computeBoundingSphere(); m.castShadow = shadow; m.receiveShadow = true; group.add(m);
  }
  const at = t => [t.x, t.y, t.z, 0, t.s];   // tapping faces stay aligned along the row
  function buildLod(c, l) {
    const g = new THREE.Group(); root.add(g);
    if (l === 2) { inst(g, farGeo, leafMat, c.list, at); inst(g, farTrunk, bark, c.list, at); return g; }
    for (let v = 0; v < 4; v++) { const list = c.list.filter(t => t.v === v); inst(g, geo[v][l].wood, bark, list, at, !l); inst(g, geo[v][l].leaf, leafMat, list, at, !l); }
    if (!l) {
      inst(g, cutGeo, white, c.list, at); inst(g, cupGeo, shell, c.list, at); inst(g, latexGeo, white, c.list, at);
      inst(g, guardGeo, tarp, c.list.filter(t => t.guard), at);
      const near = k => t => { const x = t.x + 2.5 + (k - 1) * .4, z = t.z + 2; return [x, th(x, z), z, t.x * 7 + t.z * k, .8 + (k % 2) * .4]; };
      inst(g, litterGeo, fallen, c.list, near(1)); inst(g, cover, leafMat, c.list.filter((t, i) => i % 3 === 0), near(0));
    }
    return g;
  }

  /* draped ground; vertices sit on the terrain so walking and driving are unchanged */
  function drape(x0, z0, w, d, mat, lift, step = 6.25) {
    const g = new THREE.PlaneGeometry(w, d, Math.ceil(w / step), Math.ceil(d / step)).rotateX(-Math.PI / 2).translate(x0 + w / 2, 0, z0 + d / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { p.setY(i, th(p.getX(i), p.getZ(i)) + lift); uv.setXY(i, p.getX(i) / 7, p.getZ(i) / 7); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; root.add(m); return m;
  }
  const litter=new THREE.TextureLoader().load(new URL('../../assets/soil5.jpg',import.meta.url).href)
  litter.colorSpace=THREE.SRGBColorSpace;litter.wrapS=litter.wrapT=THREE.RepeatWrapping;litter.repeat.set(2,2);soil.map=litter
  drape(ESTATE.x0, ESTATE.z0, 1000, 300, soil, .06);
  drape(ESTATE.x0, PATH_Z - 2.2, 1000, 4.4, std({...soilT, color: '#d98b62', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4}), .11, 3.125);

  const props = new THREE.Group(); root.add(props);
  const box = (w, h, d, x, y, z, mat, parent = props) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const solid = (x, z, w, d, height) => collision.add({x, z, w, d, baseY: th(x, z), height, kind: 'wall'});
  /* smoke house */
  { const {x, z} = HOUSE, y = th(x, z); box(10, 3.6, 6, x, y + 1.6, z, flat('#8c4a32')); for (const s of [-1, 1]) box(10.8, .15, 3.9, x, y + 4.2, z + s * 1.65, flat('#5b2f24')).rotation.x = s * .45;
    box(1.4, 2.3, .1, x, y + 1.15, z + 3.05, black); box(.8, 2.6, .8, x + 3.6, y + 4.6, z, black); solid(x, z, 10, 6, 4); }
  /* rubber sheet drying lines */
  for (let row = 0; row < 3; row++) { const z = LINES.z - 5 + row * 5, y = th(LINES.x, z);
    for (const s of [-1, 1]) box(.14, 2.3, .14, LINES.x + s * 6, y + 1.1, z, shell); box(12, .04, .04, LINES.x, y + 2.15, z, black);
    for (let i = 0; i < 10; i++) box(.85, 1.2, .025, LINES.x - 5 + i * 1.1, y + 1.55, z, sheet); }
  /* gate with Malayalam signboard at the west end of the path */
  { const x = ESTATE.x0 + 2, y = th(x, PATH_Z); for (const s of [-1, 1]) { box(.6, 4.6, .6, x, y + 2.2, PATH_Z + s * 3.2, white); solid(x, PATH_Z + s * 3.2, .6, .6, 4.6); }
    let mat = flat('#1f4a30');
    if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const k = c.getContext('2d');
      k.fillStyle = '#1f4a30'; k.fillRect(0, 0, 1024, 192); k.fillStyle = '#f7efcf'; k.textAlign = 'center'; k.font = 'bold 72px "Noto Sans Malayalam", sans-serif'; k.fillText('കണ്ണാടിക്കൽ റബ്ബർ എസ്റ്റേറ്റ്', 512, 92, 990); k.font = 'bold 40px sans-serif'; k.fillText('KANNADIKAL RUBBER ESTATE', 512, 155);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; mat = std({map: t}); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.25), mat); sign.material.side = THREE.FrontSide; sign.position.set(x - .35, y + 4.9, PATH_Z); sign.rotation.y = -Math.PI / 2; props.add(sign);
    const back = sign.clone(); back.position.x = x + .35; back.rotation.y = Math.PI / 2; props.add(back); }
  /* tappers at work beside their trees */
  const all = [...chunks.values()].flatMap(c => c.list), skin = flat('#8a5a3c'), shirt = flat('#3f6c8f'), mundu = flat('#d8d2c0');
  for (let n = 0; n < 8; n++) { const t = all.filter(a => Math.abs(a.z - PATH_Z) < 14)[n * 17 + 3]; if (!t) break;
    const p = new THREE.Group(); p.position.set(t.x, th(t.x, t.z + .75), t.z + .75); p.rotation.y = Math.PI; props.add(p);
    box(.36, .8, .25, 0, .45, 0, mundu, p); box(.46, .6, .28, 0, 1.12, 0, shirt, p); box(.27, .28, .27, 0, 1.6, 0, skin, p);
    const arm = box(.1, .1, .55, .2, 1.28, .3, skin, p); arm.onBeforeRender = () => { arm.position.y = 1.28 + Math.sin(time.value * 3 + n) * .07; }; }

  /* falling leaves and dust, wrapped around the camera in the shader */
  function motes(count, size, color, fall, opacity) {
    const p = new Float32Array(count * 3); for (let i = 0; i < p.length; i++) p[i] = R() * 40;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({color, size, transparent: true, opacity, depthWrite: false});
    m.onBeforeCompile = sh => { sh.uniforms.uT = time; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      vec3 q = position + vec3(sin(uT*.7+position.y)*1.2, -uT*float(${fall}), cos(uT*.5+position.x));
      vec3 transformed = mod(q - cameraPosition + 20., 40.) - 20. + cameraPosition;`); };
    m.customProgramCacheKey = () => 'kx-motes' + fall;
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; root.add(pts); return pts;
  }
  const leaves = motes(260, .16, '#c9862f', .9, .95), dust = motes(500, .035, '#ffe9b0', .08, .6);

  /* light shafts */
  const sd = new Uint8Array(32 * 32 * 4); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) sd.set([255, 235, 170, 70 * Math.sin(Math.PI * x / 31) ** 2 * Math.sin(Math.PI * y / 31)], (y * 32 + x) * 4);
  const st = new THREE.DataTexture(sd, 32, 32); st.magFilter = THREE.LinearFilter; st.needsUpdate = true;
  const shaftMat = new THREE.MeshBasicMaterial({map: st, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide});
  const shafts = new THREE.Group(); root.add(shafts);
  for (let x = ESTATE.x0 + 20; x < ESTATE.x1; x += 23) { const z = PATH_Z + (R() - .5) * 30, m = new THREE.Mesh(new THREE.PlaneGeometry(2 + R() * 2, 13), shaftMat); m.position.set(x, th(x, z) + 5.5, z); m.rotation.set(0, R() * .6 - .3, -.45); shafts.add(m); }

  function update(px_, pz, quality = 'medium') {
    const q = quality === 'low' ? .6 : quality === 'high' ? 1.4 : 1;
    for (const c of chunks.values()) {
      const d = Math.max(0, Math.hypot(c.x - px_, c.z - pz) - CHUNK * .7), l = d < 45 * q ? 0 : d < 150 * q ? 1 : d < 1100 * q ? 2 : -1;
      if (l >= 0) c.lod[l] ||= buildLod(c, l);
      c.lod.forEach((g, i) => { if (g) g.visible = i === l; });
    }
    const dist = Math.hypot(Math.max(ESTATE.x0 - px_, 0, px_ - ESTATE.x1), Math.max(ESTATE.z0 - pz, 0, pz - ESTATE.z1));
    props.visible = dist < 250 * q; leaves.visible = dust.visible = dist < 5; shafts.visible = quality !== 'low' && dist < 120;
  }
  return {update, trees, chunks};
}
