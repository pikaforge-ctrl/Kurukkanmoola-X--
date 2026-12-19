import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const textures=new Map(),rounded=new Map(),materials=new Map()
function surface(kind){
 if(textures.has(kind))return textures.get(kind)
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d')
 let seed=842
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 g.fillStyle='#fff';g.fillRect(0,0,512,512)
 if(kind==='view'){
  const sky=g.createLinearGradient(0,0,0,512)
  sky.addColorStop(0,'#9ed6ef');sky.addColorStop(.59,'#ffffe1');sky.addColorStop(1,'#6b9851')
  g.fillStyle=sky;g.fillRect(0,0,512,512)
  for(let i=0;i<2400;i++){
   let x=rand()*512,y=rand()*280+280+44*Math.sin(x/72)
   g.fillStyle=['#477146','#b4c470','#698a42','#9cb557'][i%4];g.beginPath();g.arc(x,y,rand()*16,0,7);g.fill()
  }
  for(let [x,y] of [[85,98],[420,185],[270,242]]){
   g.strokeStyle='#77674a';g.lineWidth=8;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+36,300,x+26,512);g.stroke()
   for(let j=0;j<10;j++){
    const dx=Math.cos(j*2.4)*145,dy=Math.sin(j*2.4)*93
    g.strokeStyle=j%2?'#436d40':'#608649';g.lineWidth=2
    for(let k=0;k<44;k++){
     let t=k/44,a=x+t*dx,b=y+t*dy-42*Math.sin(t*3)
     g.beginPath();g.moveTo(a,b);g.lineTo(a+dx*.15,b+rand()*22+6);g.stroke()
    }
   }
  }
 }else if(kind==='oak'){
  for(let i=0;i<1300;i++){
   let y=rand()*512;g.strokeStyle='rgba(64,28,6,'+rand()*.22+')';g.beginPath()
   for(let j=0;j<=512;j+=8)g.lineTo(j,y+3*Math.sin(j/42+y/23)+rand())
   g.stroke()
  }
 }else if(kind==='tile'){
  for(let j=0;j<900;j++){
   let y=rand()*512;g.strokeStyle='rgba(108,92,71,.042)';g.beginPath()
   for(let x=0;x<=512;x+=4)g.lineTo(x,y+.35*x+12*Math.sin(x/31+y/50)+rand()*8)
   g.stroke()
  }
  g.strokeStyle='#bdb7a9';g.lineWidth=3;g.strokeRect(0,0,512,512)
 }else{
  for(let i=0;i<512;i+=2){g.fillStyle='rgba(38,22,10,.12)';g.fillRect(i,0,1,512);g.fillRect(0,i,512,1)}
  if(kind==='rug'){
   for(let i of [8,14,34,40,53]){g.lineWidth=4;g.strokeStyle='#74533c';g.strokeRect(i,i,512-2*i,512-2*i)}
   for(let x=80;x<460;x+=44)for(let y=80;y<460;y+=44){
    g.save();g.translate(x,y);g.rotate(.785);g.strokeRect(-12,-12,24,24);g.restore()
   }
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 if(kind==='tile')map.repeat.set(10,10)
 textures.set(kind,map);return map
}
export function furnish({flat,A,B,C,R,F,put,accent,wood,oak,linen,cream,ball}){
 const brass=0xd9aa57,walnut=0x764124,white=0xfff6df
 function finish(m,kind,color){
  let key=kind+color
  if(!materials.has(key)){
   let map=kind==='light'||kind==='metal'?null:surface(kind)
   let mat=['view','light'].includes(kind)?new T.MeshBasicMaterial({map,color}):new T.MeshStandardMaterial({map,color,roughness:kind==='tile'?.28:.66,metalness:kind==='metal'?.28:0})
   materials.set(key,mat)
  }
  m.material=materials.get(key)
  return m
 }
 function soften(m,r){
  const {x,y,z}=m.scale,k=[x,y,z,r].join()
  if(!rounded.has(k))rounded.set(k,new RoundedBoxGeometry(x,y,z,2,r))
  m.geometry=rounded.get(k);m.scale.setScalar(1);return m
 }
 function part(x,y,z,w,h,d,col,kind='oak',r=0,solid=false){
  const m=finish(put(x,y,z,w,h,d,col,solid),kind,col)
  return r?soften(m,r):m
 }
 function light(x,y,z,power,range){
  const l=new T.PointLight(0xffce8c,power,range,1.7);l.position.set(F*x,y,z);flat.add(l)
 }
 for(const m of flat.children.slice()){
  if(!m.isMesh||m.material.map)continue
  const c=m.material.color.getHex(),{x,y,z}=m.scale
  if(c===0xdecbb2)finish(m,'tile',0xf1e9dc)
  else if(c===0x9fcdd1)finish(m,'view',0xffffff)
  else if(c===wood||c===oak)finish(m,'oak',c)
  else if(c===accent&&y<.04)finish(m,'rug',0xdbb996)
  else if(c===accent||c===cream&&y<.2||c===linen&&y<1){
   finish(m,'cloth',c);soften(m,.075)
  }
  if(y===.5&&x===.48||x===1.38&&y===.46||x===2.58&&y===.7){
   m.position.y+=.1;m.scale.y*=.57
  }
 }
 for(const side of [-1,1]){
  for(const z of [-B/2,B/2]){
   let x=side*(A-.21)
   part(x,2.81,z,.056,.056,3.22,brass,'metal')
   for(const dy of [1.32,2.04])part(x,dy,z,.052,.037,2.43,walnut)
   for(const s of [-1,1])for(let k=0;k<6;k++)
    part(x-side*(.12+.045*(k%2)),1.49,z+s*(1.04+.082*k),.11,2.56,.106,k%2?0xd2bfa7:0xf5ebdb,'cloth',.045)
  }
  const x=-R,z=side*(B-.28)
  for(let k=-5;k<=5;k++)part(x+k*.17,1,z,.164,.83,.11,0xb99c78,'cloth',.05)
  part(x,1.99,z,1.52,.87,.06,walnut)
  part(x,1.99,z-side*.04,1.43,.79,.042,0xffffff,'view')
  part(x,.83,side*(B-2.04),1.92,.075,.48,0xf2dcc2,'cloth',.035)
  for(let s of [-1,1]){
   const u=x+s*1.22,v=side*(B-.54)
   part(u,.3,v,.45,.55,.58,oak,'oak',.035)
   part(u,.62,v,.18,.06,.18,brass,'metal')
   part(u,.8,v,.045,.37,.045,brass,'metal')
   part(u,1,v,.33,.31,.33,0xffda99,'light',.085)
   part(u,.42,v-side*.3,.14,.028,.04,brass,'metal')
  }
  light(x,2,side*(B-1.6),6,4.7)
  if(side===1)for(let dx of [-.55,.55])for(let dz of [-.23,.23])
   part(R+dx,.17,B-2+dz,.06,.32,.06,walnut)
  if(side===1)for(let dx of [-1,1])part(R+dx,.17,B-.68,.1,.32,.11,walnut)
  for(let j=0;j<2;j++)part(R+side*(.94-j*.43),.89,B-.83,.46,.47,.19,j?0xe6b968:0x567464,'cloth',.09).rotation.z=side*.22
  part(R+side*1.23,.7,B-.71,.18,.37,.89,0xeadcc7,'cloth',.08)
  for(const j of [-1,1]){
   let v=-B*.52+j*.48
   for(let dx of [-.17,.17])for(let dz of [-.17,.17])part(side*.87+dx,.14,v+dz,.045,.28,.045,wood)
   put(side*.33,.855,v,.39,.038,.39,white,false,ball)
   put(side*.19,.94,v+.18,.115,.18,.115,0x9cbfc0,false,ball)
  }
  for(let j=1;j<=4;j++)part(side*(A-.48),3.17,(j-2.5)*B*.49,.18,.035,.18,0xffefca,'light')
 }
 for(let j=0;j<3;j++)part(R+.19,.501+j*.04,B-2,.38,.037,.26,[accent,cream,wood][j])
 const vase=(x,y,z)=>{
  put(x,y+.15,z,.24,.34,.24,0x387472,false,ball)
  for(let k=0;k<9;k++)put(x+.12*Math.cos(k*2),y+.4,z+.11*Math.sin(k*2),.095,.38,.085,k%2?0x527039:0x769444,false,ball).rotation.z=Math.cos(k*2)*.8
 }
 vase(R-.36,.47,B-2);vase(0,.84,-B*.52)
 for(let j=-1;j<=1;j++){
  part(R+j*.57,1.97,-B+2.3,.23,.025,.055,brass,'metal')
  for(let k=0;k<3;k++){
   part(R+j*.57,.22+k*.27,-B+3.23,.55,.25,.045,0xe0ceaa)
   part(R+j*.57,.27+k*.27,-B+3.27,.21,.025,.05,brass,'metal')
  }
 }
 part(R,1.67,-B+2.45,1.73,.034,.14,0xffdf9e,'light')
 part(R,1,-B+2.82,.91,.035,.51,0x829398,'metal')
 part(R,1.16,-B+2.6,.044,.35,.045,brass,'metal')
 part(R,1.33,-B+2.74,.045,.045,.31,brass,'metal')
 light(R,2.55,B-1.95,8,5.5);light(0,2.23,-B*.52,8,5)
 light(R,1.64,-B+3.08,2,2.9)
 part(0,2.385,-B*.52,.52,.045,.52,0xffde91,'light',.02)

 for(let j=-1;j<=1;j++){
  const x=R+j*.68
  part(x,1.99,B-.1,.62,1.03,.065,walnut)
  part(x,1.99,B-.138,.55,.96,.015,white,'cloth')
  part(x,1.99,B-.15,.48,.87,.014,0xffffff,'view')
 }
 if(A-C>3.55){
  const x=A-.76,z=B-2.38
  part(x,.39,z,.86,.36,.98,0xc99d65,'cloth',.11,true)
  part(x+.34,.77,z,.24,.86,.99,0xac804b,'cloth',.09)
  for(let s of [-1,1]){
   part(x,.62,z+s*.45,.79,.29,.14,walnut,'oak',.06)
   for(let t of [-1,1])part(x+.31*t,.17,z+s*.38,.07,.28,.07,wood)
  }
  part(x+.13,.8,z,.22,.4,.49,0xf2e7d1,'cloth',.085)
  const u=R-1.7
  part(u,.29,B-.53,.42,.54,.42,0xc99b68,'oak',.06,true)
  for(let k=0;k<17;k++){
   const a=k*2.4,r=.16+k*.009
   const leaf=put(u+r*Math.cos(a),.96+k*.028,B-.53+r*Math.sin(a),.18,1,.11,k%2?0x41633e:0x779355,false,ball)
   leaf.rotation.z=-F*.6*Math.cos(a);leaf.rotation.x=.58*Math.sin(a)
  }
 }
}
