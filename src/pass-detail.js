import {skin} from './ridge-materials.js'
import * as T from 'three'
import {box,beam,cylinder,mat,materials as M} from './materials.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const moss=mat(0x466632), basalt=mat(0x494c47), tile=mat(0x9d482d), ivory=mat(0xffdfae), teal=mat(0x166457)
skin(basalt,'rock')
basalt.userData.ridgeRock=true
const rockGeo=new T.IcosahedronGeometry(1,2)
const rp=rockGeo.attributes.position
for(let i=0;i<rp.count;i++){
 const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),r=1+.09*Math.sin(9*x+3*y)*Math.cos(z*7)+.06*Math.sin(15*z-7*y)
 rp.setXYZ(i,x*r,y*r,z*r)
}
rockGeo.computeVertexNormals()
function rock(g,x,y,z,w,h,d,m){
 const o=new T.Mesh(rockGeo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=x*17;g.add(o);return o
}
// Shared detailing uses the original game's wood and plaster textures.
export function decorate(g,j,s,rnd,motions){
 const b=(...a)=>box(g,...a)
 if([3,10,11,12,15,16,17,18].includes(j)){
 for(let k=0;k<16;k++)b(.49,.12,2.1,(k-7.5)*.48,2.32,10.97,k%2?ivory:j%2?tile:teal).rotation.x=-.16
 for(const x of [-3.6,3.6]){
 b(.11,2.3,.11,x,1.2,10,M.wood)
 for(let i=0;i<4;i++)b(1.48,.07,.12,x,1.42+i*.24,11.65,M.wood)
 }
 }
 if(j===13||j===14){
 for(let k of [-1,1])for(let i=0;i<4;i++){
 b(1.7,.2,.48,k*2,.5,12+i*1.7,M.wood)
 b(1.7,.65,.12,k*2,.72,11.76+i*1.7,M.wood)
 }
 for(let i=-3;i<=3;i++)b(.42,2.6,.11,i*.45,2.4,17.8,[teal,tile,ivory][(i+3)%3])
 }
 if(j===5||j===8||j===9){
 for(let k of [-1,1])for(let i=0;i<18;i++){
 const x=k*(8+i*.75)
 b(.14,2.4,.14,x,-.1,6,M.wood)
 if(i%4===0)b(3.2,.14,.12,x,.71,6,M.wood)
 }
 }
 if(j===1||j===2||j===3||j===4||j===6){
 for(const side of [-1,1]){
 for(let i=0;i<6;i++)b(.14,1.2,.14,side*5.7,.61,10+i*2,M.wood)
 b(.16,.13,10,side*5.7,1.21,15,M.wood)
 }
 if(j===2)for(let i=0;i<8;i++)b(4,.1,.1,0,-.07,20+i*3,M.wood)
 }
 if(j===6){
 for(let k=0;k<10;k++)rock(g,Math.sin(k*.628),.29,11+Math.cos(k*.628),.36,.27,.31,basalt)
 for(let i=0;i<3;i++)beam(g,[-.6,.27,11+i*.11],[.6,.4,11-i*.1],.12,M.wood)
 }
 if(j===18){
 for(let k of [-1,1]){b(.32,3,.34,2.6*k,1.5,8,teal);b(1.5,.18,.34,k*2,.4,8,ivory)}
 }
}
// Batch only static direct children. Moving foliage, UI panels and transparent surfaces stay independent.
export function batchPass(chunks,gate,slide,pools){
 const exempt=new Set([gate,...pools]),details=[]
 const shared=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
 for(const g of chunks){
 const buckets=new Map()
 for(const o of g.children){
 if(!o.isMesh||o.isInstancedMesh||exempt.has(o)||o.userData.gate||o.userData.moving||o.material.transparent||o.material.emissiveMap||o.geometry.type==='PlaneGeometry')continue
 const m=o.material.userData.ridgeRock||o.material.userData.window||o.material.map||o.material.isMeshBasicMaterial?o.material:shared
 if(!buckets.has(m))buckets.set(m,[])
 buckets.get(m).push(o)
 }
 for(const [mat,list] of buckets){
 if(list.length<2)continue
 const parts=list.map(o=>{
 o.updateMatrix()
 const src=o.geometry.type==='SphereGeometry'?new T.SphereGeometry(1,9,6):o.geometry
 const geo=src.index?src.toNonIndexed():src.clone()
 geo.applyMatrix4(o.matrix)
 if(mat===shared){
 const colors=new Float32Array(geo.attributes.position.count*3)
 for(let i=0;i<colors.length;i+=3)o.material.color.toArray(colors,i)
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 }
 return geo
 })
 const combined=mergeGeometries(parts)
 if(!combined)continue
 g.remove(...list)
 const m=new T.Mesh(combined,mat);m.receiveShadow=true;m.castShadow=!mat.isMeshBasicMaterial&&combined.attributes.position.count<55000;g.add(m)
 }
 for(const o of g.children)if(o.isInstancedMesh&&!o.userData.stand||o.isPoints||o.geometry?.type==='PlaneGeometry')details.push([g,o])
 }
 return (p,q)=>{
 const radius=q==='low'?78:q==='high'?205:135
 for(const [g,o] of details)o.visible=g.visible&&g.position.distanceToSquared(p)<radius*radius
 }
}

