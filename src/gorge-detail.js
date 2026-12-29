import * as T from 'three'
import {relief} from './ridge-materials.js'
import {mulberry32} from './kit/util.js'

// RGB stores linear mineral albedo, alpha is metallic (zero for silicate).
// The second texture stores horizontal and vertical normal, cavity AO and roughness.
export function stoneMaps(){
 const base=relief(),input=base.image.data,n=base.image.width
 const atlas={albedo:{value:base},normal:{value:base},ready:{value:0}}
 let running=false,cancelled=false
 function build(){
  const color=new Uint8Array(n*n*4),detail=new Uint8Array(color.length)
  const h=(x,y)=>input[4*((x&1023)+(y&1023)*n)]
  let y=0
  function paint(){
   if(cancelled){running=false;return}
   const last=Math.min(n,y+64)
   for(;y<last;y++)for(let x=0;x<n;x++){
    const i=4*(x+n*y),e=h(x,y),dx=(h(x-2,y)-h(x+2,y))*.018,dz=(h(x,y-2)-h(x,y+2))*.018
    const norm=1/Math.sqrt(1+dx*dx+dz*dz)
    const cavity=(h(x-6,y)+h(x+6,y)+h(x,y+6)+h(x,y-6))*.25-e
    const a=14+e*.32+input[i+3]*.071
    color[i]=a;color[i+1]=a*.98;color[i+2]=a*.94;color[i+3]=0
    detail[i]=127+127*dx*norm;detail[i+1]=127+127*dz*norm
    detail[i+2]=255-Math.min(120,Math.max(0,cavity*3));detail[i+3]=input[i+2]
   }
   if(y<n){setTimeout(paint,12);return}
   for(const [slot,data] of [[atlas.albedo,color],[atlas.normal,detail]]){
    const tex=new T.DataTexture(data,n,n)
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
    tex.anisotropy=4;tex.needsUpdate=true;slot.value=tex
   }
   atlas.ready.value=1;running=false
  }
  paint()
 }
 atlas.update=(d,q)=>{
  cancelled=d>490||q==='low'
  if(cancelled&&atlas.ready.value){
   for(const slot of [atlas.albedo,atlas.normal]){slot.value.dispose();slot.value=base}
   atlas.ready.value=0
  }else if(!cancelled&&d<390&&!running&&!atlas.ready.value){running=true;build()}
 }
 return atlas
}

export function wildflowers(){
 const c=document.createElement('canvas');c.width=c.height=256
 const ctx=c.getContext('2d'),r=mulberry32(432)
 for(let i=0;i<145;i++){
  const x=18+r()*220,h=45+r()*190,dx=34*(r()-.5)
  ctx.fillStyle=['#85a44a','#608433','#4c753b','#b6bd69'][i%4]
  ctx.beginPath();ctx.moveTo(x,256);ctx.quadraticCurveTo(x+dx*.3,256-h*.78,x+dx,256-h)
  ctx.quadraticCurveTo(x+dx*.4+6,256-h*.6,x+5,256);ctx.fill()
  if(i%17===0){
   ctx.fillStyle=i%2?'#fff1cb':'#e7ac44'
   for(let j=0;j<5;j++){
    const a=1.257*j
    ctx.beginPath();ctx.ellipse(x+dx+4*Math.sin(a),256-h+4*Math.cos(a),3,5,-a,0,6.29);ctx.fill()
   }
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map,alphaTest:.41,side:T.DoubleSide,roughness:1})
}
