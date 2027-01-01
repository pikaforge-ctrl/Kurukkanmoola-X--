import * as T from 'three'
import {terrainHeight as H,forestZone,isWater} from './world-layout.js'
import {eastFloor} from './east.js'
const source=await fetch(new URL('../assets/lowlands.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).catch(error=>{console.warn('lowlands detail unavailable',error);return {}})
export function lowlands(scene,field,collision,estate,paddy,exclude=()=>false){
 if(!Object.keys(source).length)return ()=>{};
 const meshes={},d=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0),axis=new T.Vector3()
 for(const [key,[v,c,f]] of Object.entries(source)){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(f);g.computeVertexNormals()
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94})
  if(key==='Outcrop'||key==='Shingle'){
   const uv=[];for(let i=0;i<v.length;i+=3)uv.push(v[i]*.8,v[i+2]+v[i+1]*.55)
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   const tex=new T.TextureLoader().load(new URL('../assets/soil7.jpg',import.meta.url).href);tex.wrapS=tex.wrapT=T.RepeatWrapping;m.map=tex;m.color.setScalar(2.1)
  }
  const o=new T.InstancedMesh(g,m,key==='Paddy'?1800:520);o.name='Lowlands '+key;o.count=0;o.frustumCulled=false;o.receiveShadow=true;scene.add(o);meshes[key]=o
 }

 function put(key,x,z,scale,dy=0,yaw=0){
  const m=meshes[key];if(exclude(x,z,Math.max(.35,scale*1.4))||m.count>=m.instanceMatrix.count)return
  d.position.set(x,H(x,z)+dy,z)
  const k=['Paddy','Root','Rush'].includes(key)?3:.6
  axis.set(H(x-.3,z)-H(x+.3,z),k,H(x,z-.3)-H(x,z+.3)).normalize()
  d.quaternion.setFromUnitVectors(up,axis);d.rotateY(yaw);d.scale.setScalar(scale)
  d.updateMatrix();m.setMatrixAt(m.count,d.matrix);m.setColorAt(m.count++,color.setScalar(.85+.18*Math.sin(x*37+z)))
 }
 let a=1e6,b=1e6
 return p=>{
  if(Math.hypot(p.x-a,p.z-b)<3)return
  a=p.x;b=p.z
  for(const m of Object.values(meshes))m.count=0
  for(const chunk of estate.chunks.values())if(Math.hypot(chunk.x-a,chunk.z-b)<60)for(const t of chunk.list){
   if(Math.hypot(t.x-a,t.z-b)<23)put('Root',t.x,t.z,t.s,.063,t.v)
  }
  if(Math.hypot(a-155,b-74)<65)for(let i=-2;i<=2;i++){
   const x=155+i*2.01
   if(!collision.circleHits(x,73.6,.6))put('Drain',x,73.6,1,.028)
  }
  for(let i=Math.floor(a)-13;i<a+13;i++)for(let j=Math.floor(b)-13;j<b+13;j++){
   let seed=(Math.imul(i,4567)^Math.imul(j,73313))>>>0
   const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   r();r();const x=i+r(),z=j+r(),dist=Math.hypot(x-a,z-b)
   if(dist>13)continue
   if(paddy.contains(x,z)){
    if(dist>8)continue
    for(let k=0;k<3;k++)for(let l=0;l<3;l++){
     const u=i+(k+.47+r()*.12)/3,v=j+(l+.47+r()*.12)/3
     const t=(u+2800)%24,w=(v+2550)%20,wide=Math.floor((v+2550)/20)%4
     if(t<.66||t>23.34||w<(wide===0?1.37:wide===2?2.95:.68)||w>19.32)continue
     put('Paddy',u,v,.64+r()*.53,.067,6*r())
    }
    continue
   }
   if(x>1200&&x<2200&&z>1600&&z<1900&&Math.abs(z-1750)>2.25){
    if(!collision.circleHits(x,z,.28))put('LeafBed',x,z,.72+r()*.52,.071,r()*6)
    if(r()<.21)put('Weeds',x,z,1+r(),.065,6*r())
    continue
   }
   if(field.clearance(x,z)<1.35||collision.circleHits(x,z,.65)||isWater(x,z))continue
   if(x>350&&x<2850&&z>2110&&z<3900&&Math.abs(Math.hypot((x-1600)/1150,(z-3050)/815)-1)<.21){
    put('Shingle',x,z,.48+r()*.75,.02,r()*6)
    if(r()<.15)put('Outcrop',x,z,.35+r()*.65,-.025,r()*6)
    else if(r()<.43)put('Rush',x,z,.32+r()*.66,.01,r()*6)
   }else if(Math.hypot(x,z)<650&&r()<.26&&Math.abs(z-73.6)>.65)put('Weeds',x,z,.38+r()*.71,0,6*r())
  }
  for(const m of Object.values(meshes)){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
}
