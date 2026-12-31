import {sheets} from './vernacular.js'
import * as T from 'three'

// All projections are in metres. The authored atlas still supplies windows,
// lettering and night masks, with continuous weathering over adjacent bays.
function project(m,key,uniforms,body){
 const prior=m.onBeforeCompile, priorKey=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>priorKey+'-monsoon-'+key
 m.onBeforeCompile=(sh,r)=>{
  prior.call(m,sh,r)
  const decl='varying vec3 landPos; varying vec3 landN;\n'
  sh.vertexShader=decl+sh.vertexShader.replace('#include <project_vertex>',`
   landPos=(modelMatrix*vec4(transformed,1.)).xyz;
   landN=mat3(modelMatrix)*normal;
   #include <project_vertex>`)
  if(key==='yard'){
   sh.vertexShader='attribute vec3 zones;varying vec3 zoneInfo;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nzoneInfo=zones;')
   sh.fragmentShader='varying vec3 zoneInfo;vec3 tileAt(float id,vec2 st);\n'+sh.fragmentShader
  }
  for(const [k,value] of Object.entries(uniforms))sh.uniforms[k]={value}
  sh.fragmentShader=decl+Object.keys(uniforms).map(k=>'uniform sampler2D '+k+';\n').join('')+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+body+'\n')
 }
 if(key==='yard'){
  const fn=m.onBeforeCompile
  m.onBeforeCompile=(sh,r)=>{fn(sh,r);sh.fragmentShader+=`
   vec3 tileAt(float id,vec2 st){
    vec2 origin=vec2(mod(id,3.),floor(id/3.))*544.+16.;
    vec2 uv=(origin+fract(st)*512.)/1632.;
    return textureGrad(biomeMap,uv,dFdx(st)*.313725,dFdy(st)*.313725).rgb;
   }`}
 }
 m.needsUpdate=true
}
export function finishHills(root){
 root.traverse(o=>{
  if(!o.isMesh)return
  o.material.side=T.DoubleSide
  o.material.roughness=1; o.material.envMapIntensity=.14; o.material.metalness=0
  project(o.material,'canopy',{treeCover:sheets.forest},`
   vec2 p=landPos.xz*.009;
   float f=0.;
   for(int i=0;i<5;i++){
    f+=sin(p.x+sin(p.y))*cos(p.y)*.15;
    p=mat2(1.6,1.21,-1.21,1.6)*p;
   }
   float haze=smoothstep(6800.,12300.,length(vViewPosition));
   diffuseColor.rgb=mix(diffuseColor.rgb*clamp(.76+f,.41,1.2),vec3(.24,.355,.38),haze*.48);
   diffuseColor.rgb+=vec3(.053,.074,.081)*(1.-smoothstep(120.,810.,landPos.y));
   float crease=sin(p.x*.3+sin(p.y*.08)*5.)*.05;
   diffuseColor.rgb*=.28+crease;
   vec2 ridgeUV=landPos.xz*.0029+landPos.y*.00078;
   vec3 woods=texture2D(treeCover,ridgeUV).rgb;
   diffuseColor.rgb=diffuseColor.rgb*vec3(.64,.85,.9)*(.64+woods.g*3.6)+woods*.105;
  `)
 })
}
function plots(town){
 const c=document.createElement('canvas');c.width=c.height=2048
 const d=c.getContext('2d')
 d.fillStyle='black';d.fillRect(0,0,2048,2048)
 d.translate(1024,1024)
 for(const p of town.placed){
  if(Math.max(Math.abs(p.x),Math.abs(p.z))>1040)continue
  d.save();d.translate(p.x,p.z);d.rotate(-p.rot)
  const shop=['shopHouse','workshop','teaShop','hotel'].includes(p.type)
  const w=p.hw,h=p.hd
  d.fillStyle=shop?'#00edeb':'#00942a'
  d.fillRect(-w-.7,-h-.8,2*w+1.4,2*h+(shop?4.6:3))
  if(!shop){
   d.fillStyle='#00f550'
   d.fillRect(-1.3,h-.5,2.6,7.8)
  }
  d.globalCompositeOperation='lighter'
  d.fillStyle='#960000';d.fillRect(-w-.45,-h-.45,w*2+.9,h*2+.9)
  d.fillStyle='#500000';d.fillRect(-w-1.35,-h-1.35,w*2+2.7,h*2+2.7)
  d.restore()
 }
 const t=new T.CanvasTexture(c);t.flipY=false
 return t
}
export function finishVillage(M,kit,ground,road,pad,town){
 kit.atlas.envMapIntensity=.32; kit.roof.envMapIntensity=.29; road.envMapIntensity=pad.envMapIntensity=.43;
 const granite=sheets.pavers, lime=M.plaster.map
 project(kit.atlas,'lime',{lime,granite},`
  vec2 uvM=abs(landN.y)>.7?landPos.xz:vec2(abs(landN.x)>.707?landPos.z:landPos.x,landPos.y);
  vec3 plaster=texture2D(lime,uvM*.34).rgb;
  float stain=texture2D(lime,uvM*.105+0.17).r;
  vec3 grain=clamp(plaster*2.25+.23,vec3(.55),vec3(1.25));
  diffuseColor.rgb*=mix(grain,vec3(1.),.15)*.81;
  diffuseColor.rgb*=mix(.45,1.,smoothstep(-1.,-.2,landN.y));
  float tide=(1.-smoothstep(85.05,85.62+stain*.8,landPos.y))*(1.-abs(landN.y));
  diffuseColor.rgb*=mix(vec3(1.),vec3(.51,.55,.45),tide*(1.-smoothstep(640.,990.,length(landPos.xz))));
  if(abs(landN.y)>.95 && landPos.y<85.55 && landPos.y>85.09){
    diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(granite,landPos.xz*.63).rgb*.77,.85);
  }
 `)
 project(kit.roof,'clay',{tilePhoto:M.roof.map},`
  vec3 baked=texture2D(tilePhoto,vMapUv*.58).rgb;
  diffuseColor.rgb=.72*mix(diffuseColor.rgb*vec3(.72,.94,1.07),baked*vec3(1.44,.97,.78),.17);
 `)
 for(const m of [road,pad])project(m,'tarmac',{tarPhoto:sheets.tar},`
  vec2 tarmacUV=landPos.xz;
  vec3 old=texture2D(tarPhoto,tarmacUV*.345+vec2(.7,.2)).rgb;
  float repair=smoothstep(.075,.114,texture2D(tarPhoto,tarmacUV*.021).r);
  diffuseColor.rgb=.76*mix(diffuseColor.rgb,old,.64)*mix(vec3(.68,.71,.76),vec3(1.09,1.08,1.05),repair);
 `)
 const atlas=new T.TextureLoader().load(new URL('../assets/biomes.jpg',import.meta.url).href)
 atlas.colorSpace=T.SRGBColorSpace;atlas.flipY=false
 project(ground,'yard',{biomeMap:atlas,yard:plots(town),gravel:sheets.soil,meadow:sheets.grass,granite},`
  vec2 q=landPos.xz;
  vec3 grit=texture2D(gravel,q*.27).rgb;
  vec3 lot=texture2D(yard,.5+(q+(grit.rg-.25)*1.5)/2048.).rgb;
  lot*=1.-smoothstep(975.,1022.,max(abs(q.x),abs(q.y)));
  vec3 soil=grit*.75;
  vec3 blades=texture2D(meadow,q*.31).rgb;
  float crop=smoothstep(.04,.30,texture2D(meadow,q*.027).g);
  diffuseColor.rgb=mix(diffuseColor.rgb,blades*.65,.32+crop*.43);
  vec3 paving=texture2D(granite,q*.39).rgb;
  diffuseColor.rgb=mix(diffuseColor.rgb*1.18,mix(soil,paving,lot.b*.43),smoothstep(.08,.8,lot.g));
  vec2 p=q+vec2(sin(q.y*.035),cos(q.x*.042))*4.;
  vec2 st=q*.29;
  float city=1.-smoothstep(445.,990.,length(p*vec2(.9,1.14)));
  float dam=1.-smoothstep(1.,1.16,length((p-vec2(1600.,3050.))/vec2(1200.,890.)));
  float farm=max(1.-smoothstep(420.,650.,length(p-vec2(-3900.,1100.))),1.-smoothstep(470.,670.,length(p-vec2(-1800.,-1900.))));
  float mount=smoothstep(150.,340.,landPos.y);
  float wet=1.-smoothstep(1.,19.,zoneInfo.y);
  vec3 base=tileAt(0.,st);
  if(city>0.)base=mix(base,tileAt(1.,st),city*.84);
  if(mount>0.)base=mix(base,tileAt(3.,st),mount);
  if(zoneInfo.x>0.)base=mix(base,tileAt(4.,st),zoneInfo.x*(1.-.64*mount));
  if(farm>0.)base=mix(base,tileAt(8.,st),farm);
  if(wet>0.)base=mix(base,tileAt(6.,st),wet);
  if(dam>0.)base=mix(base,tileAt(2.,st*.78),dam*(.55+.45*wet));
  float cliff=smoothstep(.29,.85,zoneInfo.z);
  if(cliff>0.)base=mix(base,tileAt(7.,vec2(q.x+q.y*.43,landPos.y)*.16),cliff);
  diffuseColor.rgb=mix(base*(.83+.42*crop),diffuseColor.rgb,.13+.75*smoothstep(.18,.88,lot.g));
  diffuseColor.rgb*=1.-.69*lot.r;
 `)
}
