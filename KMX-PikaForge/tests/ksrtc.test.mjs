import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createKSRTC,rollFromMotion} from '../src/systems/imported-vehicles.js';

test('KSRTC buses roll independently and steer only the front axle',async()=>{
  const bytes=await readFile(new URL('../assets/vehicles/KSRTC.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const bus=createKSRTC(scene), parked=createKSRTC(scene);
  bus.mesh.position.z=-.51;
  rollFromMotion(bus,0,0,.3);
  assert.deepEqual(bus.wheels.map(w=>w.rotation.y),[.3,.3,0,0]);
  assert.ok(bus.wheels.every(w=>w.rotation.x===1));
  assert.ok(parked.wheels.every(w=>w.rotation.x===0));
  bus.mesh.position.z=0;
  rollFromMotion(bus,0,-.51,0);
  assert.ok(bus.wheels.every(w=>w.rotation.x===0));
});
