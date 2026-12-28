import * as T from 'three'
import {places} from './new-plan.js'
import {terrainHeight} from './world-layout.js'

export function createMahadeva(scene,collision){
 const site=places[8],base=terrainHeight(site.x,site.z),root=new T.Group(),fine=new T.Group()
 root.name='Mahadeva • Padippura';root.position.set(site.x,base,site.z);root.rotation.y=Math.PI/2
 scene.add(root);root.add(fine)
 const pi=Math.PI,tau=2*pi,{sin,cos}=Math,S=[-1,1],wood=0x59291c,dark=0x321912,red=0xa63824,ash=0x49434a,gold=0xffbc42,ivory=0xffedcb
 let seed=82
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const geo={box:new T.BoxGeometry(),round:new T.CylinderGeometry(1,1,1,40),rod:new T.CylinderGeometry(1,1,1,10),cone:new T.CylinderGeometry(.001,1,1,40),ball:new T.SphereGeometry(1,10,7),hip:new T.CylinderGeometry(.001,1,1,4).rotateY(pi/4)}
 const matte=new T.MeshStandardMaterial({roughness:.86}),metal=new T.MeshStandardMaterial({roughness:.32,metalness:.42}),stone=new T.MeshStandardMaterial(),fire=new T.MeshBasicMaterial({color:0xffcf65}),rain=new T.MeshBasicMaterial({transparent:true,opacity:.48}),water=new T.MeshStandardMaterial({roughness:.14})
 const pixels=new Uint8ClampedArray(128*128*4)
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const v=214+21*sin(x*.098+sin(y*.147))+11*sin(.196*y+.294*x)+33*(rand()-.5)
  pixels.set([v,v,v,255],4*(128*y+x))
 }
 const paint=new T.DataTexture(new Uint8Array(pixels),128,128)
 paint.magFilter=T.LinearFilter;paint.minFilter=T.LinearMipmapLinearFilter;paint.generateMipmaps=true;paint.needsUpdate=true
 matte.map=stone.map=metal.map=paint
 const batches=new Map(),obj=new T.Object3D()
 function put(k,x,y,z,w,h,d,c,rx=0,ry=0,rz=0,m=c===gold?metal:matte,parent=root){
  const key=k+m.uuid+parent.id
  if(!batches.has(key))batches.set(key,{parent,k,m,list:[]})
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix()
  batches.get(key).list.push([obj.matrix.clone(),new T.Color(c).multiplyScalar(.83+.24*rand())])
 }
 const B=(...a)=>put('box',...a),C=(x,y,z,r,h,c,k='rod')=>put(k,x,y,z,r,h,r,c),E=(x,y,z,w,h,d,c)=>put('ball',x,y,z,w,h,d,c)
 const block=(x,z,w,d,height=4)=>collision.add({x:site.x+z,z:site.z-x,w:d,d:w,height,baseY:base,kind:'building'})
 function slab(x,z,w,h,d,c=ash){B(x,h/2,z,w,h,d,c);block(x,z,w,d,h)}
 function peak(x,y,z,r=.23){
  for(const [dy,a,b] of [[0,1,.36],[.18,.76,.87],[.39,.55,.39],[.54,.33,.46]])E(x,y+dy*r*4,z,r*a,r*b,r*a,gold)
  C(x,y+2.9*r,z,.32*r,1.3*r,gold,'cone')
 }
 function pillar(x,z,h){
  slab(x,z,.64,.46,.64);B(x,h/2,z,.34,h,.34,wood);block(x,z,.4,.4,h)
  for(const y of [.49,h-.45,h-.18])B(x,y,z,y<1?.53:.72,.16,.58,y<1?ash:dark)
 }
 function lamp(x,y,z,r,n=5){
  C(x,y,z,r,.075,gold);C(x,y-.09,z,r*.56,.14,gold)
  for(let i=0;i<n;i++){const a=i*tau/n;put('ball',x+r*.89*sin(a),y+.118,z+r*.89*cos(a),.044,.115,.044,0xffffff,0,0,0,fire,fine)}
 }
 function deepa(x,z,h){
  slab(x,z,1.18,.55,1.18);block(x,z,.65,.65,h)
  C(x,h/2,z,.115,h,gold)
  for(let i=0;i<6;i++){const y=.82+i*(h-1.22)/5;lamp(x,y,z,.68-i*.058,12);E(x,y+.22,z,.18,.14,.18,gold)}
  peak(x,h,z,.17)
 }
 // Courses of lapped clay tiles and exposed timber fascia.
 function roof(x,y,z,w,d,rise,turn=0){
  for(const s of S){
   const angle=s*Math.atan2(rise,d/2),L=Math.hypot(rise,d/2)
   function part(a,b,c,u,v,l,color,detail=false){
    B(x+a*cos(turn)+c*sin(turn),b,z+c*cos(turn)-a*sin(turn),u,v,l,color,angle,turn,0,matte,detail?fine:root)
   }
   part(0,y+rise/2,s*d/4,w,.23,L,dark)
   const rows=Math.ceil(L/.42)
   for(let j=0;j<rows;j++){
    const t=(j+.5)/rows
    part(0,y+.155+rise*t,s*d/2*(1-t),w+.09,.104,L/rows+.032,j%2?0xb94427:0xc35331)
    part(0,y+.207+rise*t,s*d/2*(1-t)+s*.15,w,.052,.066,red,true)
   }
   for(let a=-w/2;a<=w/2;a+=.275)part(a,y+rise/2+.225,s*d/4,.068,.059,L,0xd46740,true)
  }
 }
 B(0,-.07,0,36,.16,42,ash);B(0,-.07,29,7,.16,17,ash)
 for(let a=-12;a<12;a++)for(let j=-21;j<21;j++)B((a+.5)*1.5,.025,j+.5,1.484,.05,.984,0x827a79,0,0,0,stone)
 for(const s of S){
  for(const [x,z,w,d] of [[16*s,0,.44,38],[8.98*s,19,14.05,.45],[8*s,-19,16,.45]]){
   slab(x,z,w,3.16,d,ivory);B(x,.42,z,w+.055,.8,d+.055,red)
  }
  roof(14.86*s,3.15,0,38,4.9,1.1,pi/2)
  roof(6.5*s,3.15,-17.7,13,4.5,1.05)
  roof(9.42*s,3.15,17.9,12.7,4.4,1.05)
  for(let j=-15;j<=15;j+=5){
   pillar(12.8*s,j,3.42)
   C(12.65*s,2.91,j+1,.021,1.22,gold);lamp(12.65*s,2.32,j+1,.28)
  }
  for(let j=3;j<=12;j+=4)for(const z of [-15.85,16.2])pillar(s*j,z,3.45)
  for(const z of [16.8,20.6])pillar(s*2.19,z,4.46)
  B(s*1.97,1.95,18.35,.2,3.82,2.9,wood);block(s*1.97,18.35,.22,2.9)
  for(let i=0;i<6;i++)for(let j=0;j<3;j++)E(s*1.85,.45+i*.59,17.4+j,.055,.071,.07,gold)
 }
 roof(0,4.32,18.85,6.6,8.5,2.86,pi/2)
 for(let i=-17;i<=17;i++){
  const h=2.62-.146*Math.abs(i)
  B(i*.21,4.41+h/2,21.79,.213,h,.18,dark)
  if(i%2===0)B(i*.21,4.56,21.94,.12,.44,.45,wood)
 }
 for(const s of S){
  B(2.09*s,5.84,22.13,5.14,.21,.28,wood,0,0,-s*.594)
  for(let i=1;i<10;i++)E(s*i*.244,5.32+.47*sin(i*.59),21.94,.087,.137,.05,gold)
  peak(0,7.35,18.85+s*2.5)
 }
 peak(0,7.35,18.85,.3)
 B(0,4.54,22,5.53,.88,.16,dark)
 if(typeof document!=='undefined'){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=160
  const ctx=cv.getContext('2d');ctx.fillStyle='#ffda86';ctx.font='bold 76px "Nirmala UI",sans-serif';ctx.textAlign='center'
  ctx.fillText('ശ്രീ മഹാദേവ ക്ഷേത്രം',512,102,968);ctx.strokeStyle='#cc8934';ctx.lineWidth=6;ctx.strokeRect(6,6,1012,148)
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(5.5,.86),new T.MeshBasicMaterial({map:tex,transparent:true}))
  sign.position.set(0,4.54,22.09);root.add(sign)
 }
 deepa(4.8,21.6,5.2);deepa(-4.7,9.6,6.35)
 slab(3.35,12,1,.52,1);block(3.35,12,.38,.38,12)
 C(3.35,6,12,.145,12,gold)
 for(let j=1;j<=18;j++)C(3.35,j*.65,12,.19,.074,gold)
 peak(3.35,12,12);B(3,11.6,12,.92,.075,.08,gold)
 // Round sanctum, dressed granite plinth and raised copper seams.
 const Z=-6
 for(let j=-8;j<=8;j++)block(0,Z+j*.5,2*Math.sqrt(4.35**2-(Math.max(0,Math.abs(j)*.5-.25))**2),.51,5)
 for(const [y,r,h,c] of [[.22,4.35,.44,ash],[.56,4.17,.28,0x302e34],[.8,4.28,.21,ash],[2.58,3.94,3.42,0x934828],[4.19,4.3,.27,dark],[2.04,4.12,.12,wood]])C(0,y,Z,r,h,c,'round')
 for(let j=0;j<48;j++){
  const a=j*tau/48
  B(4.38*sin(a),4.34,Z+4.38*cos(a),.17,.24,1.94,wood,0,a)
  if(j%3===0&&j)B(3.93*sin(a),2.61,Z+3.93*cos(a),.17,3.35,.19,dark,0,a)
  if(j>2&&j<46)lamp(4.11*sin(a),2.16,Z+4.11*cos(a),.098,1)
  B(2.72*sin(a),6.15,Z+2.72*cos(a),.035,.045,6.44,0x803e29,.545,a,0,metal,fine)
 }
 C(0,6.07,Z,5.5,3.34,0xca633f,'cone')
 for(let j=0;j<10;j++)C(0,4.43+j*.334,Z,5.53-j*.55,.05,0x964325,'round')
 peak(0,7.79,Z,.39)
 for(let j=0;j<5;j++)slab(0,-1.98+j*.32,2.78,.92-j*.17,.35)
 for(const s of S){
  B(.61*s,2.46,-1.99,1.2,3.19,.24,wood)
  for(let j=0;j<3;j++){
   B(.61*s,1.47+j,-1.84,.95,.86,.08,dark)
   for(let k=0;k<8;k++)E(s*.61+.27*sin(k*pi/4),1.47+j+.27*cos(k*pi/4),-1.78,.069,.069,.042,gold)
  }
  for(let j=0;j<38;j++)E(s*Math.min(j*.08,1.27),4-.34*sin(Math.min(j,16)*pi/16)-Math.max(0,j-16)*.1,-1.69,.09,.104,.085,j%5?ivory:red)
 }
 // Open mandapam and reclining Nandi looking toward negative local Z.
 for(const s of S)for(const t of S)pillar(8+2.16*s,5+t*1.95,3.6)
 put('hip',8,4.67,5,4.18,2.31,4.18,red);peak(8,5.86,5)
 B(8,3.54,5,5.67,.19,5.67,wood)
 slab(0,5,1.94,.49,2.84);B(0,.52,5,2.12,.15,2.96,ash)
 const bull=0x201e24
 E(0,1,5,.61,.49,1.04,bull);E(0,1.43,4.51,.46,.52,.46,bull);E(0,1.69,4.08,.4,.4,.48,bull);E(0,1.56,3.72,.3,.22,.26,bull)
 for(const s of S){
  E(.46*s,.79,5.02,.21,.19,.93,bull);E(.41*s,1.77,4.14,.23,.09,.12,bull)
  put('cone',s*.32,2.11,4.1,.117,.57,.117,bull,0,0,-s*.32)
  lamp(.82*s,.69,6.18,.16)
 }
 for(let i=0;i<18;i++)E(.47*sin(i*tau/18),1.42,4.51+.48*cos(i*tau/18),.06,.06,.06,gold)
 for(const s of S){
  const x=9.67*s
  slab(x,-12,3,.55,3);B(x,1.51,-12,2.44,2.13,2.43,wood);block(x,-12,2.5,2.5,3)
  B(x,1.49,-10.75,1.23,1.92,.14,dark);lamp(x,.71,-10.47,.25)
  put('hip',x,3.36,-12,2.85,1.62,2.85,red);peak(x,4.17,-12)
  slab(x,10,3,.34,3,red)
  for(let j=0;j<75;j++){
   const u=x+rand()*2.64,v=10+rand()*2.64-1.32,h=.5+rand()*.35
   E(u,h,v,.18,.31,.17,0x477534);if(j%2)E(u,h+.3,v,.084,.077,.08,j%3?0xffae17:red)
  }
  C(x,.76,10,.57,.98,ivory);E(x,1.54,10,.53,.55,.52,0x396732);block(x,10,1.15,1.15,2)
  for(let j=0;j<5;j++){
   const u=s*(18+rand()*2),v=-21+j*9,h=9+rand()*5
   C(u,h/2,v,.21,h,0x79604a);block(u,v,.49,.49,h)
   for(let k=0;k<11;k++){
    const a=k*2.4,b=k%3*.34
    for(let l=0;l<5;l++){
     const t=.47+l*.86
     put('ball',u+t*sin(a),h+t*b-.19*t*t,v+t*cos(a),.43,.097,.72,k%2?0x29633a:0x56843a,.38*t-b,a)
    }
   }
  }
 }
 slab(-11,23,5,.54,4);C(-11,4,23,.78,8,wood);block(-11,23,1.6,1.6,8)
 for(let i=0;i<32;i++){
  const a=i*2.4,r=rand()*4.5,u=-11+r*sin(a),v=23+r*cos(a)
  E(u,8+rand()*2,v,3,2.23,2.93,i%2?0x355328:0x567331)
  if(i%3===0)C(u,5,v,.039,5.8,wood)
 }
 block(-5,20.6,3,.74,1.35)
 for(let i=0;i<4;i++){
  B(-5,.12+i*.35,20.6,3,.084,.74,wood)
  if(i<3)for(let j=0;j<12;j++)E(-6.32+j*.235,.212+i*.35,20.6,.092,.06,.23,j%3?dark:ash)
 }
 for(const x of [-6.45,-3.55])B(x,.61,20.6,.087,1.2,.74,wood)
 block(12,25,10,8,.85)
 B(12,.16,25,8,.28,6,0x36736e,0,0,0,water)
 for(let i=0;i<4;i++)for(const s of S){
  const h=.36+i*.16
  B(12,h/2,25+s*(2.89+i*.29),8+i*.59,h,.32,ash)
  B(12+s*(3.89+i*.29),h/2,25,.32,h,5.8+i*.58,ash)
 }
 for(let j=0;j<115;j++)put('rod',j%2?12.4*(j%4===1?1:-1):rand()*24-12,rand()*3,j%2?rand()*30-15:15.66,.012,.14,.012,0xa7cde2,0,0,0,rain,fine)
 const actors=[]
 for(let i=0;i<8;i++){
  const person=new T.Group(),skin=0x8c4d31,sari=i%3===1,cloth=sari?(i===1?red:0xe99b37):ivory
  const start=actors.length
  function part(k,x,y,z,w,h,d,c,a=0,b=0){
   const mesh=new T.Mesh(geo[k],new T.MeshLambertMaterial({color:c}))
   mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.set(a,0,b);person.add(mesh);return mesh
  }
  part('ball',0,1.16,0,.236,.397,.16,sari?red:skin)
  part('ball',0,1.67,0,.156,.201,.171,skin)
  part('ball',0,1.781,-.026,.169,.125,.176,i?0x211818:0xafa59b)
  if(sari){part('ball',0,1.66,-.18,.1,.11,.1,dark);part('box',0,1.19,.143,.15,.67,.055,cloth,0,-.53)}
  part('rod',0,.58,0,.237,.83,.193,cloth)
  part('rod',0,.21,0,.24,.047,.196,gold)
  const legs=[]
  for(const s of S){
   legs.push(part('ball',s*.119,.148,.04,.084,.099,.145,skin))
   part('ball',s*.242,1.199,.08,.069,.236,.073,skin,-.52)
   part('ball',s*.127,1.191,.233,.061,.195,.06,skin,.48,s*.77)
  }
  fine.add(person);actors.push({person,legs,start})
 }
 const radial=new Uint8Array(64*64*4)
 for(let i=0;i<4096;i++){
  const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
  radial.set([255,255,255,255*Math.max(0,1-r*r)**2],i*4)
 }
 const fade=new T.DataTexture(radial,64,64);fade.needsUpdate=true;fade.magFilter=T.LinearFilter
 const shade=new T.MeshBasicMaterial({map:fade,transparent:true,opacity:.68,depthWrite:false})
 geo.disc=new T.PlaneGeometry().rotateX(-pi/2)
 for(const [x,z,w,d] of [[0,-6,16,15],[8,5,10,9],[0,5,4,5],[-4.7,9.6,4,4],[3.35,12,3,3],[0,18,11,10],[-11,23,13,10],...S.flatMap(s=>[[s*15,0,10,58],[s*9.67,10,6,6],[s*9.67,-12,7,7]])])
  put('disc',x,.059,z,w,1,d,0x1d1117,0,0,0,shade)
 const halos=new T.MeshBasicMaterial({map:fade,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.38,side:T.DoubleSide})
 for(const [x,z,h] of [[-4.7,9.6,6.35],[4.8,21.6,5.2]])for(let j=0;j<6;j++)
  put('disc',x,1+j*(h-1.22)/5,z,2.6,1,1.14,0xff7b16,pi/2,0,0,halos,fine)
 const smoke=new T.MeshBasicMaterial({transparent:true,opacity:.113,depthWrite:false,color:0xe8ded2})
 const haze=Array.from({length:9},()=>{const o=new T.Mesh(geo.ball,smoke);fine.add(o);return o})
 const glow=[[-4.7,3,9.6],[0,2,-.84],[4.8,3,21.6]].map(v=>{
  const l=new T.PointLight(0xff8a31,0,9);l.position.set(...v);fine.add(l);return l
 })
 let drops,flames
 for(const {parent,k,m,list} of batches.values()){
  const mesh=new T.InstancedMesh(geo[k],m,list.length)
  list.forEach(([mat,c],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,c)})
  mesh.receiveShadow=true;parent.add(mesh)
  if(m===rain)drops=mesh
  if(m===fire)flames=mesh
 }
 let last=-1,bell=-100,wind=-100
 return function update(p,t,q,hour,wet,manual,event,audio){
  const distance=Math.hypot(p.x-site.x,p.z-site.z)
  root.visible=distance<430
  fine.visible=distance<(q==='low'?58:91)
  if(!fine.visible||t-last<(q==='low'?.065:.033))return
  last=t
  const lit=manual??(hour>=17.75||hour<6.5||!!event)
  drops.visible=wet;drops.position.y=-(t*3%1)
  stone.roughness=wet?.19:.87;stone.color.setScalar(wet?.53:1)
  water.roughness=.17+.06*sin(t*2)
  halos.visible=lit;flames.visible=lit;fire.color.setRGB(2.7+.26*sin(t*13),.86+.18*sin(t*17),.14)
  glow.forEach((l,i)=>{l.visible=lit&&(q!=='low'||i===1);l.intensity=15+1.2*sin(t*15+i)})
  haze.forEach((o,i)=>{const u=(t*.32+i/9)%1;o.position.set(1.41+.17*sin(t+5*u),1.1+2*u,-1.35);o.scale.setScalar(.04+.17*u)})
  actors.forEach(({person,legs},i)=>{
   person.visible=i<5||!!event
   const a=t*.136+i*1.37,r=6.6+(i%2)*.81
   if(!i)person.position.set(2.14,.05,-1.43)
   else if(i===1||i===5)person.position.set(i===1?-1.45:1.42,.05,8.42)
   else person.position.set(-r*sin(a),.05,Z+r*cos(a))
   const still=i===0||i===1||i===5
   person.rotation.y=still?pi+Math.atan2(person.position.x,person.position.z-Z): -pi/2-a
   person.rotation.x=still?.054+.049*sin(t+i):0
   legs.forEach((o,j)=>o.position.z=.04+(still?0:.146*sin(6*t+i+j*pi)))
  })
  if(distance<34&&audio&&(t-wind>8||hour>=5&&hour<8&&t-bell>36)){
   const [ctx,out]=audio();if(!ctx||!out)return
   const strike=hour>=5&&hour<8&&t-bell>36
   if(strike)bell=t;else wind=t
   for(const f of strike?[432,864,1153,1831]:[146.83,220,293.66]){
    const o=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime
    o.frequency.value=f;g.gain.setValueAtTime(.0001,now)
    g.gain.exponentialRampToValueAtTime((strike?.052:.009)*(1-distance/35),now+(strike?.016:2))
    g.gain.exponentialRampToValueAtTime(.0001,now+(strike?5:10))
    o.connect(g);g.connect(out);o.start(now);o.stop(now+10)
   }
  }
 }
}
