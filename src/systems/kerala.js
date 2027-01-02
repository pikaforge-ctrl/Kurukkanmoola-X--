import {openShop,food,diningRoom} from './dining.js';
import {shopAt,findShopEntry} from './shop-access.js';
import {shopping} from './shopping.js';
import {shopDisplays} from './shop-fit.js';
import {sheets} from '../vernacular.js';
import * as THREE from 'three';
import {roadChains,surfaceHeight} from '../world-layout.js';
import {createPerson} from '../entities.js';

const GOODS={ // shop: [Malayalam sign, goods as name:price]
  jewel:['ജ്വല്ലറി','Silver anklet:450,Gold coin:5000'],
  grocery:['പലചരക്ക് കട','Matta rice:60,Sugar:45,Banana chips:80'],super:['സൂപ്പർ മാർക്കറ്റ്','Coconut oil:220,Matta rice:60,Soap:35,Biscuits:30'],
  veg:['പച്ചക്കറി കട','Tapioca:30,Drumstick:40,Nendran banana:55'],fish:['മീൻ കട','Sardine:120,Mackerel:180'],meat:['ഇറച്ചി കട','Chicken:160,Beef:320'],
  restaurant:['ഹോട്ടൽ','Meals:70,Porotta and curry:90,Biryani:140'],textile:['വസ്ത്രാലയം','Mundu:250,Kasavu saree:1200,Shirt:450'],
  mobile:['മൊബൈൽ കട','Recharge:199,Charger:250,Earphones:300'],pharmacy:['മെഡിക്കൽ ഷോപ്പ്','Bandage:20,ORS:25'],
  hardware:['ഹാർഡ്‌വെയർ','Nails:40,Rope:90,Paint:380'],bakery:['ബേക്കറി','Puffs:15,Halwa:90,Lime juice:20'],tea:['ചായക്കട','Chaya:10,Pazhampori:12,Parippu vada:10']};

