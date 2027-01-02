import {furnish} from './clinical.js';
import {fenceEstates} from './systems/estate.js';
import {lowlands} from './lowlands.js'
import {understory} from './ghats.js'
import {skin} from './ridge-materials.js'
import {details,sheets} from './vernacular.js';
import {finishHills,finishVillage} from './monsoon.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {reserve} from './kmx-layout.js';
import {createMahadeva} from './mahadeva.js';
import {buildCity} from './new-city.js';
import {reserved} from './new-plan.js';
import {createParking} from './systems/metro-parking.js';
import {createRailway} from './systems/railway.js';
import {groundCover} from './cover.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {materials as M,mat,mesh,box,cylinder,sphere,beam,sign,roof,random,range} from './materials.js';
import {createVehicle,createPerson,createBoat,vehicleTypes} from './entities.js';
import {buildLandscapeAsync} from './landscape.js?v=29';
import {alignLandmarks,WORLD_WIDTH,WORLD_HEIGHT,WORLD_BOUNDS,PLAYER_SPAWN,landmarks,roads,roadChains,townKeepClear,nearestRoad,isWater,terrainHeight,surfaceHeight,waterLevelAt,inFallsArena,waterInfo,islands,watercourses,lakes,forestZone} from './world-layout.js';
import {mulberry32} from './kit/util.js';
import {Batcher} from './kit/batcher.js';
import {Kit} from './kit/kit.js';
import {createBuildings} from './kit/buildings.js';
import {Vegetation} from './kit/vegetation.js';
import {CollisionWorld} from './systems/collision.js?v=28';
import {StaticCullTracker} from './systems/render-budget.js';
import {buildRoadGraph} from './systems/road-graph.js';
import {RoadField} from './systems/road-field.js';
import {buildRoads} from './systems/roads-core.js';
import {buildRoadside} from './systems/roadside.js';
import {buildTown} from './systems/town.js';
import {populateVegetation, groundClearance, vegetationClearance} from './systems/veg-place.js?v=ground27';
import {groundQuad, GroundSurfaceIndex} from './systems/ground-surface.js';
import {createTea} from './systems/tea-estate.js';
import {createPaddy} from './systems/paddy-fields.js';
import {createRubberEstate,inEstate} from './systems/rubber-estate.js';
import {WaterSystem} from './systems/water.js?v=29';
import {Atmosphere} from './systems/atmosphere.js';
import {LightRegistry,LightField,patchLampChunks} from './systems/night-lights.js';
import {installBuildingLights} from './systems/building-lights.js';
import {createTraffic} from './systems/traffic.js';
import {createNpcLife} from './systems/npc-life.js';
import {createInteriors} from './systems/interiors.js';
import {createFauna} from './systems/fauna.js';
import {createRider} from './systems/riders.js';
import {lodVehicle} from './systems/vehicle-lod.js';
export * from './world-layout.js';

/**
 * createWorld(scene, {assets, renderer}). Everything static (roads, buildings, signs, poles, walls) is authored through the Batcher
 * and flushed into a few hundred meshes; vegetation is instanced; water is a flow-map shader; traffic, people, wildlife and the tea
 * shop interior are separate systems under src/systems. Legacy landmarks (memorial, dam, viewpoints, jetties, paddies) are unchanged.
 */
