import * as T from 'three'
import {terrainHeight as H,TERRAIN_STEP as grid} from './world-layout.js'
import {events,curve} from './kmx-layout.js'

// Every triangle in the landscape is bounded by x, z and x+z grid lines.
// Split road faces at those lines before lifting them onto the landscape.
export function fitSurface(geo,lift){
 const src=geo.attributes.position,col=geo.attributes.color,index=geo.index.array
 const out=[],colors=[],uv=[],indices=[]
 function emit(poly,axis){
  if(axis===3){
   const start=out.length/3
   for(let [x,z,r,g,b] of poly){
    out.push(x,H(x,z)+lift,z);colors.push(r,g,b);uv.push(x/6,z/6)
   }
   for(let i=2;i<poly.length;i++)indices.push(start,start+i-1,start+i)
   return
  }
  const vals=poly.map(p=>axis===2?p[0]+p[1]:p[axis])
  const cut=(Math.floor((Math.min(...vals)+1e-6)/grid)+1)*grid
  if(Math.max(...vals)<=cut+1e-6)return emit(poly,axis+1)
  const a=[],b=[]
  for(let i=0;i<poly.length;i++){
   let j=(i+1)%poly.length,p=poly[i],d=vals[i]-cut,e=vals[j]-cut
   if(d<=0)a.push(p)
   if(d>=0)b.push(p)
   if(d*e<0){let q=p.map((v,k)=>v+(poly[j][k]-v)*d/(d-e));a.push(q);b.push(q)}
  }
  emit(a,axis+1);emit(b,axis)
 }
 for(let i=0;i<index.length;i+=3){
  let face=[]
  for(let j=i;j<i+3;j++){let k=index[j];face.push([src.getX(k),src.getZ(k),col.getX(k),col.getY(k),col.getZ(k)])}
  emit(face,0)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(out,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals();geo.userData.kmxLift=lift
}
export function roadIndex(){
 const cells=new Map(),key=(x,z)=>Math.floor(x/20)*1000+Math.floor(z/20)
 function add(c,w,kind){
  for(let p of c.getSpacedPoints(Math.ceil(c.getLength()/2))){
   for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
    let k=key(p.x+a*20,p.z+b*20)
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push([p.x,p.z,w/2,kind])
   }
  }
 }
 events.forEach(([,c,w],i)=>add(c,w,i))
 for(let [a,b,w] of [[[3700,1500],[5370,1500],20],[[4752,1840],[5220,1840],16],[[5270,2350],[5340,2350],18],[[4300,1650],[5000,1650],12]])add(curve([a,b],false),w,0)
 return (x,z,margin=0)=>{
  for(let [a,b,r,k] of cells.get(key(x,z))||[])if((x-a)**2+(z-b)**2<=(r+margin)**2)return k
  return -1
 }
}
export function aggregate(dirt){
 const data=new Uint8Array(256*256*4)
 let state=137
 for(let i=0;i<data.length;i+=4){
  state=Math.imul(state,1664525)+1013904223|0
  let v=255-(state>>>24)*(dirt?.29:.16)
  data.set([v,v,v,255],i)
 }
 let tex=new T.DataTexture(data,256,256)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
