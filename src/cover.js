import {samples} from './east.js'
import * as T from 'three'
import {terrainHeight as H,isWater} from './world-layout.js'
export function groundCover(scene,field,collision,exclude){
 const v=[],colors=[],idx=[]
 for(let i=0;i<16;i++){
  const a=i*2.4,x=.19*Math.cos(a),z=.19*Math.sin(a),h=.18+.23*(.5+.5*Math.sin(i*42)),k=v.length/3
  for(const [t,w] of [[0,-.019],[0,.019],[.57,-.013],[.57,.013],[1,0]]){
   v.push(x*(.48+t*t)+w*Math.sin(a),t*h,z*(.48+t*t)-w*Math.cos(a))
   colors.push(.26+t*.72,.34+t*.66,.16+t*.51)
  }
  idx.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4)
 }
 const blade=new T.BufferGeometry()
 blade.setAttribute('position',new T.Float32BufferAttribute(v,3));blade.setAttribute('color',new T.Float32BufferAttribute(colors,3));blade.setIndex(idx);blade.computeVertexNormals()
 const rock=new T.DodecahedronGeometry(1,0),d=new T.Object3D(),color=new T.Color()
 const mats=[new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:!samples.grass}),new T.MeshStandardMaterial({roughness:1,flatShading:true})]
 const tiles=new Map(),pool=[]
 function make(x0,z0){
  let seed=(Math.imul(x0,7919)^Math.imul(z0,65537)^92717)>>>0
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pair=pool.pop()||[samples.grass||blade,samples.rock||rock].map((g,i)=>{
   const m=new T.InstancedMesh(g,mats[i],i?180:1200);m.receiveShadow=true;m.name=i?'Laterite and granite':'Meadow clumps';scene.add(m);return m
  })
  for(const m of pair)m.count=0
  function put(i,x,y,z,s,h,c){
   const m=pair[i],radius=i?Math.max(.2,s*1.5):Math.max(.35,s*.8);if(exclude(x,z,radius)||m.count>=m.instanceMatrix.count)return
   d.position.set(x,y,z);d.rotation.set(0,r()*6.28,0);d.scale.set(s,h,s*(.67+r()*.5));d.updateMatrix()
   m.setMatrixAt(m.count,d.matrix);m.setColorAt(m.count++,color.setHex(c).multiplyScalar(.67+r()*.52))
  }
  for(let j=0;j<390;j++){
   const x=x0*16+16*r(),z=z0*16+16*r(),gap=field.clearance(x,z)
   if(gap<1.12||x>44&&x<79&&z>8&&z<34||exclude(x,z)||collision.circleHits(x,z,.75)||isWater(x,z))continue
   const dx=x+3300,dz=z-1700
   if(Math.abs(dx*.894427-dz*.447214)<27&&dx*.447214+dz*.894427>4&&dx*.447214+dz*.894427<18)continue
   const y=H(x,z),slope=Math.hypot(H(x+1,z)-y,H(x,z+1)-y)
   const patch=Math.sin(x*.65+Math.sin(z))+Math.cos(z*.83+x*.27)
   if(j<100){
    const stone=y>155||x<-2200||r()<.38+slope,s=stone?.065+r()**4*(.32+Math.min(.85,slope)):.18+r()*.53
    put(1,x,y-.014,z,s,stone?s*.67:.045+r()*.046,stone?[0x716659,0x554e42,0x897f6b][j%3]:0x995734)
   }
   if(patch<-1.55||slope>2.25)continue
   const h=(.4+r()*.86)*(gap<3?.6:1)
   for(let i=0;i<3;i++){
    const a=x+r()*.54-.27,b=z+r()*.54-.27
    put(0,a,H(a,b)-.045,b,.42+r()*.35,h*.51,[0x73852f,0x859542,0x4e762b,0x9f963e][j%4])
   }
  }
  for(const m of pair){m.visible=!!m.count;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere()}
  return pair
 }
 return p=>{
  const x=Math.floor(p.x/16),z=Math.floor(p.z/16)
  for(const [key,t] of tiles)if(Math.max(Math.abs(t.x-x),Math.abs(t.z-z))>2){tiles.delete(key);for(const m of t.pair)m.visible=false;pool.push(t.pair)}
  let n=0
  for(let r=0;r<=2;r++)for(let i=x-r;i<=x+r;i++)for(let j=z-r;j<=z+r;j++){
   const key=i+','+j;if(tiles.has(key))continue
   tiles.set(key,{x:i,z:j,pair:make(i,j)});if(++n>=3)return
  }
 }
}
