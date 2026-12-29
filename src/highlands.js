import {plume} from './ridge-life.js'
import {skin,sway,spruce} from './ridge-materials.js'
import * as T from 'three'
import {box,beam,cylinder,mat,materials as M,sign} from './materials.js'
import {estateRoad,harvest,terrainHeight as ground,nearestRoad,surfaceHeight,stops} from './world-layout.js'
import {mulberry32} from './kit/util.js'
const [lime,slate,clay,honey,blue,forest,umber,ivory,brick,sea,iron,coffee]=[0xb3be65,0x283538,0x9e482e,0xe9a435,0x276389,0x134637,0x502f23,0xffefd0,0x8e3424,0x59a597,0x888b80,0x2c1c19].map(c=>mat(c))
const glow=new T.MeshBasicMaterial({color:0xffcc76}),pane=mat(0x173b41,.19,.24)
export const amber=new T.MeshStandardMaterial({color:0x283637,emissive:0xffa249,emissiveIntensity:0,roughness:.22})
amber.userData.window=true
const {wood,stone,plaster,roof}=M
export function settlement(g,j,s,block,label,rnd){
 const b=(...a)=>box(g,...a),post=(x,z,h,m=wood,w=.12)=>b(w,h,w,x,h/2,z,m),rod=(a,b,r,m)=>beam(g,a,b,r,m)
 const wall=(x,z,w,d,h,m)=>{b(w,h,d,x,h/2,z,m);block(x,z,w,d)}
 function pitch(x,z,w,d,y,rise,m){
 const angle=Math.atan2(rise,w/2)
 for(const k of [-1,1]){
 b(Math.hypot(w/2,rise)+.12,.16,d,x+k*w/4,y+rise/2,z,m).rotation.z=-k*angle
 for(const a of [-1,1])rod([x,y+rise,z+a*d/2],[x+k*w/2,y,z+a*d/2],.104,ivory)
 }
 rod([x,y+rise+.09,z-d/2],[x,y+rise+.09,z+d/2],.12,m)
 }
 function windowAt(x,y,z,w,h,trim=wood){
 b(w+.18,h+.2,.16,x,y,z,trim);b(w,h,.1,x,y,z-.09,j===6||j===8?amber:pane)
 for(let i=-1;i<2;i++)b(.043,h,.04,x+w*i/4,y,z-.16,trim)
 b(w,.055,.04,x,y,z-.16,trim)
 b(w+.35,.11,.35,x,y-h/2-.1,z,ivory)
 }
 function tables(x,z){
 b(1.7,.1,.88,x,.88,z,wood);post(x,z,.9,slate)
 for(const k of [-1,1]){b(1.6,.09,.34,x,.49,z+k*.78,wood);for(const a of [-.64,.64])post(x+a,z+k*.78,.47,slate,.07)}
 }
 if(j===5){
 for(const k of [-1,1]){
 wall(k*3.65,7,.65,.7,4.35,stone);b(.94,.17,1,k*3.65,4.37,7,ivory)
 for(let i=0;i<4;i++)post(k*(4.2+i*2),7,1.4,ivory)
 for(let h of [.55,1.1])b(6,.08,.06,k*7,h,7,forest)
 }
 b(8.2,1.26,.32,0,4.07,7,forest)
 label('ഏലമല  •  ELAMALA\nCARDAMOM ESTATE   /   4 × 4',7,1.2,0,4.07,6.55,'#104539')
 return
 }
 if(j===2){
 for(let k of [-2,2]){
 post(k,24,8.4,iron,.28)
 for(const end of [13,34,44])rod([k,8.3,24],[k,.12,end],.055,slate)
 for(let h=.2;h<1.2;h+=.19)rod([k,h,20],[k,h,44],.019,iron)
 for(let i=20;i<44;i+=3)rod([k,0,i],[k,-1.1,i+1.5],.074,iron)
 }
 b(4.4,.29,.32,0,8.28,24,iron);return
 }
 if(j===0){
 wall(-1,14,7,5,3.2,forest);pitch(-1,14,8.6,7,3.16,1.32,roof)
 windowAt(-2.4,1.79,11.41,2.8,1.25,ivory)
 b(1.5,2.35,.1,.34,1.2,11.4,wood)
 label('വനം വകുപ്പ്  •  FOREST CHECK',6.6,.7,-1,2.94,10.44)
 for(let k of [-4.6,2.6])post(k,10.6,3.34,ivory);return
 }
 if(j===13){
 for(const k of [-1,1]){
 wall(k*4,15,.34,11,5.1,plaster);wall(k*2.65,9.5,2.85,.34,5.1,plaster)
 b(2.85,.56,.4,k*2.65,.33,9.5,slate)
 for(let a of [3.92,3.35]){
 post(k*a,9.15,6.45,plaster,.43)
 cylinder(g,.025,.44,1.95,k*a,7.37,9.15,stone,4)
 for(let y of [4.9,5.78,6.4])b(.65,.13,.65,k*a,y,9.15,ivory)
 }
 for(const z of [11.3,14.5,17.7]){
 const win=new T.Group();g.add(win);win.position.set(k*4.19,1.25,z);win.rotation.y=k*Math.PI/2
 box(win,1.35,2.2,.12,0,1,0,wood)
 for(let n=-2;n<=2;n++){const h=2.6-Math.abs(n)*.24;box(win,.19,h,.16,n*.235,h/2,0,pane)}
 for(let h of [.65,1.31,2])box(win,1.31,.07,.19,0,h,0,wood)
 }
 for(let z=13;z<19;z+=1.5){b(2.35,.12,.45,k*2.25,.54,z,wood);b(2.35,.83,.1,k*2.25,.59,z-.23,wood)}
 }
 wall(0,20.4,8,.33,5.1,plaster)
 for(let i=0;i<31;i++)b(8*(1-i/31),.115,.32,0,5.1+i*.098,9.5,plaster)
 b(2.7,1.8,.32,0,4.24,9.5,plaster)
 pitch(0,15,9,12.4,4.95,3.45,roof);pitch(0,8.45,3.7,2.8,2.87,1.17,roof)
 for(let k of [-1,1])post(k*1.61,7.25,3,wood)
 b(.16,1.86,.16,0,9,9.45,umber);b(1.06,.15,.16,0,9.31,9.45,umber)
 windowAt(0,6.18,9.23,.57,1.12)
 return
 }
 if(j===14){
 wall(0,14,3.8,2.5,3.7,ivory);b(2.8,2.8,.19,0,2.1,12.69,blue)
 pitch(0,13,5,5,3.6,1.9,clay)
 b(.14,2.2,.12,0,2.28,12.45,glow);b(1.26,.14,.12,0,2.65,12.45,glow)
 for(let i=0;i<4;i++)b(4.4-i*.34,.16,1.8,0,i*.16,10+i*.48,stone)
 for(let i=-7;i<=7;i++){post(i*.185,11.65,.82,ivory,.07);b(.05,.14,.05,i*.185,.91,11.65,glow)}
 return
 }
 if(j===9){
 wall(0,23,28,14,8.9,plaster)
 b(28,6,14,0,-3,23,stone)
 pitch(0,23,30,16,8.77,4.8,forest)
 for(let i=0;i<30;i++)b(29-i*.96,.18,.2,0,8.9+i*.153,15.92,ivory)
 for(let i=-6;i<=6;i++)for(const h of [2.4,6.66])windowAt(i*2,h,15.82,1.34,1.9,forest)
 for(const i of [-11,-7,-3,3,7,11])post(i,10,3.65,slate)
 b(24,.24,6,0,4,13,forest).rotation.x=-.125
 label('CHURULI   /   TEA WORKS     •     EST. 1936',13,1.18,0,4.37,9.75,'#173e35')
 plume(g,-12,23,19);cylinder(g,.78,1.46,23,-12,11.5,19,brick)
 for(let n=0;n<3;n++)cylinder(g,.88,.9,.46,-12,21+n*.67,19,ivory)
 for(let i=0;i<14;i++)cylinder(g,.29,.49,.83,-6+i%5, .49+Math.floor(i/5)*.84,12+Math.floor(i/5)*.15,ivory,7)
 return
 }
 if(j===6){
 for(const side of [-1,1]){
 const x=side*5,z=19
 plume(g,x+1.84,5.98,20)
 for(let i=0;i<25;i++)for(const face of [-1,1])b(Math.min(6,7.55*(1-i/25)),.12,.18,x,3.29+i*.096,z+face*2.95,wood)
 wall(x,z,6,6,3.3,wood);b(6.2,4.83,6.2,x,-1.64,z,stone)
 pitch(x,z,7.55,8,3.27,2.45,roof)
 for(let h=1;h<16;h++)b(5.96,.025,.05,x,h*.21,15.98,coffee)
 b(1.18,2.45,.14,x,1.23,15.93,coffee)
 b(6.3,.19,2.3,x,.21,14.85,wood)
 for(const k of [-1,1]){
 windowAt(x+1.8*k,1.86,15.92,1.48,1.41)
 b(2.42,.1,.12,x+1.92*k,1.31,13.8,wood)
 for(let a=0;a<9;a++)post(x+k*(.75+a*.29),13.8,1.28,wood,.062)
 post(x+2.9*k,13.8,3.37,wood)
 }
 b(1,3.45,.91,x+1.84,4.26,20,stone)
 }
 return
 }
 if(j===8){
 wall(0,17,17,6,5.55,ivory);pitch(0,17,19,8,5.5,2.4,roof)
 b(17,1.25,6.1,0,.56,17,stone)
 for(let x of [-6,-2,2,6]){
 windowAt(x,4.1,13.9,1.32,1.38);b(1.28,2.36,.22,x,1.2,13.89,forest);post(x,11,5.45,wood)
 }
 b(16,.2,3,0,2.88,12.5,wood);b(16,.15,3.6,0,5.45,12.5,clay).rotation.x=-.1
 for(let i=-30;i<=30;i++)b(.06,1,.07,i*.26,3.44,11,wood)
 b(16,.09,.12,0,3.93,11,wood);return
 }
 if(j===3){
 wall(0,18,11,.3,3.7,umber)
 for(const k of [-1,1]){wall(5.5*k,14,.18,8,3.6,slate);tables(k*3.4,11.6);tables(k*3.4,15)}
 b(12.6,.32,10,0,3.85,13.7,coffee)
 label('☕   K O D A     /     COFFEE HOUSE',11.9,.94,0,3.55,8.61,'#261f19')
 for(const x of [-5.5,-1.9,1.9,5.5])post(x,9,3.6,slate)
 for(let i=-4;i<5;i++){post(i*1.1,10,.001);b(.48,.07,.48,i*1.1,3.52,10,glow)}
 wall(0,15,4,1,1,wood);return
 }
 if(j===15){
 wall(0,18,10,.26,3.7,brick)
 for(const x of [-5,5])for(let z=9;z<=18;z+=3)post(x,z,3.69,ivory,.18)
 for(let z=9;z<=18;z+=3)for(let k of [-1,1]){
 rod([0,6.3,z],[k*5,3.6,z],.09,ivory)
 rod([0,3.6,z],[k*5,3.6,z],.075,ivory)
 rod([0,3.6,z],[k*2.5,5,z],.05,ivory)
 tables(k*3.2,z+.18)
 }
 pitch(0,13.6,11,10.1,3.56,3,iron)
 label('വിരുന്ന്   /   VIRUNNU',4.4,.88,0,4.28,8.44,'#552719')
 for(let x of [-4,0,4])for(let z of [10,13,16])cylinder(g,.1,.24,.29,x,3.12,z,glow)
 return
 }
 if(j===10||j===11||j===12){
 const tea=j===10,spice=j===11,w=tea?5.4:spice?9.6:7,z=tea?11:spice?10:12,col=tea?sea:spice?brick:coffee
 wall(0,17,w,.22,3.1,col)
 for(let k of [-1,1]){wall(k*w/2,(z+17)/2,.16,17-z,3.1,col);post(k*w/2,z-1.3,2.58,wood)}
 if(spice)pitch(0,13.6,w+1,9,3.1,1.95,roof)
 else b(w+.62,.24,19-z,0,3.16,(z+15)/2,col).rotation.x=tea?-.07:0
 if(j===12){windowAt(-2,1.56,z,2.6,2.43,honey);b(3,.2,2.5,1.7,2.7,z-.9,honey)}
 else for(let i=0;i<32;i++)b(w/32+.01,.085,2.2,(i-15.5)*w/32,2.8,z-.66,i%2?tea?blue:clay:tea?sea:brick).rotation.x=-.21
 label(tea?'ചായക്കട   •   HILL TEA':spice?'മലഞ്ചരക്ക്   /   SPICE MERCHANTS':'C A C A O   •   Handmade',w,.82,0,3.43,z-1.69,tea?'#19615b':spice?'#933725':'#33221b')
 wall(-.46,z+.77,w-1.36,.72,1.02,col)
 for(let n=0;n<4;n++){
 b(w-.45,.08,.55,0,.63+n*.56,16.55,wood)
 for(let i=0;i<13;i++)b(w/17,.31,.31,(i-6)*w/14,.84+n*.56,16.41,[honey,sea,brick,ivory,forest][(i+n*3)%5])
 }
 for(let i=0;i<9;i++){
 const x=(i-4)*(w-1.6)/10-.4
 cylinder(g,.15,.18,.38,x,1.26,z+.7,spice?umber:ivory,8)
 cylinder(g,.15,.15,.055,x,1.47,z+.7,spice?honey:brick,8)
 if(tea||spice)for(let n=0;n<(i%3)+3;n++)b(.23,.28,.08,x,2.65-n*.29,z,[brick,honey,forest,blue][(i+n)%4])
 }
 if(spice)for(let x of [-3.8,-2.8,2.8,3.8]){cylinder(g,.4,.3,.84,x,.47,8,ivory);cylinder(g,.04,.39,.23,x,1,8,x>0?brick:honey)}
 return
 }
 if(j===16){
 wall(3,16,5,.2,2.6,sea)
 for(const x of [.5,5.5])post(x,11,2.8,iron)
 b(6,.18,6.4,3,2.85,13.5,blue).rotation.x=.08
 b(4,.12,.64,3,.6,15,wood)
 label('ജീപ്പ്   /   JEEP TAXI',5,.75,3,2.76,10.2,'#163551')
 for(let x of [-5,-1])b(.11,.05,5.4,x,.09,9,ivory)
 return
 }
 if(j===17||j===18||j===19){
 const tyre=j===17,garage=j===18,w=tyre?5:garage?12:8,h=tyre?3:garage?5.8:4
 wall(0,18,w,.25,h,garage?blue:tyre?iron:forest)
 for(let k of [-1,1]){post(k*w/2,10,h,slate,.23);wall(k*w/2,15,.18,6,h,stone)}
 if(tyre)b(6,.18,9,0,3.15,14,clay).rotation.x=-.12
 else pitch(0,14,w+1,10,h,garage?1.6:2.6,garage?iron:forest)
 label(tyre?'പഞ്ചർ  •  TYRES':garage?'MALANAD   MOTORS':'TEA   /   WEIGH HOUSE',w,.84,0,h-.41,9,garage?'#203456':'#4e331c')
 if(garage)for(let x of [-3,3]){post(x,12,4,blue,.4);b(2.2,.3,.37,.71*x,.52,12,honey)}
 if(tyre)for(let i=0;i<3;i++){const ring=new T.Mesh(new T.TorusGeometry(.42,.14,8,24),slate);ring.position.set(-1.8,1+i*.8,9);g.add(ring)}
 if(j===19)for(let i=0;i<12;i++)b(1.14,.79,.97,-3+i%3,.46+Math.floor(i/6)*.82,10+Math.floor(i%6/3),wood)
 }
}

