import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mesh,sphere,beam,mat,materials as M} from './materials.js';
let headGeometry;
const maps=[];
export function fabric(m,i){
 m.map=maps[i];m.color.multiplyScalar([3.3,4,.77,2][i]);m.bumpMap=m.map;m.bumpScale=.00065;return m;
}
export async function initializePeople(){
 const loader=new THREE.TextureLoader();
 const cloth=await loader.loadAsync('./assets/weave.png');
 for(let i=0;i<4;i++){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');ctx.drawImage(cloth.image,0,0,1024,1024);
  if(i<2){ctx.fillStyle=i?'rgba(123,123,123,.61)':'rgba(141,141,141,.62)';ctx.fillRect(0,0,1024,1024);}
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.offset.set(.012+i%2*.5,.012+(i<2?.5:0));t.repeat.set(.476,.476);t.needsUpdate=true;maps.push(t);
 }
 const gltf=await new GLTFLoader().loadAsync('./assets/models/traveller-head.glb');gltf.scene.traverse(o=>{if(o.isMesh&&!headGeometry)headGeometry=o.geometry;});if(!headGeometry)throw new Error('Head model contains no mesh');

}
export function detailedHead(body,skin,hair,female,v,covered,look={}){
 const id=(female?1:0)+(v>0&&v%5!==4&&!(female&&v===1)?2:0);
 const parent=new THREE.Group();body.add(parent);
 parent.scale.set(female?1.068:1.025,.88,.9);parent.position.set(0,.101,.018);
 const face=skin.clone();face.vertexColors=true;face.roughness=.68;
 const head=headGeometry.clone(),pos=head.attributes.position,colors=[];
 const dark=mat('#211913'),white=mat('#e5dace',.4),iris=mat('#382113',.3);
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),a=Math.abs(x),y=pos.getY(i),z=pos.getZ(i);
  const spot=(u,h,w,r)=>Math.exp(-(((a-u)/w)**2+((y-h)/r)**2));
  const eye=spot(.035,1.79,.024,.017),cheek=spot(.05,1.75,.025,.031);
  const lip=spot(.009,1.71,.019,.009);
  let shade=1;
  if(z<-.065){
   shade-=.32*eye+.52*spot(.012,1.736,.006,.004)+.45*spot(.002,1.709,.026,.002);
   if(!female){
    const edge=1.69+.05*(a/.08)**2;
    shade-=.61*THREE.MathUtils.smoothstep(edge-y,-.005,.009);
    shade-=.64*spot(.012,1.721-.15*a,.019,.005);
   }
   pos.setZ(i,z+(female?.004*spot(0,1.748,.023,.023):-.003*spot(.032,1.812,.035,.014)));
  }
  if(y<1.68&&z>-.052)pos.setY(i,Math.max(y,1.664));
  if(y<1.68&&z>-.052)pos.setZ(i,z*.73);pos.setX(i,x*(1+(id>1?.052:0)-(female?.09:0)*spot(.04,1.69,.05,.055)));
  if(!(a>.078&&y<1.811&&z<.032)&&y>1.853-.156*THREE.MathUtils.smoothstep(z,-.094,.036))shade=.026;
  colors.push(shade*(1+.05*cheek),shade*(1-.45*lip-.08*cheek),shade*(1-.22*lip));
 }
 head.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));head.computeVertexNormals();mesh(head,face,parent);
 for(const side of [-1,1]){
  const first=parent.children.length, x=.0356*side;
  sphere(parent,x,1.79,-.096,.017,.014,.016,white);
  sphere(parent,x,1.79,-.111,.0072,.0072,.0018,iris);
  sphere(parent,x,1.79,-.1126,.0033,.0033,.0007,M.black);
  sphere(parent,x+.002,1.792,-.1133,.0009,.0009,.0004,M.white);
  const eyes=parent.children.slice(first), brows=[];
  
  for(let j=0;j<9;j++){
   const brow=t=>[side*(.015+.047*t),1.806+.006*Math.sin(t*2.9),-.129+.021*t*t];
   const b=beam(parent,brow(j/9),brow((j+1)/9),(.0032-.002*j/9)*(female?.76:1),dark); brows.push(b);
  }
  const joint=(parts,y)=>{
   const group=new THREE.Group();parent.add(group);group.position.set(x,y,0);
   for(const part of parts){group.add(part);part.position.sub(group.position)}
   (body.faceParts??=[]).push(group);return group;
  };
  const eye=joint(eyes,1.79), browGroup=joint(brows,1.806);
  (body.expressions??=[]).push((blink,mood)=>{
   eye.scale.y=blink;
   browGroup.position.y=1.806+(mood==='fear'?.007:mood==='happy'?.003:0);
   browGroup.rotation.z=mood==='anger'?side*.21:0;
  });
 }
 hair.color.set(0xcacaca);fabric(hair,2);
 const cap=headGeometry.clone(),p=cap.attributes.position,idx=cap.index,out=[];
 for(let i=0;i<idx.count;i+=3){
  const tri=[0,1,2].map(k=>idx.getX(i+k));
  if(tri.every(j=>!(Math.abs(p.getX(j))>.078&&p.getY(j)<1.818)&&p.getY(j)>1.855-.156*THREE.MathUtils.smoothstep(p.getZ(j),-.084,.016)))out.push(...tri);
 }
 cap.setIndex(out);
 const uv=new THREE.BufferAttribute(new Float32Array(p.count*2),2);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=covered?.003:.009+.003*Math.sin(x*240+z*50);
  p.setXYZ(i,x*1.04,y+w,z*1.08);
  uv.setXY(i,.5+x*4.5,Math.min(.99,Math.max(.01,(y-1.69)*3.85)));
 }
 cap.setAttribute('uv',uv);mesh(cap,hair,parent);
 if(look.shades){
  const lens=mat('#182129',.22);
  for(const side of [-1,1]){
   sphere(parent,.037*side,1.79,-.131,.036,.023,.008,lens).rotation.y=-side*.18;
   beam(parent,[.069*side,1.798,-.126],[.088*side,1.79,0],.003,dark);
  }
  beam(parent,[-.015,1.795,-.136],[.015,1.795,-.136],.003,dark);
 }
 if(look.hair==='Waves')for(let i=-4;i<=4;i++)
  sphere(parent,i*.018,1.893-.003*i*i,-.04,.026,.049,.078-.001*i*i,hair).rotation.z=.42;
 if(look.hair==='Bun')sphere(parent,0,1.843,.114,.061,.062,.055,hair);
 if(look.hair==='Ponytail'||(!look.hair&&female)){
  sphere(parent,0,1.792,.066,.083,.115,.058,hair);
  sphere(parent,0,1.698,.119,.052,v%3?.124:.058,.052,hair);
 }
 if(look.earrings??female){
  for(const side of [-1,1])sphere(parent,side*.091,1.738,-.002,.005,.008,.006,M.gold);
 }
}
export function garment(parent,rings,material,segments=24){
 const positions=[],uv=[],indices=[];
 for(let j=0;j<rings.length;j++){const [y,rx,rz,z0=0]=rings[j];for(let i=0;i<=segments;i++){const a=i/segments*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),wrinkle=Math.sin(a*7+y*53)*Math.sin(y*43)*.0015;positions.push(Math.sign(ca)*Math.pow(Math.abs(ca),.85)*(rx+wrinkle),y,z0+Math.sign(sa)*Math.pow(Math.abs(sa),.85)*(rz+wrinkle));uv.push(i/segments,(y-rings[0][0])/(rings.at(-1)[0]-rings[0][0]));}}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;if(rings.at(-1)[0]>rings[0][0])indices.push(a,b,a+1,b,b+1,a+1);else indices.push(a,a+1,b,b,a+1,b+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return mesh(g,material,parent);
}

