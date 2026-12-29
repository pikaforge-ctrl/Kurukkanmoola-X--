import test from 'node:test';
import assert from 'node:assert/strict';
import {WaterManager, gerstner} from '../src/systems/water-manager.js';
import {newSwimState, stepSwim, SWIM} from '../src/systems/swim.js';
import {stepBoat, canFloat} from '../src/systems/boat-physics.js';

const manager = new WaterManager();
const run = (s, y, seconds, input, water) => { let out; for (let i = 0; i < seconds * 60; i++) { out = stepSwim(s, {y, water, ...input}, 1 / 60); y = out.y ?? y; } return {y, out}; };
const sea = {surface: 10, floor: 0};

test('dry ground has no water sample', () => assert.equal(manager.sample(0, 650), null));
test('sampled height matches the displaced surface', () => {
  manager.update(12.3, 'rain', 10);
  const w = manager.sample(3800, -1500); assert.ok(w);
  const amp = .2 * manager.storm, [dx, dy, dz] = gerstner(3800, -1500, 12.3, amp);
  assert.ok(Math.abs(manager.sample(3800 + dx, -1500 + dz).surface - (w.level + dy)) < .02);
});
test('swimmer floats with head above water', () => {
  const s = newSwimState(), r = run(s, 7, 6, {}, sea);
  assert.equal(s.mode, 'swimming'); assert.ok(r.y + SWIM.head > 10);
});
test('diving uses oxygen, then drowns, then recovers at the surface', () => {
  const s = newSwimState(); let r = run(s, 8.6, 3, {down: true}, sea);
  assert.ok(r.y < 5 && s.oxygen < 1);
  r = run(s, r.y, 32, {down: true}, sea); assert.equal(s.mode, 'drowning'); assert.ok(r.out.damage > 0);
  r = run(s, r.y, 8, {up: true}, sea); assert.equal(s.mode, 'swimming'); assert.equal(s.oxygen, 1);
});
test('shallow water is wading, not swimming', () => {
  const s = newSwimState(), out = stepSwim(s, {y: 0, water: {surface: .8, floor: 0}}, .016);
  assert.equal(s.mode, 'wading'); assert.equal(out.y, null);
});
test('a boat cannot be driven onto land', () => {
  const b = {x: 3800, z: -1500, yaw: 0, speed: 0, turn: 0, y: 8, pitch: 0, roll: 0};
  for (let i = 0; i < 60 * 600; i++) stepBoat(b, {forward: true}, manager, 1 / 30);
  assert.ok(canFloat(manager, b.x, b.z, b.yaw));
});