// Broad, arching cardamom leaves. The central rib catches the light separately.
function foliage(){
 const xyz=[],idx=[],colors=[],uv=[]
 for(let leaf=0;leaf<12;leaf++){
 const a=leaf*2.4,s=Math.sin(a),c=Math.cos(a),l=.8+leaf%4*.23,h=1.45+leaf%3*.41
 for(let i=0;i<9;i++){
 const f=i/8,r=l*f*f,w=.16*Math.sin(f*Math.PI),y=h*(1.97*f-1.36*f*f)
 const start=xyz.length/3
 for(let k=-1;k<2;k++){
 xyz.push(r*s+w*k*c,y+(1-Math.abs(k))*.07,r*c-w*k*s)
 const t=(.48+f*.52)*(1-.12*Math.abs(k))
 colors.push(t,t,t);uv.push((k+1)*.5,f)
 }
 if(i)for(let j=0;j<2;j++){const m=start+j;idx.push(m-3,m-2,m,m,m-2,m+1)}
 }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return geo
}
function noiseMap(){
 const c=document.createElement('canvas');c.width=c.height=256
 const ctx=c.getContext('2d'),r=mulberry32(748)
 ctx.fillStyle='#bbb';ctx.fillRect(0,0,256,256)
 for(let i=0;i<18000;i++){
 const n=r()*85+145;ctx.fillStyle='rgb('+n+','+n+','+n+')'
 ctx.fillRect(r()*256,r()*256,1+r()*2,1+r()*4)
 }
 const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;return map
}
export function foliageCards(){
 const canvas=document.createElement('canvas'),r=mulberry32(872)
 canvas.width=canvas.height=256
 const ctx=canvas.getContext('2d')
 for(let i=0;i<64;i++){
 const angle=r()*6.283,d=88*Math.sqrt(r()),x=128+d*Math.sin(angle),y=128+d*Math.cos(angle)
 for(let k=0;k<70;k++){
 const shade=145+r()*65+(180-y)*.32
 ctx.fillStyle='rgb('+shade+','+shade+','+shade+')'
 ctx.beginPath();ctx.ellipse(x+32*(r()+r()-1),y+32*(r()+r()-1),3+r()*5,1+r()*3,r()*3,0,Math.PI*2);ctx.fill()
 }
 }
 const pos=[],uv=[],index=[]
 for(let i=0;i<3;i++){
 const a=i*Math.PI/3
 for(let j=0;j<4;j++){
 const u=j%2,v=j>>1,x=2*u-1
 pos.push(x*Math.cos(a),2*v-1,x*Math.sin(a));uv.push(u,v)
 }
 const n=i*4;index.push(n,n+1,n+2,n+2,n+1,n+3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);geo.computeVertexNormals()
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 return [geo,new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x214323,alphaTest:.36,side:T.DoubleSide})]
}
export function greenBelt(scene,world,route,group,random,motions){
 const rnd=mulberry32(296),obj=new T.Object3D(),map=noiseMap()
 const leaf=foliage(),bark=new T.CylinderGeometry(.42,1,1,6),[crown,leaves]=foliageCards(),hedge=new T.IcosahedronGeometry(1,1),stoneGeo=new T.DodecahedronGeometry(1)
 const lit=new T.MeshStandardMaterial({roughness:.95,map}),plant=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.54})
 const vein=document.createElement('canvas');vein.width=128;vein.height=256
 const ctx=vein.getContext('2d')
 const grad=ctx.createLinearGradient(0,0,128,0)
 for(const [p,c] of [[0,'#888'],[.46,'#ccc'],[.5,'#fff'],[.53,'#aaa'],[1,'#707070']])grad.addColorStop(p,c)
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,256);ctx.strokeStyle='#ffffff47'
 for(let y=0;y<310;y+=6){ctx.beginPath();ctx.moveTo(0,y-40);ctx.lineTo(64,y);ctx.lineTo(128,y-40);ctx.stroke()}
 plant.map=new T.CanvasTexture(vein);plant.map.colorSpace=T.SRGBColorSpace
 const needles=spruce(),basalt=skin(lit.clone(),'rock');sway(plant,.045);sway(leaves,.028)
 const clayTrack=skin(new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.78}),'road'),pool=mat(0x996331,.16,.14)
 const temp=new T.Color()
 function batch(g,geo,list,material=lit){
 if(!list.length)return
 const o=new T.InstancedMesh(geo,material,list.length)
 list.forEach(([x,y,z,w,h,d,col,yaw=0,lean=0],i)=>{
 obj.position.set(x-g.position.x,y-g.position.y,z-g.position.z)
 obj.rotation.set(0,yaw,lean);obj.scale.set(w,h,d);obj.updateMatrix()
 o.setMatrixAt(i,obj.matrix);o.setColorAt(i,temp.set(col))
 })
 if(material===needles||material===leaves){o.castShadow=true;o.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:material.map,alphaTest:material.alphaTest,side:T.DoubleSide})}o.computeBoundingSphere();o.receiveShadow=true;o.userData.stand=true;g.add(o)
 }
 function sector(c,first,last,estate){
 const [ox,oz]=c.pts[first],g=group({x:ox,y:c.ys[first],z:oz,rot:0})
 const litter=[],floorRand=mulberry32(first+34),pines=[],trees=[],brush=[],canopy=[],rocks=[],tea=[],xyz=[],colors=[],uv=[],idx=[],puddles=[]
 const site=(x,z)=>stops.some(s=>Math.hypot(s.x+13*Math.sin(s.rot)-x,s.z+13*Math.cos(s.rot)-z)<15)||Math.hypot(x-harvest[0],z-harvest[1])<14
 function tree(x,z,base,tall){
 const h=tall?14+rnd()*11:7+rnd()*8,r=.18+rnd()*.24
 trees.push([x,base+h*.5-.6,z,r,h+1,r,tall?0x918575:0x493c2c,rnd()*6])
 for(let i=0;i<5;i++){
 const a=i*2.39,radius=i===0?0:2.9+1.3*rnd(),size=3.35+rnd()*2.4
 if(i)trees.push([x+Math.sin(a)*radius*.5,base+h-i*.68-2,z+Math.cos(a)*radius*.5,r*.42,Math.hypot(radius,4),r*.42,0x594b38,a-Math.PI/2,Math.atan2(radius,4)])
 canopy.push([x+Math.sin(a)*radius,base+h-i*.68,z+Math.cos(a)*radius,size,size*(tall?1.14:.8),size*.88,[0x274d29,0x3e652d,0x557939,0x254b35,0x416a3d][i],a])
 }
 }
 let run=0
 for(let i=first;i<=last;i++){
 const [x,z]=c.pts[i],[u,v]=c.pts[Math.min(i+1,c.pts.length-1)],[a,b]=c.pts[Math.max(0,i-1)]
 const l=Math.hypot(u-a,v-b),dx=(u-a)/l,dz=(v-b)/l
 const loc=(along,side)=>[x+dx*along-dz*side,z+dz*along+dx*side]
 if(estate){
 const widths=[-2.11,-1.38,-1.16,-.55,-.31,.31,.56,1.16,1.39,2.11]
 const bands=[0x63552c,0x865027,0x522d17,0x5b341b,0x887027,0x756621,0x60351a,0x4a2914,0x83552b,0x4e5e23]
 for(let j=0;j<widths.length;j++){
 const [X,Z]=loc(0,widths[j]*(1+.055*Math.sin(i*1.7+j))+.08*Math.sin(i*.58)),n=xyz.length/3
 xyz.push(X-ox,Math.max(ground(X,Z),c.ys[i])+.188-g.position.y,Z-oz);uv.push(widths[j]/3,run/5)
 temp.set(bands[j]).multiplyScalar(.76+rnd()*.49);colors.push(temp.r,temp.g,temp.b)
 if(i>first&&j)idx.push(n-11,n-10,n,n-11,n,n-1)
 }
 if(i%7===2){
 const [X,Z]=loc(0,i%2?.89:-.89)
 puddles.push([X,Math.max(ground(X,Z),c.ys[i])+.222,Z,1.5+rnd(),.024,.32,0xffe9bd,Math.atan2(-dz,dx),Math.atan2(c.ys[Math.min(i+1,c.ys.length-1)]-c.ys[Math.max(i-1,0)],l)])
 }
 run+=Math.hypot(u-x,v-z)
 }
 if(i===last||(!estate&&i>=64&&i<81))continue
 const length=Math.hypot(u-x,v-z),teaZone=!estate&&((i>150&&i<250)||(i>=315&&i<346))
 for(const side of [-1,1]){
 if(teaZone){
 for(let row=0;row<19;row++)for(let k=0;k<length;k+=1.75){
 const [X,Z]=loc(k,side*(7+row*3.5+1.1*Math.sin(i*.42+row*.16)))
 if(site(X,Z)||nearestRoad(X,Z,true).distance<5.8)continue
 tea.push([X,ground(X,Z)+.56,Z,1.54,.86+rnd()*.33,1.58,[0x779833,0x517b23,0x638927,0x668821][row%4],Math.atan2(-dz,dx)])
 }
 }
 const cliff=!estate&&side<0&&(i<60||i>119&&i<151||i>251&&i<275)
 if(cliff){
 const height=10+6*Math.sin(i*.24)+rnd()*4
 for(let m=0;m<4;m++){
 const [X,Z]=loc(m*length/4,-10-rnd()*1.8)
 if(nearestRoad(X,Z,true).distance<9||site(X,Z))continue
 const y=c.ys[i]-2
 rocks.push([X,y,Z,5+rnd()*1.5,height+4,4.5,0x55544b,Math.atan2(-dz,dx),rnd()*.21])
 canopy.push([X,y+height+1,Z,5,2+rnd(),4.8,0x537531,rnd()*3])
 }
 }
 for(let n=0;n<(estate?32:teaZone?3:13);n++){
 const [X,Z]=loc(rnd()*length,side*((estate?2.58:6)+rnd()*(estate?13:27)))
 if(site(X,Z)||nearestRoad(X,Z,true).distance<(estate?2.43:5.8))continue
 const y=ground(X,Z),w=.63+rnd()*.89
 if(estate)canopy.push([X,y+.14,Z,w*1.35,.68*w,w*1.35,0x4f7432,n]);
 if(n<7){
 const spin=floorRand()*6.28
 for(let k=0;k<6;k++){
 const tx=X+floorRand()-.5,tz=Z+floorRand()-.5
 litter.push([tx,ground(tx,tz)+.012,tz,.055+floorRand()*.11,.023,.046,[0x76512d,0x585320,0x9f7335][k%3],spin+k])
 }
 if(n===1){
 litter.push([X,y+.035,Z,.62,.058,.065,0x523d26,spin])
 for(let k=0;k<4;k++){
 const tx=X+.42*Math.sin(k),tz=Z+.42*Math.cos(k),ty=ground(tx,tz)
 litter.push([tx,ty+.067,tz,.025,.09,.025,0xe2c8a3,spin],[tx,ty+.145,tz,.091,.048,.091,0xab5322,spin])
 }
 }
 }
 if(!teaZone)brush.push([X,y-.13,Z,w,w*1.15,w,[0x376926,0x316633,0x5b883c,0x48772c][n%4],rnd()*6])
 }
 for(let k=0;k<(estate?2:teaZone?1:5);k++){
 const [X,Z]=loc(length*rnd(),side*(estate?5+rnd()*23:10+rnd()*60))
 if(site(X,Z)||nearestRoad(X,Z,true).distance<(estate?4.7:8))continue
 if(!estate&&!teaZone&&i>65&&i<155){
 const hh=7+6*rnd(),ww=hh*(.32+rnd()*.2)
 pines.push([X,ground(X,Z)+hh-.35,Z,ww,hh,ww,[0x789775,0x74946d,0x89a384][k%3],rnd()*6])
 }else tree(X,Z,ground(X,Z),estate||teaZone||i>277)
 }
 }
 if(!estate&&i%2===0&&((i>12&&i<60)||(i>125&&i<155)||(i>224&&i<266)||(i>315&&i<345))){
 const [X,Z]=loc(0,4.85),[A,B]=c.pts[i+2]
 if(site(X,Z)||site(A,B))continue
 const yy=c.ys[i],y2=c.ys[i+2],length=Math.hypot(X-(A-dz*4.85),Z-(B+dx*4.85)),yaw=Math.atan2(-dz,dx)
 const part=new T.Group();part.position.set(X-ox,yy-g.position.y,Z-oz);part.rotation.y=yaw
 for(let k=0;k<length;k+=3.6){
 const [px,pz]=loc(k,4.85)
 if(nearestRoad(px,pz,true).distance<4.3)continue
 const y=yy+(y2-yy)*k/length
 box(g,.13,1.42,.14,px-ox,y-g.position.y+.22,pz-oz,iron)
 box(g,.17,.14,.19,px-ox,y-g.position.y+.81,pz-oz,honey)
 }
 const end=[A-dz*4.85-ox,y2-g.position.y+.71,B+dx*4.85-oz]
 beam(g,[X-ox,yy-g.position.y+.71,Z-oz],end,.139,iron)
 }
 }
 if(litter.length){batch(g,hedge,litter);g.children.at(-1).userData.stand=false}
 batch(g,bark,trees);batch(g,crown,canopy,leaves);batch(g,leaf,brush,plant);batch(g,hedge,tea);batch(g,stoneGeo,rocks,basalt);batch(g,crown,pines,needles)
 if(estate){
 const geom=new T.BufferGeometry()
 for(const [name,data,size] of [['position',xyz,3],['color',colors,3],['uv',uv,2]])geom.setAttribute(name,new T.Float32BufferAttribute(data,size))
 geom.setIndex(idx);geom.computeVertexNormals()
 const road=new T.Mesh(geom,clayTrack);road.receiveShadow=true;g.add(road)
 batch(g,new T.SphereGeometry(1,10,5),puddles,pool)
 }
 }
 for(const c of [route,estateRoad]){
 const step=c===route?6:12
 for(let i=0;i<c.pts.length-1;i+=step)sector(c,i,Math.min(c.pts.length-1,i+step),c===estateRoad)
 }
 const i=estateRoad.pts.indexOf(harvest),[x,z]=harvest,[a,b]=estateRoad.pts[i+1],rot=Math.atan2(z-b,a-x)
 const g=group({x,z,y:surfaceHeight(x,z)-.16,rot})
 const h=ground(x+Math.sin(rot)*7,z+Math.cos(rot)*7)-g.position.y
 box(g,7,.22,5,0,h,7,wood)
 for(let k of [-3,3])for(let m of [5,9])box(g,.15,5,.15,k,h+.6,m,wood)
 box(g,7.6,.16,6,0,h+3.1,7,forest).rotation.x=-.12
 sign(g,'ഏലമല   /   CARDAMOM COLLECTION',6,.83,0,h+2.54,4).rotation.y=Math.PI
 for(let j=0;j<11;j++)cylinder(g,.32,.45,1,j%6-2.5,h+.63,6+Math.floor(j/6),ivory,8)
}

