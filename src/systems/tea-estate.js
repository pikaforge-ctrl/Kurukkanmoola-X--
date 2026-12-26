import * as THREE from 'three';
import {mulberry32, TAU} from '../kit/util.js';
import {tree} from './rubber-estate.js';

const A = {x0: -4700, x1: -3330, z0: 660, z1: 1830}, CH = 60;

export function createTea({scene, collision, W, time}) {
  const R = mulberry32(90210), th = W.terrainHeight, root = new THREE.Group(); root.name = 'tea'; scene.add(root);
  const roadClear = (x, z, m) => { const r = W.nearestRoad(x, z, true); return r.distance > r.road.width / 2 + m; };
  const open = (x, z, r = 1) => !W.isWater(x, z) && roadClear(x, z, 2) && !collision.circleHits(x, z, r, -Infinity, Infinity, ['wall']);
  const soilZ = [850, 1180, 1520], lane = (i, x) => soilZ[i] + Math.sin(x * .012 + i * 2) * 40;

  /* factory and worker houses on the gentlest open ground near the landmark */
  function site(w, d, tx, tz) {
    for (let r = 0; r < 300; r += 12) for (let a = 0; a < 16; a++) { const x = tx + Math.cos(a / 16 * TAU) * r, z = tz + Math.sin(a / 16 * TAU) * r;
      const pts = [[0, 0], [-w, -d], [w, -d], [-w, d], [w, d]].map(([i, j]) => [x + i / 2, z + j / 2]), hs = pts.map(p => th(...p));
      if (pts.every(p => open(...p, 3) && roadClear(...p, 5)) && Math.max(...hs) - Math.min(...hs) < 2.5) return {x, z, w, d}; }
  }
  const factory = site(30, 14, -3840, 1060), houses = [];
  for (let i = 0; i < 6; i++) { const h = site(7, 6, -3960 + i * 11, 1010); if (h && !houses.some(o => Math.hypot(o.x - h.x, o.z - h.z) < 9)) houses.push(h); }
  const built = [factory, ...houses].filter(Boolean), reserved = (x, z) => built.some(b => Math.abs(x - b.x) < b.w / 2 + 4 && Math.abs(z - b.z) < b.d / 2 + 4)
    || soilZ.some((_, i) => Math.abs(z - lane(i, x)) < 3.5);

  /* contour rows: marching squares on height levels; every 7th level is left as a picking path */
  const chunks = new Map(), taken = new Set(), cells = new Set(), C = 2, STEP = .22; let total = 0;
  function bush(x, z) {
    const k = Math.round(x / 1.15) + ':' + Math.round(z / 1.15); if (taken.has(k) || reserved(x, z) || !open(x, z)) return; taken.add(k); cells.add(Math.floor(x / 8) + ':' + Math.floor(z / 8));
    const key = Math.floor(x / CH) + ':' + Math.floor(z / CH); let c = chunks.get(key);
    if (!c) chunks.set(key, c = {x: (Math.floor(x / CH) + .5) * CH, z: (Math.floor(z / CH) + .5) * CH, list: [], g: [null, null, null]});
    c.list.push([x, th(x, z), z, R() * TAU, .85 + R() * .3]); total++;
  }
  for (let x = A.x0; x < A.x1; x += C) for (let z = A.z0; z < A.z1; z += C) {
    const p = [[x, z], [x + C, z], [x + C, z + C], [x, z + C]], h = p.map(([i, j]) => th(i, j) + .08 * (j + 8 * Math.sin(i * .02)));
    for (let L = Math.ceil(Math.min(...h) / STEP); L * STEP < Math.max(...h); L++) {
      if (L % 9 === 0) continue; const v = L * STEP, cut = [];
      for (let e = 0; e < 4; e++) { const a = h[e], b = h[(e + 1) % 4]; if ((a < v) !== (b < v)) { const t = (v - a) / (b - a), P = p[e], Q = p[(e + 1) % 4]; cut.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); } }
      if (cut.length > 1) { const [a, b] = cut, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.15); for (let i = 0; i < n; i++) bush(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); }
    }
  }
  const contains = (x, z) => cells.has(Math.floor(x / 8) + ':' + Math.floor(z / 8)) || built.some(b => Math.hypot(x - b.x, z - b.z) < 20);

  /* leaf material with wind-free back-lit translucency */
  const N = 64, px = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x % 21) - 10, v = (y % 21) - 10, a = (u + v) * .7, b = (u - v) * .7, m = Math.abs(b) < .8 ? 40 : 0;
    if ((a / 12) ** 2 + (b / 6.5) ** 2 < 1) px.set([60 + m, 115 + m + ((x * 7 + y * 3) % 30), 35, 255], (y * N + x) * 4); }
  const tex = new THREE.DataTexture(px, N, N); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  function translucent(o) {
    const m = new THREE.MeshStandardMaterial({roughness: .8, side: THREE.DoubleSide, ...o});
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb*(.05+.55*pow(max(dot(-normalize(vViewPosition), normalize((viewMatrix*vec4(.4,.6,.3,0.)).xyz)),0.),3.));`); };
    m.customProgramCacheKey = () => 'kx-tea-sss'; return m;
  }
  const leaf = translucent({map: tex, alphaTest: .5}), core = translucent({color: '#3c6226'}), farMat = translucent({color: '#4b732c'});
  function merge(list) {
    const g = new THREE.BufferGeometry(), src = list.map(l => l.index ? l.toNonIndexed() : l);
    for (const [n, s] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(src.flatMap(l => [...l.attributes[n].array]), s)); return g;
  }
  const dome = (d, s) => new THREE.IcosahedronGeometry(.68, d).scale(s, .72 * s, s).translate(0, .42, 0);
  const sprigs = merge(Array.from({length: 16}, (_, i) => { const a = i * 2.4, e = .15 + (i % 5) * .25; return new THREE.PlaneGeometry(.5, .5).rotateX(-1.2 + e * .5).rotateY(a).translate(Math.sin(a) * Math.cos(e) * .66, .45 + Math.sin(e) * .46, Math.cos(a) * Math.cos(e) * .66); }));
  const near = dome(1, .92), mid = dome(0, 1.2), far = dome(0, 1.9);

  const M = new THREE.Object3D();
  function inst(geo, mat, list, parent = root) {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length;
    list.forEach(([x, y, z, r, s], i) => { M.position.set(x, y, z); M.rotation.y = r; M.scale.setScalar(s); M.updateMatrix(); m.setMatrixAt(i, M.matrix); });
    m.computeBoundingSphere(); m.receiveShadow = true; parent.add(m); return m;
  }
  function make(c, l) {
    const g = new THREE.Group(); root.add(g);
    if (l === 0) { inst(near, core, c.list, g); inst(sprigs, leaf, c.list, g); }
    else inst(l === 1 ? mid : far, farMat, c.list.filter((_, i) => i % (l === 1 ? 2 : 6) === 0), g);
    return g;
  }

  /* red soil roads */
  const red = new THREE.MeshStandardMaterial({color: '#a4482a', roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3});
  soilZ.forEach((_, i) => { const pos = [], at = (x, s) => { const z = lane(i, x) + s; return [x, th(x, z) + .1, z]; };
    for (let x = A.x0; x < A.x1; x += 4) if (!W.isWater(x, lane(i, x))) pos.push(...at(x, -2.2), ...at(x, 2.2), ...at(x + 4, -2.2), ...at(x + 4, -2.2), ...at(x, 2.2), ...at(x + 4, 2.2));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, red); m.receiveShadow = true; root.add(m); });

  /* silver oak shade trees */
  const oaks = [];
  for (let x = A.x0 + 9; x < A.x1; x += 24) for (let z = A.z0 + 9; z < A.z1; z += 24) { const i = x + R() * 8, j = z + R() * 8; if (reserved(i, j) || !open(i, j)) continue;
    oaks.push([i, th(i, j), j, R() * TAU, 1 + R() * .35]); collision.add({x: i, z: j, w: .45, d: .45, baseY: th(i, j), height: 9, kind: 'tree'}); }
  const oak = tree(1, 1), oakGroups = new Map();
  for (const o of oaks) { const k = Math.floor(o[0] / 200) + ':' + Math.floor(o[2] / 200); if (!oakGroups.has(k)) oakGroups.set(k, []); oakGroups.get(k).push(o); }
  const trunkMat = new THREE.MeshStandardMaterial({color: '#8d8f88', roughness: 1}), oakLeaf = translucent({map: tex, alphaTest: .5, color: '#b9d6b0'});
  const oakMeshes = [...oakGroups.values()].flatMap(l => [inst(oak.wood, trunkMat, l), inst(oak.leaf, oakLeaf, l)]);

  /* factory, worker houses, pickers with baskets */
  const props = new THREE.Group(); root.add(props);
  const flat = c => new THREE.MeshStandardMaterial({color: c, roughness: .9});
  const white = flat('#d9d6c8'), tin = flat('#8c3b2e'), dark = flat('#2c3032'), cane = flat('#a77b3c'), skin = flat('#8a5a3c'), cloth = [flat('#b8324f'), flat('#2e6f8e'), flat('#d29a1f')];
  const part = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  for (const b of built) {
    const big = b === factory, y = th(b.x, b.z), H = big ? 7 : 3, g = new THREE.Group(); g.position.set(b.x, y, b.z); props.add(g);
    part(g, box(b.w, H + 2, b.d), white, 0, H / 2 - 1, 0);
    for (const s of [-1, 1]) part(g, box(b.w + 1, .2, b.d * .6), tin, 0, H + b.d * .11, s * b.d * .26).rotation.x = s * .4;
    for (let x = -b.w / 2 + 1.8; x < b.w / 2 - 1; x += 3.2) for (let f = 1.6; f < H; f += 3) part(g, box(1.2, 1.3, .1), dark, x, f, b.d / 2 + .05);
    if (big) part(g, new THREE.CylinderGeometry(.6, .9, 16, 10), tin, b.w / 2 - 2, 8, -b.d / 2 - 1.2);
    collision.add({x: b.x, z: b.z, w: b.w, d: b.d, baseY: y, height: H + 2, kind: 'wall'});
  }
  const basket = new THREE.CylinderGeometry(.3, .18, .55, 9);
  for (let n = 0, made = 0; n < 4000 && made < 24; n++) { const x = -4050 + R() * 300, z = 960 + R() * 280; if (!cells.has(Math.floor(x / 8) + ':' + Math.floor(z / 8)) || !open(x, z)) continue; made++;
    const g = new THREE.Group(); g.position.set(x, th(x, z), z); g.rotation.y = R() * TAU; props.add(g);
    part(g, box(.36, .9, .26), cloth[made % 3], 0, .5, 0); part(g, box(.44, .55, .28), cloth[(made + 1) % 3], 0, 1.2, 0); part(g, box(.26, .28, .26), skin, 0, 1.66, 0); part(g, box(.32, .1, .32), white, 0, 1.83, 0); part(g, basket, cane, 0, 1.2, -.36);
    const arm = part(g, box(.09, .09, .5), skin, .26, 1.05, .28); arm.onBeforeRender = () => { arm.position.y = 1.05 + Math.sin(time.value * 4 + made) * .08; }; }

  /* drifting morning mist: soft layered billboards */
  const md = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) md.set([235, 240, 242, 255 * Math.max(0, 1 - Math.hypot(x - 31.5, y - 31.5) / 31.5) ** 2], (y * N + x) * 4);
  const mt = new THREE.DataTexture(md, N, N); mt.magFilter = THREE.LinearFilter; mt.needsUpdate = true;
  const mistMat = new THREE.SpriteMaterial({map: mt, transparent: true, opacity: .2, depthWrite: false});
  const mist = Array.from({length: 90}, () => { const s = new THREE.Sprite(mistMat); s.userData = {x: R() * 320, z: R() * 320, h: 1.5 + R() * 4}; s.scale.set(34 + R() * 26, 7 + R() * 5, 1); root.add(s); return s; });
  const wrap = (v, c) => ((v - c + 160) % 320 + 320) % 320 - 160 + c;

  function update(x, z, quality = 'medium') {
    const q = quality === 'low' ? .6 : quality === 'high' ? 1.35 : 1;
    for (const c of chunks.values()) {
      const d = Math.max(0, Math.hypot(c.x - x, c.z - z) - 40), l = d < 40 * q ? 0 : d < 170 * q ? 1 : d < 900 * q ? 2 : -1;
      if (l >= 0) c.g[l] ||= make(c, l);
      if (c.g[0] && d > 150 * q) { root.remove(c.g[0]); c.g[0].children.forEach(m => m.dispose()); c.g[0] = null; }
      c.g.forEach((g, i) => { if (g) g.visible = i === l; });
    }
    for (const m of oakMeshes) m.visible = Math.hypot(m.boundingSphere.center.x - x, m.boundingSphere.center.z - z) < 650 * q;
    const out = Math.hypot(Math.max(A.x0 - x, 0, x - A.x1), Math.max(A.z0 - z, 0, z - A.z1));
    props.visible = out < 300 * q;
    for (const s of mist) { const u = s.userData, i = wrap(u.x + time.value * 1.2, x), j = wrap(u.z + time.value * .4, z); s.position.set(i, th(i, j) + u.h, j); s.visible = quality !== 'low' && out < 60; }
  }
  return {update, contains, total, factory, houses};
}
