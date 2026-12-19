import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createHighrange,rollFromMotion} from '../src/systems/imported-vehicles.js';

test('Highrange GLB rolls on four hubs, steers only in front and keeps the spare fixed',async()=>{
  const bytes=await readFile(new URL('../assets/vehicles/Highrange.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const jeep=createHighrange(scene);
  const hubs=jeep.wheels.map(w=>w.position.clone());
  const spare=jeep.mesh.getObjectByName('Spare');
  const fixed=spare.quaternion.clone();
  jeep.mesh.position.z=-.4;
  rollFromMotion(jeep,0,0,.3);
  assert.deepEqual(jeep.wheels.map(w=>w.rotation.y),[.3,.3,0,0]);
  assert.deepEqual(jeep.wheels.map(w=>w.rotation.x),[1,1,1,1]);
  rollFromMotion(jeep,0,-.4,0);
  assert.ok(jeep.wheels.every(w=>w.rotation.x===1));
  jeep.mesh.position.z=0;
  rollFromMotion(jeep,0,-.4,-.25);
  assert.deepEqual(jeep.wheels.map(w=>w.rotation.y),[-.25,-.25,0,0]);
  assert.ok(jeep.wheels.every((w,i)=>w.rotation.x===0&&w.position.equals(hubs[i])));
  assert.ok(spare.quaternion.equals(fixed));
});
