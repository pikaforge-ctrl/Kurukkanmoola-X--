import * as T from 'three';

// Batch all silhouettes into one draw call. Recenter distant flocks individually.
export function createBirds(scene,height){
 const geo=new T.BufferGeometry(), xyz=[], colors=[], flock=[];
 const white=new T.Color(0xfff9e9), dark=new T.Color(0x252531), gold=new T.Color(0xf0a339);
 for(let k=0;k<4;k++){
  const group={x:null,z:null,k,birds:[]};
  flock.push(group);
  for(let j=0;j<5;j++){
   const parts=[], coat=k%2?dark:white;
   function face(a,b,c,color=coat){
    for(const v of [a,b,c]){
     parts.push(v); xyz.push(0,0,0); colors.push(color.r,color.g,color.b);
    }
   }
   const nose=[0,.09,.42], tail=[0,0,-.36], top=[0,.12,0], low=[0,-.09,0];
   for(const s of [-1,1]){
    const side=[s*.105,0,0],elbow=[s*.49,0,.18],back=[s*.48,0,-.17];
    face(nose,side,top);face(nose,low,side);face(side,tail,top);face(side,low,tail);
    face(nose,[s*.05,.15,.35],[0,.1,.64],gold);
    face(side,[s*.14,0,-.54],tail);
    face(top,elbow,back);face(top,back,tail);
    for(let i=0;i<5;i++){
     const tip=[s*(.99-i*.045),0,.1-i*.103];
     face(elbow,back,tip,coat);
     face(elbow,tip,[tip[0]*.97,0,tip[2]-.09],i>2?dark:coat);
    }
   }
   group.birds.push({j,parts});
  }
 }
 const pos=new T.Float32BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.name='Flying birds';mesh.frustumCulled=false;scene.add(mesh);
 return (t,eye)=>{
  let n=0;
  for(const g of flock){
   const k=g.k,r=32+k*7,a=t*(.21-k*.02)+k*1.57,sa=Math.sin(a),ca=Math.cos(a);
   if(g.x===null||Math.hypot(eye.x-g.x,eye.z-g.z)>125+k*14){
    g.x=eye.x;g.z=eye.z;g.y=null;
   }
   const cx=g.x+r*sa,cz=g.z-r*ca;
   const floor=Math.max(height(cx,cz),height(cx+ca*9,cz+sa*9))+12+k*3;
   g.y=Math.max(floor,(g.y??floor)-Math.max(0,t-(g.last??t))*3);g.last=t;
   for(const {j,parts} of g.birds){
    const phase=t*(12+k)+j*1.7, flap=.16+.65*Math.sin(phase)*Math.min(1,Math.max(0,1+2*Math.sin(t*1.4+j*.5)));
    const lateral=(j%2?1:-1)*Math.ceil(j/2)*2.5, lag=j*1.35;
    const x=cx-ca*lag-sa*lateral,z=cz-sa*lag+ca*lateral,y=g.y+Math.sin(t+j)*.55;
    const c=Math.cos(flap),h=Math.sin(flap);
    for(const [u,v,w] of parts){
     const wing=Math.abs(u)>.3, dx=wing?u*c:u;
     pos.setXYZ(n++,x-sa*dx+ca*w,y+v+dx*.13+(wing?Math.abs(u)*h:0),z+ca*dx+sa*w);
    }
   }
  }
  pos.needsUpdate=true;
 };
}


