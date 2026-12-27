import * as THREE from 'three';
import {mulberry32, TAU} from '../kit/util.js';
import {texSet} from './rubber-estate.js';

const W0 = 24, D0 = 20, CH = 4;   // plot size in metres; chunk = 4 x 4 plots

export function createPaddy({scene, collision, veg, W, time}) {
  const R = mulberry32(808), th = W.terrainHeight, root = new THREE.Group(); root.name = 'paddy'; scene.add(root);
  const plots = new Map(), chunks = new Map(), key = (i, j) => i + ':' + j;
  const open = (x, z) => !W.isWater(x, z) && W.nearestRoad(x, z).distance > 8 && !collision.circleHits(x, z, 2, -Infinity, Infinity, ['wall']);
  for (let i = 0; i < 87; i++) for (let j = 0; j < 77; j++) {
    const x = -2800 + i * W0, z = -2550 + j * D0, pts = [];
    for (const a of [0, .5, 1]) for (const b of [0, .5, 1]) pts.push([x + a * W0, z + b * D0]);
    const hs = pts.map(p => th(...p)); if (!pts.every(p => open(...p)) || Math.max(...hs) - Math.min(...hs) > 2.2) continue;
    // Test plot bounds against both stair runs and parking, including paths.
    const cx=x+W0/2,cz=z+D0/2,pad=Math.hypot(W0,D0)/2;
    if(W.parking?.area(cx,cz,pad+2) || pts.some(([u,v])=>W.parking?.clear(u,v)) ||
       W.railway?.stations.some(({architecture:a})=>{
         const run=Math.max(0,...Array.from(a.access.values(),v=>v.run));
         if(Math.hypot(cx-a.origin.x,cz-a.origin.z)>run+90)return false;
         const p=a.local(cx,cz);
         return Math.abs(p.x)<24+pad && Math.abs(p.z)<32+run+pad;
       }))continue;
    const ripe = .5 + .5 * Math.sin(i * .37) * Math.cos(j * .29) + (R() - .5) * .3, p = {x, z, i, j, ripe: Math.min(1, Math.max(0, ripe))};
    plots.set(key(i, j), p); const k = key(i / CH | 0, j / CH | 0);
    if (!chunks.has(k)) chunks.set(k, {x: -2800 + ((i / CH | 0) + .5) * W0 * CH, z: -2550 + ((j / CH | 0) + .5) * D0 * CH, list: [], g: [null, null, null]});
    chunks.get(k).list.push(p);
  }
  const contains = (x, z) => plots.has(key(Math.floor((x + 2800) / W0), Math.floor((z + 2550) / D0)));

  const mud = texSet('#3f2a19', '#7d5a38', 21, 8, 8, 5), mudMat = new THREE.MeshStandardMaterial({...mud, side: THREE.DoubleSide});

  /* flow-mapped water: two-phase ripple advection along a per-vertex flow, sky reflection by fresnel */
  const water = new THREE.ShaderMaterial({fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
    vertexShader: `attribute vec2 flow; varying vec2 vF; varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){ vF=flow; vW=(modelMatrix*vec4(position,1.)).xyz; vec4 mvPosition=viewMatrix*vec4(vW,1.); gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uT; varying vec2 vF; varying vec3 vW;
      #include <fog_pars_fragment>
      vec2 rip(vec2 p){ return vec2(cos(p.x*2.1+p.y*1.3)+cos(p.x*4.7-p.y*3.1), cos(p.y*2.4-p.x*1.1)+cos(p.y*5.2+p.x*2.6))*.035; }
      void main(){ float a=fract(uT*.25), b=fract(uT*.25+.5);
        vec2 s=mix(rip(vW.xz-vF*a*4.), rip(vW.xz-vF*b*4.+1.7), abs(a*2.-1.));
        vec3 n=normalize(vec3(s.x,1.,s.y)), v=normalize(cameraPosition-vW), r=reflect(-v,n);
        float f=.08+.92*pow(1.-max(dot(n,v),0.),4.);
        vec3 sky=mix(vec3(.75,.68,.55),vec3(.22,.42,.68),clamp(r.y*1.8,0.,1.));
        vec3 c=mix(vec3(.075,.062,.028),sky,f)+vec3(1.,.8,.5)*pow(max(dot(r,normalize(vec3(.4,.55,.3))),0.),160.);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`});
  water.uniforms.uT = time; water.polygonOffset = true; water.polygonOffsetFactor = -2; water.polygonOffsetUnits = -2;

  /* alpha-masked rice blades */
  const N = 64, px = new Uint8Array(N * N * 4), br = mulberry32(5);
  for (let k = 0; k < 22; k++) { const x0 = 26 + br() * 12, lean = (br() - .5) * 46, h = 34 + br() * 28, shade = 170 + br() * 80;
    for (let y = 0; y < h; y++) { const t = y / h, x = Math.round(x0 + lean * t * t); for (let d = 0; d < (t < .6 ? 2 : 1); d++) if (x + d >= 0 && x + d < N) px.set([shade, shade, shade, 255], (y * N + x + d) * 4); } }
  const blade = new THREE.DataTexture(px, N, N); blade.magFilter = THREE.LinearFilter; blade.needsUpdate = true;
  const rice = new THREE.MeshStandardMaterial({map: blade, alphaTest: .4, side: THREE.DoubleSide, roughness: .85, emissive: '#20260a'});
  rice.onBeforeCompile = sh => { sh.uniforms.uWind = time; sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 wp=instanceMatrix*vec4(position,1.); float s=uv.y*uv.y; transformed.x+=sin(uWind*2.+wp.x*.25+wp.z*.18)*s*.22; transformed.z+=cos(uWind*1.6+wp.z*.3)*s*.12;`); };
  rice.customProgramCacheKey = () => 'kx-rice';
  const planes = [0, 1, 2].map(i => new THREE.PlaneGeometry(.85, .75).translate(0, .37, 0).rotateY(i * TAU / 3));
  const clump = new THREE.BufferGeometry();
  for (const n of ['position', 'normal', 'uv']) clump.setAttribute(n, new THREE.Float32BufferAttribute(planes.flatMap(g => [...g.toNonIndexed().attributes[n].array]), n === 'uv' ? 2 : 3));
  for (let i = 0; i < clump.attributes.normal.count; i++) clump.attributes.normal.setXYZ(i, 0, 1, 0);

  /* draped strip: cross-section of [offset, lift] pairs swept from a to b */
  function strip(out, ax, az, bx, bz, section, flow) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 4), nx = -(bz - az) / len, nz = (bx - ax) / len;
    const pt = (s, [o, l]) => { const x = ax + (bx - ax) * s / n + nx * o, z = az + (bz - az) * s / n + nz * o; return [x, th(x, z) + l, z]; };
    for (let s = 0; s < n; s++) for (let c = 0; c < section.length - 1; c++)
      for (const p of [pt(s, section[c]), pt(s, section[c + 1]), pt(s + 1, section[c]), pt(s + 1, section[c]), pt(s, section[c + 1]), pt(s + 1, section[c + 1])]) { out.pos.push(...p); out.uv.push(p[0] / 3, p[2] / 3); if (flow) out.flow.push(...flow); }
  }
  function mesh(group, data, mat) {
    if (!data.pos.length) return; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
    if (data.flow.length) g.setAttribute('flow', new THREE.Float32BufferAttribute(data.flow, 2));
    g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m);
  }
  const empty = () => ({pos: [], uv: [], flow: []});
  function ground(c) {
    const g = new THREE.Group(), bund = empty(), wet = empty();
    for (const p of c.list) { const {x, z, i, j} = p, x1 = x + W0, z1 = z + D0;
      for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { const sx = x + a * 6, sz = z + b * D0 / 3; strip(wet, sx, sz + D0 / 6, sx + 6, sz + D0 / 6, [[-D0 / 6, .07], [D0 / 6, .07]], [.25, .1]); }
      const walk = j % 4 === 0, ridge = walk ? [[-1.3, .06], [-.8, .22], [.8, .22], [1.3, .06]] : [[-.6, .06], [0, .24], [.6, .06]];
      strip(bund, x, z, x1, z, ridge); strip(bund, x, z, x, z1, [[-.6, .06], [0, .23], [.6, .06]]);
      if (!plots.has(key(i + 1, j))) strip(bund, x1, z, x1, z1, ridge);
      if (!plots.has(key(i, j + 1))) strip(bund, x, z1, x1, z1, ridge);
      if (j % 4 === 2) { strip(wet, x, z + 1.5, x1, z + 1.5, [[-.7, .13], [.7, .13]], [1.6, 0]); strip(bund, x, z + 2.5, x1, z + 2.5, [[-.3, .06], [0, .2], [.3, .06]]); }
    }
    mesh(g, bund, mudMat); mesh(g, wet, water); root.add(g); return g;
  }
  const M = new THREE.Object3D(), green = new THREE.Color('#5f9e2c'), gold = new THREE.Color('#d9ae3c'), col = new THREE.Color();
  function crop(c, step, scale) {
    const per = Math.floor((W0 - 2) / step) * Math.floor((D0 - 4) / step), m = new THREE.InstancedMesh(clump, rice, per * c.list.length), r = mulberry32(c.x * 31 + c.z); let n = 0;
    for (const p of c.list) for (let a = 0; a < Math.floor((W0 - 2) / step); a++) for (let b = 0; b < Math.floor((D0 - 4) / step); b++) {
      const x = p.x + 1.2 + a * step + r() * .25, z = p.z + 3 + b * step + r() * .25;
      M.position.set(x, th(x, z) + .03, z); M.rotation.y = r() * TAU; M.scale.set(scale, (.8 + r() * .4) * (.8 + p.ripe * .3), scale); M.updateMatrix(); m.setMatrixAt(n, M.matrix);
      m.setColorAt(n++, col.copy(green).lerp(gold, p.ripe).multiplyScalar(.85 + r() * .3));
    }
    m.computeBoundingSphere(); root.add(m); return m;
  }

  /* huts, scarecrows, egrets and edge palms */
  const flat = c => new THREE.MeshStandardMaterial({color: c, roughness: .9});
  const thatch = flat('#8b7038'), wall = flat('#a9653f'), wood = flat('#4c3522'), cloth = flat('#b8452f'), white = flat('#f4f4ee'), beak = flat('#e0a526');
  const props = new THREE.Group(); root.add(props); const items = [];
  const part = (g, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const G = {hut: box(3.4, 2, 2.8), roof: new THREE.ConeGeometry(3, 1.6, 4).rotateY(Math.PI / 4), post: box(.1, 1.8, .1), arms: box(1.3, .5, .2), head: new THREE.SphereGeometry(.2, 8, 6), hat: new THREE.ConeGeometry(.38, .25, 8),
    body: new THREE.SphereGeometry(.22, 8, 6).scale(1, .75, 1.7), neck: box(.06, .45, .06), leg: box(.03, .45, .03), bill: new THREE.ConeGeometry(.035, .24, 6).rotateX(Math.PI / 2)};
  const stand = (x, z) => { const g = new THREE.Group(); g.position.set(x, th(x, z), z); g.rotation.y = R() * TAU; props.add(g); items.push(g); return g; };
  let palms = 0;
  for (const p of plots.values()) {
    const {x, z, i, j} = p, roll = R();
    if (roll < .02) { const g = stand(x + 3, z + 3); part(g, G.hut, wall, 0, 1, 0); part(g, G.roof, thatch, 0, 2.7, 0); collision.add({x: x + 3, z: z + 3, w: 3.4, d: 3.4, baseY: g.position.y, height: 3, kind: 'wall'}); }
    else if (roll < .08) { const g = stand(x + W0 / 2, z + D0 / 2); part(g, G.post, wood, 0, .9, 0); part(g, G.arms, cloth, 0, 1.35, 0); part(g, G.head, thatch, 0, 1.8, 0); part(g, G.hat, wood, 0, 2.02, 0); }
    else if (roll < .22) for (let k = 0; k < 3; k++) { const g = stand(x + 4 + R() * 16, z + 3 + R() * 2); for (const s of [-.07, .07]) part(g, G.leg, wood, s, .22, 0); part(g, G.body, white, 0, .55, 0); part(g, G.neck, white, 0, .82, .28); part(g, G.head, white, 0, 1.06, .3).scale.setScalar(.45); part(g, G.bill, beak, 0, 1.05, .47); }
    for (const [dx, dz, edge] of [[-1, 0, !plots.has(key(i - 1, j))], [0, -1, !plots.has(key(i, j - 1))], [1, 0, !plots.has(key(i + 1, j))], [0, 1, !plots.has(key(i, j + 1))]]) {
      if (!edge || R() > .5) continue; const cx = x + W0 / 2 + dx * (W0 / 2 + 2), cz = z + D0 / 2 + dz * (D0 / 2 + 2); if (!open(cx, cz)) continue;
      const y = th(cx, cz) - .1; veg.add('coconut', cx, y, cz, {rot: R() * TAU, scale: .85 + R() * .3, variant: palms++ % 2}); collision.add({x: cx, z: cz, w: .6, d: .6, baseY: y, height: 10, kind: 'tree'});
    }
  }

  function update(x, z, quality = 'medium') {
    const q = quality === 'low' ? .6 : quality === 'high' ? 1.35 : 1;
    for (const c of chunks.values()) {
      const d = Math.max(0, Math.hypot(c.x - x, c.z - z) - 55);
      if (d < 700 * q) c.g[0] ||= ground(c);
      if (d < 45 * q) c.g[1] ||= crop(c, .9, 1);
      if (d < 260 * q) c.g[2] ||= crop(c, 2.4, 2.3);
      if (c.g[0]) c.g[0].visible = d < 700 * q;
      if (c.g[1]) { c.g[1].visible = d < 45 * q; if (d > 150 * q) { root.remove(c.g[1]); c.g[1].dispose(); c.g[1] = null; } }
      if (c.g[2]) c.g[2].visible = d >= 45 * q && d < 260 * q;
    }
    for (const g of items) g.visible = Math.hypot(g.position.x - x, g.position.z - z) < 180 * q;
  }
  return {update, contains, plots, chunks};
}
