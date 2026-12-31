import * as T from 'three'
import {mulberry32} from './kit/util.js'
import {translucent} from './systems/realism.js'
import {wind,wetness,snow} from './ridge-uniforms.js'
let detail
// Tileable packed microrelief, occlusion, roughness and mineral flecks.
export function relief(){
 if(detail)return detail
 const n=1024,buf=new Uint8Array(n*n*4),rand=mulberry32(992)
 const field=new Float32Array(n*n)
 for(let k=4;k<=512;k*=2){
  const grid=Float32Array.from({length:k*k},rand),mask=k-1
  for(let y=0;y<n;y++){
   const v=y*k/n,b=Math.floor(v),j=b*k,l=((b+1)&mask)*k,f=v-b,t=f*f*(3-2*f)
   for(let x=0;x<n;x++){
    const u=x*k/n,a=Math.floor(u),c=(a+1)&mask,g=u-a,s=g*g*(3-2*g)
    field[y*n+x]+=((grid[j+a]*(1-s)+grid[j+c]*s)*(1-t)+(grid[l+a]*(1-s)+grid[l+c]*s)*t-.5)*Math.pow(4/k,.54)
   }
  }
 }
 for(let i=0;i<field.length;i++){
  const h=Math.min(1,Math.max(0,.5+field[i]*.5+rand()*.07))
  buf.set([255*h,150+105*h,176+rand()*78,255*rand()],4*i)
 }
 detail=new T.DataTexture(buf,n,n);detail.wrapS=detail.wrapT=T.RepeatWrapping
 detail.generateMipmaps=true;detail.minFilter=T.LinearMipmapLinearFilter;detail.magFilter=T.LinearFilter;detail.anisotropy=4;detail.needsUpdate=true
 return detail
}
export function skin(mat,kind){
 const road=kind==='road',rock=kind==='rock'
 for(const m of [mat.map,mat.normalMap,mat.roughnessMap])if(m)m.anisotropy=4
 mat.customProgramCacheKey=()=> 'ridge5'+kind
 mat.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{ridgeDetail:{value:relief()},rainMix:wetness,snowMix:snow})
 s.vertexShader='varying vec3 ridgePos;\n'+s.vertexShader.replace('#include <project_vertex>',`
 vec4 ridgeVertex=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 ridgeVertex=instanceMatrix*ridgeVertex;
 #endif
 ridgePos=(modelMatrix*ridgeVertex).xyz;
 #include <project_vertex>`)
 s.fragmentShader='varying vec3 ridgePos; uniform sampler2D ridgeDetail; uniform float rainMix,snowMix;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec3 weights=abs(normalize(cross(dFdx(ridgePos),dFdy(ridgePos))));
 float slope=1.-weights.y;
 weights=pow(weights,vec3(5.));weights/=max(.001,dot(weights,vec3(1.)));
 vec3 ridgeUV=ridgePos*.093;
 vec4 strata=texture2D(ridgeDetail,ridgeUV.xz)*weights.y+texture2D(ridgeDetail,ridgeUV.xy)*weights.z+texture2D(ridgeDetail,ridgeUV.zy)*weights.x;
 float macroH=texture2D(ridgeDetail,ridgeUV.xz*.081).r;
 float ridge=smoothstep(175.,310.,ridgePos.y);
 float pools=rainMix*smoothstep(.57,.72,strata.r+.15*(macroH-.5))*(1.-smoothstep(.04,.19,slope));
 ${road?`diffuseColor.rgb*=mix(.74,1.21,strata.g)*mix(1.,.52,pools);
 diffuseColor.rgb*=1.-.32*smoothstep(.81,.92,macroH*.35+strata.r*.65);`:`
 float cliff=${rock?'1.':'smoothstep(.09,.52,slope+.19*(macroH-.5))*ridge'};
 vec3 stoneColor=mix(vec3(.052,.051,.046),vec3(.28,.25,.207),strata.r);
 stoneColor*=.68+.35*strata.a+.17*sin(ridgePos.y*3.+strata.r*8.);
 float moss=smoothstep(.48,.77,macroH+.26*strata.r-.24*slope);
 stoneColor=mix(stoneColor,vec3(.064,.13,.032)*strata.g,moss);
 diffuseColor.rgb=mix(diffuseColor.rgb*mix(.8,1.26,macroH),stoneColor,cliff);
 diffuseColor.rgb*=strata.g*(.92+.22*strata.a);`}
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.83,.88),snowMix*ridge*weights.y*smoothstep(.19,.71,strata.r+.23*macroH));
 `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor*(.82+.22*strata.b),.095,pools);`)
 }
 mat.needsUpdate=true;return mat
}
export function sway(m,amount){
 m.onBeforeCompile=s=>{
 s.uniforms.hillTime=wind
 s.vertexShader='uniform float hillTime;\n'+s.vertexShader.replace('#include <project_vertex>',`
 #ifdef USE_INSTANCING
 vec3 anchor=instanceMatrix[3].xyz+modelMatrix[3].xyz;
 transformed.x+=sin(anchor.x*.31+anchor.z*.24+hillTime*1.62+position.y)*${amount.toFixed(4)}*max(0.,position.y+.25);
 #endif
 #include <project_vertex>`)
 }
 m.customProgramCacheKey=()=> 'breeze'+amount
 translucent(m);return m
}
export function spruce(){
 const r=mulberry32(318),c=document.createElement('canvas');c.width=512;c.height=1024
 const ctx=c.getContext('2d')
 function limb(x,y,a,len,n){
  const u=x+len*Math.cos(a),v=y+len*Math.sin(a)
  ctx.strokeStyle=n>2?'#6a6452':n?'#748775':r()<.5?'#b4bd92':'#879b78'
  ctx.lineWidth=n?1+n*.55:1.7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
  if(n)for(let i=1;i<=6;i++){
   const t=i/6
   limb(x+(u-x)*t,y+(v-y)*t,a+(i%2?1:-1)*(.46+r()*.8),len*(.16+.27*r())*(1.2-.55*t)+2,n-1)
  }
 }
 ctx.fillStyle='#604c39';ctx.beginPath();ctx.moveTo(256,6);ctx.lineTo(263,1024);ctx.lineTo(249,1024);ctx.fill()
 for(let j=0;j<105;j++){
  const t=1-j/105,a=.22+t*.36+r()*.36
  limb(256,25+t*695,j%2?a:Math.PI-a,(22+210*t)*(.52+r()*.5),3)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return sway(new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.24,roughness:1}),.012)
}

