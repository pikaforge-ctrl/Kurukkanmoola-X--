import * as T from 'three';
export const plantations=[[-2900, 1130, 330, 240, .42], [-1750, 1460, 280, 230, -.3], [-3350, 400, 300, 260, .1], [1750, -1750, 260, 220, .6]];
export function fenceEstates(root,collision,W,field,railway){
  const cube=new T.BoxGeometry(), wood=new T.MeshStandardMaterial({color:0x916542,roughness:.93});
  for(const [cx,cz,w,d,angle] of plantations){
    const c=Math.cos(angle),s=Math.sin(angle), parts=[], posts=new Set();
    function point(i,j){
      const x=cx+i*c-j*s,z=cz+i*s+j*c;
      return new T.Vector3(x,W.terrainHeight(x,z),z);
    }
    function beam(a,b,width,height){
      const delta=b.clone().sub(a);
      parts.push(new T.Matrix4().compose(a.clone().lerp(b,.5),
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),delta.clone().normalize()),
        new T.Vector3(width,height,delta.length)));
    }
    const up=y=>new T.Vector3(0,y,0);
    function post(p){
      const key=p.x.toFixed(3)+','+p.z.toFixed(3);
      if(posts.has(key))return;
      posts.add(key);
      beam(p.clone().sub(up(.28)),p.clone().add(up(1.62)),.19,.19);
    }
    const X=w/2+2,Z=d/2+2;
    for(const side of [-1,1])for(const horizontal of [true,false]){
      const half=horizontal?X:Z,n=2*Math.ceil(half/3.5);
      const at=k=>horizontal?point(half*(2*k/n-1),side*Z):point(side*X,half*(2*k/n-1));
      for(let k=0;k<n;k++){
        if(horizontal && side===-1 && Math.abs(k+.5-n/2)<1)continue;
        const a=at(k),b=at(k+1),m=at(k+.5);
        if([a,m,b].some(({x,z})=>field.clearance(x,z)<2.5 || railway.excludesVegetation(x,z) ||
          W.waterInfo(x,z).distance<2 || collision.circleHits(x,z,.24,-Infinity,Infinity,['wall','tree'])))continue;
        post(a);post(b);
        for(const h of [.45,.93,1.41])beam(a.clone().add(up(h)),b.clone().add(up(h)),.105,.14);
        collision.add({x:m.x,z:m.z,w:.19,d:Math.hypot(b.x-a.x,b.z-a.z)+.12,
          rot:Math.atan2(b.x-a.x,b.z-a.z),baseY:Math.min(a.y,b.y)-.2,height:1.82+Math.abs(a.y-b.y),kind:'wall'});
      }
    }
    if(!parts.length)continue;
    const mesh=new T.InstancedMesh(cube,wood,parts.length);
    parts.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.name='Rubber estate fence';mesh.receiveShadow=true;root.add(mesh);
  }
}
