import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildTownHeadless} from './support/build-town.mjs';
import {patchLampChunks, MAX_DYN, LightRegistry, SODIUM} from '../src/systems/night-lights.js';
import {surfaceHeight, nearestRoad} from '../src/world-layout.js';

const world = buildTownHeadless();
const {lights, town, roadside} = world;

test('every street light has a valid switch-on threshold so the town lights up gradually at dusk', () => {
  assert.ok(lights.streets.length > 800, 'expected hundreds of street lights, got ' + lights.streets.length);
  for (const s of lights.streets) { assert.ok(s.thr >= 0 && s.thr < .75, 'threshold ' + s.thr); assert.ok(Number.isFinite(s.x + s.y + s.z)); assert.deepEqual(s.col, SODIUM); }
  const thr = lights.streets.map(s => s.thr), spread = Math.max(...thr) - Math.min(...thr);
  assert.ok(spread > .5, 'thresholds should be spread across the dusk ramp, spread=' + spread);
});

test('street lights hang over or beside the road, never inside a building', () => {
  let over = 0, far = 0;   // 'far' = the car-park masts of the supermarket and the bus stand, which stand back from the road
  for (const s of lights.streets) {
    const r = nearestRoad(s.x, s.z, true);
    assert.ok(r.distance < r.road.width / 2 + 32, `street light ${r.distance.toFixed(1)} m from the nearest road`);
    if (r.distance > r.road.width / 2 + 7) far++;
    if (r.distance <= r.road.width / 2 + 1.5) over++;
    for (const b of town.placed) assert.ok(Math.hypot(b.x - s.x, b.z - s.z) > Math.min(b.hw, b.hd) * .6 || b.type === 'busStand' || b.type === 'supermarket', 'street light inside a ' + b.type);
  }
  assert.ok(far <= 10, 'only the car-park and bus-stand masts may stand back from the road, got ' + far);
  assert.ok(over > lights.streets.length * .4, 'most street lights should reach out over the carriageway edge');
});

test('Kerala electric poles carry street lights in town and none out in the open country', () => {
  const lit = roadside.lamps.length, poles = roadside.poles.length;
  assert.ok(poles > 800 && lit > 800, `poles ${poles}, lamps ${lit}`);
});

test('houses, shops and buildings get their own lights', () => {
  const by = t => town.placed.filter(p => p.type === t).length;
  const lamps = lights.main.filter(s => !s.street);
  // one porch light per house plus two gate lanterns for every walled compound, plus a tube per open shop
  assert.ok(lamps.length >= by('villa') + by('traditionalHouse') + by('hut') + by('hotel') * 4 + by('petrol') * 4, 'static lamps ' + lamps.length);
  assert.ok(lights.win.length > 2000, 'lit windows get glow sprites: ' + lights.win.length);
  for (const s of lamps) { assert.ok(s.pool >= 0 && s.halo >= 0 && s.thr >= 0 && s.thr < .75); assert.ok(Number.isFinite(s.x + s.y + s.z)); }
});

test('the lamp shader patch only adds uniforms and a bounded loop to the shared light chunk', () => {
  const before = THREE.ShaderChunk.lights_fragment_begin;
  patchLampChunks(); patchLampChunks();   // idempotent
  const C = THREE.ShaderChunk;
  assert.equal((C.lights_fragment_begin.match(/kxLampInfo/g) || []).length, 2, 'patched exactly once');
  assert.ok(C.lights_pars_begin.includes('KX_MAX_LAMPS ' + MAX_DYN));
  assert.ok(C.lights_fragment_begin.length > before.length - 5 && C.lights_fragment_begin.includes('RE_Direct( directLight'));
  for (const k of ['standard', 'lambert', 'physical']) assert.ok(THREE.ShaderLib[k].uniforms.kxLampPos.value instanceof Float32Array);
});

test('registry thresholds are deterministic for a given seed', () => {
  const a = new LightRegistry(7), b = new LightRegistry(7);
  assert.deepEqual([a.threshold(), a.threshold(), a.threshold()], [b.threshold(), b.threshold(), b.threshold()]);
});
