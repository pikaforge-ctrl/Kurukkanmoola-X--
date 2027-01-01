import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const bytes=readFileSync(new URL('../assets/models/fauna.glb',import.meta.url));
const data=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
const binary=28+bytes.readUInt32LE(12);
function attribute(id,n){
 const a=data.accessors[id],v=data.bufferViews[a.bufferView];
 return new Float32Array(bytes.buffer,bytes.byteOffset+binary+(v.byteOffset||0)+(a.byteOffset||0),n*a.count);
}
test('All wildlife meshes have textures, skin and normalized joint influences',()=>{
 assert.equal(data.skins.length,22);
 assert.equal(data.meshes.length,22);
 for(const mesh of data.meshes){
  const {attributes:a,material}=mesh.primitives[0];
  assert.ok(a.TEXCOORD_0!==undefined&&a.JOINTS_0!==undefined&&a.COLOR_0!==undefined);
  const m=data.materials[material];
  assert.ok(m.normalTexture&&m.pbrMetallicRoughness.baseColorTexture);
  const w=attribute(a.WEIGHTS_0,4);
  for(let j=0;j<w.length;j+=4)assert.ok(Math.abs(w[j]+w[j+1]+w[j+2]+w[j+3]-1)<1e-4,mesh.name);
 }
});
test('Skeleton bind pose is consistent with the game axes',()=>{
 for(const skin of data.skins){
  const rest=attribute(skin.inverseBindMatrices,16);
  const visit=(id,base)=>{
   const n=data.nodes[id],t=n.translation||[0,0,0],offset=base.map((v,i)=>v+t[i]);
   const index=skin.joints.indexOf(id);
   for(let i=0;i<3;i++)assert.ok(Math.abs(rest[index*16+12+i]+offset[i])<.0001,n.name);
   for(const child of n.children||[])visit(child,offset);
  };
  visit(skin.joints[0],[0,0,0]);
 }
});
