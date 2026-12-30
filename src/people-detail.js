
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mesh,sphere,beam,mat,materials as M} from './materials.js';
import {expression} from './expression.js';
let headGeometry;const pieces=new Map();
const maps=[];
let pores,locks,linen;
function grain(kind){
 const n=512,data=new Uint8Array(n*n*4);
 let state=903;
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const strand=Array.from({length:n},rand);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x*Math.PI/256,v=y*Math.PI/256,k=4*(y*n+x);
  const f=x+11*Math.sin(v+u*2)+5*Math.sin(2*v-u);
  const value=kind===1?60+175*strand[Math.floor(f+512)%512]+19*Math.cos(f*.42)+rand()*16:
   kind===2?204+14*Math.cos(x*Math.PI)+11*Math.sin(y*Math.PI/2)+17*rand():
   219+26*rand()+6*Math.sin(u*5+Math.sin(7*v))*Math.sin(6*v)+4*Math.cos(22*v+17*u)-(rand()<.038?39:0);
  data.set([value,value,value,255],k)
 }
 const map=new THREE.DataTexture(data,n,n);map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.generateMipmaps=true;map.minFilter=THREE.LinearMipMapLinearFilter;map.magFilter=THREE.LinearFilter;map.needsUpdate=true;return map;
}
export function fabric(m,i){
 m.map=maps[i];m.color.multiplyScalar([3.3,4,.77,2][i]);m.bumpMap=linen;m.bumpScale=.00034;m.roughness=.87;return m;
}
export async function initializePeople(){
 pores=grain(0);locks=grain(1);linen=grain(2);
 const loader=new THREE.TextureLoader();
 const cloth=await loader.loadAsync('./assets/weave.png');
 for(let i=0;i<4;i++){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');ctx.drawImage(cloth.image,0,0,1024,1024);
  if(i<2){
   ctx.fillStyle=i?'rgba(123,123,123,.76)':'rgba(134,134,134,.88)';ctx.fillRect(0,0,1024,1024);
   if(!i)for(let x=0;x<1024;x+=8){
    ctx.fillStyle='rgba(255,253,226,.044)';ctx.fillRect(x,0,1,1024);
    ctx.fillStyle='rgba(36,25,18,.052)';ctx.fillRect(0,x,1024,1);
   }
  }
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.offset.set(.012+i%2*.5,.012+(i<2?.5:0));t.repeat.set(.476,.476);t.needsUpdate=true;maps.push(t);
 }
 const gltf=await new GLTFLoader().loadAsync('./assets/models/tailored.glb')
 gltf.scene.traverse(o=>{if(o.isMesh)pieces.set(o.name,o.geometry)})
 const anatomy=await new GLTFLoader().loadAsync('./assets/models/people.glb');
 anatomy.scene.traverse(o=>{if(o.isMesh&&o.name.startsWith('Face'))pieces.set(o.name,o.geometry)});
 headGeometry=pieces.get('Face0');
 if(!headGeometry)throw Error('Missing anatomical meshes');
}
export function detailedHead(body,skin,hair,female,v,covered,look={}){
 const id=[0,4,6,10,13,9,12,3,5,1,14,11][v<2?v:look.local!==undefined?look.local+2:-1]??
  (female?[4,5,6,7,12,13,14,15]:[0,1,2,3,8,9,10,11])[(v*5+Math.floor(v/8))%8];
 const age=look.age??30, mature=THREE.MathUtils.smoothstep(age,36,74);
 const beard=female?0:[2,0,1,3,0,1,0][v%7];
 const recede=female?0:mature*(v%2?.047:.024);
 const line=(x,z)=>1.853+recede+.008*Math.sin(48*x+v)-(.156+recede)*THREE.MathUtils.smoothstep(z,-.094,.036);
 const motion=expression(body,v),moving=[];const parent=new THREE.Group();body.add(parent);
 parent.scale.set((female?1.068:1.025)/Math.pow(body.scale.x/.87,.65),.88+(v%5-2)*.014,.9/Math.sqrt(body.scale.z));parent.position.set(0,.101-(v%5-2)*.014*1.65,.018);
 const face=skin.clone();face.vertexColors=true;face.roughness=.56;face.bumpMap=pores;face.bumpScale=.00013;
 face.color.multiplyScalar(1.02);face.name=skin.name='Dermis';skin.roughness=.6;
 const faceUV=[];
 const head=(pieces.get('Face'+(look.face??v%6))||headGeometry).clone(),pos=head.attributes.position,colors=[];
 const dark=mat('#211913'),white=mat('#b8a596',.34),iris=mat('#ffffff',.21);iris.name='Cornea';iris.vertexColors=true;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),a=Math.abs(x),y=pos.getY(i),z=pos.getZ(i);
  faceUV.push(.5+x*4.3,(y-1.64)*3.2+z*.41);
  const spot=(u,h,w,r)=>Math.exp(-(((a-u)/w)**2+((y-h)/r)**2));
  const eye=spot(.035,1.79,.024,.017),cheek=spot(.05,1.75,.025,.031);
  const lip=spot(.009,1.71,.019,.009);
  let shade=1+.009*Math.sin(2123*x+1391*y+z*887);
  if(z<-.064){
   shade-=mature*(.31*spot(.037,1.772,.022,.003)+.26*spot(.027+(1.738-y)*.42,1.721,.003,.022)+.2*spot(.032,1.834,.033,.002)+.16*spot(.03,1.844,.031,.002));
  }
  if(z<-.065){
   shade-=.46*eye+.19*spot(.037,1.801,.029,.006)+.12*spot(.029,1.774,.023,.006)+.52*spot(.012,1.736,.006,.004)+.45*spot(.002,1.709,.026,.002);
   if(beard){
    const edge=1.69+.05*(a/.08)**2;
    shade-=(beard===3?.84:beard===2?.47:.05)*(1-.66*mature)*THREE.MathUtils.smoothstep(edge-y,-.005,.009);
    shade-=.82*(1-.64*mature)*spot(.012,1.721-.15*a,.019,.005);
   }
   pos.setZ(i,z+(female?.004*spot(0,1.748,.023,.023):-.003*spot(.032,1.812,.035,.014)));
  }
  const throat=(1-THREE.MathUtils.smoothstep(y,1.673,1.754))*THREE.MathUtils.smoothstep(z,-.09,-.026);
  pos.setX(i,x*(1+(v%5-2)*.019-(female?.09:0)*spot(.04,1.69,.05,.055))*(1-.36*throat));
  pos.setZ(i,THREE.MathUtils.lerp(pos.getZ(i),z*.44+.005,throat));
  if(y<1.705)pos.setY(i,y+throat*(1.705-y)*.57);
  if(y>1.82)shade*=1-.45*THREE.MathUtils.smoothstep(y,1.859,1.885);
  const warm=cheek+.7*spot(0,1.744,.017,.013);
  colors.push(shade*(1+.079*warm),shade*(1-.51*lip-.107*warm),shade*(1-.24*lip-.05*warm));
 }
 head.setAttribute('uv',new THREE.Float32BufferAttribute(faceUV,2));head.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));head.computeVertexNormals();mesh(head,face,parent);
 for(const side of [-1,1]){
  const first=parent.children.length, x=.0356*side;
  sphere(parent,x,1.79,-.096,.0155,.0082,.016,white);
  const eyeDisc=sphere(parent,x,1.79,-.111,.0061,.0057,.0017,iris);
  const ip=eyeDisc.geometry.attributes.position,ic=[];
  for(let k=0;k<ip.count;k++){
   const r=Math.hypot(ip.getX(k),ip.getY(k)),q=r<.49?.005:r>.92?.012:(.051+.022*Math.sin(k*17))*(1-ip.getY(k)*.46);
   ic.push(q,q*.48,q*.22);
  }
  eyeDisc.geometry.setAttribute('color',new THREE.Float32BufferAttribute(ic,3));
  sphere(parent,x+.0017,1.792,-.1128,.00076,.00067,.00027,M.white);
  const eyes=parent.children.slice(first), brows=[];
  for(let j=0;j<12;j++){
   const brow=t=>[side*(.013+.05*t),1.804+.001*(v%4)+(.004+v%5*.001)*Math.sin(t*3.36),-.126+.023*t*t];
   const b=beam(parent,brow(j/12),brow((j+1)/12),(.0012+.0019*Math.sin(.6+j*.26))*(female?.76:1),dark);brows.push(b);
   for(let h=0;h<2;h++){
    const t=(j+h*.5)/12,[a,y,z]=brow(t);
    brows.push(beam(parent,[a,y-.002,z-.001],[a+side*.004,y+.003-.004*t,z-.001+.003*t],.00047,dark));
   }
  }
  const joint=(parts,y)=>{
   const group=new THREE.Group();parent.add(group);group.position.set(x,y,0);
   for(const part of parts){group.add(part);part.position.sub(group.position)}
   (body.faceParts??=[]).push(group);return group;
  };
  const eye=joint(eyes,1.79), browGroup=joint(brows,1.806);
  const cover=skin.clone();cover.color.multiplyScalar(.71);
  const lid=sphere(parent,x,1.79,-.108,.015,.008,.006,cover);
  const lash=sphere(parent,x,1.79,-.114,.014,.0007,.0007,dark);
  const lids=joint([lid,lash],1.79);
  eye.name="Eye";lids.name="Lid";browGroup.name="Brow";
  moving.push(({x:closed,z:raise})=>{
   eye.scale.y=Math.max(.017,1-closed);
   lids.scale.y=Math.max(.001,closed);
   lids.position.y=1.798-.008*closed;
   lids.visible=closed>.04;
   browGroup.position.y=1.806+raise*.006;
   browGroup.rotation.z=-side*raise*.12;
  });
 }
 let depth=-.11;
 for(let i=0;i<pos.count;i++)if(Math.abs(pos.getX(i))<.016&&Math.abs(pos.getY(i)-1.708)<.006)depth=Math.min(depth,pos.getZ(i));
 const mouth=new THREE.Group();parent.add(mouth);mouth.position.set(0,1.709,depth-.0005);
 sphere(mouth,0,0,0,.021,.0058,.002,mat('#341316'));
 sphere(mouth,0,.0033,-.001,.015,.0018,.0013,mat('#987968'));
 const lower=new THREE.Group();parent.add(lower);lower.position.set(0,1.705,depth-.001);
 const lipMat=skin.clone();lipMat.color.multiply(new THREE.Color(1,.48,.57));
 sphere(lower,0,0,0,.017,.0026,.002,lipMat);
 mouth.name="Mouth";lower.name="Lip";
 body.faceParts.push(mouth,lower);
 const update=parent.updateMatrixWorld;
 parent.updateMatrixWorld=function(force){
  const state=motion();
  for(const move of moving)move(state);
  mouth.scale.y=.05+.78*state.y;
  mouth.position.y=1.709-.004*state.y;
  mouth.scale.x=1+.13*state.w-.09*state.y;
  lower.position.y=1.706-.007*state.y;
  lower.scale.x=mouth.scale.x;
  update.call(this,force);
 };
 hair.color.setScalar(.022+.47*mature**2);hair.name='Hair';hair.map=locks;hair.bumpMap=locks;hair.bumpScale=.00038;hair.roughness=.55;hair.side=THREE.DoubleSide;
 if(beard===1||beard===3){
  const whisker=mat(age>60?'#92877a':'#271e19');
  for(const side of [-1,1])for(let j=0;j<6;j++){
   const point=t=>[side*(.002+.031*t),1.723-.01*t*t,-.13+.013*t*t];
   beam(parent,point(j/6),point((j+1)/6),.0055-.003*j/6,whisker);
  }
 }
 if(!covered&&female){
  if(look.hair==='Loose'||look.hair==='Waves')for(const side of [-1,1])
    sphere(parent,.079*side,1.727,.04,.038,.171,.074,hair).rotation.x=-.19;
  if(look.hair==='Braid'){
   for(let j=0;j<14;j++)sphere(parent,.008*Math.cos(j*Math.PI),1.81-j*.03,.104+j*.005,.044-j*.0018,.045,.036,hair);
  }
  if(v%2===0)sphere(parent,0,1.819,-.122,.004,.005,.003,mat('#852218'));
 }
 const frame=new THREE.Group();body.add(frame);
 frame.scale.set((female?.97:1.02)/body.scale.x**.7,1,1/body.scale.z**.7);
 for(const part of ['Groom','Fibres']){
 const groom=pieces.get(part+id).clone(),gp=groom.attributes.position;
 for(let i=0;i<gp.count;i++){
  const x=gp.getX(i),y=gp.getY(i),z=gp.getZ(i),t=THREE.MathUtils.smoothstep(y,1.72,1.81);
  const front=1-THREE.MathUtils.smoothstep(z,-.077,.015),top=THREE.MathUtils.smoothstep(y,1.73,1.81);
  const short=look.hair==='Short'||covered;
  const contour=(short?-.014:-.004)*top+.008*front*(1-top)+.006*Math.sin(32*x+v)*top;
  gp.setXYZ(i,x*((part==="Fibres"?1.025:1.041)+.025*t),y+.006+contour+t*(.006-.014*(x/.08)**2)+.0012*Math.sin(x*343+z*53),z*(part==="Fibres"?1.016:1.036)+.013);
 }
 groom.computeVertexNormals();
 const scalp=mesh(groom,hair,frame);
 if(covered){scalp.scale.y=.78;scalp.position.y=.365}
 }
 for(const side of [-1,1]){
  // ears are part of the head mesh
  if(look.earrings??female)sphere(frame,.079*side,1.62,0,.004,.006,.004,M.gold);
  if(look.shades){
   sphere(frame,.034*side,1.675,-.105,.034,.021,.006,mat('#15191a',.19));
   beam(frame,[.066*side,1.68,-.105],[.078*side,1.68,0],.002,M.black);
  }
 }
 if(look.shades)beam(frame,[-.014,1.68,-.109],[.014,1.68,-.109],.002,M.black);
 if(!covered&&["Ponytail","Bun"].includes(look.hair)){
  if(look.hair==='Bun')sphere(frame,0,1.676,.11,.055,.054,.046,hair);
  else{
   sphere(frame,0,1.684,.102,.043,.043,.041,hair);
   sphere(frame,0,1.653,.124,.035,.014,.034,M.black);
   for(let i=-3;i<=3;i++)sphere(frame,i*.007,1.542+.004*i*i,.135,.012,.114,.026,hair).rotation.x=-.12;
  }
 }
}
export function garment(parent,rings,material,segments=24){
 const id='Part'+Math.round(rings[0][0]*1000)+(rings.length===15&&rings[7][1]<.16?'F':'')
 if(id==='Part924'||id==='Part924F'){
  const shirt=pieces.get(id).clone(),p=shirt.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=p.getY(i),t=1-THREE.MathUtils.smoothstep(y,.932,1.031);
   p.setXYZ(i,x*(1+.119*t),y,z*(1+.125*t));
  }
  shirt.computeVertexNormals();return mesh(shirt,material,parent)
 }
 if(id==='Part1460'&&pieces.has(id)){
  const neck=pieces.get(id).clone(),p=neck.attributes.position,col=[];
  for(let i=0;i<p.count;i++){
   const t=THREE.MathUtils.smoothstep(p.getY(i),1.51,1.615);
   p.setXYZ(i,p.getX(i)*(.98-.046*t),p.getY(i),p.getZ(i)*(.97-.06*t));
   const q=.91-.24*t;col.push(q,q*.93,q*.92);
  }
  neck.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const m=material.clone();m.vertexColors=true;
  const item=mesh(neck,m,parent);

  return item;
 }
 if(pieces.has(id))return mesh(pieces.get(id),material,parent)
 const positions=[],uv=[],indices=[];
 for(let j=0;j<rings.length;j++){const [y,rx,rz,z0=0]=rings[j];for(let i=0;i<=segments;i++){const a=i/segments*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),wrinkle=Math.sin(a*7+y*53)*Math.sin(y*43)*.0015;positions.push(Math.sign(ca)*Math.pow(Math.abs(ca),.85)*(rx+wrinkle),y,z0+Math.sign(sa)*Math.pow(Math.abs(sa),.85)*(rz+wrinkle));uv.push(i/segments,(y-rings[0][0])/(rings.at(-1)[0]-rings[0][0]));}}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;if(rings.at(-1)[0]>rings[0][0])indices.push(a,b,a+1,b,b+1,a+1);else indices.push(a,a+1,b,b,a+1,b+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return mesh(g,material,parent);
}
