import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const url=name=>new URL('../assets/'+name,import.meta.url).href
const sheets={}
export async function prepare(facade,veg,roof){
 const loader=new T.ImageLoader()
 const [house,plant,earth,bazaar]=await Promise.all(['homestead','canopy','earth','bazaar'].map(k=>loader.loadAsync(url('textures/'+k+'.png'))))
 sheets.stockModels=(await new GLTFLoader().loadAsync(url('shop-stock.glb'))).scene
 function patch(a,key,img,n,tile,opacity=1){
  const q=a.rects[key];if(!q)return
  const c=a.canvas,ctx=c.getContext('2d'),S=c.width,unit=img.width/n
  const offset=a===veg?1:2
  const x=Math.round(q[0]*S)-offset,y=Math.round((1-q[3])*S)-offset
  const w=Math.round((q[2]-q[0])*S)+2*offset,h=Math.round((q[3]-q[1])*S)+2*offset
  ctx.save()
  if(key==="banana")ctx.globalCompositeOperation="source-atop";else if(a===veg)ctx.clearRect(x,y,w,h)
  ctx.globalAlpha=opacity
  ctx.drawImage(img,unit*(tile%n)+4,Math.floor(tile/n)*unit+4,unit-8,unit-8,x,y,w,h)
  ctx.restore()
 }
 for(const [name,i] of Object.entries({winA:0,winB:1,winC:0,doorA:2,laterite:4,brick:4,wallDirt:5,goodsA:6,shopRoll:8})){
  patch(facade,name,house,3,i);patch(facade,name+'_lit',house,3,i)
 }
 for(const k of ['wall','wallPanel','concrete','plinth'])patch(facade,k,house,3,k==='plinth'?4:5,k==='wall'?.36:.46)
 for(const [name,i] of Object.entries({leafA:1,leafB:0,leafFlower:1,leafYellow:0,bush:0,bushPink:3,bushRed:3,bushYellow:1,frond:2}))patch(veg,name,plant,2,i)
 for(const k of ['winB','winB_lit'])patch(facade,k,bazaar,3,8)
 patch(facade,'woodDark',bazaar,3,1,.78)
 patch(facade,'woodLight',bazaar,3,1,.55)
 patch(facade,'stone',bazaar,3,6)
 patch(facade,'concrete',bazaar,3,7,.27)
 patch(veg,'barkPalm',bazaar,3,0)
 patch(veg,'banana',bazaar,3,2,.95)
 facade.map.needsUpdate=veg.map.needsUpdate=true
 function sample(img,n,i,size){
  const c=document.createElement('canvas');c.width=c.height=size
  const unit=img.width/n
  c.getContext('2d').drawImage(img,unit*(i%n)+5,Math.floor(i/n)*unit+5,unit-10,unit-10,0,0,size,size)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping
  return tex
 }
 for(const [i,k] of ['forest','tar','soil','grass'].entries())sheets[k]=sample(earth,2,i,512)
 for(const [i,k] of ['sundries','produce','shutter'].entries())sheets[k]=sample(house,3,6+i,384)
 for(const [i,k] of ['bark','teak','plantain','chaya','medical','snacks','pavers','cement'].entries())if(i!==0&&i!==2)sheets[k]=sample(bazaar,3,i,384)
 roof.map=sample(house,3,3,512);roof.map.wrapS=roof.map.wrapT=T.RepeatWrapping
}
export {sheets}
export async function details(scene,town){
 const {scene:parts}=await new GLTFLoader().loadAsync(url('joinery.glb'))
 const grouped=new Map(),o=new T.Object3D()
 for(const p of town.placed){
  const add=(id,x,y,z,w=1)=>{
   const key=id+'_'+Math.floor(p.x/100)+'_'+Math.floor(p.z/100)
   if(!grouped.has(key))grouped.set(key,{id,list:[]})
   o.position.set(p.x+x*Math.cos(p.rot)+z*Math.sin(p.rot),p.y+y,p.z+z*Math.cos(p.rot)-x*Math.sin(p.rot))
   o.rotation.y=p.rot;o.scale.set(w,1,1);o.updateMatrix();grouped.get(key).list.push(o.matrix.clone())
  }
  if(p.type==='traditionalHouse'){
   add('Gable',0,4.4,p.hd-.43)
   const count=Math.round((p.hw-.6)/1.6),bw=2*p.hw/count
   for(let j=0;j<count;j++)add('Tiles',-p.hw+bw*(j+.5),3.15,p.hd-.05,bw/3.2)
  }
  if(p.type==='shopHouse'&&Math.hypot(p.x,p.z*1.3)<950){
   if(p.info.tiled)for(let x=-p.hw+1.6;x<p.hw;x+=3.2)add('Tiles',x,2.2,p.hd+1.1)
   for(const u of p.info.units)if((u.awning||p.info.tiled)&&Math.sin(p.x+u.i)>.23)
    add('Shade',u.x0+.58,p.info.tiled?2.17:2.06,p.hd+1.11)
  }
 }
 const objects=[]
 for(const {id,list} of grouped.values()){
  const src=parts.getObjectByName(id);src.material.side=T.DoubleSide
  const m=new T.InstancedMesh(src.geometry,src.material,list.length)
  list.forEach((a,i)=>m.setMatrixAt(i,a));m.computeBoundingSphere();m.receiveShadow=true;m.castShadow=true;m.visible=false
  scene.add(m);objects.push(m)
 }
 return (p,quality)=>{
  const limit=quality==='low'?43:quality==='medium'?75:115
  for(const m of objects){
   const {center,radius}=m.boundingSphere
   m.visible=(center.x-p.x)**2+(center.z-p.z)**2<(limit+radius)**2
  }
 }
}
