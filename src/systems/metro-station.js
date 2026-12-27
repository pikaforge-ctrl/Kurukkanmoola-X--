import * as T from 'three';

export function buildMetroStation({person,frame,station,instance,materials, surfaceHeight,collision,field,scene}){
 const {concrete,steel,trim,bodyPlaceholder}=materials;
 const origin=frame.p.clone(),right=frame.right.clone(),forward=frame.forward.clone();
 right.y=0;right.normalize();forward.y=0;forward.normalize();
 const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,new T.Vector3(0,1,0),forward));
 const details=new T.Group();scene.add(details);
 const glass=new T.MeshStandardMaterial({color:'#6dcad0',transparent:true,opacity:.21,side:T.DoubleSide,depthWrite:false,roughness:.21});
 const navy=new T.MeshStandardMaterial({color:'#12345a'});
 const wood=new T.MeshStandardMaterial({color:'#bd804c'});
 const tile=new T.MeshStandardMaterial({color:'#d2d1ca',roughness:.3});
 const glow=new T.MeshBasicMaterial({color:'#ffebbf'});
 const blue=new T.MeshStandardMaterial({color:'#0959ad'});
 const white=new T.MeshStandardMaterial({color:'#d8dedc',roughness:.76});
 const led=new T.MeshBasicMaterial({color:'#e1fff4'});
 const access=new Map();
 const pos=(x,y,z)=>origin.clone().addScaledVector(right,x).addScaledVector(forward,z).add(new T.Vector3(0,y,0));
 function box(m,x,y,z,w,h,d,q=rot){instance(m,pos(x,y,z),[w,h,d],q);}
 function local(x,z){const v=new T.Vector3(x-origin.x,0,z-origin.z);return {x:v.dot(right),z:v.dot(forward)};}
 function ground(x,z){const p=pos(x,0,z);return surfaceHeight(p.x,p.z)-origin.y;}
 // Concourse and two outer platforms, with open track slots.
 box(concrete,0,-6.35,0,44,.7,48);
 for(const side of [-1,1]){
  box(concrete,side*6.15,.40,0,4.1,.7,46);
  box(trim,side*4.35,.77,0,.35,.06,45);
  box(concrete,side*9.5,.40,17,3,.7,12);
  // Stairs from concourse to each platform, with a continuous walking ramp.
  for(let i=0;i<34;i++){
   const z=-15+(i+.5)*.8,y=-6+(i+1)*6.75/34;
   box(white,side*9.5,y-.12,z,2.6,.24,.82);
   box(trim,side*9.5,y+.01,z-.35,2.55,.025,.07);
  }
  // Open the side wall only at the lift bridge and enclose its outer edge.
  for(const [start,end] of [[-23,-18],[-12,23]]){
   const z=(start+end)/2,len=end-start;
   box(glass,side*10.83,4.68,z,.095,7.85,len);
   box(steel,side*10.83,4.6,z,.14,.12,len);
   box(white,side*10.83,1.2,z,.21,.9,len);
   box(steel,side*10.83,1.88,z,.1,.08,len);
  }
  for(const z of [-17.92,-12.08]){
   box(glass,side*16.4,1.35,z,11.2,1.2,.1);
   box(steel,side*16.4,1.99,z,11.2,.09,.12);
  }
  box(glass,side*21.91,1.35,-15,.1,1.2,6);
  box(steel,side*21.91,1.99,-15,.12,.09,6);
  // Glazed concourse walls and roof supports.
  for(let z=-22;z<=22;z+=4){
   box(glass,side*21.8,-3.2,z,.09,5.1,4);
   box(white,side*22,-3.1,z-1.95,.22,5.8,.22);
   box(steel,side*10.7,4.2,z,.22,7,.22);
  }
  for(const end of [-1,1]){
   box(glass,side*7.5,2.02,end*22.92,6.65,2.55,.08);
   box(steel,side*7.5,3.33,end*22.92,6.65,.1,.14);
  }
  // Roadside access with a stair flight and adjacent escalator.
  // Choose the clearer end of each side for street access.
  function candidate(dir){
   const landingX=side*([5,6].includes(station.index)?14:16);
   let run=31,rise,g;
   for(let i=0;i<6;i++){
    g=ground(landingX,dir*(24+run));rise=Math.max(1,-6-g);run=Math.max(12,rise*1.9);
   }
   // The shoreline ground can change faster than the staircase slope.
   // Solve for the landing instead of oscillating between hill and river.
   if(Math.abs(ground(landingX,dir*(24+run))-g)>.15){
    let lo=12,hi=150;
    for(let i=0;i<16;i++){
     run=(lo+hi)/2;g=ground(landingX,dir*(24+run));rise=Math.max(1,-6-g);
     if(run<rise*1.9)lo=run;else hi=run;
    }
   }
   let cost=0;
   for(let d=0;d<=run;d+=3){
    const p=pos(side*16,0,dir*(24+d));
    if(collision.circleHits(p.x,p.z,5))cost+=10;
    if(field&&field.clearance(p.x,p.z)<5)cost+=5;
   }
   return {dir,g,rise,run,cost};
  }
  const a=candidate(-1),b=candidate(1),chosen=[5,6].includes(station.index)?b:a.cost<=b.cost?a:b;
  access.set(side,chosen);
  const {g,rise,run,dir}=chosen;
  const stairZ=d=>dir*(24+run-d);
  // Inclined roof and continuous glass walls share the stair endpoints.
  const pitch=rot.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),dir*Math.atan2(rise,run)));
  const mid=stairZ(run/2),cy=g+rise/2,length=Math.hypot(run,rise);
  box(white,side*16,cy+4.4,mid,7.8,.18,length+.18,pitch);
  box(steel,side*16,cy-.29,mid,7,.24,length,pitch);
  for(let j=-10;j<=10;j++)box(white,side*16+j*.36,cy+4.54,mid,.066,.11,length,pitch);
  for(const x of [12.55,15.4,17.4,19.45]){
   box(steel,side*x,cy+1,mid,.11,.12,length,pitch);
   if(x>13&&x<19)continue;
   box(blue,side*x,cy+4.4,mid,.93,.28,length+.16,pitch);
   box(navy,side*x,cy-.05,mid,.19,.38,length,pitch);
   box(glow,side*(x<13?13.9:18),cy+4.24,mid,.13,.05,length,pitch);
   const vertices=[pos(side*x,g-.1,stairZ(0)),pos(side*x,-6.1,stairZ(run)),pos(side*x,-1.6,stairZ(run)),pos(side*x,g+4.4,stairZ(0))];
   const pane=new T.BufferGeometry().setFromPoints(vertices);pane.setIndex([0,1,2,0,2,3]);pane.computeVertexNormals();
   scene.add(new T.Mesh(pane,glass));
   const bays=Math.ceil(run/3);
   for(let i=0;i<=bays;i++)box(steel,side*x,g+rise*i/bays+2.14,stairZ(i*run/bays),.15,4.5,.15);
  }
  const steps=Math.ceil(rise/.2);
  for(let i=0;i<steps;i++){
   const z=stairZ((i+.5)*run/steps),y=g+(i+1)*rise/steps;
   box(white,side*14,y-.14,z,2.6,.28,run/steps+.03);
   box(steel,side*16.4,y-.14,z,1.55,.28,run/steps+.03);
   box(steel,side*18.4,y-.14,z,1.55,.28,run/steps+.03);
   box(trim,side*16.4,y+.01,z-dir*run/steps/2,1.5,.025,.05);
   box(trim,side*18.4,y+.01,z-dir*run/steps/2,1.5,.025,.05);
   box(trim,side*14,y+.012,z-dir*run/steps/2,2.55,.025,.07);
  }
  for(const x of [side*12.6,side*15.4,side*19.4]){
   for(let i=0;i<steps;i+=5){
    const z=stairZ((i+.5)*run/steps),y=g+(i+1)*rise/steps;
    box(steel,x,y+.5,z,.09,1,.28);
   }
  }
  box(concrete,side*15,.4,-15,14,.7,6);
  // Lift shaft and landing doors at ground, concourse and platform.
  const gx=side*20,gz=-18,gy=ground(gx,gz);
  box(white,gx,(gy+1)/2,gz,2.8,1-gy,3.5);
  box(glass,gx, (gy+1)/2,gz+1.78,2.3,1-gy,.12);
  for(const y of [gy,-6,.75])box(steel,gx,y+1.2,gz+1.86,1.8,2.4,.12);
  // Pillars placed away from roads and existing solids.
  for(const z of [-20,20]){
   const p=pos(side*18,0,z),g=ground(side*18,z);
   if((!field||field.clearance(p.x,p.z)>3)&&!collision.circleHits(p.x,p.z,1.4)){
    box(concrete,side*18,(g-6)/2,z,2,-6-g,2);
    collision.add({x:p.x,z:p.z,w:2,d:2,baseY:origin.y+g,height:Math.max(0,-6-g),kind:'metro-pier'});
   }
  }
 }

 // First floor. Keep the two platform stairwells open.
 for(const end of [-1,1]){
  for(const side of [-1,1]){
   const open=access.get(side).dir===end;
   for(const [left,rightEdge] of (open?[[0,12.5],[19.5,22]]:[[0,22]])){
    const x=side*(left+rightEdge)/2,w=rightEdge-left,z=end*23.93;
    box(white,x,-5.5,z,w,1,.2);
    box(glass,x,-3.15,z,w,3.7,.07);
    box(white,x,-.84,z,w,1.04,.23);
    for(let i=0;i<=Math.ceil(w/3);i++)box(steel,side*(left+i*w/Math.ceil(w/3)),-3.1,z,.12,5.8,.15);
   }
   if(open)box(white,side*16,-1,end*23.93,7,1.35,.28);
  }
 }
 for(const side of [-1,1]){
  box(white,side*21.8,-5.55,0,.25,.95,48);
  box(steel,side*21.8,-3.1,0,.15,.09,48);
  box(tile,side*14.95,-.57,0,8.1,.27,48);
  box(tile,side*9.5,-.57,18.15,3,.27,11.7);
  box(tile,side*9.5,-.57,-19.5,3,.27,9);
  box(tile,side*6.8,-.57,0,2.4,.27,48);
  for(const x of [8.17,10.85])beam(steel,[side*x,-5,-15],[side*x,1.75,12.2],.1);
  for(let z=-14;z<13;z+=2)for(const x of [8.17,10.85])box(steel,side*x,-5.5+(z+15)*6.75/27.2,z,.07,1,.07);
  for(const z of [-10,10]){
   box(white,side*13,-3.3,z,.94,5.4,.94);
   box(bodyPlaceholder,side*13,-5.1,z,1,1.8,1);
   box(bodyPlaceholder,side*13,-3.94,z,1,.15,1);
   box(steel,side*19,-5.56,z,.7,.2,4);
   box(steel,side*19.34,-5.17,z,.12,.8,4);
   for(const k of [-1,1])box(steel,side*19,-5.8,z+k*1.65,.5,.4,.14);
  }
  for(let z=-22;z<=22;z+=4)for(const x of [6.7,13.6,18.6])box(glow,side*x,-.76,z,1.85,.07,.19);
  for(let i=0;i<9;i++)box(wood,side*(3.3+i*.205),-1.69,0,.14,.2,48);
  box(glow,side*3.12,-1.73,0,.095,.08,48);
  box(trim,side*16,-5.96,0,.29,.025,48);
  for(const end of [-1,1]){
   box(trim,side*8,-5.96,end*6,16,.025,.28);
   box(trim,side*6,-5.96,end*3,.27,.024,6);
  }
 }
 box(navy,0,-1.55,0,11.2,.15,48);
 for(let z=-22;z<=22;z+=4)box(glow,0,-1.67,z,4.6,.07,.18);
 box(tile,0,-6,0,43.6,.045,47.9);
 for(let i=-23;i<=23;i++){
  box(concrete,0,-5.975,i,43.6,.009,.014);
  if(Math.abs(i)<=21)box(concrete,i,-5.975,0,.014,.009,47.9);
 }
 // Two service windows. Both approaches lead to the same ticket office.
 box(bodyPlaceholder,0,-5.5,0,6,1,3);
 box(wood,0,-4.05,0,5.9,2,.12);
 box(navy,0,-2.94,0,6.4,.77,3.6);
 for(const side of [-1,1]){
  for(const x of [-1.5,1.5])sign('0'+(x<0?1:2),x,-3.64,side*1.57,.52,.35,side<0);
  box(glass,side*2.93,-4.25,0,.09,1.72,3);
  box(steel,0,-4.98,side*1.45,6.3,.14,.62);
  box(glass,0,-4.04,side*1.53,6,1.36,.04);
  for(const x of [-3,0,3])box(steel,x,-4.1,side*1.5,.095,1.75,.11);
  box(glow,0,-3.35,side*1.66,6.2,.06,.1);
  sign('KMMR    /    TICKETS',0,-2.94,side*1.82,6.3,.75,side<0);
  for(const x of [-1.5,1.5]){
   const clerk=person('resident',x<0);clerk.position.copy(pos(x,-6,side*.86));clerk.quaternion.copy(rot);
   if(side>0)clerk.rotateY(Math.PI);details.add(clerk);
   box(navy,x+.51,-4.69,side*1.42,.47,.36,.1);
   box(steel,x+.51,-4.85,side*1.42,.1,.18,.12);
  }
  for(const x of [-2.8,0,2.8]){
   for(const z of [2,4.35]){
    box(steel,x,-5.52,side*z,.065,.96,.065);
    box(steel,x,-5.94,side*z,.34,.07,.34);
   }
   box(bodyPlaceholder,x,-5.17,side*3.17,.055,.105,2.35);
  }
  for(let i=0;i<4;i++){
   const x=side*(4.03+i*1.24);
   box(steel,x,-5.47,0,.38,1.04,1.42);
   box(navy,x,-4.94,0,.32,.06,.65);
   box(led,x,-4.9,0,.19,.035,.22);
   if(i<3)box(glass,x+side*.62,-5.36,0,.84,.65,.05);
  }
  const x=side*5.9;
  sign('P'+(side>0?1:2)+'   •   PLATFORM',x,-2.85,0,4,.62);
  for(const dx of [-1.6,1.6])box(steel,x+dx,-2.05,0,.05,1.55,.05);
  for(const z of [-.7,.7]){
   box(steel,side*12,-5, z,1,2,1.2);
   box(navy,side*12.52,-4.76,z,.08,.91,1);
   box(led,side*12.57,-4.72,z,.04,.62,.78);
   box(navy,side*12.53,-5.5,z,.07,.11,.53);
  }
  sign('TICKETS',side*12,-3.75,0,2.7,.5);
  for(const z of [-7,7]){
   box(steel,side*19,-5.71,z,.68,.55,.68);
   for(let i=-2;i<=2;i++)beam(bodyPlaceholder,[side*19,-5.47,z],[side*19+i*.21,-4.44+Math.cos(i)*.25,z+Math.sin(i*2)*.4],.17);
  }
  for(const z of [-16,16]){
   sign('TICKETS   /   CENTRE',side*16,-2.62,z,4.8,.7);
   for(const dx of [-2,2])box(steel,side*16+dx,-1.44,z,.05,1.7,.05);
  }
 }
 function atCounter(l){
  return (Math.abs(l.x)<3.35&&Math.abs(l.z)>1.5&&Math.abs(l.z)<4.9)||
   (Math.abs(l.x)>12.5&&Math.abs(l.x)<15.2&&Math.abs(l.z)<1.6);
 }
 function blocks(x,z,y,r){
  const l=local(x,z),ax=Math.abs(l.x),az=Math.abs(l.z),h=y-origin.y;
  const a=access.get(l.x<0?-1:1),d=l.z*a.dir-24;
  if(d>0&&d<a.run&&Math.abs(h-(a.g+a.rise*(1-d/a.run)))<1)
   return Math.abs(Math.abs(ax-16)-3.45)<r+.08;
  if(Math.abs(h-.93)<.95){
   if(ax>10.8&&ax<22.5&&(Math.abs(l.z+15)>3-r||ax>21.8-r))return true;
   if(ax>=4&&ax<=11&&az>22.8-r)return true;
  }
  if(Math.abs(h+6)>1)return false;
  if(Math.abs(ax-21.8)<r+.15&&az<24)return true;
  if(Math.abs(az-24)<r+.12&&(l.z*a.dir<0||Math.abs(ax-16)>3.45-r)&&ax<22)return true;
  if(ax<3.1+r&&az<1.68+r||Math.abs(ax-12)<.55+r&&az<1.3+r)return true;
  if(az<.71+r&&[4.03,5.27,6.51,7.75].some(v=>Math.abs(ax-v)<.19+r))return true;
  return Math.abs(ax-13)<.5+r&&Math.abs(az-10)<.5+r;
 }

 // Concrete façade, diagonal bracing and covered street portals.
 function beam(m,a,b,width){
  const av=pos(...a),bv=pos(...b),v=bv.clone().sub(av);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());
  instance(v.length()>0?m:steel,av.addScaledVector(v,.5),[width,v.length(),width],q);
 }
 for(const side of [-1,1]){
  for(let z=-20;z<20;z+=10){
   beam(white,[side*22,-6,z],[side*22,-.6,z+5],.36);
   beam(white,[side*22,-.6,z+5],[side*22,-6,z+10],.36);
  }
  const {g,run,dir}=access.get(side),entryZ=dir*(24+run);
  box(tile,side*16,g-.11,entryZ+dir*2.3,8,.25,4.6);
  box(white,side*16,g+4.4,entryZ+dir*1.9,8,.3,4);
  box(blue,side*16,g+4.57,entryZ+dir*1.9,8.1,.12,4.1);
  for(const x of [12.3,19.7])box(white,side*x,g+2.25,entryZ+dir*3.45,.35,4.5,.35);
  box(glow,side*16,g+4.19,entryZ+dir*2,5,.06,.35);
  sign('KMMR  ·  ENTRANCE '+(side<0?'A':'B'),side*16,g+4.68,entryZ+dir*3.99,8,1.3,dir<0);
  for(let j=1;j<=4;j++){
   const z=dir*(24+run*(1-j/5)),y=g+(-6-g)*j/5;
   for(const x of [side*13,side*19]){
    const p=pos(x,0,z),base=surfaceHeight(p.x,p.z)-origin.y;
    if(y>base&&(!field||field.clearance(p.x,p.z)>2)&&!collision.circleHits(p.x,p.z,1)){
     box(white,x,(base+y)/2,z,.55,y-base,.55);
    }
   }
  }

 }
 // Covered bridge roof and arched steel canopy over both tracks.
 for(const side of [-1,1])box(white,side*17,-.55,0,10,.3,48);
 for(let k=0;k<16;k++){
  const x0=-12+k*1.5,x1=x0+1.5,h=x=>7.6+2.2*(1-(x/12)**2);
  const angle=Math.atan2(h(x1)-h(x0),1.5);
  const q=rot.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle));
  box(bodyPlaceholder,(x0+x1)/2,(h(x0)+h(x1))/2,0,1.56,.18,48,q);
  for(const z of [-22,-11,0,11,22])box(steel,(x0+x1)/2,(h(x0)+h(x1))/2-.22,z,1.56,.14,.17,q);
 }
 for(let z=-20;z<=20;z+=5){
  for(const side of [-1,1])box(led,side*6,6.8,z,.25,.06,2.6);
 }

 function sign(text,x,y,z,w,h,reverse=false){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=160;
  const ctx=canvas.getContext('2d');ctx.fillStyle=text.includes("ENTRANCE")?"#074891":"#10223c";ctx.fillRect(0,0,768,160);
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font=h>.5?'bold 60px Arial':'bold 95px Arial';ctx.fillText(text,384,102,715);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.FrontSide}));
  mesh.position.copy(pos(x,y,z));mesh.quaternion.copy(rot);if(reverse)mesh.rotateY(Math.PI);scene.add(mesh);
  const back=mesh.clone();back.rotateY(Math.PI);back.translateZ(.012);scene.add(back);
  return tex;
 }
 const boards=[];
 function display(rows,loads){
  for(const tex of boards){
   const c=tex.image.getContext('2d');
   c.fillStyle='#071b2c';c.fillRect(0,0,768,384);
   c.textAlign='left';c.font='bold 32px Arial';c.fillStyle='#61e8d0';
   c.fillText(station.name.toUpperCase()+'   /   KMMR',24,44,720);
   c.font='bold 23px Arial';c.fillStyle='#adcadb';
   const columns=[24,170,338,614];
   const print=(values,y)=>values.forEach((v,i)=>c.fillText(v,columns[i],y));
   print(['TRAIN','PLATFORM','TIME  (MIN:SEC)','RIDERS'],92);
   rows.forEach(({train,boarding,seconds},i)=>{
    c.fillStyle=i%2?'#102d43':'#0c2437';c.fillRect(0,108+i*68,768,66);
    c.fillStyle=boarding?'#62efb3':'#ffca67';c.font='bold 32px monospace';
    const clock=[Math.floor(seconds/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':');
    print(['M0'+(train+1),'P'+(train%2+1),(boarding?'DEP ':'ARR ')+clock,String(loads[train])],152+i*68);
   });
   tex.needsUpdate=true;
  }
 }
 for(const side of [-1,1]){
  const tex=sign('',side*6.2,3.95,6,3.9,1.95);
  tex.image.height=384;boards.push(tex);
  for(const dx of [-1,1])box(steel,side*6.2+dx,6.8,6,.055,3.8,.055);
  box(concrete,side*3.8,.63,0,.6,.24,1.8);
 }
 for(const end of [-1,1])sign(station.name.toUpperCase()+'  ·  METRO',0,-3,end*24.12,15,2,end<0);
 for(const side of [-1,1]){
  sign('PLATFORM '+(side>0?1:2),side*6,4,22,4,1);
  for(const x of [5,7])box(steel,side*x,6.77,22,.055,4.6,.055);
 }
 const main=access.get(1),entrancePos=pos(14,0,main.dir*(26+main.run));
 const entrance={x:entrancePos.x,z:entrancePos.z,y:surfaceHeight(entrancePos.x,entrancePos.z)};
 function floorAt(x,z,y){
  const l=local(x,z),ax=Math.abs(l.x);
  const ys=[];
  if(ax<=22&&l.z>=-24&&l.z<=24)ys.push(-6);
  if(ax>=3.5&&ax<=4.1&&Math.abs(l.z)<=.9)ys.push(.75);
  if(ax>=4.1&&ax<=8.2&&Math.abs(l.z)<=23)ys.push(.75);
  if(ax>=8&&ax<=11.1&&l.z>=-15&&l.z<=12.2)ys.push(-6+(l.z+15)/27*6.75);
  if(ax>=8&&ax<=22&&l.z>=-18&&l.z<=-12)ys.push(.75);
  if(ax>=8&&ax<=11.1&&l.z>=12&&l.z<=23)ys.push(.75);
  const ac=access.get(l.x<0?-1:1);
  if(ac&&ax>=12.5&&ax<=19.5&&l.z*ac.dir>=24&&l.z*ac.dir<=24+ac.run)
   ys.push(ac.g+(1-(l.z*ac.dir-24)/ac.run)*(-6-ac.g));
  const max=ys.filter(v=>origin.y+v<=y+.75).sort((a,b)=>b-a)[0];
  return max===undefined?-Infinity:origin.y+max;
 }
 function liftAt(p){
  const l=local(p.x,p.z),side=l.x<0?-1:1,g=origin.y+ground(side*20,-18);
  const levels=[g,origin.y-6,origin.y+.75];
  if(Math.hypot(l.x-side*20,l.z+15)>3)return null;
  const floor=levels.findIndex(y=>Math.abs(p.y-y-.18)<1);
  return floor<0?null:{floor,levels,position:y=>pos(side*20,y-origin.y,-15)};
 }
 function escalatorAt(p){
  const l=local(p.x,p.z),ac=access.get(l.x<0?-1:1);
  if(!ac||l.z*ac.dir<24||l.z*ac.dir>24+ac.run)return null;
  const y=ac.g+(1-(l.z*ac.dir-24)/ac.run)*(-6-ac.g);
  if(Math.abs(p.y-origin.y-y-.18)>1.2)return null;
  const dx=Math.abs(l.x)-16.4,dx2=Math.abs(l.x)-18.4;
  if(Math.abs(dx)> .72&&Math.abs(dx2)> .72)return null;
  const up=Math.abs(dx)<Math.abs(dx2);
  return forward.clone().multiplyScalar((up?-1:1)*ac.dir);
 }
 return {display,details,blocks,atCounter,entrance,floorAt,liftAt,local,pos,origin,escalatorAt,access};
}


