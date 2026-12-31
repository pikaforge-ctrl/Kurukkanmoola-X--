/* Below the surface: post effect, riverbed plants/rocks/logs, fish schools, and splash/bubble particles. */
import * as THREE from 'three';
import {ShaderPass} from '../../vendor/examples/jsm/postprocessing/ShaderPass.js';
import {baseWater} from './water-manager.js';
import {mulberry32} from '../kit/util.js';

const TAU = Math.PI * 2;

function createPass() {
  return new ShaderPass({
    uniforms: {tDiffuse: {value: null}, tDepth: {value: null}, invProj: {value: new THREE.Matrix4()}, camWorld: {value: new THREE.Matrix4()}, time: {value: 0}, surface: {value: 0}, day: {value: 1}, murk: {value: 1}},
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse,tDepth; uniform mat4 invProj,camWorld; uniform float time,surface,day,murk; varying vec2 vUv;
float caustic(vec2 p){ vec2 q=p; for(int i=1;i<4;i++){float f=float(i); q+=vec2(sin(q.y*1.7+time*.7*f),cos(q.x*1.5-time*.6*f))/f;} return pow(1.-abs(sin(q.x+q.y)),6.); }
void main(){
  vec2 uv=vUv+vec2(sin(vUv.y*24.+time*1.7),cos(vUv.x*21.+time*1.3))*.0028;
  float d=texture2D(tDepth,uv).x; vec4 v=invProj*vec4(vec3(uv,d)*2.-1.,1.); vec3 wp=(camWorld*vec4(v.xyz/v.w,1.)).xyz, ro=camWorld[3].xyz;
  vec3 ray=wp-ro; float len=min(length(ray),90.); vec3 dir=normalize(ray), col=min(texture2D(tDiffuse,uv).rgb,vec3(4.));
  if(wp.y<surface-.15 && len<60.) col+=col*caustic(wp.xz*.55)*1.8*day*exp(-(surface-wp.y)*.16);
  float deep=exp(-max(surface-ro.y,0.)*.07);
  vec3 trans=exp(-len*murk*vec3(.13,.052,.047));
  vec3 fog=mix(vec3(.004,.022,.028),vec3(.035,.17,.15),clamp(dir.y*.7+.55,0.,1.))*(.12+.88*day)*(.35+.65*deep)/murk;
  col=col*trans+fog*(1.-trans);
  float rays=0.; for(int i=1;i<=8;i++){ vec3 p=ro+dir*min(float(i)*2.2,len); if(p.y<surface) rays+=caustic((p.xz+vec2(.45,.35)*(surface-p.y))*.22)*exp(-(surface-p.y)*.14); }
  col+=vec3(.05,.13,.11)*rays*.17*day;
  gl_FragColor=vec4(col,1.);
}`});
}

/* Fixed pool of particles for splashes, wakes and bubbles. */
function createParticles(scene, count, color, size, opacity) {
  const pos = new Float32Array(count * 3).fill(-9999), vel = new Float32Array(count * 3), life = new Float32Array(count), floor = new Float32Array(count), kind = new Uint8Array(count);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), r = x.createRadialGradient(16, 16, 2, 16, 16, 15);
  r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 32, 32);
  const points = new THREE.Points(g, new THREE.PointsMaterial({color, size, map: new THREE.CanvasTexture(c), transparent: true, opacity, depthWrite: false}));
  points.frustumCulled = false; points.renderOrder = 6; scene.add(points);
  let next = 0;
  return {
    emit(x, y, z, vx, vy, vz, seconds, type, limit = -Infinity) { const i = next; next = (next + 1) % count; pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); life[i] = seconds; kind[i] = type; floor[i] = limit; },
    update(dt) {
      for (let i = 0; i < count; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt; const j = i * 3;
        if (kind[i] === 0) vel[j + 1] -= 9 * dt;            // spray falls
        pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
        if (life[i] <= 0 || (kind[i] === 0 && pos[j + 1] < floor[i]) || (kind[i] === 1 && pos[j + 1] > floor[i])) { life[i] = 0; pos[j + 1] = -9999; }
      }
      g.attributes.position.needsUpdate = true;
    }
  };
}

function createLife(scene) {
  const group = new THREE.Group(); scene.add(group);
  const time = {value: 0};
  const weed = new THREE.BufferGeometry(), v = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = Math.cos(a) * .25, z = Math.sin(a) * .25, w = .07, h = .8 + (i % 3) * .3; v.push(x - w, 0, z, x + w, 0, z, x + w * .6, h * .55, z, x - w, 0, z, x + w * .6, h * .55, z, x - w * .6, h * .55, z, x - w * .6, h * .55, z, x + w * .6, h * .55, z, x, h, z); }
  weed.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); weed.computeVertexNormals();
  const weedMat = new THREE.MeshStandardMaterial({color: '#4d7a2c', roughness: .8, side: THREE.DoubleSide});
  weedMat.onBeforeCompile = s => { s.uniforms.uTime = time; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += sin(uTime * 1.4 + instanceMatrix[3].x + position.y * 2.) * .18 * position.y;'); };
  const fishGeo = new THREE.SphereGeometry(1, 8, 6); fishGeo.scale(.07, .1, .28);
  const tail = new THREE.ConeGeometry(.11, .18, 4); tail.rotateX(Math.PI / 2); tail.scale(.2, 1, 1); tail.translate(0, 0, -.34);
  const make = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; group.add(m); return m; };
  const weeds = make(weed, weedMat, 900), rocks = make(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color: '#6d6252', roughness: .95, flatShading: true}), 260);
  const logs = make(new THREE.CylinderGeometry(.28, .34, 4.5, 8), new THREE.MeshStandardMaterial({color: '#4a3520', roughness: .9}), 30);
  const fishMat = new THREE.MeshStandardMaterial({color: '#aeb9a6', roughness: .35, metalness: .35});
  const bodies = make(fishGeo, fishMat, 96), tails = make(tail, fishMat, 96);
  const o = new THREE.Object3D(); let cell = '', schools = [];
  function scatter(cx, cz) {
    let w = 0, r = 0, l = 0;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const gx = cx + i, gz = cz + j, rnd = mulberry32(((gx * 73856093) ^ (gz * 19349663)) >>> 0);
      for (let k = 0; k < 22; k++) {
        const x = (gx + rnd()) * 18, z = (gz + rnd()) * 18, water = baseWater(x, z), roll = rnd(), s = rnd();
        if (!water || water.level - water.bed < .9) continue;
        o.position.set(x, water.bed, z); o.rotation.set(0, rnd() * TAU, 0);
        if (roll < .72 && w < 900) { o.scale.set(1, Math.min(.5 + s * 1.3, (water.level - water.bed) * .55), 1); o.updateMatrix(); weeds.setMatrixAt(w++, o.matrix); }
        else if (roll < .97 && r < 260) { o.scale.set(.25 + s * s * 1.3, .18 + s * .6, .3 + rnd()); o.updateMatrix(); rocks.setMatrixAt(r++, o.matrix); }
        else if (l < 30) { o.position.y += .3; o.rotation.set(Math.PI / 2, 0, rnd() * TAU); o.scale.setScalar(.6 + s * .6); o.updateMatrix(); logs.setMatrixAt(l++, o.matrix); }
      }
    }
    for (const [m, n] of [[weeds, w], [rocks, r], [logs, l]]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
    // a school lives wherever there is room for it
    const rnd = mulberry32((cx * 31 + cz) >>> 0); schools = [];
    for (let k = 0; k < 80 && schools.length < 8; k++) {
      const x = cx * 18 + (rnd() - .5) * 80, z = cz * 18 + (rnd() - .5) * 80, water = baseWater(x, z);
      if (water && water.level - water.bed > 1.4) schools.push({x, z, y: water.bed + .5 + rnd() * Math.min(3, water.level - water.bed - 1.2), a: rnd() * TAU, scale: .7 + rnd() * .8, flee: 0});
    }
  }
  return {group, update(t, dt, focus) {
    time.value = t;
    const cx = Math.floor(focus.x / 18), cz = Math.floor(focus.z / 18), key = cx + ':' + cz;
    if (key !== cell) { cell = key; scatter(cx, cz); }
    let n = 0;
    for (const s of schools) {
      const dx = s.x - focus.x, dz = s.z - focus.z, near = Math.hypot(dx, dz, s.y - focus.y) < 6;
      if (near) { s.a = Math.atan2(dx, dz); s.flee = 1.5; }
      s.flee = Math.max(0, s.flee - dt); s.a += dt * .15 * Math.sin(t * .3 + s.y * 7);
      const speed = s.flee ? 3.2 : .7, x = s.x + Math.sin(s.a) * speed * dt, z = s.z + Math.cos(s.a) * speed * dt, ahead = baseWater(x + Math.sin(s.a) * 2, z + Math.cos(s.a) * 2);
      if (ahead && ahead.level - ahead.bed > 1.2) { s.x = x; s.z = z; s.y = Math.max(ahead.bed + .5, Math.min(s.y, ahead.level - .5)); } else s.a += Math.PI * .6;   // turn away from banks
      for (let i = 0; i < 12; i++, n++) {
        const p = i * 2.399, r = .35 + (i % 4) * .35;
        o.position.set(s.x + Math.cos(p) * r, s.y + Math.sin(p * 1.7 + t) * .18, s.z + Math.sin(p) * r);
        o.rotation.set(0, s.a + Math.sin(t * (s.flee ? 14 : 6) + i) * .12, 0); o.scale.setScalar(s.scale); o.updateMatrix(); bodies.setMatrixAt(n, o.matrix); tails.setMatrixAt(n, o.matrix);
      }
    }
    bodies.count = tails.count = n; bodies.instanceMatrix.needsUpdate = tails.instanceMatrix.needsUpdate = true;
  }};
}

export function createUnderwater({scene, composer, camera, water}) {
  const pass = createPass(); composer.insertPass(pass, 1); pass.enabled = false;
  const life = createLife(scene), spray = createParticles(scene, 500, '#e8f4f6', .34, .8), bubbles = createParticles(scene, 220, '#bfe8ee', .09, .7);
  const overlay = document.createElement('div');   // tint for Low quality, which skips post-processing
  overlay.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:linear-gradient(#1b6f6a88,#06232ccc);display:none;z-index:1';
  document.body.appendChild(overlay);
  let under = false;
  const rnd = () => Math.random() - .5;
  return {
    get under() { return under; },
    splash(x, y, z, strength) { for (let i = 0; i < Math.min(90, 10 + strength * 14); i++) spray.emit(x + rnd(), y, z + rnd(), rnd() * strength, Math.random() * strength + 1, rnd() * strength, 1.4, 0, y - .1); },
    wake(x, y, z, speed) { for (let i = 0; i < 3; i++) spray.emit(x + rnd() * 2.2, y + .15, z + rnd() * 2.2, rnd() * 1.5, Math.random() * speed * .22, rnd() * 1.5, .9, 0, y - .1); },
    bubble(x, y, z, top) { bubbles.emit(x + rnd() * .4, y, z + rnd() * .4, rnd() * .2, .7 + Math.random() * .6, rnd() * .2, 4, 1, top); },
    /** Call once per frame after the camera has moved. */
    update(dt, t, {focus, quality, day, weather, depthTexture}) {
      const here = water.sample(camera.position.x, camera.position.z);
      // hysteresis keeps the view from flickering as waves cross the lens
      under = !!here && camera.position.y < here.surface + (under ? .1 : -.06) && camera.position.y > here.bed - 2;
      spray.update(dt); bubbles.update(dt);
      const near = water.sample(focus.x, focus.z);
      life.group.visible = quality !== 'low' && !!(near || under) && focus.y < (near?.level ?? here?.level ?? -Infinity) + 6;
      if (life.group.visible) life.update(t, dt, focus);
      pass.enabled = under && quality !== 'low'; overlay.style.display = under && quality === 'low' ? 'block' : 'none';
      if (pass.enabled) {
        const u = pass.uniforms; camera.updateMatrixWorld(); u.tDepth.value = depthTexture; u.invProj.value.copy(camera.projectionMatrixInverse); u.camWorld.value.copy(camera.matrixWorld);
        u.time.value = t; u.surface.value = here.surface; u.day.value = day; u.murk.value = weather === 'rain' ? 1.7 : 1;
      }
    }
  };
}
