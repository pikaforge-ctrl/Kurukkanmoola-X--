import {stoneMaps,wildflowers} from './gorge-detail.js'
import * as T from 'three'
import {mulberry32} from './kit/util.js'
import {sway,spruce} from './ridge-materials.js'
import {foliageCards} from './highlands.js'
import {box,materials as M} from './materials.js'
import {gorgeGrid,stream,level,noise,channel} from './gorge.js'
import {gneiss,whitewater} from './gorge-shaders.js'

export function crossing(g,motions,s){
 const rand=mulberry32(8271),{sin,cos,abs}=Math
 const {xs,zs,values,sample}=gorgeGrid(),atlas=stoneMaps(),cliff=gneiss(atlas)
 const world=g.position

 function mesh(x0,x1,z0,z1,stride,river){
  const p=[],uv=[],idx=[],current=[]
  let distance=0
  const columns=(x1-x0)/stride+1
  const count=columns*((z1-z0)/stride+1);p.length=count*3;uv.length=count*2
  for(let j=z0;j<=z1;j+=stride){
   const z=zs[j],y=level(z),dy=level(z+.25)-level(z-.25)
   if(j!==z0)distance+=Math.hypot(z-zs[j-stride],y-level(zs[j-stride]))
   for(let i=x0;i<=x1;i+=stride){
    const x=xs[i],k=(j-z0)/stride*columns+(i-x0)/stride
    let h=values[j*xs.length+i]
    if(river){
     const edge=-channel(x,z)+noise(x*1.3,z*1.4)*.83
     h=y-.114*x+.12*sin(3*x+.68*distance)+noise(x*1.9,z)*.27
     const slope=Math.min(1,abs(dy)*1.9)
     const impact=Math.max(0,Math.min(1,(level(z+4)-y)*.32))
     current.push(edge,slope,impact,sin(z*.23+x*.06))
    }
    p[k*3]=x;p[k*3+1]=h;p[k*3+2]=z;uv[k*2]=x;uv[k*2+1]=distance
    if(i<=x0||j<=z0)continue
    const a=k-columns-1,b=k-columns,c=k-1
    if(river&&Math.max(current[a*4],current[b*4],current[c*4],current[k*4])<-.95)continue
    if(stride===2&&(i===x1||j===z1||i===x0+2||j===z0+2)){
     // Match the full-resolution edge on adjacent chunks at both LODs.
     const add=(ix,iz)=>{
      const pt=p.length/3
      p.push(xs[ix],values[iz*xs.length+ix],zs[iz]);uv.push(xs[ix],zs[iz])
      return pt
     }
     const center=add(i-1,j-1)
     for(const [u,v,split,ix,iz] of [[a,c,i===x0+2,i-2,j-1],[c,k,j===z1,i-1,j],[k,b,i===x1,i,j-1],[b,a,j===z0+2,i-1,j-2]]){
      if(split){const mid=add(ix,iz);idx.push(u,mid,center,mid,v,center)}
      else idx.push(u,v,center)
     }
    }else idx.push(a,c,b,b,c,k)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(river)geo.setAttribute('current',new T.Float32BufferAttribute(current,4))
  geo.setIndex(idx);geo.computeVertexNormals()
  const o=new T.Mesh(geo,river?whitewater():cliff)
  o.receiveShadow=true;o.userData.moving=true
  return o
 }
 for(let i=0;i<208;i+=52)for(let j=0;j<zs.length-1;j+=54){
  const end=Math.min(zs.length-1,j+54)
  const lod=new T.LOD()
  const pivot=new T.Vector3(xs[i+26],sample(xs[i+26],zs[(j+end)>>1]),zs[(j+end)>>1])
  lod.position.copy(pivot)
  for(const step of (end-j)%2?[1]:[1,2]){
   const part=mesh(i,i+52,j,end,step,false)
   part.geometry.translate(-pivot.x,-pivot.y,-pivot.z)
   // Preserve local material coordinates across terrain chunks.
   part.geometry.setAttribute('outcrop',new T.Float32BufferAttribute(part.geometry.attributes.position.array.slice(),3))
   const a=part.geometry.attributes.outcrop
   for(let k=0;k<a.count;k++)a.setXYZ(k,a.getX(k)+pivot.x,a.getY(k)+pivot.y,a.getZ(k)+pivot.z)
   lod.addLevel(part,step===1?0:146,.12)
  }
  g.add(lod)
 }
 const water=mesh(62,146,0,zs.indexOf(130),1,true)
 g.add(water)
 const obj=new T.Object3D(),batches=new Map()
 const rock=new T.IcosahedronGeometry(1,1),pos=rock.attributes.position
 for(let i=0;i<pos.count;i++){
  const v=new T.Vector3().fromBufferAttribute(pos,i),r=1+.13*sin(5*v.x+3*v.z)+.1*cos(v.y*8-v.x*3)
  v.multiplyScalar(r);v.y=Math.tanh(v.y*1.6)*.96;pos.setXYZ(i,v.x,v.y,v.z)
 }
 rock.computeVertexNormals()
 // Retain fracture planes while softening the contours of stream-worn boulders.
 const norm=rock.attributes.normal
 for(let i=0;i<pos.count;i++){
  const n=new T.Vector3().fromBufferAttribute(norm,i).lerp(new T.Vector3().fromBufferAttribute(pos,i).normalize(),.65).normalize()
  norm.setXYZ(i,n.x,n.y,n.z)
 }
 const [cards,leaf]=foliageCards()
 leaf.emissive.setHex(0x08250e)
 const tint=[]
 for(let i=0;i<12;i++){
  const v=i%4<2?.19:1.34
  tint.push(v*.93,v,v*.85)
 }
 const bushes=cards.clone()
 bushes.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 leaf.vertexColors=true
 sway(leaf,.025)
 const meadow=sway(wildflowers(),.064),pine=spruce(),trunk=new T.CylinderGeometry(.35,1,1,7)
 const bark=M.wood.clone();bark.color.set(0x665646)
 const nearWood=new T.Group();g.add(nearWood)
 function place(key,x,y,z,w,h,d,col,yaw=rand()*6.28,roll=0){
  const id=key+':'+Math.floor((x+110)/42)+':'+Math.floor((z+60)/45)
  if(!batches.has(id))batches.set(id,{key,list:[]})
  batches.get(id).list.push([x,y,z,w,h,d,col,yaw,roll])
 }
 for(let i=0;i<5600;i++){
  const x=(rand()-.5)*178,z=-39+rand()*166
  const y=sample(x,z),edge=channel(x,z)
  if(abs(z)<10+.0006*x*x||y< -60||edge<.9)continue
  const w=.32+2.87*rand()**3,h=w*(.52+rand()*.68)
  if(rand()<.42&&edge>w*.5){
   place('rock',x,y-h*.19,z,w,h,w*.83,0xffffff)
   if(edge>2&&rand()<.69)place('leaf',x,y+h*.68,z,w*.89,h*.52,w*.83,0x588337)
  }
  if(edge<1.4)continue
  const size=.7+rand()**1.55*3.1
  place('leaf',x,y+.36*size,z,size,size*(.52+rand()*.45),size,[0x3a832a,0x277134,0x8bb63b,0x124722][i%4])
  if(z>12&&edge>8&&rand()<.105&&abs(sample(x,z+.8)-y)<1.1){
   const tall=3.7+rand()**1.4*6
   place('pine',x,y+tall*.89-.42,z,tall*.43,tall*.89,tall*.43,0x588950)
   place('trunk',x,y+tall*.56-.45,z,.19,1.2*tall,.19,0xffffff)
  }
 }
 // Eroded ledges at the lips of the falls split the sheets into rivulets.
 const bankRandom=mulberry32(789)
 for(let i=0;i<660;i++){
  const z=bankRandom()*86-28,x=(bankRandom()-.5)*68
  if(abs(z)<9||channel(x,z)<4.5)continue
  const h=1+bankRandom()**2*5,w=h*(.72+.58*bankRandom())
  const y=sample(x,z)
  for(let j=0;j<4;j++){
   const a=j*2.4+i,d=j===0?0:w*.46
   place('leaf',x+cos(a)*d,y+h*(j===0?.65:.37),z+sin(a)*d,w*.67,h*.62,w*.67,[0x498526,0x1b622e,0x6c993a,0x347d21][i%4])
  }
 }
 for(let i=0;i<310;i++){
  const z=rand()*81-29,x=(rand()-.5)*34
  if(abs(z)<9||abs(channel(x,z))>2.8)continue
  const w=.24+rand()**2*1.76
  place('rock',x,sample(x,z)-.32*w,z,w,w*.82,w*1.37,0xffffff)
 }
 for(let i=0;i<1400;i++){
  const z=-24+rand()*72,x=(rand()-.5)*85
  if(abs(z)<8||channel(x,z)<.87)continue
  const h=.21+rand()*.54
  place('grass',x,sample(x,z)+h*.75,z,h,h,h,0xffffff)
 }
 for(let i=0;i<620;i++){
  const x=(rand()-.5)*82,z=(rand()>.5?1:-1)*(5.2+rand()*6)
  if(channel(x,z)<.61)continue
  const h=.31+rand()*1.73
  place('rock',x,sample(x,z)-.06,z,h,h*.9,h*.82,0xffffff)
 }
 const types={grass:[cards,meadow],rock:[rock,cliff],leaf:[bushes,leaf],pine:[cards,pine],trunk:[trunk,bark]}
 for(const {key,list} of batches.values()){
  const [geo,mat]=types[key],o=new T.InstancedMesh(geo,mat,list.length)
  list.forEach(([x,y,z,w,h,d,col,yaw,roll],i)=>{
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,yaw,roll);obj.updateMatrix()
   o.setMatrixAt(i,obj.matrix);o.setColorAt(i,new T.Color(col))
  })
  o.receiveShadow=true;o.castShadow=key==='rock'&&Math.abs(list[0][0])<40&&list[0][2]<42
  o.computeBoundingSphere();o.userData.kind=key;nearWood.add(o)
 }
 for(const x of [-16,-6,7,17]){
  const top=-.114*x-.77
  box(g,1.3,10,5.9,x,top-5,0,M.stone)
  box(g,2.24,.64,8,x,top-.32,0,M.stone)
 }
 const mist=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(1120*3),3)
 mist.setAttribute('position',a);mist.setDrawRange(0,a.count)
 const spray=new T.Points(mist,new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:`varying float density;
 void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;
 float k=fract(sin(float(gl_VertexID)*45.7)*532.7);
 density=k<.6?.23:.059;gl_PointSize=clamp((k<.6?46.:1490.)/max(1.,-q.z),1.,104.);}`,
 fragmentShader:`varying float density;void main(){gl_FragColor=vec4(.86,.95,1.,density*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));}`}))
 spray.frustumCulled=false;g.add(spray)
 g.userData.riverUpdate=(p,q)=>{
  g.visible=world.distanceToSquared(p)<(q==="low"?246:425)**2
  const d=world.distanceTo(p)
  atlas.update(d,q)
  if(!g.visible){spray.visible=false;return}
  const local=g.worldToLocal(new T.Vector3().copy(p))
  const low=q==='low'
  if(low)nearWood.children.forEach(o=>{o.castShadow=false})
  else nearWood.children.forEach(o=>{o.castShadow=o.userData.kind==='rock'&&o.boundingSphere.center.length()<58})
  const n=low?260:960
  mist.setDrawRange(0,n)
  spray.visible=d<(low?86:175)
  water.visible=d<310
  for(const o of nearWood.children){
   const {center,radius}=o.boundingSphere
   // The random placement order gives an evenly distributed subset on Low.
   const total=o.instanceMatrix.count
   o.count=low&&o.userData.kind==='leaf'?Math.ceil(total*.48):total
   const range=o.userData.kind==='grass'?(low?36:84):low?83:178
   o.visible=center.distanceToSquared(local)<(radius+range)**2
   if(!o.visible||center.z<16||local.z>0)continue
   const midZ=(local.z+center.z)/2
   if(midZ<8)continue
   const midX=(local.x+center.x)/2
   const top=(local.y+center.y+radius)/2+4
   if(sample(midX,midZ)>top&&sample(midX+radius*.5,midZ)>top&&sample(midX-radius*.5,midZ)>top)o.visible=false
  }
 }
 // Cache the fixed impact points rather than sampling the river for each particle every frame.
 const jets=Array.from({length:a.count},(_,i)=>{
  const z=[18,10,-15,-22,31,48,14][i%7]
  const [center,w]=stream(Math.floor(i/7)%3,z)
  const dir=sin(i*43)
  return {x:center+dir*w*.92,y:level(z),z,dir}
 })
 a.setUsage(T.DynamicDrawUsage)
 motions.push([g,(t,rain)=>{
  if(!spray.visible)return
  for(let i=0;i<mist.drawRange.count;i++){
   const f=(i*.61803+t*(.49+i%11*.046))%1
   const jet=jets[i],z=jet.z,x=jet.x+jet.dir*f*1.7
   a.setXYZ(i,x,jet.y-.114*x+f*(1-f)*(rain?9:5.7),z-f*2.8)
  }
  a.needsUpdate=true
 }])
 return (x,z)=>{
  const dx=x-world.x,dz=z-world.z
  if(abs(dx)>235||abs(dz)>235)return -Infinity
  const u=dx*cos(s.rot)-dz*sin(s.rot),v=dx*sin(s.rot)+dz*cos(s.rot)
  if(abs(v)<5+.00054*u*u)return -Infinity
  return world.y+sample(u,v)
 }
}
