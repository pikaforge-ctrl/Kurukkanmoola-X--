import * as T from 'three'
import {terrainHeight as H,forestZone,isWater} from './world-layout.js'
import {eastFloor} from './east.js'
const source=await fetch(new URL('../assets/ghats.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).catch(error=>{console.warn('ghats detail unavailable',error);return {}})
export function understory(scene,field,collision,exclude){
 if(!Object.keys(source).length)return ()=>{};
 const meshes={},d=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0),axis=new T.Vector3()
 for(const [key,[v,c,f]] of Object.entries(source)){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(f);g.computeVertexNormals()
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94})
  if(key==='Moss'){
   const uv=[];for(let i=0;i<v.length;i+=3)uv.push(v[i]*.8,v[i+2]+v[i+1]*.55)
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   const tex=new T.TextureLoader().load(new URL('../assets/soil7.jpg',import.meta.url).href);tex.wrapS=tex.wrapT=T.RepeatWrapping;m.map=tex;m.color.setScalar(2.1)
  }
  const o=new T.InstancedMesh(g,m,key==='Tuft'?2600:550);o.name='Ghats '+key;o.count=0;o.frustumCulled=false;o.receiveShadow=true;scene.add(o);meshes[key]=o
 }
 const floor=(x,z)=>Math.max(H(x,z),eastFloor(x,z))
 let lastX=Infinity,lastZ=Infinity
 return p=>{
  if(Math.hypot(lastX-p.x,lastZ-p.z)<4)return
  lastX=p.x;lastZ=p.z
  for(const m of Object.values(meshes))m.count=0
  for(let i=Math.floor(p.x)-19;i<=p.x+19;i++)for(let j=Math.floor(p.z)-19;j<=p.z+19;j++){
   const dist=Math.hypot(i-p.x,j-p.z)
   if(dist>18)continue
   const jungle=forestZone(i,j),high=H(i,j)>155
   if(!jungle&&!high)continue
   let seed=(Math.imul(i,7919)^Math.imul(j,73513)^314159)>>>0
   const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   r();r()
   const x=i+r(),z=j+r(),gap=field.clearance(x,z),bank=Math.abs((x+3300)*.894427-(z-1700)*.447214)<28&&(x+3300)*.447214+(z-1700)*.894427>4.6&&z<1732
   if(gap<(bank?.75:1.48)||exclude(x,z)||collision.circleHits(x,z,.43)||isWater(x,z))continue
   const patch=Math.sin(x*.74+Math.cos(z*.9))+Math.cos(z*.85+x*.37)
   function add(key,s,a=x,b=z){
    const m=meshes[key];if(exclude(a,b,Math.max(.45,s*1.6))||m.count>=m.instanceMatrix.count)return
    const y=floor(a,b),low=key==='Litter'||key==='Scree'
    d.position.set(a,y+(low?.029:-.032),b)
    axis.set(floor(a-.35,b)-floor(a+.35,b),low?.7:2.5,floor(a,b-.35)-floor(a,b+.35)).normalize()
    d.quaternion.setFromUnitVectors(up,axis);d.rotateY(r()*6.283);d.scale.setScalar(s)
    d.updateMatrix();m.setMatrixAt(m.count,d.matrix);m.setColorAt(m.count++,color.setScalar((.68+r()*.54)*(jungle?.78:1)))
   }
   if(dist<10)add(jungle?'Litter':'Scree',.49+r()*.39)
   if(gap<1.5)continue
   if(r()<.14)add('Moss',.11+r()**3*(gap>3?.85:.24))
   if(patch>-.92&&r()<(jungle?.48:.32))add('Fern',.52+r()*.81)
   if(patch>.18&&gap>2.4&&r()<(jungle?.31:.16))add('Ginger',.47+r()*.67)
   if(patch>-.99)for(let k=0;k<(dist<10?4:1);k++)add('Tuft',.44+r()*.85,x+r()*.65-.32,z+r()*.65-.32)
  }
  for(const m of Object.values(meshes)){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
}