export async function createWorld(scene,{assets,renderer,progress}={}){
  patchLampChunks();   // night lighting: must be in place before the first material compiles
  const T0=performance.now(),timing={},lap=k=>{timing[k]=Math.round(performance.now()-T0);};
  const staticRoot=new THREE.Group();scene.add(staticRoot);
  // Static backdrop beyond the playable valley. Keep the three bands independent of cell culling.
  new GLTFLoader().load(new URL('../assets/ghats.glb',import.meta.url).href,({scene:ridge})=>{
    ridge.name='Western Ghats';
    finishHills(ridge);
    scene.add(ridge);
  },undefined,err=>console.warn('Mountain backdrop unavailable',err));
  const structures=[],boats=[],npcs=[],parked=[],traffic=[],roadMaterials=[M.road],lamps=[],counts={};
  const collision=new CollisionWorld(32),colliders=collision.all;
  const collider=(x,z,w,d)=>collision.add({x,z,w,d,baseY:terrainHeight(x,z),height:30,kind:'building'});
  const B=new Batcher(320),K=new Kit(B,assets,mulberry32(5150)),bk=createBuildings(K);
  const lights=new LightRegistry();K.lights=lights;const bLights=installBuildingLights({bk,K,B,L:lights,collision});   // every lamp, porch bulb and lit window registers here
  const W={terrainHeight,isWater,waterInfo,nearestRoad,PLAYER_SPAWN,townKeepClear,forestZone,lakes,watercourses};

  /* ---- roads, roadside furniture, town ---- */
  const graph=buildRoadGraph(roadChains),hub=graph.nodes.find(n=>Math.hypot(n.x,n.z)<2);
  const field=new RoadField(roads,{minX:-6150,maxX:6150,minZ:-4300,maxZ:4300});field.hub=hub;lap('graph');
  await progress?.(73);
  const roadVis=buildRoads({B,K,graph,hub,field});lap('roads');
  await progress?.(74);
  buildCity(K,collision);
  scene.userData.mahadeva=createMahadeva(scene,collision);
  const roadside=buildRoadside({B,K,graph,roads:roadVis,buildings:bk,collision,M,field,lights});lap('roadside');
  await progress?.(75);
  const town=buildTown({B,K,bk,graph,roads:roadVis,roadside,collision,field,assets,W,lights});alignLandmarks(landmarks,town.landmarkRecs);bLights.afterTown(town);K.lights=null;lap('town');
  await progress?.(76);
  let localDetails=null;
  details(scene,town).then(f=>localDetails=f).catch(e=>console.warn('Joinery unavailable',e));
  const {PLAN,placeNear}=town;

  /* ---- legacy landmarks kept as they were ---- */
 // Central memorial inspired by the supplied second reference image.
 // It is a generic heroic bronze monument rather than a likeness reproduction.
 function heroStatue(x,z){
   const g=new THREE.Group();
   const baseY=terrainHeight(x,z);
   g.position.set(x,baseY,z);
   staticRoot.add(g);
   const bronze=mat('#6f5135',.5,.72);
   const darkBronze=mat('#3f2d20',.62,.7);
   const stoneMat=mat('#4e514d',.95,.05);
   box(g,18,1.2,14,0,.6,0,stoneMat);
   box(g,13,.9,10,0,1.65,0,mat('#6a6d67',.82,.08));
   box(g,10,.65,7,0,2.42,0,darkBronze);
   cylinder(g,1.35,1.55,7,-2.2,5.95,0,bronze,10).rotation.z=-.07;
   cylinder(g,1.35,1.55,7,2.2,5.95,0,bronze,10).rotation.z=.07;
   box(g,2.3,.8,3.2,-2.5,2.0,0,darkBronze);
   box(g,2.3,.8,3.2,2.5,2.0,0,darkBronze);
   const torso=mesh(new THREE.CylinderGeometry(2.8,3.8,6.2,12),bronze,g,0,11.1,0);torso.scale.z=.72;
   sphere(g,0,15.4,0,2.0,2.2,1.7,bronze);
   for(let i=0;i<7;i++)sphere(g,-1.5+i*.5,17.15,(i%2?.45:-.1),.55,.65,.55,darkBronze);
   beam(g,[-3.2,13.0,0],[-5.3,8.7,0],.75,bronze);
   beam(g,[3.2,13.0,0],[5.3,8.7,0],.75,bronze);
   sphere(g,-5.3,8.3,0,.95,1.05,.95,bronze);
   sphere(g,5.3,8.3,0,.95,1.05,.95,bronze);
   const capeMat=mat('#3b3129',.88,.2);
   const cape=new THREE.Mesh(new THREE.PlaneGeometry(7.8,5.6,1,1),capeMat);
   cape.position.set(0,12.4,-2.3); cape.rotation.x=-.18; cape.rotation.y=Math.PI; cape.scale.x=1.1; g.add(cape);
   for(let i=0;i<3;i++){const fold=box(g,.22,4.9,.55,-2.5+i*2.4,11.5,-2.55,capeMat);fold.rotation.z=(i-1)*.06;}
   sign(g,'MINNAL MURALI\nMEMORIAL',8.6,.75,0,2.85,6.15,'#3d2b20','#efe4cf');
   collider(x,z,20,16);
   structures.push({mesh:g,type:'monument',name:'Minnal Murali Memorial',x,z,w:20,d:16,height:18});
   return g;
 }
 heroStatue(78,520);
 function stripMesh(pos,uv,material){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();const m=new THREE.Mesh(g,material);m.receiveShadow=true;scene.add(m);return m;}
 function jetty(x,z,rot=0){const g=new THREE.Group();g.position.set(x,waterLevelAt(x,z)+.02,z);g.rotation.y=rot;staticRoot.add(g);box(g,8,.25,28,0,.1,0,M.wood);for(let zz=-12;zz<=12;zz+=4)for(const side of [-1,1])cylinder(g,.11,.14,2.2,side*3.2,1.1,zz,M.wood,8);sign(g,'JETTY',3.2,.5,0,1.8,-12.8,'#1f5149','#f2e6c9');}
  const hillTea=(x,z)=>placeNear('teaShop',PLAN.teaShop(),x,z,{search:40,step:8,o:{opts:{signName:'Hill View Chaya'}}});
 {const g=new THREE.Group();g.position.set(1030,terrainHeight(1030,115)+.12,115);staticRoot.add(g);box(g,65,.15,105,0,0,0,M.leafLight);for(const x of [-31,31])box(g,.12,.025,100,x,.1,0,M.mark);for(const z of [-50,0,50])box(g,62,.025,.12,0,.1,z,M.mark);}
 function viewpoint(x,z,name){
   const g=new THREE.Group();g.position.set(x,surfaceHeight(x,z)+.2,z);staticRoot.add(g);
   box(g,22,.4,14,0,0,10,M.wood);
   for(const side of [-1,1]){beam(g,[side*10,1.3,4],[side*10,1.3,16],.07,M.wood);for(let zz=4;zz<=16;zz+=3)cylinder(g,.09,.09,1.5,side*10,.6,zz,M.wood,6);}
   beam(g,[-10,1.3,16],[10,1.3,16],.07,M.wood);
   for(const xx of [-6,6]){box(g,3,.18,.65,xx,.65,10,M.wood);box(g,3,.8,.12,xx,1.1,10.3,M.wood);}
   // Extra benches for the mountain lookout.
   for(const [bx,bz] of [[-5,7],[5,7],[0,13]]){
     box(g,3.8,.18,.55,bx,.85,bz,M.wood);
     for(const lx of [-1.5,1.5]) cylinder(g,.08,.08,.8,bx+lx,.45,bz,M.wood,6);
   }
   sign(g,name,10,.7,0,2,16.1);
   hillTea(x+30,z+25);

   // Full timber watch tower at the Churuli mountain viewpoint.
   if(name==='CHURULI VIEW POINT'){
     const t=new THREE.Group();t.position.set(x+12,surfaceHeight(x+12,z+7)+.2,z+7);staticRoot.add(t);
     const towerWood=mat('#5a3d28',.92,.72);
     const towerRoof=mat('#6d4a2e',.95,.7);
     for(const [tx,tz] of [[-3,-3],[3,-3],[-3,3],[3,3]]){cylinder(t,.18,.24,7,tx,3.5,tz,towerWood,8);}
     box(t,7.2,.28,7.2,0,7.05,0,M.wood);
     for(const side of [-1,1]){
       box(t,.12,2.4,7,side*3.45,8.0,0,towerWood);
       box(t,7,2.4,.12,0,8.0,side*3.45,towerWood);
     }
     box(t,7.7,.22,7.7,0,9.45,0,towerRoof);
     roof(t,8.2,8.2,10.1,0,0);
     // Simple ladder/stair to the viewing deck.
     for(let i=0;i<12;i++) box(t,2.0,.14,.42,0,1.0+i*.5,-3.9+i*.42,M.wood);
     sign(t,'MOUNTAIN WATCH TOWER',5.8,.48,0,7.7,3.56,'#3f2a1d','#f3dfb5');
   }
 }
 viewpoint(800,-1900,'SUNSET VIEW POINT');viewpoint(-4400,2850,'CHURULI VIEW POINT');viewpoint(-4890,-2900,'KURINJI FALLS');
 {const g=new THREE.Group();g.position.set(1600,80,2240);staticRoot.add(g);box(g,540,44.7,16,0,22.35,0,M.stone);for(let x=-260;x<=260;x+=65){box(g,10,38,30,x,19,0,M.plaster);box(g,42,18,.5,x+24,28,-12.5,M.steel);}for(const side of [-1,1])box(g,540,1.1,.4,0,45.5,side*7.8,M.white);sign(g,'KANNADIKAL DAM',28,1.6,0,39,-12.6).rotation.y=Math.PI;}
 
 const jettyPoints=[[2820,-1660],[3670,-2070],[4450,-2250],[3000,-2890],[5140,-2760],[2450,-2110],[5200,-550],[2050,-3480]];
 jettyPoints.forEach(([x,z],i)=>{jetty(x,z,i%2?Math.PI/2:0);const b=createBoat();b.position.set(x+18,waterLevelAt(x,z)+.3,z+22);b.rotation.y=i*.8;scene.add(b);boats.push({mesh:b,x:x+18,z:z+22,baseY:b.position.y});});
 let busDistance=0;for(const r of roads){if(!['Mountain Road','Dam Road','South Backwater Road'].includes(r.name))continue;busDistance+=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]);if(busDistance<550)continue;busDistance=0;const x=r.b[0]+r.width/2+4,z=r.b[1];if(isWater(x,z)||field.clearance(x,z)<3.2)continue;const g=new THREE.Group();g.position.set(x,terrainHeight(x,z),z);staticRoot.add(g);box(g,5,.15,2.6,0,2.8,0,M.roof);for(const side of [-1,1])cylinder(g,.065,.065,2.8,side*2.1,1.4,0,M.steel,6);box(g,3.5,.2,.5,0,.65,0,M.wood);sign(g,'KSRTC • BUS STOP',4.7,.45,0,2.45,1.3);}

  /* ---- regional buildings placed with the same footprint validation as the town ---- */
  const cluster=(count,type,plan,zone,o={})=>{let done=0;for(let n=0;n<count*30&&done<count;n++){const [x,z]=zone(),rec=placeNear(type,plan(),x,z,{search:40,step:10,o});if(rec)done++;}counts[type+'Regional']=(counts[type+'Regional']||0)+done;};
  cluster(40,'workshop',PLAN.workshop,()=>[range(1250,2300),range(300,1250)],{opts:{sign:'workshop'}});
  cluster(24,'villa',PLAN.villa,()=>random()<.5?[range(-4400,-3400),range(2100,2850)]:[range(2000,5600),range(-1500,-450)]);
  cluster(9,'institution',()=>PLAN.institution(7),()=>[range(-2000,2000),range(-1500,1500)],{opts:{sign:'school',floors:2,bays:7}});
  cluster(26,'hut',PLAN.hut,()=>[range(-4500,-3200),range(-1800,-800)]);
  for(const [x,z] of [[-4180,2310],[-3630,2600],[-4070,2780],[-3650,2280]])placeNear('hotel',PLAN.hotel(),x,z,{search:90,o:{opts:{sign:'resort',floors:2,bays:5,depth:13}}});
  placeNear('institution',PLAN.institution(8),-3770,1060,{search:80,o:{opts:{sign:'teafactory',floors:2,bays:8,depth:13}}});placeNear('workshop',PLAN.workshop(),-3710,1030,{search:60});
  for(let i=0;i<12;i++)placeNear('traditionalHouse',PLAN.traditionalHouse(),-3850+i%4*28,940+Math.floor(i/4)*35,{search:40,step:8});
  for(const i of islands)for(let n=0;n<6;n++)placeNear('hut',PLAN.hut(),i.x+Math.cos(n)*65,i.z+Math.sin(n)*65,{search:30,step:8,o:{valid:{water:-1e9}}});
  for(const [service,x,z,sign] of [['school',330,180,'school'],['hospital',-350,190,'clinic'],['bank',195,-265,'bank']]){
    const rec=placeNear('institution',PLAN.institution(7),x,z,{search:620,step:12,o:{opts:{sign,floors:2}}});
    if(rec){rec.service=service;town.landmarkRecs[service]=rec}
    else console.warn('No clear site for',service)
  }
  lap('regional');
  await progress?.(77);

  /* ---- vegetation (instanced) and water ---- */
  const railway=createRailway({createPerson,scene,surfaceHeight,waterLevelAt,isWater,collision,field});
  const veg=new Vegetation(scene,assets);
  const parking=createParking({railway,roads,scene,createVehicle,nearestRoad,terrainHeight,isWater,collision});
  const railClear=railway.excludesVegetation;
  railway.excludesVegetation=(x,z)=>reserve(x,z)||reserved(x,z)||inFallsArena(x,z)||railClear(x,z)||parking.clear(x,z)||!!parking.area(x,z,6);
  const tea=createTea({scene,collision,W:{terrainHeight,isWater,nearestRoad,parking,railway},time:veg.time});
  const paddy=createPaddy({scene,collision,veg,W:{terrainHeight,isWater,nearestRoad,parking,railway,paved:roadVis.paved,plantingBlocked:town.plantingBlocked},time:veg.time});
  // Reserve the paved yard before placing trees, rocks and grass.
  const yard=(()=>{const hw=46,hd=15;for(let r=0;r<=700;r+=18)for(let a=0;a<(r?16:1);a++){const ang=a/16*Math.PI*2+r*.3,cx=130+Math.cos(ang)*r,cz=-40+Math.sin(ang)*r*.8;if(town.validFootprint(cx,cz,hw,hd,0,{roadMargin:2.5,slope:2.2,margin:.5}))return {cx,cz,hw,hd};}return null;})();
  const inYard=(x,z,r=0)=>yard&&Math.abs(x-yard.cx)<=yard.hw+2+r&&Math.abs(z-yard.cz)<=yard.hd+2+r;
  const hospital=(()=>{
    for(let r=90;r<=950;r+=12) for(let i=0;i<r/2;i++){
      const x=r*Math.cos(i*2.4),z=r*Math.sin(i*2.4);
      const {road,distance,t}=nearestRoad(x,z);
      if(distance<13+road.width/2||distance>20+road.width/2)continue;
      const a=Math.atan2(road.a[0]+t*(road.b[0]-road.a[0])-x,road.a[1]+t*(road.b[1]-road.a[1])-z);
      const s=Math.sin(a),c=Math.cos(a);
      if(!town.validFootprint(x,z,15,10,a,{slope:.32,roadMargin:2}))continue;
      let clear=true, y=-Infinity;
      for(let u=-15;u<=15;u+=3)for(let v=-10;v<=10;v+=2){
        const X=x+c*u+s*v,Z=z-s*u+c*v;
        y=Math.max(y,terrainHeight(X,Z));
        if(inYard(X,Z)||railway.excludesVegetation(X,Z)||paddy.contains(X,Z)||tea.contains(X,Z)||town.onForecourt(X,Z)||isWater(X,Z))clear=false;
      }
      if(clear)return {x,z,y,a,s,c,street:road.name,edge:distance-road.width/2+.18};
    }
  })();
  if(hospital){
    const {x,z,y,a,s,c}=hospital;
    const model=(await new GLTFLoader().loadAsync(new URL('../assets/hospital.glb',import.meta.url).href)).scene;
    model.position.set(x-2*s,y,z-2*c);model.rotation.y=a;
    model.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});
    scene.add(model);
    const solid=(u,v,w,d,height)=>collision.add({x:x+c*u+s*v,z:z-s*u+c*v,w,d,rot:a,baseY:y,height,kind:'building'});
    await furnish(scene,hospital,solid);
    for(const side of [-1,1]){
      solid(side*3,8.8,.42,.42,3.5);
      solid(side*8,5,10.6,1.8,3.5);
    }
    // From the casualty canopy to the near edge of Town Street.
    const edge=hospital.edge, start=6, len=edge-start;
    const cn=document.createElement('canvas');cn.width=2048;cn.height=1024;
    const ctx=cn.getContext('2d');ctx.scale(2048/28,1024/len);ctx.translate(14,0);
    ctx.fillStyle='#786f62';ctx.fillRect(-14,0,28,len);
    let seed=321;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let j=0;j<len/.32;j++)for(let i=-15;i<14;i+=.64){
      ctx.fillStyle=['#c5b6a2','#b8ae9f','#cec2af','#bdb4a9'][Math.floor(rand()*4)];
      ctx.fillRect(i+(j%2)*.32,j*.32,.623,.303);
    }
    const path=(pts,color)=>{
      ctx.beginPath();for(const [u,v] of pts)ctx.lineTo(u,v);
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    };
    path([[-2.6,0],[2.6,0],[3.8,4],[3.8,len-3],[6,len],[-6,len],[-3.8,len-3],[-3.8,4]],'#555658');
    for(let i=0;i<85000;i++){
      ctx.fillStyle=rand()<.5?'#ffffff20':'#00000020';ctx.fillRect(rand()*28-14,rand()*len,.024,.024);
    }
    for(const side of [-1,1]){
      ctx.beginPath();ctx.moveTo(side*2.3,0);ctx.lineTo(side*3.5,4);ctx.lineTo(side*3.5,len-3);ctx.lineTo(side*5.6,len);
      ctx.lineWidth=.13;ctx.strokeStyle='#ffcf53';ctx.stroke();
      for(let i=0;i<5;i++){
        ctx.fillStyle='#faf5df';ctx.fillRect(side*4.5-.45,4+i*.53,.9,.28);
      }
    }
    ctx.fillStyle='#fff8e6';ctx.font='bold 1.01px Arial';ctx.textAlign='center';ctx.fillText('AMBULANCE',0,5.8,6);
    path([[0,6.3],[.83,7.6],[.25,7.6],[.25,8.65],[-.25,8.65],[-.25,7.6],[-.83,7.6]],'#fff8e6');
    const tex=new THREE.CanvasTexture(cn);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
    const geo=new THREE.PlaneGeometry(28,len,112,64);geo.rotateX(-Math.PI/2);
    const pos=geo.attributes.position;
    function apronHeight(u,v){
      const X=x+c*u+s*v,Z=z-s*u+c*v;
      const h=roadVis.pavementHeight(X,Z,terrainHeight(X,Z));
      return Math.max(h+.018,y+.055+.17*THREE.MathUtils.smoothstep(v,9,edge-2));
    }
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i),v=pos.getZ(i)+start+len/2;
      pos.setXYZ(i,u,apronHeight(u,v)-y,v);
    }
    geo.computeVertexNormals();
    const apron=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex,roughness:.94}));
    apron.position.set(x,y,z);apron.rotation.y=a;apron.receiveShadow=true;scene.add(apron);
    const basePaving=roadVis.pavementHeight;
    roadVis.pavementHeight=(X,Z,base)=>{
      const u=(X-x)*c-(Z-z)*s,v=(X-x)*s+(Z-z)*c;
      const h=basePaving(X,Z,base);
      return Math.abs(u)<=14&&v>=start&&v<=edge?Math.max(h,y+.055+.17*THREE.MathUtils.smoothstep(v,9,edge-2)):h;
    };

    console.info('Government Hospital',hospital);
  }
  const hospitalGround=(x,z)=>hospital&&Math.hypot(x-hospital.x,z-hospital.z)<25;

  const infrastructure=(x,z,r=0)=>hospitalGround(x,z)||inYard(x,z,r)||town.plantingBlocked(x,z,r)||railway.excludesVegetation(x,z)||!!parking.area(x,z,r+2);
  const exclude=(x,z,r=0)=>infrastructure(x,z,r)||inEstate(x,z)||paddy.contains(x,z)||tea.contains(x,z);
  const placement={town,roads:roadVis,collision,field,W,exclude};
  const clear=groundClearance(placement);
  // Crop roots/lowland ground cover use the same road and building reservations but may grow in their own fields.
  const infrastructureClear=groundClearance({...placement,W:{...W,isWater:()=>false},exclude:infrastructure});
  const vegStats=await populateVegetation({...placement,progress,veg,roadside});lap('vegPlace');
  await progress?.(82);
  const waterSys=new WaterSystem(scene,assets,W);waterSys.paddy=paddy;waterSys.reflection.fieldLevel=(x,z)=>paddy.contains(x,z)?terrainHeight(x,z)+.07:null;await waterSys.buildBodiesAsync();lap('water');
  await progress?.(83);
  const waterPlant=vegetationClearance({...placement,exclude:(x,z,r)=>inYard(x,z,r)||town.plantingBlocked(x,z,r)||!!parking.area(x,z,r+2)||inEstate(x,z)||paddy.contains(x,z)||tea.contains(x,z)});
  const waterVeg={add:(name,x,y,z,opts)=>{if(waterPlant(name,x,z,opts?.scale??1))veg.add(name,x,y,z,opts);}};
  waterSys.dressFalls(waterVeg);const streamStats=waterSys.buildStreams({field,veg:waterVeg});scene.userData.water=waterSys;veg.build();lap('vegetation');
  await progress?.(84);
  // Keep instanced fences outside the static geometry batch.
  fenceEstates(scene,collision,W,field,railway);
  const estate=createRubberEstate({scene,collision,W:{terrainHeight,isWater,nearestRoad},time:veg.time});
  const vegUpdate=veg.update.bind(veg);veg.update=(px,pz,q,rs)=>{vegUpdate(px,pz,q,rs);estate.update(px,pz,q);paddy.update(px,pz,q);tea.update(px,pz,q);};
  lap('rubberEstate');
  await progress?.(85);

  /* ---- parked vehicles: a paved yard with every vehicle type, the stand's taxis and buses, and the player's car ---- */
  const yardSurface=new GroundSurfaceIndex();
  if(yard){const Wr=B.world('atlas'),st=6,nx=Math.ceil(yard.hw*2/st),nz=Math.ceil(yard.hd*2/st);
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x0=yard.cx-yard.hw+i*st,z0=yard.cz-yard.hd+j*st,x1=Math.min(x0+st,yard.cx+yard.hw),z1=Math.min(z0+st,yard.cz+yard.hd),y=(a,b)=>terrainHeight(a,b)+.1;groundQuad(Wr.use('atlas'),[[x0,y(x0,z1),z1],[x1,y(x1,z1),z1],[x1,y(x1,z0),z0],[x0,y(x0,z0),z0]],K.r('concrete'),[.55,.57,.6],.1,yardSurface);}
    collision.add({x:yard.cx,z:yard.cz-yard.hd-.4,w:yard.hw*2,d:.5,baseY:terrainHeight(yard.cx,yard.cz),height:1.2,kind:'wall'});}
  if(yard)vehicleTypes.forEach((spec,i)=>{const v=createVehicle(spec.id),vx=yard.cx-yard.hw+4+(i%14)*6.35,vz=yard.cz+(i<14?-6.5:6.5);v.mesh.position.set(vx,surfaceHeight(vx,vz),vz);v.mesh.rotation.y=i<14?0:Math.PI;scene.add(v.mesh);parked.push(v);});   // never on a road: the yard footprint was validated against the road field
  for(const sp of town.parkedSpots){if(parking.area(sp.x,sp.z,3)||field.clearance(sp.x,sp.z)<.8)continue;const v=createVehicle(sp.kind);v.mesh.position.set(sp.x,surfaceHeight(sp.x,sp.z),sp.z);v.mesh.rotation.y=sp.yaw+Math.PI;scene.add(v.mesh);parked.push(v);}
  // the player's starting car waits on the verge next to the spawn point (never on the carriageway), parallel to the road and facing the lane's direction of travel
  const spawnSpot=(()=>{for(let rad=6;rad<=70;rad+=4)for(let a=0;a<16;a++){const ang=a/16*Math.PI*2+rad*.4,x=PLAYER_SPAWN.x+Math.cos(ang)*rad,z=PLAYER_SPAWN.z+Math.sin(ang)*rad,c=field.clearance(x,z);
    if(c<3.4||c>9||collision.circleHits(x,z,3.4)||isWater(x,z)||Math.abs(terrainHeight(x+3,z)-terrainHeight(x-3,z))>1.2||Math.abs(terrainHeight(x,z+3)-terrainHeight(x,z-3))>1.2)continue;
    const nr=nearestRoad(x,z,true);if(!nr.road)continue;const rd=nr.road,dx=rd.b[0]-rd.a[0],dz=rd.b[1]-rd.a[1],l=Math.hypot(dx,dz)||1,qx=rd.a[0]+dx*nr.t,qz=rd.a[1]+dz*nr.t,left=((x-qx)*dz-(z-qz)*dx)/l>0,s=left?1:-1;
    return {x,z,yaw:Math.atan2(-dx*s,-dz*s)};}return null;})();
  const spawnCar=createVehicle('highrange'),carX=spawnSpot?spawnSpot.x:PLAYER_SPAWN.x+16,carZ=spawnSpot?spawnSpot.z:PLAYER_SPAWN.z-4;
  spawnCar.mesh.position.set(carX,surfaceHeight(carX,carZ),carZ);spawnCar.mesh.rotation.y=spawnSpot?spawnSpot.yaw:Math.PI/2;scene.add(spawnCar.mesh);parked.push(spawnCar);

  /* ---- traffic, people, tea shop interior, wildlife ---- */
  town.serviceStops=roadside.busStops
  const trafficSys=createTraffic({stops:roadside.busStops,scene,graph,hub,createVehicle,surfaceHeight:(x,z)=>roadVis.pavementHeight(x,z,surfaceHeight(x,z)),size:60,collision,createRider});
  const lightField=new LightField(lights).finish(scene,{groundAt:surfaceHeight});lap('lights');
  await progress?.(86);
  const atmosphere=new Atmosphere(scene,lightField);
  const extra=[];
  {const hc=roadVis.crossings.filter(c=>Math.hypot(c.x,c.z)<90).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0];if(hc)extra.push({role:'police',x:hc.x+hc.tz*(hc.width/2+1.8),z:hc.z-hc.tx*(hc.width/2+1.8),yaw:Math.atan2(-hc.tz,hc.tx)});}
  for(const r of town.placed.filter(p=>p.type==='temple'))extra.push({role:'priest',x:r.door.x+Math.cos(r.rot)*2.6,z:r.door.z-Math.sin(r.rot)*2.6,yaw:r.rot});
  for(const r of [town.landmarkRecs.college,town.landmarkRecs.science])if(r){extra.push({role:'student',x:r.door.x+Math.sin(r.rot)*3,z:r.door.z+Math.cos(r.rot)*3,yaw:r.rot+Math.PI});extra.push({role:'doctor',x:r.door.x+Math.sin(r.rot)*4+2,z:r.door.z+Math.cos(r.rot)*4,yaw:r.rot});}
  for(const [x,z] of jettyPoints)extra.push({role:'fisherman',x:x+3,z:z+3.5});
  if(town.bus)extra.push({role:'driver',x:town.bus.door.x,z:town.bus.door.z,yaw:town.bus.rot});
  const npcLife=createNpcLife({scene,createPerson,graph,edgeData:roadVis.edgeData,crossings:roadVis.crossings,busStops:roadside.busStops,town,collision,field,surfaceHeight:(x,z)=>roadVis.pavementHeight(x,z,surfaceHeight(x,z)),trafficVehicles:trafficSys.vehicles,hub,extraSpots:extra,npcs});lap('npcs');
  await progress?.(87);
  const interiors=createInteriors({scene,assets,createPerson,collision,atmosphere});for(const n of interiors.npcs)npcs.push(n);
  const fauna=createFauna({scene,surfaceHeight,collision,field,town,roadside,W:{isWater,watercourses,lakes}});lap('fauna');
  await progress?.(88);
 const markers=landmarks.map(l=>{const g=new THREE.Group();g.position.set(l.x,surfaceHeight(l.x,l.z)+.14,l.z);scene.add(g);const ring=mesh(new THREE.RingGeometry(5,5.4,48),new THREE.MeshBasicMaterial({color:'#e9cb8a',transparent:true,opacity:.7,side:THREE.DoubleSide}),g);ring.rotation.x=-Math.PI/2;return g;});

  const cover=groundCover(scene,field,collision,(x,z,r)=>!clear(x,z,r));
  const low=lowlands(scene,field,collision,estate,paddy,(x,z,r)=>!infrastructureClear(x,z,r));const ghats=understory(scene,field,collision,(x,z,r)=>!clear(x,z,r));
 const landscape=await buildLandscapeAsync(scene,colliders);lap('landscape');
  await progress?.(89);

  /* ---- flush the batched kit geometry into meshes with their materials ---- */
  const asphalt=M.road.clone();for(const f of ['map','normalMap','roughnessMap'])if(asphalt[f]){asphalt[f]=asphalt[f].clone();asphalt[f].repeat.set(1,1);}
  asphalt.vertexColors=true;asphalt.side=THREE.DoubleSide;skin(asphalt,'road');roadMaterials.push(asphalt);
  const padMat=asphalt.clone();padMat.polygonOffset=true;padMat.polygonOffsetFactor=-1;padMat.polygonOffsetUnits=-1;roadMaterials.push(padMat);
  const shoulderMat=M.soil.clone();shoulderMat.map=sheets.soil;shoulderMat.vertexColors=true;shoulderMat.side=THREE.DoubleSide;
  const markMat=new THREE.MeshStandardMaterial({map:assets.wear,vertexColors:true,alphaTest:.35,roughness:.85,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  finishVillage(M,assets.materials,landscape.terrainMeshes[0].material,asphalt,padMat,town);
  const am=assets.materials,kitMeshes=B.flush(scene,{road:asphalt,roadPad:padMat,shoulder:shoulderMat,mark:markMat,atlas:am.atlas,atlasS:am.atlas,roof:am.roof,sign:am.sign,poster:am.poster,billboard:am.billboard,roadSign:am.roadSign,lamp:am.lamp},{shadowKeys:['atlas','roof']});
  roadside.finishWires();for(const w of roadside.wireMeshes)scene.add(w);lap('flush');
  await progress?.(90);
 // Batch static architecture by material and spatial cell; far architecture is culled.
 staticRoot.updateMatrixWorld(true);const buckets=new Map();staticRoot.traverse(o=>{if(!o.isMesh)return;const p=new THREE.Vector3().setFromMatrixPosition(o.matrixWorld),key=o.material.uuid+':'+Math.floor(p.x/320)+':'+Math.floor(p.z/320);let b=buckets.get(key);if(!b){b={material:o.material,geometries:[],cast:false,x:p.x,z:p.z};buckets.set(key,b);}let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrixWorld);for(const k of Object.keys(geo.attributes))if(!['position','normal','uv'].includes(k))geo.deleteAttribute(k);if(!geo.attributes.uv)geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));b.geometries.push(geo);b.cast ||= o.castShadow;});
 const staticMeshes=[];for(const b of buckets.values()){const geometry=mergeGeometries(b.geometries,false);if(!geometry)continue;const m=new THREE.Mesh(geometry,b.material);m.castShadow=b.cast;m.receiveShadow=true;m.userData.center={x:b.x,z:b.z};scene.add(m);staticMeshes.push(m);b.geometries.forEach(g=>g.dispose());}scene.remove(staticRoot);
 // Cache a north-up map from exactly the same water, heights, roads and structures.
 // Cache a north-up map from exactly the same water, heights, roads and structures.
 const mapCanvas=document.createElement('canvas');mapCanvas.width=720;mapCanvas.height=498;const mc=mapCanvas.getContext('2d'),pixels=mc.createImageData(720,498);for(let y=0;y<498;y++)for(let x=0;x<720;x++){const wx=x/720*12000-6000,wz=4150-y/498*8300,h=terrainHeight(wx,wz),wet=isWater(wx,wz),shade=Math.max(.65,Math.min(1.3,1+(terrainHeight(wx-25,wz+25)-h)*.015)),i=(y*720+x)*4;const rgb=wet?[14,65,86]:h>230?[49,61,65]:[35,42,49];pixels.data[i]=rgb[0]*shade;pixels.data[i+1]=rgb[1]*shade;pixels.data[i+2]=rgb[2]*shade;pixels.data[i+3]=255;}mc.putImageData(pixels,0,0);const mapPoint=(x,z)=>[(x+6000)/12000*720,(4150-z)/8300*498];mc.fillStyle='#58636b';for(const b of colliders.filter(c=>c.kind==='building')){const [x,y]=mapPoint(b.minX,b.maxZ);mc.fillRect(x,y,Math.max(.8,(b.maxX-b.minX)*.06),Math.max(.8,(b.maxZ-b.minZ)*.06));}
  // Draw the railway above the road map.
  mc.strokeStyle='#43d8e3';mc.lineWidth=1.8;mc.beginPath();
  for(let d=0;d<=railway.route.length+8;d+=8){
    const p=railway.route.at(Math.min(d,railway.route.length)),xy=mapPoint(p.x,p.z);
    if(d===0)mc.moveTo(...xy);else mc.lineTo(...xy);
  }
  mc.stroke();mc.fillStyle='#8ff4ff';
  mc.fillStyle='#ffca55';
  for(const lot of parking.lots){const [x,y]=mapPoint(lot.center.x,lot.center.z);mc.fillRect(x-2,y-2,4,4);}
  mc.fillStyle='#4ce9ed';
  for(const s of railway.stations)if(s.entrance){const [x,y]=mapPoint(s.entrance.x,s.entrance.z);mc.fillRect(x-2,y-2,4,4);}
  const CULL={atlas:1900,atlasS:520,roof:1900,sign:900,poster:240,billboard:1200,roadSign:450,lamp:700,road:2600,roadPad:1300,shoulder:2000,mark:380};
  let lastT=0;const staticCull=new StaticCullTracker(),vegetationCull=new StaticCullTracker();
  function setNight(v){const k=Math.min(1,v/.35),e=k*k*(3-2*k);am.atlas.emissiveIntensity=e*1.25;am.sign.emissiveIntensity=e*.9;am.billboard.emissiveIntensity=e*.55;}   // lit windows, signs and hoardings glow up as dusk deepens
  function update(t,p,q,metroTime=Date.now()/1000,mobileStreet=false,hour=16.33){
    hospital?.tick(t,p,hour);localDetails?.(p,q);
    // Reduce the far city detail progressively at street level, preserving aerial views.
    const cityWeight=q==='high'?0:Math.max(0,Math.min(1,(550-Math.abs(p.x-2800))/280,(1740-Math.abs(p.z-850))/440,(160-p.y)/40))
    cover(p);ghats(p);low(p);parking.update(metroTime,p);railway.update(metroTime,p);atmosphere.quality=q;const fdt=Math.min(.1,Math.max(0,t-lastT));lastT=t;fauna.update(fdt,t,p);landscape.update(t,p,q);waterSys.update(t,p,q);veg.time.value=t;
    // Wind animates every frame. Static plant detail changes with distance only.
    if(vegetationCull.shouldUpdate(p,t,q+':'+mobileStreet))veg.update(p.x,p.z,q,mobileStreet?.55:1-cityWeight*.29);
    const k=(q==='high'?1.25:q==='low'?.45:.72)*(1-cityWeight*.36),sd=q==='high'?170:q==='low'?0:95;   // shadow-casting distance: the shadow pass re-draws everything inside it
    if(staticCull.shouldUpdate(p,t,q+':'+mobileStreet)){
     for(const m of kitMeshes){const c=m.userData.center,d=Math.hypot(c.x-p.x,c.z-p.z);m.visible=d<(mobileStreet?410:CULL[m.userData.key]*k+260);m.castShadow=m.userData.canCast&&d<sd;}
     for(const w of roadside.wireMeshes)w.visible=Math.hypot(w.userData.center.x-p.x,w.userData.center.z-p.z)<(600*k+200);
     for(const m of staticMeshes){const d=Math.hypot(m.userData.center.x-p.x,m.userData.center.z-p.z);m.visible=d<(mobileStreet?450:q==='high'?5000:q==='low'?1800:3200)*(1-cityWeight*.38);m.castShadow=d<sd;}
    }
    for(const v of parked){const d=v.mesh.position.distanceTo(p);v.mesh.visible=d<(mobileStreet?145:q==='low'?450:1000)*(1-cityWeight*.38);if(v.kind!=="ambulance")lodVehicle(v,d);}
    const pd=mobileStreet?65:q==='high'?260:q==='low'?100:160;   // people are ~10 draw calls each: only draw those close enough to matter
    for(const n of npcs)n.mesh.visible=!n.asleep&&!n.aboard&&n.active!==false&&n.mesh.position.distanceTo(p)<pd;
  }
  Object.assign(counts,{buildings:town.placed.length,teaShops:town.teaShops.length,colliders:collision.all.length,vegetation:veg.count,kitTriangles:Math.round(kitMeshes.reduce((s,m)=>s+m.geometry.index.count/3,0)),kitMeshes:kitMeshes.length,streams:streamStats.streams,waterTriangles:waterSys.stats.water,timing,townStats:town.stats,vegStats});
  lap('done');
  await progress?.(91);
  if(hospital){const [hx,hz]=mapPoint(hospital.x,hospital.z);mc.fillStyle='#fff';mc.fillRect(hx-5,hz-5,10,10);mc.fillStyle='#d21e31';mc.fillRect(hx-4,hz-1,8,2);mc.fillRect(hx-1,hz-4,2,8);}
  return {...landscape,hospital,pavementHeight:(x,z,base)=>yardSurface.height(x,z,roadVis.pavementHeight(x,z,base)),update,mapCanvas,counts,railway,parking,bridges:roadVis.bridgeDecks.length,colliders,structures,staticMeshes,roadMaterials,lamps,parked,traffic:trafficSys.vehicles,createRider,npcs,boats,markers,roads,landmarks,
    jobSites:town.jobSites,teaShops:town.teaShops,collision,field,yard,spawnSpot,trafficSys,npcLife,interiors,fauna,atmosphere,waterSys,veg,town,setNight,lights,lightField};
}
