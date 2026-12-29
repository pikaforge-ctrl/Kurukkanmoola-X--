import test from 'node:test'
import assert from 'node:assert/strict'
import {gorgeGrid,channel,level,stream} from '../src/gorge.js'
import {stops,roadChains} from '../src/world-layout.js'
const {xs,zs,values,sample}=gorgeGrid()
test('mountain collision follows both triangles of the rendered high detail mesh',()=>{
 for(let j=0;j<zs.length-1;j+=5)for(let i=0;i<xs.length-1;i+=5){
  const n=xs.length,k=j*n+i
  const x=xs[i],z=zs[j],w=xs[i+1]-x,d=zs[j+1]-z
  assert.equal(sample(x,z),values[k])
  assert.ok(Math.abs(sample(x+w*.25,z+d*.25)-(.5*values[k]+.25*(values[k+1]+values[k+n])))<1e-5)
  assert.ok(Math.abs(sample(x+w*.75,z+d*.75)-(.5*values[k+n+1]+.25*(values[k+1]+values[k+n])))<1e-5)
 }
 assert.equal(sample(123,0),-Infinity)
})
test('three channels descend across the bridge and connect with the valley',()=>{
 for(let z=-56;z<130;z+=.5){
  assert.ok(level(z)<=level(z+.5))
  for(let j=0;j<3;j++)assert.ok(channel(stream(j,z)[0],z)<0)
 }
 assert.ok(level(0)<-3)
 assert.ok(level(-57)<-300)
})
test('gorge mesh clears both driving lanes',()=>{
 const c=roadChains.at(-1),s=stops[4],a=Math.sin(s.rot),b=Math.cos(s.rot)
 for(let i=65;i<87;i++){
  const [x,z]=c.pts[i],[u,v]=c.pts[i+1]
  for(let k=0;k<=16;k++)for(let offset=-3.8;offset<4;offset+=.4){
   const dx=x-s.x+(u-x)*k/16,dz=z-s.z+(v-z)*k/16
   const h=sample(dx*b-dz*a,dx*a+dz*b+offset)+s.y+.16
   assert.ok(h<c.ys[i]+(c.ys[i+1]-c.ys[i])*k/16-.3,'segment '+i)
  }
 }
})
