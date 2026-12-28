import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {lookup,tune,newState,tyres} from './pf-fleet.js'

function merge(group){
 const sets=new Map()
 for(const o of [...group.children]){
  if(!o.isMesh)continue
  o.updateMatrix()
  let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry
  if(g!==o.geometry)o.geometry.dispose()
  g.applyMatrix4(o.matrix)
  if(!sets.has(o.material))sets.set(o.material,[])
  sets.get(o.material).push(g);group.remove(o)
 }
 for(const [m,gs] of sets){
  const g=mergeGeometries(gs,false);gs.forEach(q=>q.dispose())
  let o=new T.Mesh(g,m);o.castShadow=!m.transparent;o.receiveShadow=true;group.add(o)
 }
}
function canvas(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 if(draw)draw(c.getContext('2d'))
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function finish(){
 const data=new Uint8Array(128*128*4),n=new Uint8Array(data.length)
 for(let i=0;i<16384;i++){
  const r=((i*7919)^((i*i)>>>2))%67,k=i*4
  data.set([245,176+r,199+r*.7,255],k);n.set([120+r%17,118+r%22,254,255],k)
 }
 return [data,n].map(d=>{let t=new T.DataTexture(d,128,128);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,4);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t})
}
const clamp=T.MathUtils.clamp
export function buildRacer(kind,setup={},quality='medium',preview=false){
 const s=lookup[kind],c=tune(s,setup),a=newState(s)
 const {width:W,length:L,height:H,r:R,wheelbase:B,cat:C,shape:J,bike}=s
 const quad=C===2,bug=C===8,jeep=C===5,drag=C===7,open=C<4,low=quality==='low',fancy=quality==='ultra'
 const root=new T.Group(),visual=new T.Group(),rigid=new T.Group(),cockpit=new T.Group()
 root.add(visual);visual.add(rigid,cockpit)
 const [maps,normals]=finish()
 const mat=(color,metalness=.1,roughness=.53)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const paint=low?mat(c.paint,.45,.32):new T.MeshPhysicalMaterial({color:c.paint,metalness:.63,metalnessMap:maps,roughness:J===2?.44:.29,roughnessMap:maps,normalMap:normals,normalScale:new T.Vector2(.29,.29),aoMap:maps,clearcoat:J===2?.32:1,clearcoatRoughness:.16,iridescence:J===3?.24:0,anisotropy:fancy?.38:0})
 const black=mat(0x161921,.38,.38),steel=mat(0x939ca0,.88,.25),rim=mat([0xd9d7c8,0xd99833,0x353942][c.rim],.87,.24),dark=mat(0x090c10,.12,.68),rubber=mat(0x1a1b1d,.03,.87),seat=mat(0x25272a,.04,.96),red=mat(0xd91e30),white=mat(0xfaf5e4),accent=[white,black,mat(0xffcb29)][c.livery]
 rubber.normalMap=normals;seat.roughnessMap=maps
 const glass=new T.MeshPhysicalMaterial({color:0x729baa,roughness:.13,transparent:true,opacity:fancy?.74:.35,depthWrite:false,side:T.DoubleSide,ior:1.49,thickness:.015,transmission:fancy?.65:0,attenuationColor:0x80a1b1,attenuationDistance:1.6})
 const led=mat(0xf6fcff),tail=mat(0xc10c15),reverse=mat(0xdddddd),signals=[mat(0xf98b12),mat(0xf98b12)],disc=mat(0x63696c,.78,.34)
 for(const m of [led,tail,reverse,...signals])m.emissive.copy(m.color)
 const mud={value:0},damage={value:0},wet={value:0},dent={value:new T.Vector3()}
 paint.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{pfMud:mud,pfDamage:damage,pfDent:dent})
  shader.vertexShader='uniform float pfDamage; uniform vec3 pfDent; varying vec3 pfLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pfLocal=position; transformed -= objectNormal*pfDamage*0.17*(1.-smoothstep(.08,.86,distance(position,pfDent)));')
  shader.fragmentShader='varying vec3 pfLocal; uniform float pfMud,pfDamage;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float grain=fract(sin(dot(floor(pfLocal.xz*143.+pfLocal.y*75.),vec2(12.75,54.67)))*8281.23);
  float mask=1.-smoothstep(.15,.55,pfLocal.y-pfMud*.4+grain*.25);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.205,.073,.028),pfMud*mask);
  if(grain>.96 && abs(fract(pfLocal.y*34.+pfLocal.z*.47)-.5)<pfDamage*.18)diffuseColor.rgb=vec3(.42);`)
 }
 paint.customProgramCacheKey=()=> 'pf-paint3'
 glass.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{pfRain:wet,pfDamage:damage})
  shader.vertexShader='varying vec3 pfWindow;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pfWindow=position;')
  shader.fragmentShader='varying vec3 pfWindow;uniform float pfRain,pfDamage;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 f=vec2(pfWindow.x+pfWindow.z,pfWindow.y)*38.;
   float seed=fract(sin(floor(f.x)*87.)*1384.3);
   f.y+=pfRain*seed*1.6;
   float drop=1.-smoothstep(.02,.13,length(fract(f)-.5));
   if(pfRain>0.)diffuseColor.rgb+=drop*.62;
   if(pfDamage>.4&&abs(sin(length(f)*.06+atan(f.y-37.,f.x)*6.))<.021)diffuseColor.rgb+=.48;`)
 }
 glass.customProgramCacheKey=()=> 'pf-glass3'
 const label=canvas(512,256,g=>{
  g.fillStyle='#11151c';g.fillRect(0,0,512,256);g.fillStyle='#df203a';g.fillRect(0,0,512,52)
  g.fillStyle='white';g.textAlign='center';g.font='italic 900 39px Arial';g.fillText('KMX   /   PikaForge',256,40)
  g.font='italic 900 205px Arial';g.fillText(String(c.number).padStart(2,'0'),248,226)
 })
 const plate=new T.MeshStandardMaterial({map:label,roughness:.42})
 const banner=new T.MeshStandardMaterial({map:canvas(768,128,g=>{
  g.fillStyle='#111922';g.fillRect(0,0,768,128);g.fillStyle=c.paint;g.fillRect(0,108,768,20)
  g.fillStyle='white';g.textAlign='center';g.font='italic 900 78px Arial'
  g.fillText(s.brand.toUpperCase()+'   /   PikaForge',384,85,730)
 }),roughness:.61})
 const tyreText=new T.MeshBasicMaterial({map:canvas(256,64,g=>{
  g.fillStyle='#181918';g.fillRect(0,0,256,64);g.fillStyle='#decba4';g.font='italic bold 44px Arial';g.textAlign='center';g.fillText(tyres[c.tyre].toUpperCase(),128,48,248)
 })})
 function add(g,m,x=0,y=0,z=0,parent=rigid){let o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
 function box(x,y,z,w,h,d,m=paint,b=.016,parent=rigid){return add(b&&(!low||b>.031)?new RoundedBoxGeometry(w,h,d,1,Math.min(w,h,d,b*2)/2):new T.BoxGeometry(w,h,d),m,x,y,z,parent)}
 // A cambered, tapered mudguard swept along the wheel's arc.
 function fender(x,z,r,w,start,end,m){
  let pos=[],uv=[],idx=[]
  for(let i=0;i<=16;i++){
   const t=i/16,a=start+(end-start)*t
   for(let j=0;j<5;j++){
    const v=(j-2)/2,h=r+.068+.026*Math.cos(v*1.57)+.02*Math.sin(t*Math.PI)
    pos.push(x+v*w*(.39+.13*Math.sin(t*Math.PI)),r+h*Math.cos(a),z+h*Math.sin(a))
    uv.push(t,j/4)
    let k=i*5+j
    if(i*j)idx.push(k-6,k-1,k,k-6,k,k-5)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();add(geo,m)
 }
 function ball(x,y,z,w,h,d,m=paint,parent=rigid){let o=add(new T.SphereGeometry(1,low?10:18,low?6:11),m,x,y,z,parent);o.scale.set(w,h,d);return o}
 function rod(p,q,r,m=steel,parent=rigid){
  let A=new T.Vector3(...p),D=new T.Vector3(...q).sub(A),o=add(new T.CylinderGeometry(r,r,D.length(),low?5:8),m,...A.addScaledVector(D,.5).toArray(),parent)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),D.normalize());return o
 }
 function ring(x,y,z,r,d,m,parent=rigid){let o=add(new T.TorusGeometry(r,d,low?5:8,low?16:32),m,x,y,z,parent);o.rotation.y=Math.PI/2;return o}
 function plane(x,y,z,w,h,m,yaw=0,parent=rigid){let o=add(new T.PlaneGeometry(w,h),m,x,y,z,parent);o.rotation.y=yaw;return o}
 // Longitudinal sections: z, half width, sill and shoulder. Rounded shoulders and a crowned centre.
 function loft(stations,m,cabin=false){
  const positions=[],indices=[],uv=[]
  const profile=[[-.88,0],[-1,.17],[-1,.70],[-.96,.89],[-.81,.98],[0,1],[.81,.98],[.96,.89],[1,.70],[1,.17],[.88,0],[0,0]]
  const n=profile.length
  stations.forEach(([z,w,b,t],i)=>{
   for(let j=0;j<n;j++){
    const [x,y]=profile[j];positions.push(x*w,b+y*(t-b),z);uv.push(j/n,i/(stations.length-1))
    if(i&&!(cabin&&i>=4&&i<=5&&j>=3&&j<=6)){let k=i*n+j,l=i*n+(j+1)%n;indices.push(k-n,k,l,l,l-n,k-n)}
   }
  })
  let last=(stations.length-1)*n
  for(let j=1;j<n-1;j++)indices.push(0,j,j+1,last,last+j+1,last+j)
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();add(g,m)
 }
 const wheels=[],pods=[],front=[],sideWidth=bike?.112:quad?.248:jeep||bug?.34:.24
 for(let end of [-1,1])for(let sign of bike?[0]:[-1,1]){
  const r=R*(drag&&end<0?.84:1),w=sideWidth*(drag&&end>0?1.52:1),x=sign*(W/2-w*.43),z=end*B/2
  let pod=new T.Group(),wheel=new T.Group();visual.add(pod);pod.add(wheel);pod.position.set(x,r,z);pods.push(pod);wheels.push(wheel);if(end<0)front.push(pod)
  pod.userData={x,z,r,sign}
  const hub=r*(bike?.72:jeep||bug||quad?.53:.66)
  let points=[[-.5,hub],[-.52,r*.88],[-.43,r*.975],[-.31,r],[.31,r],[.43,r*.975],[.52,r*.88],[.5,hub],[-.5,hub]].map(([k,y])=>new T.Vector2(y,k*w))
  add(new T.LatheGeometry(points,low?20:38),rubber,0,0,0,wheel).rotation.z=Math.PI/2
  const side=sign||1
  for(let f of bike?[-1,1]:[side]){
   ring(w*.48*f,0,0,hub,.016,rim,wheel);ring(w*.495*f,0,0,r*.86,.004,black,wheel)
   let count=bike?18:5+J+c.rim
   for(let i=0;i<count;i++){
    let t=i/count*Math.PI*2
    rod([w*.4*f,.045*Math.sin(t+.38),.045*Math.cos(t+.38)],[w*.456*f,hub*Math.sin(t),hub*Math.cos(t)],bike?.004:.018,rim,wheel)
   }
   for(let j=0;j<5;j++)rod([w*.43*f,.03*Math.sin(j*1.257),.03*Math.cos(j*1.257)],[w*.54*f,.03*Math.sin(j*1.257),.03*Math.cos(j*1.257)],.007,steel,wheel)
  }
  rod([-w*.44,0,0],[w*.44,0,0],.052,rim,wheel)
  add(new T.CylinderGeometry(hub*.76,hub*.76,.024,24),disc,w*.24*side,0,0,wheel).rotation.z=Math.PI/2
  box(w*.32*side,0,hub*.65,.044,.14,.065,red,.01,pod)
  if(!low&&![7,9].includes(c.tyre)){
   let count=s.off?27:38
   for(let j=0;j<count;j++){
    const t=j/count*2*Math.PI
    let o=box((j%2?1:-1)*w*.12,r*Math.cos(t),r*Math.sin(t),w*.65,s.off?.029:.007,r*.1,rubber,0,wheel)
    o.rotation.x=t;o.rotation.y=j%2?.28:-.28
   }
  }
  if(!low)for(let f of bike?[-1,1]:[side])plane(w*.526*f,r*.81,0,r*.66,r*.122,tyreText,f*1.571,wheel)
  merge(wheel)
  if(!bike){
   rod([x*.46,r+.035,z-.23],[x,r,z],.03,black);rod([x*.46,r+.035,z+.23],[x,r,z],.03,steel)
   rod([x*.89,r,z],[x*.65,r+.27,z],.034,red)
  }
 }
 const steer=new T.Group(),wipers=[],pilot=new T.Group()
 visual.add(steer,pilot)
 let eye,seatY,zSeat,seatX,handleY,handleZ
 if(open){
  const y=H*.65,foot=R*.79
  seatY=C===3?H*.59:H*.69;seatX=0;zSeat=.08;handleY=H*.91;handleZ=-B*.33
  eye=[0,seatY+.69,-.095]
  const tank=quad?.27:.157
  loft([[-B*.39,.085,y-.09,y+.09],[-B*.26,tank,y-.19,y+.175],[-.12,tank*.93,y-.14,seatY+.032],[.23,tank*.65,seatY-.11,seatY],[B*.54,.092,seatY+.03,seatY+.092+J*.034]],paint)
  ball(0,seatY-.015,.16,tank*.76,.056,.365,seat)
  box(0,foot,0,quad?.65:.24,.08,.56,black)
  rod([-.135,foot+.16,0],[.135,foot+.16,0],.142,black)
  for(let k=0;k<8;k++)box(0,foot+.23+k*.027,-.116,.245,.014,.196,k%2?steel:dark,0).rotation.x=.15
  for(let side of [-1,1]){
   let x=side*.095
   rod([x,foot,-.24],[x,y,-.4],.032,paint);rod([x,foot,.21],[x,y,-.37],.032,paint)
   rod([x,foot,.12],[x,R,B/2],.039,steel)
   rod([x,foot,.12],[side*.26,foot,.12],.028,black)
   rod([x,foot+.02,-.16],[x*1.8,seatY-.03,.46],.028,steel)
   if(bike){
    rod([x,R,-B/2],[x,handleY,-B*.31],.034,rim)
    rod([x,R,-B/2],[x,R+.28,-B/2+.116],.042,black)
   }
   if(quad){
    box(side*.389,foot+.023,0,.37,.06,.65,black)
    for(let k of [-1,1]){
     fender(side*W*.336,k*B/2,R,W*.45,-1.04,1.04,paint)
     rod([side*.26,foot,k*.29],[side*.41,R*2+.05,k*B*.51],.036,black)
     rod([side*.23,R+.07,k*B*.5],[side*.46,2*R,k*B*.47],.026,red)
    }
    rod([side*.46,R*.85,-B*.6],[side*.37,R*1.89,-B*.68],.028,steel)
    box(side*.205,R*1.75,-B*.651,.214,.115,.135,led,.045)
   }
   box(side*tank,y-.024,-.26,.028,.25,.36,accent,.014).rotation.x=.28
  }
  rod([.15,seatY-.07,.29],[.16,seatY+.045,B*.52],.065,steel)
  ring(-.094,R,B*.5,.135,.018,steel)
  for(let d of [-1,1])rod([-.1,R+.133*d,B*.5],[-.1,foot+.13+.067*d,.02],.009,black)
  for(let i=0;i<8;i++)add(new T.TorusGeometry(.046,.009,5,12),red,0,foot+.11+i*.031,.2).rotation.x=1.57
  if(bike){
   fender(0,-B*.50,R,.214,-.96-J*.125,.54,paint)
   fender(0,B*.50,R,.195,-.59,.97,accent)
   for(let i=0;i<5;i++)rod([-.116,y-.25+i*.033,-.296],[.116,y-.25+i*.033,-.296],.011,steel)
  }else{
   rod([-.46,R*.85,-B*.6],[.46,R*.85,-B*.6],.029,steel)
   rod([-.37,R*1.89,-B*.68],[.37,R*1.89,-B*.68],.035,steel)
   loft([[-B*.656,.22,R*1.44,R*1.58],[-B*.46,.34,R*1.4,R*2.39],[-B*.2,.226,R*1.33,R*2.31]],paint)
   for(let i=0;i<5;i++)box(0,R+.048*i,-B*.625,.43,.022,.05,dark,0)
  }
  box(0,handleY-.098,-B*.444,.34,.31,.06,accent,.026).rotation.x=.2
  plane(0,handleY-.1,-B*.444-.071,.30,.18,plate,Math.PI)
  steer.position.set(0,handleY,handleZ)
  for(let side of [-1,1]){
   rod([0,0,0],[side*.28,.062,.07],.021,steel,steer)
   rod([side*.25,.06,.07],[side*W*(quad?.32:.5),.06,.07],.027,black,steer)
   rod([side*.24,.06,.055],[side*.405,.045,-.012],.009,steel,steer)
   rod([side*.25,.06,.05],[side*.11,-.18,-.045],.007,dark,steer)
   if(C===1||quad)box(side*.32,.055,-.018,.21,.115,.045,paint,.019,steer)
  }
  if(C===1||quad){box(0,handleY+.062,-B*.44,.25,.108,.075,led);box(0,handleY+.18,-B*.385,.3,.2+J*.046,.032,glass).rotation.x=.35}
  else box(0,handleY+.052,-B*.45,.174,.046,.048,led)
  if(quad||C===1&&J>0)for(let k=0;k<4;k++)box(0,seatY+.156,.42+k*.08,quad?.93:.38,.036,.035,black)
  if(J===2)box(0,y+.04,.67,quad?.73:.3,.27,.25,black,.045)
  box(0,seatY+.04,B*.54,.2,.05,.061,tail)
 }else{
  const w=W/2,base=jeep||bug?R*.91:.126,shoulder=H*(jeep?.59:bug?.52:.64)
  const nose=jeep?.91:bug?.46:C===9?.63:.81,roofW=w*(jeep?.90:bug?.61:.69+J*.024)
  const frontZ=-L*(jeep?.26:J===1?.176:J===2?.227:.194),rearZ=L*(jeep&&J===1?.13:C===4&&J%2===0||jeep?.432:bug?.21:.28+J*.023)
  const roofFront=frontZ+L*(jeep?.038:.103+J*.009),roofBack=rearZ-L*(jeep?.019:J===2?.062:.111)
  seatY=base+(jeep?.33:bug?.22:.173);seatX=W*.194;zSeat=L*.047;handleY=seatY+.36;handleZ=zSeat-.51
  eye=[seatX,H-.146,zSeat-.085]
  const frontH=shoulder*(jeep?.97:drag?.91:.71+J*.053)
  loft([[-L*.5,w*nose,base+.045,frontH*.96],[-L*.455,w*.945,base,frontH],[-B*.5,w*.89,base,shoulder*.98],[frontZ,w*.958,base,shoulder],[.03,w*.973,base,shoulder*.97],[B*.5,w*.886,base,shoulder*1.02],[L*.464,w*.965,base,shoulder],[L*.5,w*.86,base+.085,shoulder*.94]],paint,true)
  // Sloped glass cabin with a separate roof cap and structural pillars.
  if(!bug)loft([[frontZ,w*.90,shoulder*.93,shoulder],[roofFront,roofW,shoulder*.93,H-.048],[roofBack,roofW,shoulder*.93,H-.047],[rearZ,w*.884,shoulder*.93,shoulder]],glass)
  loft([[roofFront-.038,roofW*.97,H-.065,H-.043],[roofFront+.082,roofW,H-.071,H],[roofBack-.052,roofW,H-.073,H],[roofBack+.042,roofW*.94,H-.073,H-.027]],jeep||J===3?black:paint)
  box(0,base,.01,W*.74,.105,L*.86,dark)
  box(0,base+.115,0,W*.83,.087,B*.78,black)
  box(0,(base+shoulder)*.5,frontZ,.86*W,shoulder-base,.061,dark)
  box(0,(base+shoulder)*.5,B*.48,.84*W,shoulder-base,.061,dark)
  for(let flank of [-1,1])box(flank*W*.414,(base+shoulder)*.5,0,.045,shoulder-base,B*.84,dark)
  const grille=jeep?.72:.51+J*.063
  // Windscreen strip and a separate body-colour cowl.
  const rake=Math.atan2(roofFront-frontZ,H-shoulder)
  const band=plane(0,H-.097,roofFront-.065,roofW*1.91,.139,banner,Math.PI)
  band.rotation.order='YXZ';band.rotation.x=-rake
  plane(0,frontH*.56,-L*.522,.436,.096,banner,Math.PI)
  plane(0,shoulder*.702,L*.504,.46,.145,banner)
  box(0,frontH*.59,-L*.5,W*grille,frontH*.46,.075,black,.035)
  for(let j=-5;j<=5;j++)box(W*grille*j/12,frontH*.59,-L*.51,.026,frontH*.372,.028,jeep?steel:dark,0)
  box(0,base+.04,-L*.485,W*.955,.096,.27,black,.035)
  box(0,base+.07,L*.477,W*.91,.165,.22,black,.05)
  for(const side of [-1,1]){
   let x=side*w
   for(let [a1,b1] of [[frontZ,roofFront],[rearZ,roofBack],[.095,.095]])rod([x*.892,shoulder*.94,a1],[side*roofW*.93,H-.052,b1],bug?.041:.046,bug?rim:black)
   rod([side*roofW*.96,H-.047,roofFront],[side*roofW*.96,H-.047,roofBack],.033,paint)
   if(bug){
    rod([x*.92,base,frontZ],[side*roofW,H-.053,roofBack],.044,rim)
    rod([x*.94,base,rearZ],[side*roofW,H-.05,roofFront],.044,rim)
   }
   box(x*.97,base+.071,0,.093,.147,B*.685,black)
   box(x*.976,shoulder*.738,0,.034,.104,B*.671,accent,.01)
   for(let z of [frontZ+.099,.39])box(x*.976,(base+shoulder)*.5,z,.025,(shoulder-base)*.83,.014,black,0)
   box(x*.987,shoulder*.86,.24,.046,.038,.17,black)
   plane(x*.998,shoulder*.625,-.035,.52,.294,plate,side*1.571)
   rod([x*.81,shoulder+.037,frontZ+.23],[x*1.025,shoulder+.09,frontZ+.23],.027,black)
   ball(x*1.034,shoulder+.101,frontZ+.23,.122,.069,.081,paint)
   box(x*1.036,shoulder+.105,frontZ+.295,.173,.077,.022,steel)
   for(let k of [-1,1]){
    let z=k*B*.5
    let arch=add(new T.TorusGeometry(R*1.115,jeep||bug?.075:.042,7,24,Math.PI),s.off?black:paint,x*.974,R,z)
    arch.rotation.y=1.571
    if(jeep||bug)rod([x*.72,R+.06,z],[x*.81,R+.57,z],.043,rim)
   }
   for(let j=0;j<3;j++){
    let x1=x*(nose-.088-j*.093)
    box(x1,frontH*.816,-L*.502,.074,.074+J*.008,.056,led)
    box(x*(.76-j*.11),shoulder*.77,L*.501,.087,.082,.041,tail)
   }
   box(x*(nose-.028),frontH*.8,-L*.5,.055,.092,.054,signals[side>0?0:1])
   if(!jeep&&!bug){
    const wing=box(x*.765,frontH*.816,-L*.475,.355,.135,.166,black,.051)
    wing.rotation.y=-side*.21
    for(let k=-2;k<=2;k++)box(x*.765+k*.058,frontH*.821,-L*.498+side*k*.011,.042,.046,.061,led)
    for(let k=0;k<3;k++)box(x*.758,base+.131+k*.038,-L*.48,.207,.019,.102,dark,0)
    rod([x*.29,frontH+.02,-L*.444],[x*(.46+J*.034),shoulder+.018,frontZ],.012,accent)
    box(x*.975,base+.168,.033,.022,.04,B*.61,accent,0)
    rod([x*.952,shoulder*.915,frontZ],[x*.953,shoulder*.925,rearZ],.012,black)
    for(let k=0;k<3;k++)box(x*.98,shoulder*.616,B*.252+k*.067,.025,.182,.028,black,0).rotation.x=.36
   }else{
    rod([x*.85,base+.03,-L*.515],[x*.78,frontH,-L*.527],.034,black)
    rod([0,frontH*.82,-L*.532],[x*.78,frontH,-L*.527],.035,black)
    rod([x*.98,base-.063,-B*.25],[x*.98,base-.063,B*.25],.052,steel)
   }
   box(x*.53,shoulder*.65,L*.502,.087,.046,.049,reverse)
   rod([x*.61,base+.105,L*.431],[x*.61,base+.094,L*.52],.068,steel)
   rod([x*.61,base+.094,L*.515],[x*.61,base+.094,L*.522],.049,dark)
   // Seat back, restraint straps, stitched bolsters and braces.
   const sx=side*seatX
   box(sx,seatY,zSeat,.455,.14,.464,seat,.054,cockpit)
   box(sx,seatY+.25,zSeat+.144,.446,.575,.14,seat,.047,cockpit).rotation.x=.13
   for(let t of [-1,1]){
    box(sx+t*.11,seatY+.27,zSeat+.065,.058,.493,.026,red,.01,cockpit).rotation.x=.13
    rod([sx+t*.207,seatY+.068,zSeat],[sx+t*.207,seatY+.495,zSeat+.137],.029,black,cockpit)
   }
   rod([sx,seatY+.015,zSeat+.33],[-sx,H-.095,zSeat+.36],.024,steel,cockpit)
   const wipe=new T.Group();wipe.position.set(x*.35,shoulder+.051,frontZ+.049);visual.add(wipe);wipers.push(wipe)
   rod([0,0,0],[.4,0,.02],.009,black,wipe)
   box(.39,.016,0,.49,.018,.016,dark,0,wipe)
  }
  box(0,handleY+.03,handleZ-.11,W*.805,.193,.24,black,.045,cockpit)
  box(0,H-.166,roofFront+.044,.269,.077,.035,steel,.01,cockpit)
  steer.position.set(seatX,handleY,handleZ)
  add(new T.TorusGeometry(.156,.019,8,24),dark,0,0,0,steer)
  for(let j=0;j<3;j++)rod([0,0,0],[.15*Math.sin(j*2.094),-.15*Math.cos(j*2.094),0],.012,steel,steer)
  rod([0,seatY-.09,0],[0,seatY+.2,.08],.023,steel,cockpit);ball(0,seatY+.2,.08,.042,.042,.042,black,cockpit)
  rod([-.1,seatY,.16],[-.1,seatY+.1,-.12],.024,dark,cockpit)
  rod([-.2,seatY-.05,-.3],[-.2,seatY-.05,.055],.074,red,cockpit)
  for(let j=-1;j<2;j++)box(seatX+j*.096,seatY,handleZ-.14,.065,.114,.046,steel,.011,cockpit)
  if(jeep||bug){
   if(J!==1)ring(0,shoulder*.9,L*.52,.31,.112,rubber).rotation.y=0
   for(let j=-2;j<=2;j++)rod([-.72,H+.031,j*.17],[.72,H+.031,j*.17],.026,black)
   box(0,H+.072,roofFront,1.14,.116,.107,black);box(0,H+.074,roofFront-.056,1.05,.071,.03,led)
   if(jeep){rod([W*.42,shoulder,-.85],[W*.42,H,-.7],.061,dark);box(W*.42,H,-.73,.17,.13,.25,dark)}
  }else{
   const wingH=shoulder+(C===9?.34:.174)+J*.038
   for(let side of [-1,1]){
    rod([side*.48,shoulder*.9,L*.415],[side*.48,wingH,L*.456],.039,black)
    box(side*W*.48,wingH,L*.46,.043,.144,.35,paint)
   }
   box(0,wingH,L*.458,W*.975,.068,.258,black).rotation.x=.092
  }
  if(C===4)for(let j of [-3,-1,1,3]){
   rod([j*.12,frontH*.85,-L*.498],[j*.12,frontH*.85,-L*.536],.112,black)
   rod([j*.12,frontH*.85,-L*.536],[j*.12,frontH*.85,-L*.539],.088,led)
  }
  for(let i=0;i<6;i++)box((i-2.5)*.18,base+.02,L*.484,.023,.121,.34,dark,0).rotation.x=-.14
  ring(-.39,base+.113,-L*.537,.053,.014,red).rotation.y=0
  if(drag||C===4)box(0,shoulder+.02,-L*.29,.49,.142,.5,black,.053)
  if(drag)for(let side of [-1,1])rod([side*.44,base+.21,L*.47],[side*.29,.12,L*.628],.028,steel)
  for(let side of [-1,1])box(side*(.15+J*.05),H+.003,(roofBack+roofFront)/2,.115,.012,roofBack-roofFront-.13,accent,0)
 }
 merge(rigid);merge(cockpit)
 // Articulated rider. Targets follow the steering assembly.
 const torso=new T.Group();pilot.add(torso)
 const headY=eye[1]-seatY
 ball(0,headY*.46,0,.205,headY*.52,.135,black,torso)
 ball(0,headY,0,.145,.16,.154,accent,torso);ball(0,headY+.016,-.087,.14,.08,.105,dark,torso)
 for(let sign of [-1,1])box(sign*.099,headY*.45,-.107,.046,headY*.84,.034,red,.01,torso)
 const limbs=[]
 function limb(radius){
  const o=add(new T.CylinderGeometry(radius*.76,radius,1,7),black,0,0,0,pilot);limbs.push(o)
 }
 for(let side of [-1,1]){limb(.059);limb(.048);limb(.081);limb(.062)}
 const up=new T.Vector3(0,1,0)
 function line(i,p,q){let o=limbs[i],v=q.clone().sub(p);o.position.copy(p).lerp(q,.5);o.scale.y=v.length();o.quaternion.setFromUnitVectors(up,v.normalize())}
 function rider(){
  const stand=open&&s.off?Math.min(.125,Math.abs(a.ax)*.013+Math.abs(a.lean)*.062):0
  torso.position.set(seatX,seatY+stand,zSeat);torso.rotation.x=open?-.24:-.04;torso.rotation.z=open?a.lean*.17:0
  let k=0
  for(let sign of [-1,1]){
   const hip=torso.position.clone(),shoulder=new T.Vector3(.175*sign,headY*.72,0).applyEuler(torso.rotation).add(hip)
   const hand=new T.Vector3(sign*(open?.35:.15),open?.06:.018,open?.07:0).applyEuler(steer.rotation).add(steer.position)
   const elbow=shoulder.clone().lerp(hand,.52);elbow.x+=sign*.083;elbow.y-=.107
   line(k++,shoulder,elbow);line(k++,elbow,hand)
   let knee=new T.Vector3(seatX+sign*(open?.184:.11),seatY+(open?-.182:.039),zSeat-.284)
   let foot=new T.Vector3(seatX+sign*(open?.215:.102),open?R*.84:seatY-.082,open?.12:handleZ)
   line(k++,hip,knee);line(k++,knee,foot)
  }
 }
 rider();pilot.visible=!preview
 const dash=canvas(384,160),screen=new T.MeshBasicMaterial({map:dash,toneMapped:false})
 const display=plane(open?0:seatX,handleY+.082,handleZ+(open?.092:-.018),open?.24:.334,open?.1:.14,screen,0,visual)
 display.rotation.x=open?-.58:-.18
 let last=''
 function instruments(fuel,speed){
  let txt=[Math.round(Math.abs(speed)*3.6),a.gear,Math.round(a.rpm/100),Math.ceil(fuel),Math.round(a.heat),a.puncture].join('/')
  if(txt===last)return;last=txt
  let g=dash.image.getContext('2d');g.fillStyle='#08141a';g.fillRect(0,0,384,160);g.fillStyle=a.heat>112||a.puncture?'#ff3030':'#28e5cb'
  g.fillRect(8,7,366*Math.min(1,a.rpm/s.limit),15);g.font='bold 72px monospace';g.fillText(Math.round(Math.abs(speed)*3.6)+'  '+(speed<0?'R':a.gear),12,95)
  g.font='bold 24px monospace';g.fillText(Math.round(a.rpm)+' rpm  '+Math.round(fuel)+'%  '+Math.round(a.heat)+'°',10,141,365);dash.needsUpdate=true
 }
 const lights=[]
 if(!preview)for(let side of [-1,1]){
  const l=new T.SpotLight(0xfff1d8,0,65,.4,.52,1.5)
  l.position.set(side*W*.32,open?handleY:H*.52,-L*.51);l.target.position.set(side*1.3,-1,-25);visual.add(l,l.target);lights.push(l)
 }
 const v={mesh:root,visual,spec:s,kind,config:c,wheels,lights,machine:a,eye,steer:0,speed:0,fuel:100,length:L,radius:W*.56,pilot,pods,cockpit}
 let t=0
 v.animate=(dt,weather={},ground=null)=>{
  t+=dt
  const night=weather.night,rain=weather.rain,drive=weather.active!==false
  pilot.visible=drive&&!preview&&!weather.cockpit
  steer.rotation[open?'y':'z']=v.steer*(open?1:2.6)
  const roll=bike?a.lean*.78:-a.lean*.091
  visual.rotation.z=roll;visual.position.x=bike?Math.sin(roll)*R:0
  visual.position.y=bike?R*(1-Math.cos(roll))+Math.abs(Math.sin(a.balance||0))*B*.5:0
  if(bike){
   const grade=ground?Math.atan2(ground(root.position.x-Math.sin(root.rotation.y)*B/2,root.position.z-Math.cos(root.rotation.y)*B/2)-ground(root.position.x+Math.sin(root.rotation.y)*B/2,root.position.z+Math.cos(root.rotation.y)*B/2),B):0
   visual.rotation.x=grade+clamp(a.ax*.002,-.027,.031)+(a.balance||0)
  }
  for(let i=0;i<pods.length;i++){
   let p=pods[i],{x,z,r,sign}=p.userData,theta=root.rotation.y
   const target=ground&&!v.kmxFlight?ground(root.position.x+x*Math.cos(theta)+z*Math.sin(theta),root.position.z-x*Math.sin(theta)+z*Math.cos(theta))-root.position.y+z*Math.sin(visual.rotation.x-(a.balance||0))-x*Math.sin(roll):0
   let compression=clamp(target,-s.travel,s.travel)
   const stiffness=s.spring*c.spring
   a.velocity[i]+=((compression-a.compression[i])*stiffness-a.velocity[i]*1.8*Math.sqrt(stiffness))*Math.min(dt,.033)
   a.compression[i]=clamp(a.compression[i]+a.velocity[i]*Math.min(dt,.033),-s.travel,s.travel)
   p.position.y=r+compression*.91+a.compression[i]*.09
   p.rotation.y=z<0?v.steer:0;wheels[i].rotation.x=a.spin
   const flat=a.puncture&&i===(a.hitSide>0&&!bike?1:0)
   p.scale.y=flat?.72:1-clamp(Math.abs(a.ax)*.0015,0,.025)
   p.position.y-=r*(1-p.scale.y);p.rotation.z=flat?.09:0
  }
  if(pilot.visible)rider()
  for(let w of wipers)w.rotation.z=rain?.12+.61*(1+Math.sin(t*5)):0
  const on=a.lights===1?night||rain:a.lights>1
  lights.forEach((l,i)=>{l.visible=!!(drive&&on&&!weather.remote&&!(a.damage>.6&&i===0));l.intensity=a.lights===3?310:148;l.angle=a.lights===3?.27:.42})
  led.emissiveIntensity=on?2.3:.08;tail.emissiveIntensity=a.braking?3:night?.64:.1;reverse.emissiveIntensity=v.speed<-.2?1.3:0
  signals.forEach((m,i)=>m.emissiveIntensity=(a.indicator===3||a.indicator===i+1)&&Math.sin(t*8)>0?2:0)
  disc.emissive.setRGB(Math.max(0,(a.brakes-240)/470),0,0);rubber.color.set(0x191b1d).lerp(new T.Color(0x73442a),a.mud)
  dent.value.set((a.hitSide||1)*W*.31,H*.44,(a.hitEnd||-1)*L*.47);mud.value=a.mud;wet.value=rain?t+.01:0;damage.value=a.damage;paint.roughness=rain?.16:J===2?.43:.29
  instruments(v.fuel,v.speed)
 }
 v.dispose=()=>{
  root.removeFromParent()
  let materials=new Set([paint,glass,plate,screen,banner,tyreText]),textures=new Set([maps,normals])
  root.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material)}if(o.isLight)o.dispose?.()})
  for(let m of materials){for(let val of Object.values(m))if(val?.isTexture)textures.add(val);m.dispose()}
  for(let tex of textures)tex.dispose()
 }
 v.animate(0,{active:!preview})
 return v
}