export function keralaTown({scene,world,player,spend,toast,view,camera,receive,paused}){
  // black-and-white kerb stones along town streets, never across a carriageway
  const stones=[[],[]];let n=0;
  for(const c of roadChains)for(let i=1;i<c.pts.length;i++){const [ax,az]=c.pts[i-1],[bx,bz]=c.pts[i],len=Math.hypot(bx-ax,bz-az);if(!len||Math.hypot(ax,az)>700)continue;
    const dx=(bx-ax)/len,dz=(bz-az)/len;
    for(let d=0;d<len;d+=1.2)for(const s of[-1,1]){const off=(c.width/2+.35)*s,x=ax+dx*d-dz*off,z=az+dz*d+dx*off;n++;
      if(world.field.clearance(x,z)>.2)stones[(d/1.2|0)%2].push([x,surfaceHeight(x,z)+.06,z,Math.atan2(dx,dz)]);}}
  const kerbGeo=new THREE.BoxGeometry(.28,.2,1.18),o=new THREE.Object3D();
  const kerbs=stones.map((list,k)=>{const m=new THREE.InstancedMesh(kerbGeo,new THREE.MeshLambertMaterial({map:sheets.cement,color:k?'#e4dccb':'#595755'}),list.length);
    list.forEach(([x,y,z,r],i)=>{o.position.set(x,y,z);o.rotation.y=r;o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.computeBoundingSphere();scene.add(m);return m;});

  // open-front Kerala shops: real 3D interiors at street level, walked into directly
  const cube=new THREE.BoxGeometry(),paint=new THREE.MeshStandardMaterial({roughness:.8,envMapIntensity:.24}),o3=new THREE.Object3D(),col=new THREE.Color();
  const shops=world.town.placed.map(openShop).filter(Boolean);
  const toWorld=(r,x,z)=>[r.x+x*Math.cos(r.rot)+z*Math.sin(r.rot),r.z-x*Math.sin(r.rot)+z*Math.cos(r.rot)];
  const toLocal=(r,x,z)=>{const dx=x-r.x,dz=z-r.z,c=Math.cos(r.rot),s=Math.sin(r.rot);return[dx*c-dz*s,dx*s+dz*c];};
  const colours=['#c0392b','#e0a526','#2e7d4f','#2b6ca3','#8e4b8a','#efe6cf'];
  const cyl=new THREE.CylinderGeometry(.5,.5,1,8),glow=new THREE.MeshBasicMaterial();
  const displays=Object.fromEntries(['produce','sundries','shutter','chaya','medical','snacks','teak','cement'].map(k=>[k,new THREE.MeshLambertMaterial({map:sheets[k],color:0xb9afa1})]));
  const canvasMat=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshLambertMaterial({map:t,emissiveMap:t,emissive:'#555555'});};
  const FONT='"Noto Sans Malayalam","Nirmala UI",sans-serif',signs=new Map(),plane=new THREE.PlaneGeometry(1,1);
  const signMat=k=>signs.get(k)||signs.set(k,canvasMat(512,128,(g,w,h)=>{g.fillStyle='#f7f5ee';g.fillRect(0,0,w,h);g.strokeStyle='#1d4e89';g.lineWidth=10;g.strokeRect(0,0,w,h);g.fillStyle='#c4161c';g.textAlign='center';g.font='800 62px '+FONT;g.fillText(GOODS[k][0],w/2,88,w-40);})).get(k);
  const calendar=canvasMat(128,192,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,128,192);g.fillStyle='#3d8fc4';g.fillRect(6,6,116,80);g.fillStyle='#2e7d32';g.fillRect(6,62,116,24);g.fillStyle='#b71c1c';g.font='700 18px '+FONT;g.fillText('കലണ്ടർ',30,108);g.font='12px sans-serif';for(let d=0;d<31;d++){g.fillStyle=d%7?'#222':'#c4161c';g.fillText(d+1,8+(d%7)*17,128+(d/7|0)*14);}});
  const floorMap=sheets.pavers.clone();floorMap.repeat.set(3,3);floorMap.needsUpdate=true;
  const tiles=new THREE.MeshStandardMaterial({map:floorMap,color:0xaa9881,roughness:.79,envMapIntensity:.23});
  const trimPaint=paint.clone();trimPaint.map=sheets.pavers;trimPaint.envMapIntensity=.3;
  // what each kind of shop stocks: [colours, bottle share, item width, item height]
  const RED=['#c62828','#f9a825','#2e7d32','#1565c0','#ef6c00','#f5f0dc'];
  const {fit,update:refreshStock}=shopDisplays(sheets.stockModels,scene);
  for(const r of shops){
    const {hw,hd,units}=r.info,boxes=[],stock=[],cans=[],lit=[],g=new THREE.Group();scene.add(g);r.mesh=g;
    for(const f of [...world.colliders])if(f.ref===r.type&&Math.hypot(f.cx-r.cx,f.cz-r.cz)<.1)world.collision.remove(f);
    const solid=(x,z,w,d)=>{const [wx,wz]=toWorld(r,x,z);world.collision.add({x:wx,z:wz,w,d,rot:r.rot,baseY:r.y,height:3,kind:'wall'});};
    const box=(x,y,z,w,h,d,c,solid,list=boxes)=>{list.push([x,y,z,w,h,d,c]);if(solid){const [wx,wz]=toWorld(r,x,z);world.collision.add({x:wx,z:wz,w,d,rot:r.rot,baseY:r.y,height:3,kind:'wall'});}};
    const flat=(mat,x,y,z,w,h,ry=0,rx=0)=>{const m=new THREE.Mesh(plane,mat),[wx,wz]=toWorld(r,x,z);m.position.set(wx,r.y+y,wz);m.rotation.set(rx,r.rot+ry,0,'YXZ');m.scale.set(w,h,1);m.receiveShadow=true;g.add(m);};
    box(0,.04,0,hw*2,.08,hd*2,'#5d443a');flat(tiles,0,.101,0,hw*2-.2,hd*2-.2,0,-Math.PI/2);
    box(0,2.97,0,hw*2-.1,.06,hd*2-.1,'#7a5638',false,lit);for(let z=-hd+.6;z<hd;z+=.9)box(0,2.92,z,hw*2-.2,.05,.09,'#4a2f1b',false,lit);
    box(0,1.5,-hd+.1,hw*2-.1,2.9,.12,'#ada795',true);for(const s of[-1,1])box(s*(hw-.08),1.5,0,.12,2.9,hd*2-.1,'#e8e2d0',true);
    if(r.type!=='teaShop')box(0,2.75,hd-.07,hw*2,.56,.1,'#efebdd');                                                   // closes the gap behind the sign boards
    units.forEach((u,n)=>{const x0=u.x0-.15,x1=u.x1+.15,w=x1-x0,mid=(x0+x1)/2;
      if(r.type==='shopHouse'&&Math.hypot(r.x,r.z*1.3)>=950&&!food(u)){
        solid(mid,0,w,hd*2);return;
      }
      if(n)box(x0,1.5,-.4,.14,2.9,hd*2-.8,'#e8e2d0',true);
      if(food(u)){
        const {cx,cz}=diningRoom(r,u,solid,box,lit);
        fit({u,r,kind:u.kind,x0,x1,hd,flat,box,cans,stock,lit,dining:{cx,cz}});
        return;
      }
      for(const x of[x0+.12,x1-.12])box(x,1.25,hd-.05,.18,2.4,.18,'#4a2a17',true);
      if(u.kind==='closed'){flat(displays.shutter,mid,1.21,hd-.11,w-.25,2.38);box(mid,1.3,hd-.2,w,2.6,.1,'#777777',true);return;}
      flat(signMat(u.kind),mid,2.56,-hd+.61,Math.min(w-.35,2.2),.48);
      for(const s of[-1,1])for(let k=0;k<3;k++)box(mid+s*(w/2-.28-k*.11),1.15,hd-.06-k*.02,.1,2.2,.06,k%2?'#1f5f8b':'#2a78a8');
      fit({u,r,kind:u.kind,x0,x1,hd,flat,box,cans,stock,lit});
    });
    for(const [geo,mat,list] of[[cube,paint,boxes],[cube,paint,stock],[cyl,paint,cans],[cube,glow,lit]]){if(!list.length)continue;const m=new THREE.InstancedMesh(geo,mat,list.length);
      list.forEach(([x,y,z,w,h,d,c],i)=>{const [wx,wz]=toWorld(r,x,z);o3.position.set(wx,r.y+y,wz);o3.rotation.set(0,r.rot,0);o3.scale.set(w,h,d);o3.updateMatrix();m.setMatrixAt(i,o3.matrix);m.setColorAt(i,col.set(c));});
      m.computeBoundingSphere();m.receiveShadow=true;if(list===stock||list===cans)(r.closeDetails??=[]).push(m);g.add(m);}
  }
  // town-only architecture: balconies, sunshades, potted plants, compound walls with gates, banana plants
  const trim=[],leaves=[];
  for(const r of world.town.placed){const {hw,hd,h=6}=r;if(!hw||Math.hypot(r.x,r.z*1.3)>=950||!/house|villa/i.test(r.type))continue;
    const add=(x,y,z,w,t,d,c,list=trim)=>{const [wx,wz]=toWorld(r,x,z);list.push([wx,r.y+y,wz,w,t,d,c,r.rot]);};
    if(r.type==='shopHouse'){const top=r.info.h-(r.info.tiled?2:1);
      if(Math.sin(r.x*.72+r.z*.52)<-.05)continue;
      for(let y=3.95;y<top-1;y+=3.3){add(0,y,hd+.45,hw*1.6,.14,.9,'#e9e5d8');add(0,y+1,hd+.86,hw*1.6,.07,.07,'#2b1d18');
        for(let x=-hw*.8;x<=hw*.8;x+=.22)add(x,y+.5,hd+.86,.035,.95,.035,'#2b1d18');
        add(-hw*.6,y+.25,hd+.6,.32,.34,.32,'#a4532f');add(-hw*.6,y+.65,hd+.6,.6,.5,.5,'#2f7d32',leaves);
        add(0,y+2.29,hd+.3,hw*1.8,.09,.65,r.x>0?'#92664d':'#817864');}
      continue;}
    if(world.town.gardenSpots.some(g=>Math.abs(g.x-r.x)<.1 && Math.abs(g.z-r.z)<.1))continue;
    const bx=hw+1.4,bz=hd+1.6;                                                                   // compound wall round a house
    for(const [x0,z0,x1,z1] of[[-bx,bz,-1.3,bz],[1.3,bz,bx,bz],[-bx,-bz,bx,-bz],[-bx,-bz,-bx,bz],[bx,-bz,bx,bz]]){
      const len=Math.hypot(x1-x0,z1-z0),n=Math.ceil(len/2);
      for(let i=0;i<n;i++){const t=(i+.5)/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,[wx,wz]=toWorld(r,x,z);
        if(world.field.clearance(wx,wz)<1.2||world.collision.circleHits(wx,wz,.5))continue;
        const along=z0===z1,w=along?len/n:.18,d=along?.18:len/n,y=surfaceHeight(wx,wz)-r.y;
        add(x,y+.6,z,w,1.3,d,'#e6e2d6');add(x,y+1.29,z,w+.06,.1,d+.06,'#8d8a82');
        world.collision.add({x:wx,z:wz,w,d,rot:r.rot,baseY:r.y,height:1.4,kind:'wall'});
        if(i===0&&!along)for(let k=0;k<6;k++)add(x+(x<0?.5:-.5)+Math.cos(k*1.05)*.45,y+1.7+(k%2)*.25,z+Math.sin(k*1.05)*.45,.95,.04,.34,k%2?'#4c9a2a':'#2f7d32',leaves);}}
  }
  const cells=new Map();for(const [list,geo] of[[trim,cube],[leaves,new THREE.SphereGeometry(.5,6,4)]]){const by=new Map();for(const it of list){const k=(it[0]/150|0)+':'+(it[2]/150|0);(by.get(k)||by.set(k,[]).get(k)).push(it);}
    for(const part of by.values()){const m=new THREE.InstancedMesh(geo,list===trim?trimPaint:paint,part.length);part.forEach(([x,y,z,w,h,d,c,rot],i)=>{o3.position.set(x,y,z);o3.rotation.set(0,rot,0);o3.scale.set(w,h,d);o3.updateMatrix();m.setMatrixAt(i,o3.matrix);m.setColorAt(i,col.set(c));});
      m.computeBoundingSphere();m.castShadow=m.receiveShadow=true;scene.add(m);cells.set(m,m.boundingSphere.center);}}
  const at=(x,z,y=null)=>shopAt(shops,x,z,y);
  // five shopkeepers and five customers, reused at the nearest shops
  const people=Array.from({length:10},(_,i)=>{const c=createPerson('vendor',i%2===0),m=c.mesh;m.visible=false;scene.add(m);return{m,c,t:i*3.7};});
  function crowd(dt,p){
    const nearby=shops.filter(r=>r.info.units.some(u=>u.kind!=='closed')&&Math.hypot(r.x-p.x,r.z-p.z)<90).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,5);
    people.forEach((g,i)=>{const r=nearby[i%5];g.m.visible=!!r;if(!r)return;g.t+=dt;
      const u=r.info.units.find(food)||r.info.units.find(u=>u.kind!=='closed'),hd=r.info.hd;let x=u.x0+.85,z=['restaurant','tea'].includes(u.kind)?-hd+.99:hd-3.1,yaw=0,speed=0;
      if(food(u)){x=u.x0+(u.kind==='restaurant'&&u.n===1?.79:1.45);z=-hd+(u.kind==='restaurant'?1.58:1.12);}
      if(i>=5){const k=g.t%20,out=hd+1.8,inz=hd-2,f=k<5?k/5:k<10?1:k<15?1-(k-10)/5:0;x=u.x0+Math.min(u.x1-u.x0-.47,Math.min(u.x1-u.x0-1.64,2.45)+.91);if(food(u))x=u.x0+2.23;z=out+(inz-out)*f;speed=k<5||(k>=10&&k<15)?(out-inz)/5:0;yaw=k<10?Math.PI:0;}
      const [wx,wz]=toWorld(r,x,z);g.m.position.set(wx,Math.max(r.y+.1,surfaceHeight(wx,wz)),wz);g.m.rotation.y=r.rot+yaw;g.c.animate(speed,g.t*2);});
  }
  const shoppingUI=shopping({scene,camera,models:sheets.stockModels,player,spend,receive,toast,goods:GOODS,refresh:refreshStock,paused})
  let before=false,last=performance.now()
  function doorway(){
    const p=player.position
    for(const r of shops){
      if(p.y>r.y+2.2||p.y<r.y-3||Math.hypot(p.x-r.x,p.z-r.z)>16)continue
      const [a,b]=toLocal(r,p.x,p.z)
      if(b<r.info.hd||b>r.info.hd+3)continue
      // E at the hotel reception retains the original guest room services.
      if(r.type==='hotel'&&Math.abs(a)<1.6)continue
      const u=r.info.units.find(u=>u.kind!=='closed'&&a>u.x0-.15&&a<u.x1+.15)
      if(u&&(Math.hypot(r.x,r.z*1.3)<950||food(u)))return {r,u}
    }
  }
  let inside=false;
  return {
    teaCounter(){
      const p=player.position,r=at(p.x,p.z,p.y);
      if(r?.type!=='teaShop')return false;
      const c=r.info.units[0].counter;
      return Math.hypot(p.x-c.x,p.z-c.z)<2;
    },
    get active(){return shoppingUI.active},
    action:shoppingUI.action,
    enter(){
      if(shoppingUI.active){shoppingUI.action('KeyE');return true}
      const d=doorway();if(!d)return false
      const {r,u}=d,spot=findShopEntry(r,u,(x,z,y)=>!world.collision.circleHits(x,z,.32,y-.15,y+1.75));
      if(!spot){toast('Shop entrance is blocked');return true;}
      player.position.set(spot.x,spot.y,spot.z);return true
    },
    blocked:(x,z,driving)=>driving&&!!at(x,z),
    floor(p){const r=at(p.x,p.z);return r&&p.y<r.y+3?r.y+.101:undefined;},
    update(onFoot){const p=player.position,now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;refreshStock(p);
      for(const m of kerbs)m.visible=Math.hypot(p.x,p.z)<1100;
      for(const r of shops){
        const dist=Math.hypot(r.x-p.x,r.z-p.z);
        r.mesh.visible=dist<(r.type==='teaShop'?650:190);
        if(dist<48&&r.fans)for(const fan of r.fans)fan.rotation.y+=dt*3;
        if(r.closeDetails)for(const m of r.closeDetails)m.visible=dist<48;
      }for(const [m,c] of cells)m.visible=Math.hypot(c.x-p.x,c.z-p.z)<300;
      crowd(dt,p);
      const r=onFoot?at(p.x,p.z,p.y):null;
      if(!!r!==inside){inside=!!r;if(inside){before=view.get();view.set(true);}else view.set(before);}
      const u=r&&r.info.units.find(u=>{const [a]=toLocal(r,p.x,p.z);return u.kind!=='closed'&&a>=u.x0-.15&&a<=u.x1+.15;});
      shoppingUI.update(r?.type!=='teaShop'&&u&&GOODS[u.kind]?u:null);
    }
  };
}
