import {rescue} from './rescue.js';
import {eastRoad,eastTick,eastFloor} from './east.js';
import {AutoQuality,FrameHistory,VehicleProbe} from './systems/performance.js';
import {nearbyLanding} from './systems/recovery.js';
import {soundscape as ridgeSoundscape} from './ridge-life.js'
const mountainAudio=ridgeSoundscape()
import {cinema,shadowCascade} from './cinema.js?v=28'
import {highPass} from './pass.js';
import {keralaTown} from './systems/kerala.js';
import {createBillboards} from './systems/billboards.js';
import {newSwimState} from './systems/swim.js';
import {createAquatics} from './systems/aquatics.js?v=28';
import {createUnderwater} from './systems/underwater.js';
import {seat as driverSeat,TWO_WHEELERS} from './systems/riders.js';
import {touch,installTouch,touchHint} from './touch.js?v=mobile2'
import {rideUI} from './ride-ui.js?v=mobile2'
import {bus as isCoach} from './seats.js'
import {cabins} from './cabins.js'
import {supported,layout as seatPlan} from './seats.js'
import {cabinPerson} from './systems/riders.js'
function showPassengers(v){
 if(!v?.cabin||!v.visual||(!v.riders?.size&&!v.guests?.size&&!v.reserved?.length&&!v.seatedGuests))return
 const occupants=v.seatedGuests??=new Map()
 for(const [i,p] of seatPlan(v).seats.entries()){
  const show=!p.fixed&&v.playerSeat!==p.id&&(v.riders?.get(p.id)?.aboard||v.guests?.has(p.id)||v.reserved?.includes(p.id))
  if(show&&!occupants.has(p.id)){
   const body=cabinPerson(v.cabin,p,i%9)
   occupants.set(p.id,body);v.visual.add(body)
  }else if(!show&&occupants.has(p.id)){
   occupants.get(p.id).removeFromParent();occupants.delete(p.id)
  }
 }
}
const fixedSeats=v=>v.taken?.size?seatPlan(v).seats.filter(s=>s.fixed).map(s=>s.id):[]
import {createDialogue} from './dialogue.js?v=mobile2';
const say=createDialogue(touch);
const busKind=kind=>['bus','ksrtc','swift','private'].includes(kind);
import {cityView} from './city-view.js'
import {makeNavigator} from './systems/navigation.js';
import {createSfx,surface} from './systems/game-sfx.js';
const gameSfx=createSfx();
window.addEventListener('pointerdown',gameSfx.unlock,{capture:true});
window.addEventListener('keydown',gameSfx.unlock,{capture:true});
function footMaterial(){
 const {x,y,z}=player.position;
 if(interiors.active||metro.state.active||shop.active||world.parking.area(x,z)||Number.isFinite(world.parking.bridgeHeight(x,z))||y>terrainHeight(x,z)+.45)return 'hard';
 return surface(nearestRoad(x,z,true),waterInfo(x,z).distance,atmosphere==='rain',false,Math.hypot(x,z));
}
import {roadChains as gpsChains,waterInfo} from './world-layout.js';
let navigateRoads;
import {identity,secret,village} from './account.js?v=souls30'
import {towerAt,towerWall,deck} from './city-towers.js'
import {cityLife} from './city-life.js';
import {gallery,atSite} from './new-plan.js';
import {district} from './district.js';
import {retail} from './retail.js?v=dialogue1';
import {createBirds} from './birds.js';
import {terminal} from "./systems/terminal.js";
import {rollFromMotion} from './systems/imported-vehicles.js';
import {poseRider} from './systems/metro-commuters.js';
import {createMetroJourney,metroFare} from './systems/metro-journey.js';
import {createMetroInterior} from './systems/metro-interior.js';
import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
import {createRealism} from './systems/realism.js';
import {lightingProfile,adaptExposure,renderTier} from './systems/raw-lighting.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {createWorld,landmarks,roads,nearestRoad,isWater,riverX,terrainHeight as groundHeight,surfaceHeight as terrainHeight,waterLevelAt,WORLD_BOUNDS,WORLD_WIDTH,WORLD_HEIGHT,PLAYER_SPAWN} from './world.js?v=29';
const worldBounds=WORLD_BOUNDS;
import {wardrobe,outfit} from './wardrobe.js';
import {createPerson,createVehicle,createAircraft} from './entities.js';
import {createCombat} from './systems/combat.js?v=dialogue1';
import {signalModels,headlamps} from './systems/street-lights.js';
import {materials as M,loadPBR,box,sign} from './materials.js';
import {initializePeople} from './people-detail.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {clamp,moveWithCollision,driveStep,vehicleCircleHits} from './physics.js?v=28';
import {FixedStepClock} from './systems/fixed-step.js';
import {wheelContacts,stepChassis,roadGrip,contactSpeed} from './systems/road-dynamics.js';
import {RenderBudget} from './systems/render-budget.js';
import {installRoadWetness} from './systems/road-wetness.js';
import {tyreMist} from './kmx-render.js';
// Cap hitch recovery at six fixed ticks per frame. Simulation still runs at 60 Hz.
const physicsClock=new FixedStepClock(60,.1),actorClock=new FixedStepClock(30),renderBudget=new RenderBudget();
import {paddock,packet,receive,interpolate} from './pf-controls.js'
import {buildRacer} from './pf-model.js'
import {lookup as pfSpecs} from './pf-fleet.js'
import {motorsport} from './kmx.js'
import {gate as kmxGate,inside as inPark,events as kmxEvents} from './kmx-layout.js'
import {loadModelManifest,mountModel} from './assets.js';
import {loadKitAssets} from './kit/assets.js?v=29';
import {missions} from './missions.js';
document.body.classList.add('intro-active');
const MISSION_SAVE_KEY=identity.prefix+'kurukkanmoola-x-mission-jobs-v1';
function readMissionState(){try{const s=JSON.parse(localStorage.getItem(MISSION_SAVE_KEY)||'{}');return s&&typeof s==='object'?s:{};}catch{return {};}}
const savedMissionState=readMissionState();
const missionCompleted=new Set(Array.isArray(savedMissionState.completed)?savedMissionState.completed.filter(id=>missions.some(m=>m.id===id)):[]);
const missionProgress=savedMissionState.progress&&typeof savedMissionState.progress==='object'?savedMissionState.progress:{};
let activeMissionId=missions.some(m=>m.id===savedMissionState.active&&!missionCompleted.has(m.id))?savedMissionState.active:null;
const $=s=>document.querySelector(s),scene=new THREE.Scene();scene.background=new THREE.Color('#b5c5bc');scene.fog=new THREE.FogExp2('#b5c5bc',.000012);
function startGraphics(){
 for(const powerPreference of ['default','low-power','high-performance']){
  const canvas=document.createElement('canvas')
  const options={antialias:false,powerPreference,stencil:false,depth:true,alpha:false}
  try{
   const context=canvas.getContext('webgl2',options)
   if(context && !context.isContextLost())return new THREE.WebGLRenderer({...options,canvas,context})
  }catch(error){console.warn('Graphics initialization failed',error)}
 }
 throw Error('WebGL 2 unavailable')
}
if(touch)document.documentElement.classList.add('touch')
function ratio(q){
 if(touch && q==='low')return Math.min(devicePixelRatio,.76,455/Math.sqrt(innerWidth*innerHeight))
 return Math.min(devicePixelRatio,q==='high'?1.5:1)

}
const renderer=startGraphics();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(ratio('low'));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.info.autoReset=false;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.03;$('#world').appendChild(renderer.domElement);
const camera=new THREE.PerspectiveCamera(53,innerWidth/innerHeight,.15,16000);camera.position.set(35,90,-24);
const sky=new Sky();sky.scale.setScalar(4000);scene.add(sky);sky.material.uniforms.turbidity.value=3.5;sky.material.uniforms.rayleigh.value=2.5;sky.material.uniforms.mieCoefficient.value=.004;sky.material.uniforms.mieDirectionalG.value=.83;
const sun=new THREE.DirectionalLight('#ffe0b0',3.2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-120,right:120,top:120,bottom:-120,near:1,far:900});sun.shadow.bias=-.00035;sun.shadow.normalBias=.025;scene.add(sun,sun.target);
const ambient=new THREE.HemisphereLight('#dae3e9','#8c8374',.65);scene.add(ambient);
const lightColors={night:new THREE.Color('#9caec6'),warm:new THREE.Color('#ffe2c2'),day:new THREE.Color('#fff6e9'),cloud:new THREE.Color('#eef0ed'),skyNight:new THREE.Color('#14202c'),skyDawn:new THREE.Color('#a5aaa9'),skyDay:new THREE.Color('#b0c5ce'),skyCloud:new THREE.Color('#aeb7ba'),skyRain:new THREE.Color('#899599')};
const skyColor=new THREE.Color(),dayColor=new THREE.Color();
const sunDir=new THREE.Vector3(-.5,.43,.4).normalize();sky.material.uniforms.sunPosition.value.copy(sunDir);

// One synchronized time source drives lighting, the clock and weather.
let time=identity.town?.hour??16.33,atmosphere='sun',quality='medium',timeAdvances=true,started=false,paused=true,driving=null,drivingPlane=null,orbit=0,pitch=.26,camDistance=6.5,firstPerson=false,dragging=false,verticalSpeed=0,elapsed=0,walkPhase=0,waypoint=null,visited=new Set(),missionIndex=0,manualWaypoint=false,missionWaypointRef=null,missionStepKey='',missionBoard=null,frameCount=0,frameTime=0,toastUntil=0,manifest={},planeSpeed=0,planeThrottle=0,planePitch=0,planeRoll=0;
// Kerala job economy: money earned by working a counter job (serve customers
// on foot) or a vehicle job (drive a taxi/bus between a pickup and drop-off).
let money=identity.name?0:Number(localStorage.getItem('kurukkanmoola-x-money'))||0,job=null,customerWaiting=false,customerTimer=0,farePoint=null,fareStage='pickup';
const makePlayerId=()=>{try{if(globalThis.crypto&&typeof globalThis.crypto.randomUUID==='function')return globalThis.crypto.randomUUID();}catch(e){}return 'kx-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)+'-'+Math.random().toString(36).slice(2,10)};
let playerId=sessionStorage.getItem('kurukkanmoola-x-player-id')||makePlayerId(),playerName=identity.name||localStorage.getItem('kurukkanmoola-x-name')||'',playerGender=localStorage.getItem('kurukkanmoola-x-gender')||'male';
const remotePlayers=new Map(); let lastNetwork=0,lastLeaderboard=0;
import {driveAudio} from './systems/drive-audio.js';
function syncDriveAudio(){
 const enabled=started&&!paused&&!document.hidden&&!$('#pfGarage').open;
 driveAudio(gameSfx.context(),enabled?driving:null);
}
document.addEventListener('visibilitychange',syncDriveAudio);
const music=$('#gameMusic');
function makePlayerLabel(name,gender){
 const c=document.createElement('canvas'); c.width=512; c.height=96; const ctx=c.getContext('2d');
 ctx.clearRect(0,0,c.width,c.height); ctx.fillStyle='rgba(8,22,18,.82)'; ctx.roundRect(8,10,496,76,18); ctx.fill();
 ctx.fillStyle='#eed098'; ctx.font='700 30px Arial'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(String(name).slice(0,18),256,42);
 ctx.fillStyle='#b5c4bc'; ctx.font='18px Arial'; ctx.fillText(gender==='female'?'Female':gender==='male'?'Male':'Other',256,68);
 const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace; const mat=new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false}); const sp=new THREE.Sprite(mat); sp.scale.set(2.25,.42,1); sp.position.y=2.45; sp.renderOrder=20; return sp;
}
function playerColor(gender){return gender==='female'?'#d34b4b':gender==='male'?'#4d8db8':'#a27bc7';}

function startMusic(){music.volume=.30;music.play().catch(()=>{});}
function stopMusic(){music.pause();music.currentTime=0;}

import {mix,soundscape} from './systems/soundscape.js';
import {forestZone,watercourses} from './world-layout.js';
const FALLS=landmarks.find(l=>l.name==='Kurinji Falls');
let ambienceCtx=null,ambienceMaster=null,environment=null,nextMix=0,chainTime=0;
let ambienceFilter=null;
function muffle(on){if(ambienceFilter)ambienceFilter.frequency.setTargetAtTime(on?420:18000,ambienceCtx.currentTime,.12);}
const ambienceSlider=$('#ambienceVolume');
ambienceSlider.value=localStorage.getItem('kx-atmosphere')??'70';
function setEnvironmentAudioEnabled(on){
 const volume=Number(ambienceSlider.value);
 ambienceSlider.previousElementSibling.textContent=volume+'%';
 ambienceMaster?.gain.setTargetAtTime(on?volume*.002:0,ambienceCtx.currentTime,.08);
}
ambienceSlider.oninput=()=>{
 localStorage.setItem('kx-atmosphere',ambienceSlider.value);
 setEnvironmentAudioEnabled(true);
};
setEnvironmentAudioEnabled(true);
document.addEventListener('visibilitychange',()=>setEnvironmentAudioEnabled(!document.hidden));
function startEnvironmentAudio(){
 if(environment)return;
 gameSfx.unlock();
 ambienceCtx=gameSfx.context();
 if(!ambienceCtx)return;
 ambienceMaster=ambienceCtx.createGain();ambienceMaster.gain.value=0;
 ambienceFilter=ambienceCtx.createBiquadFilter();ambienceFilter.frequency.value=18000;ambienceMaster.connect(ambienceFilter).connect(ambienceCtx.destination);
 environment=soundscape(ambienceCtx,ambienceMaster);
}
function updateSoundscape(now){
 if(!environment)return;
 if(!paused&&driving?.kind==='bicycle'&&Math.abs(driving.speed)>1&&now>=chainTime){
  const rate=Math.min(1.7,.65+Math.abs(driving.speed)*.09);
  environment.cue('chain',.13,rate);chainTime=now+310/rate;
 }
 if(now<nextMix)return;
 nextMix=now+180;
 const {x,z}=activePosition();
 const indoors=interiors.active||shop.active||metro.state.active||journey.state.aboard!==null||inside||depot?.active();
 environment.fade(mix(time,atmosphere==='rain',forestZone(x,z),Math.hypot(x-FALLS.x,z-FALLS.z),indoors,driving||passenger||drivingPlane,paused));
}
function networkBase(){return location.origin;}
async function net(path,options={}){
 try{
   const presence=path==='/api/player'||path.startsWith('/api/state?');
   const timeout=presence?12000:(!started&&path==='/api/economy'?30000:0);
   const signal=timeout?globalThis.AbortSignal?.timeout?.(timeout):undefined;
   const r=await fetch(networkBase()+path,{signal,...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});
   return r.ok?await r.json():null;
 }catch{return null}
}
import {setupVoice} from './voice.js';
const dial=setupVoice(()=>playerId,(id,value)=>{
 const actor=id==null?characters[character]:remotePlayers.get(id)?.userData.character;
 actor?.visual?.voiceLevel?.(value);
});
function sendPlayerState(){
 if(!started||!playerName)return;
 const p=activePosition();
 const ride=cabin.request()
 const vehicle=aquatics.boat?{kind:'boat',id:aquatics.fleet.indexOf(aquatics.boat),x:aquatics.boat.state.x,y:aquatics.boat.state.y,z:aquatics.boat.state.z,yaw:aquatics.boat.state.yaw}:driving?{kind:driving.kind,length:driving.length,speed:driving.speed,npcs:[...(driving.riders?.keys()||[]),...fixedSeats(driving)],x:p.x,y:p.y,z:p.z,yaw:driving.mesh.rotation.y,steer:driving.steer,...packet(driving)}:drivingPlane?{kind:'plane',x:p.x,y:p.y,z:p.z,yaw:startupPlane.rotation.y}:null;
 return net('/api/player',{method:'POST',body:JSON.stringify({ride,id:playerId,name:playerName,gender:playerGender,...appearance(),x:p.x,y:p.y,z:p.z,score:visited.size,kmx:kmx.sync,riding:!!passenger||cabin.riding,vehicle})}).then(r=>{if(r&&ride)cabin.confirm(r.ride,ride)});
}
function disposeRemotePlayer(g){
 if(!g)return;
 scene.remove(g);
 g.traverse(o=>{
  if(o.isMesh){o.geometry?.dispose?.();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose?.());else o.material.dispose?.();}}
  if(o.isSprite&&o.material?.map)o.material.map.dispose?.();
 });
}
function buildRemoteCharacter(gender,look){
 // Use the same full 3D traveller used by the local player instead of a network capsule.
 const person=createPerson('traveller',gender==='female',look);
 person.mesh.visible=true;
 return person;
}
function renderRemotePlayers(list){
 const seen=new Set();
 const seatsFor=id=>new Map((list||[]).filter(p=>p.ride?.driver===id&&p.ride.seat!=='aisle').map(p=>[p.ride.seat,p]))
 if(driving)driving.guests=seatsFor(playerId)
 for(const p of list||[]){
  if(p.id===playerId)continue; seen.add(p.id);
  let g=remotePlayers.get(p.id);
  const normalizedGender=['male','female','other'].includes(p.gender)?p.gender:'other';
  const traveller=['male','female'].includes(p.traveller)?p.traveller:normalizedGender;
  const look=p.outfit??{};
  const appearanceKey=JSON.stringify([traveller,look]);
  if(!g){
   g=new THREE.Group();
   const character=buildRemoteCharacter(traveller,look);
   g.add(character.mesh);
   g.add(makePlayerLabel(p.name,normalizedGender));
   g.userData.target=new THREE.Vector3(Number(p.x)||0,terrainHeight(Number(p.x)||0,Number(p.z)||0),Number(p.z)||0);
   g.userData.lastPosition=new THREE.Vector3(Number(p.x)||0,terrainHeight(Number(p.x)||0,Number(p.z)||0),Number(p.z)||0);
   g.userData.name=p.name; g.userData.gender=normalizedGender;
   g.userData.character=character;
   g.userData.walkPhase=Math.random()*Math.PI*2;
   g.userData.speed=0;
   scene.add(g); remotePlayers.set(p.id,g);if(started&&!paused)say(traveller==='female'?'femaleJoin':'maleJoin',0);
  }else if(g.userData.appearanceKey!==appearanceKey){
   // When the outfit or traveller changes, replace only the character mesh while keeping network state and label.
   const oldCharacter=g.userData.character;
   if(oldCharacter?.mesh){g.remove(oldCharacter.mesh);oldCharacter.mesh.traverse(o=>{if(o.isMesh){o.geometry?.dispose?.();o.material?.dispose?.();}});}
   const character=buildRemoteCharacter(traveller,look);
   g.add(character.mesh);
   g.userData.character=character;
   g.userData.gender=normalizedGender;
  }
  g.userData.appearanceKey=appearanceKey;g.userData.kmx=p.kmx;
  const x=Number(p.x)||0,z=Number(p.z)||0;
  g.userData.target.set(x,Number.isFinite(Number(p.y))?Number(p.y):terrainHeight(x,z),z);
  if(p.vehicle?.kind==='boat')aquatics.remoteBoat(p.vehicle);
  const vehicleState=p.vehicle&&typeof p.vehicle==='object'&&typeof p.vehicle.kind==='string'&&p.vehicle.kind!=='boat'?p.vehicle:null;
  const vehicleKind=vehicleState?.kind||null;
  if(g.userData.vehicleKind!==vehicleKind||g.userData.serial!==vehicleState?.serial){
   g.userData.serial=vehicleState?.serial;
   if(g.userData.vehicleObject?.machine){g.userData.vehicleObject.dispose();g.userData.vehicleObject=null}
   if(g.userData.vehicleObject){
    const oldMesh=g.userData.vehicleObject.mesh||g.userData.vehicleObject;
    scene.remove(oldMesh);
    oldMesh.traverse(o=>{if(o.isMesh){o.geometry?.dispose?.();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose?.());else o.material.dispose?.();}}});
   }
   g.userData.vehicleObject=null;g.userData.vehicleKind=vehicleKind;
   if(vehicleKind){const remoteVehicle=Object.hasOwn(pfSpecs,vehicleKind)?buildRacer(vehicleKind,vehicleState.config,'low'):vehicleKind==='plane'?createAircraft('Mugeena'):createVehicle(vehicleKind);scene.add(remoteVehicle.mesh||remoteVehicle);g.userData.vehicleObject=remoteVehicle;}
  }
  if(g.userData.vehicleObject&&vehicleState){
   if(g.userData.vehicleObject.machine){
    receive(g.userData.vehicleObject,vehicleState);g.visible=false;g.userData.name=p.name;continue
   }
   const remoteMesh=g.userData.vehicleObject.mesh||g.userData.vehicleObject;
   const oldX=remoteMesh.position.x,oldZ=remoteMesh.position.z;
   const prior=remoteMesh.position.clone()
   const previousYaw=remoteMesh.rotation.y
   remoteMesh.position.set(Number(vehicleState.x)||x,Number.isFinite(Number(vehicleState.y))?Number(vehicleState.y):terrainHeight(x,z),Number(vehicleState.z)||z);
   remoteMesh.rotation.y=Number(vehicleState.yaw)||0;g.visible=false;
   const remote=g.userData.vehicleObject;
   if(remote.visual&&remote.driverLook!==appearanceKey){
    remote.driver?.removeFromParent();remote.driver=seatedDriver(remote,g.userData.character.mesh);
    remote.visual.add(remote.driver);remote.driverLook=appearanceKey;
   }
   if(vehicleState.open){
    if(remote.remoteId&&remoteMesh.position.distanceTo(prior)<48){
     remote.goal=remoteMesh.position.clone();remote.goalYaw=remoteMesh.rotation.y
     remoteMesh.position.copy(prior);remoteMesh.rotation.y=previousYaw
    }else remote.goal=null
    remote.remoteId=p.id;remote.speed=vehicleState.speed;remote.reserved=vehicleState.occupied
    remote.guests=seatsFor(p.id);showPassengers(remote)
   }
   if(remote.roll){
    if(remote.initialized)rollFromMotion(remote,oldX,oldZ,Number(vehicleState.steer)||0);
    remote.initialized=true;
   }
  }else g.visible=!p.riding;
  g.userData.name=p.name;
 }
 for(const [id,g] of remotePlayers){
  if(!seen.has(id)){
   if(g.userData.vehicleObject?.machine){g.userData.vehicleObject.dispose();g.userData.vehicleObject=null}if(g.userData.vehicleObject){const vm=g.userData.vehicleObject.mesh||g.userData.vehicleObject;scene.remove(vm);vm.traverse(o=>{if(o.isMesh){o.geometry?.dispose?.();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose?.());else o.material.dispose?.();}}});}
   disposeRemotePlayer(g);remotePlayers.delete(id);
  }
 }
}
function updateRemotePlayers(dt){
 const ride=cabin.request()
 if(ride&&remotePlayers.get(ride.driver)?.userData.vehicleObject!==cabin.vehicle)cabin.confirm(null,ride)
 for(const g of remotePlayers.values()){
  if(g.userData.vehicleObject?.machine)interpolate(g.userData.vehicleObject,dt,{rain:atmosphere==='rain',night:time<6||time>=19})
  const car=g.userData.vehicleObject
  if(car?.goal&&!car.machine){
   const alpha=1-Math.exp(-5*dt)
   car.mesh.position.lerp(car.goal,alpha)
   const delta=car.goalYaw-car.mesh.rotation.y
   car.mesh.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*alpha
  }
  const t=g.userData.target;
  if(!t)continue;
  const before=g.position.clone();
  const alpha=1-Math.exp(-12*dt);
  g.position.lerp(t,alpha);
  const dx=g.position.x-before.x,dz=g.position.z-before.z;
  const distance=Math.hypot(dx,dz);
  const speed=distance/Math.max(dt,.001);
  g.userData.speed=THREE.MathUtils.damp(g.userData.speed||0,Math.min(speed,7),8,dt);
  if(distance>.0005)g.rotation.y=Math.atan2(-dx,-dz);
  const character=g.userData.character;
  if(character){
   g.userData.walkPhase+=(g.userData.speed>.08?dt*(g.userData.speed>3?1.5:1):dt*.2);
   character.animate(g.userData.speed,g.userData.walkPhase);
  }
 }
}

async function syncOnline(){if(!playerName)return;const p=activePosition();const state=await net('/api/state?self='+encodeURIComponent(playerId));if(state){renderRemotePlayers(state.players);$('#onlineCount').textContent=(state.players?.length||0)+' online';if(state.messages?.length){renderMessages(state.messages.filter(m=>!m.signal));phone.receive(state.messages,state.serverTime);}}await sendPlayerState();if($('#messages').open)refreshOnlinePlayers();}
function renderMessages(items){const box=$('#messageInbox');if(!box)return;box.innerHTML=items.slice(-20).map(m=>`<div class="message-item"><b>${escapeHtml(m.fromName)}</b> <small>${new Date(m.time).toLocaleTimeString()}</small><br>${escapeHtml(m.text)}</div>`).join('');}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));}
async function refreshLeaderboard(){const data=await net('/api/leaderboard');const box=$('#leaderboardList');if(!box||!data)return;box.innerHTML=(data.players||[]).map((p,i)=>`<div class="leader-row"><b>#${i+1}</b><span>${escapeHtml(p.name)}<small> · ${p.gender}</small></span><b>${p.score||0}</b></div>`).join('')||'<p>No players yet.</p>';}
async function refreshOnlinePlayers(){const data=await net('/api/players?self='+encodeURIComponent(playerId));const sel=$('#messageTo');if(!sel||!data)return;const current=sel.value;sel.innerHTML='<option value="">Select an online player</option>'+(data.players||[]).map(p=>`<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} · ${escapeHtml(p.gender)}</option>`).join('');if(current)sel.value=current;}

await window.loadingStep?.(18);
await Promise.all([loadPBR(renderer),initializePeople(),
 eastRoad(scene).catch(error=>console.warn('Optional east scenery unavailable',error))]);
await window.loadingStep?.(45);
// Generate a single environment. Use the procedural sky if the HDR is unavailable.
const skyHDR=await new RGBELoader().loadAsync('./assets/textures/sky-hdri.hdr').catch(error=>{
 console.warn('Using procedural sky',error);return null;
});
const hdrPMREM=new THREE.PMREMGenerator(renderer);
if(skyHDR){
 skyHDR.mapping=THREE.EquirectangularReflectionMapping;
 scene.environment=hdrPMREM.fromEquirectangular(skyHDR).texture;
}else{
 const skyScene=new THREE.Scene();skyScene.add(sky.clone());
 scene.environment=hdrPMREM.fromScene(skyScene,.04,.1,6000).texture;
}
hdrPMREM.dispose();scene.environmentIntensity=.65;
await window.loadingStep?.(58);
const kitAssets=await loadKitAssets(renderer,window.loadingStep);
const travellerLooks={male:outfit('male'),female:outfit('female')};
function appearance(){return {traveller:character,outfit:travellerLooks[character]}}
await window.loadingStep?.(72);
const world=await createWorld(scene,{assets:kitAssets,renderer,progress:window.loadingStep}),metro=createMetroInterior(scene,world.railway,createPerson),journey=createMetroJourney(world.railway),interiors=world.interiors,characters={male:createPerson('traveller',false,travellerLooks.male),female:createPerson('traveller',true,travellerLooks.female)};
// Clone the selected rig so riding never mutates its walking or wardrobe pose.
function seatedDriver(v,source=characters[character].mesh){
 const m=source.clone(true),two=TWO_WHEELERS.includes(v.kind);
 const cycle=v.kind==='bicycle',scooter=['scooter','moped'].includes(v.kind);
 const c=two?{x:0,hipY:v.kind==='bike'?.94:1,hipZ:cycle?.222:v.length*.12}:driverSeat(v.kind,v.spec);
 const lean=v.kind==='bike'?.55:cycle?.35:v.kind==='sport'?.38:scooter?.1:two?.22:.08;
 const hip=.93;
 const compact=!two&&!c.open&&!c.tall&&c.hipY<.9;
 if(v.cabin)m.scale.multiplyScalar(v.cabin.small?.746:v.cabin.bus?.92:.82);
 else if(compact)m.scale.multiplyScalar(.89);
 m.position.set(c.x,c.hipY-hip*m.scale.y,c.hipZ);
 m.rotation.set(0,0,0);m.visible=true;m.userData.rider=true;
 poseRider(m,false);
 const body=m.children[0];body.position.set(0,hip-hip*Math.cos(lean),hip*Math.sin(lean));body.rotation.set(-lean,0,0);
 const wrap=m.getObjectByName('mundu');if(wrap)wrap.visible=false;
 for(let i=0;i<2;i++){
  const side=i?1:-1,leg=m.getObjectByName('metro-leg'+i),arm=m.getObjectByName('metro-arm'+i);
  const knee=leg.children.find(c=>c.isGroup),elbow=arm.children.find(c=>c.isGroup);
  if(wrap)for(const part of [...leg.children,...knee.children])if(part.isMesh)part.visible=true;
  leg.visible=true;leg.rotation.set((cycle?.95:two?1.11:1.49)+lean,0,two?side*.31:0);
  if(!two){knee.scale.y=.76;knee.scale.z=.9;}
  knee.rotation.set(cycle?-1.25:scooter?-1.38:two?-1.92:-.88,0,0);
  arm.rotation.set((cycle?.83:v.kind==='bike'?.67:two?.56:.86)+lean,0,two?side*.18:-side*.09);
  elbow.rotation.set(cycle?.16:v.kind==='bike'?.36:two?.54:.62,0,0);
 }
 return m;
}
// Only nearby vehicles need an articulated face, hands and clothing.
const trafficLooks=new Map();
function detailDriver(v,distance){
 if(!v.driver||v.playerRider||!v.visual)return;
 const close=distance<(v.driver.detail?.visible?34:28);
 if(close&&!v.driver.detail){
  const low=v.driver,group=new THREE.Group();
  const uniform=['auto','goodsauto','bus','swift','private','taxi'].includes(v.kind);
  const variant=uniform?0:1+(v.ai?.slot??0)%4;
  if(!trafficLooks.has(variant)){
   const top=['#b48b56','#36604c','#895038','#475e8d','#a0363c'][variant];
   trafficLooks.set(variant,createPerson(uniform?'driver':'resident',variant===3,{color:top}).mesh);
  }
  const detail=seatedDriver(v,trafficLooks.get(variant));
  if(TWO_WHEELERS.includes(v.kind)&&v.kind!=='bicycle'){
   const shell=new THREE.Mesh(new THREE.SphereGeometry(1,18,10,0,Math.PI*2,0,1.72),M.black);
   shell.scale.set(.167,.148,.157);shell.position.set(0,1.70,0);
   shell.rotation.x=v.kind==='bike'?.5:.22;
   detail.children[0].add(shell);
  }
  group.add(low,detail);group.detail=detail;group.low=low;v.driver=group;v.visual.add(group);
 }
 if(v.driver.detail){
  const {low,detail}=v.driver;
  detail.visible=close;
  const start=low.userData.passengerStart;
  low.visible=!close||!!start;
  if(start)low.geometry.setDrawRange(close?start:0,Infinity);
 }
}
const depot=terminal(scene,world,toast,spendMoney);
// Fare marker for taxi/bus jobs: a floating gold ring over the current pickup
// or drop-off point, shown only while the player is actively on that job.
const fareMarker=(()=>{const g=new THREE.Group();const ring=new THREE.Mesh(new THREE.RingGeometry(2.6,3.3,32),new THREE.MeshBasicMaterial({color:'#ffce6b',transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;g.add(ring);g.visible=false;scene.add(g);return g;})();

const initial=money
let estate={},inside='',registry={},queue=Promise.resolve()
let progressVersion,saveTimer
function scheduleProgress(){
 if(!started)return
 clearTimeout(saveTimer)
 saveTimer=setTimeout(()=>bank('sync'),250)
}
function restoreProgress(p){
 missionCompleted.clear()
 for(const m of missions){
  if(p.completed.includes(m.id))missionCompleted.add(m.id)
  delete missionProgress[m.id]
  const state=p.missions[m.id]
  if(state && typeof state==='object')missionProgress[m.id]=state
 }
 activeMissionId=missions.some(m=>m.id===p.active&&!missionCompleted.has(m.id))?p.active:null
 visited=new Set(p.visited.filter(x=>landmarks.some(l=>l.name===x)))
 try{
  localStorage.setItem(MISSION_SAVE_KEY,JSON.stringify({completed:[...missionCompleted],progress:missionProgress,active:activeMissionId}))
  localStorage.setItem(identity.prefix+'perunna-v2-progress',JSON.stringify([...visited]))
 }catch{}
}
import {crewMenu} from './crew.js?v=kx31'
const ownedCars=new Map()
let passenger=null
function summon(v){
 if(driving||drivingPlane||passenger||inside||metro.state.active||interiors.active){toast('Go outside on foot first');return}
 const car=ownedCars.get(v.id)||createVehicle(v.model)
 const p=player.position
 for(let r=4;r<=12;r+=4)for(let i=0;i<8;i++){
  const x=p.x+Math.cos(i*Math.PI/4)*r,z=p.z+Math.sin(i*Math.PI/4)*r
  if(vehicleBlocked(x,z,car)||Math.abs(driveHeight(x,z)-p.y)>2)continue
  if(!ownedCars.has(v.id)){scene.add(car.mesh);world.parked.push(car);ownedCars.set(v.id,car)}
  car.mesh.position.set(x,driveHeight(x,z)+.08,z)
  waypoint={name:car.spec.name,x,z};manualWaypoint=true
  closeDialog('crew');toast('Vehicle ready · E to drive');return
 }
 closeDialog('crew');toast('Find a clear road to bring your car')
}
const crew=crewMenu({bank,toast,open:openDialog,close:closeDialog,spawn:summon,
 canOffer:v=>!driving||ownedCars.get(v.id)!==driving,
 route:p=>{waypoint=p;manualWaypoint=true}})
function crewState(r){
 if(!r.multi)return
 crew.update(r)
 for(const [id,v] of ownedCars){
  if(r.multi.cars.some(c=>c.id===id&&c.mine&&!c.price))continue
  if(v===driving){driving=null;player.visible=true;syncDriveAudio()}
  scene.remove(v.mesh);ownedCars.delete(id)
  const index=world.parked.indexOf(v);if(index>=0)world.parked.splice(index,1)
 }
 const a=r.multi.activity
 const next=a?.riding&&a.first?a.other:null
 if(passenger&&!next){
  player.visible=true
  for(const side of [2.8,-2.8,5,-5]){
   const x=player.position.x+side,z=player.position.z
   if(!blocked(x,z)){player.position.set(x,driveHeight(x,z)+.22,z);break}
  }
 }
 passenger=next
}
function followDriver(){
 const remote=remotePlayers.get(passenger.id)?.userData.vehicleObject
 const target=(remote?.mesh||remote)?.position||passenger
 player.position.set(target.x,target.y,target.z)
 player.visible=false
}
function presence(){
 const {x,y,z}=activePosition()
 return {x,y,z,id:playerId,name:playerName,vehicle:driving?.kind||'',free:!cabin.riding&&!driving&&!drivingPlane&&!inside&&!metro.state.active&&!interiors.active&&journey.state.aboard===null}
}

function bank(action,params={}){
 const send=async()=>{
 const progress=action==='sync'?{completed:[...missionCompleted],missions:missionProgress,active:activeMissionId,visited:[...visited]}:undefined
 const body=JSON.stringify({presence:presence(),progress,progressVersion,action,username:identity.name,secret,initial,inside,firstDone:missionCompleted.has(missions[0].id),nonce:makePlayerId(),...params})
  const r=await net('/api/economy',{method:'POST',body})
  if(!r||!Number.isSafeInteger(r.balance))return {error:'Economy server unavailable'}
  if(progress && r.life?.progress){
   const version=r.life.progressVersion
   if(progressVersion===undefined || version!==progressVersion+1 || r.progressConflict)restoreProgress(r.life.progress)
   progressVersion=version
  }
  estate=r;crewState(r)
  if(r.gift)toast('Free home • '+r.gift+' • B → Estates → My properties')
  if(!r.allowed&&inside)shop.exit()
  if(!r.error && (action==='mission'||action==='wage'||(action==='legacy'&&params.amount>0)))gameSfx.play('reward',.46);
  registry=r.deeds;money=r.balance
  return r
 }
 queue=queue.then(send,send)
 return queue
}
let periodicSyncBusy=false;
setInterval(async()=>{
 if(!started||!gameReady||renderStopped||periodicSyncBusy)return;
 periodicSyncBusy=true;
 try{await bank('sync')}finally{periodicSyncBusy=false}
},4000)
function addMoney(n){return bank('legacy',{amount:n}).then(r=>{if(r.error)toast(r.error);return !r.error})}
function saveMissionState(){scheduleProgress();try{localStorage.setItem(MISSION_SAVE_KEY,JSON.stringify({completed:[...missionCompleted],progress:missionProgress,active:activeMissionId}));}catch{}}
function missionProgressFor(mission){let p=missionProgress[mission.id];if(!p||typeof p!=='object')p=missionProgress[mission.id]={landmarks:[],events:{}};if(!Array.isArray(p.landmarks))p.landmarks=[];if(!p.events||typeof p.events!=='object')p.events={};return p;}
function activeMission(){return missions.find(m=>m.id===activeMissionId&&!missionCompleted.has(m.id))||null;}
function nextMission(){return missions.find(m=>!missionCompleted.has(m.id))||null;}
function recordMissionEvent(event){const m=activeMission();if(!m||!m.objectives.some(o=>o.kind==='event'&&o.event===event))return;const p=missionProgressFor(m);p.events[event]=(Number(p.events[event])||0)+1;saveMissionState();}
function missionBoardNearby(){return !driving&&!drivingPlane&&Math.hypot(player.position.x-missionBoard.x,player.position.z-missionBoard.z)<5.5;}
function interactMissionBoard(){
 const current=activeMission();
 if(current){say('quit');activeMissionId=null;saveMissionState();manualWaypoint=false;missionStepKey='';missionWaypointRef=missionBoard;waypoint=missionBoard;toast('Clocked out of '+current.title+'. Progress saved.');return;}
 const next=nextMission();if(!next){toast('All mission contracts are complete.');return;}
 say('contract');activeMissionId=next.id;missionProgressFor(next);saveMissionState();manualWaypoint=false;missionStepKey='';missionWaypointRef=null;toast('Accepted mission: '+next.title+'. Follow the gold waypoint.');
}
function nearestJobSite(){let best=null,d=Infinity;for(const s of world.jobSites){if(s.kind==='retail')continue;const n=Math.hypot(player.position.x-s.x,player.position.z-s.z);if(n<d){d=n;best=s;}}return d<6?best:null;}
function randomRoadPoint(cx,cz,minR,maxR){for(let tries=0;tries<30;tries++){const r=roads[Math.floor(Math.random()*roads.length)];if(!r||r.width<4)continue;const t=Math.random(),x=r.a[0]+(r.b[0]-r.a[0])*t,z=r.a[1]+(r.b[1]-r.a[1])*t,d=Math.hypot(x-cx,z-cz);if(d>=minR&&d<=maxR&&!isWater(x,z))return {x,z};}return {x:cx+(Math.random()-.5)*maxR,z:cz+(Math.random()-.5)*maxR};}
function hireJob(site){job={role:site.role,kind:site.kind,pay:site.pay,site,vehicleKinds:site.vehicleKinds||null};customerWaiting=false;customerTimer=3+Math.random()*4;farePoint=null;toast('Hired as '+site.role+'. '+(site.kind==='counter'?'Stay at the counter — a customer will arrive soon.':'Get into the '+site.vehicleKinds[0]+' nearby and press E to start driving.'));}
function clockOutJob(){toast('Clocked out as '+job.role+'. Earned today: ₹'+money+'.');job=null;customerWaiting=false;farePoint=null;fareMarker.visible=false;}
async function payJob(amount,event,message){
 const missionId=activeMissionId
 if(!await addMoney(amount))return
 if(activeMissionId===missionId)recordMissionEvent(event)
 toast(message+' +₹'+amount)
}
function serveCustomer(){const amt=job.pay+Math.round(Math.random()*job.pay*.5);payJob(amt,'served','Served a customer.');customerWaiting=false;customerTimer=4+Math.random()*6;}
function updateJob(dt){
 if(!job)return;
 if(job.kind==='counter'){
  const atSite=!driving&&!drivingPlane&&Math.hypot(player.position.x-job.site.x,player.position.z-job.site.z)<6;
  if(atSite&&!customerWaiting){customerTimer-=dt;if(customerTimer<=0){customerWaiting=true;toast('A customer is waiting — press F to serve.');}}
 }else{
  const v=driving,active=v&&job.vehicleKinds.includes(v.kind);
  fareMarker.visible=active;
  if(active){
   if(!farePoint){farePoint=randomRoadPoint(v.mesh.position.x,v.mesh.position.z,120,500);fareStage='pickup';toast('Pick up the passenger at the gold marker.');}
   fareMarker.position.set(farePoint.x,terrainHeight(farePoint.x,farePoint.z)+1.6,farePoint.z);
   if(Math.hypot(v.mesh.position.x-farePoint.x,v.mesh.position.z-farePoint.z)<9){
    if(fareStage==='pickup'){fareStage='dropoff';if(busKind(v.kind))say('bus');farePoint=randomRoadPoint(v.mesh.position.x,v.mesh.position.z,150,700);toast('Passenger aboard — drive to the drop-off marker.');}
    else{const fare=job.pay+Math.round(Math.random()*job.pay*.6);payJob(fare,'fare','Trip complete!');farePoint=null;}
   }
  }else if(farePoint){farePoint=null;fareMarker.visible=false;}
 }
}
function interact(){
 if(!driving&&!drivingPlane){const result=world.hospital?.use();if(result){toast(result);return}}
 if(!driving&&!drivingPlane&&newCity.use(player.position))return;
 if(!driving&&!drivingPlane&&depot?.use(player.position,characters[character].mesh))return;
 const p=activePosition();
 if(missionBoardNearby()){interactMissionBoard();return;}
 if(job&&job.kind==='counter'&&customerWaiting&&!driving&&!drivingPlane&&Math.hypot(p.x-job.site.x,p.z-job.site.z)<6){serveCustomer();return;}
 const site=!driving&&!drivingPlane?nearestJobSite():null;
 if(site){if(job&&job.site===site){clockOutJob();}else{hireJob(site);}return;}
 talk();
}
// AI traffic follows actual road centerlines instead of moving on a hard-coded Z axis.
// Each route is composed directly from the world road segments, so vehicles stay on the
// same coordinate system used by the road meshes, minimap and collision checks.
const TRAFFIC_ROUTE_NAMES=['Dam Road','East Highway','South Backwater Road','West River Road','North Town Road','East Town Road','West Market Road','College Road'];
function buildTrafficRoute(name){
 const segs=roads.filter(r=>r.name===name);
 if(!segs.length)return null;
 const pts=[segs[0].a.slice(),segs[0].b.slice()];
 for(let i=1;i<segs.length;i++){
  const a=segs[i].a,b=segs[i].b,last=pts[pts.length-1];
  const da=Math.hypot(a[0]-last[0],a[1]-last[1]);
  const db=Math.hypot(b[0]-last[0],b[1]-last[1]);
  if(da<=db) pts.push(a.slice(),b.slice()); else pts.push(b.slice(),a.slice());
 }
 const compact=[]; for(const pt of pts){const last=compact[compact.length-1]; if(!last||Math.hypot(pt[0]-last[0],pt[1]-last[1])>.01)compact.push(pt);}
 return {name,points:compact,width:segs[0].width};
}
const trafficRoutes=TRAFFIC_ROUTE_NAMES.map(buildTrafficRoute).filter(Boolean);
function routePose(route,index,t,offset){
 const pts=route.points; const i=Math.max(0,Math.min(pts.length-2,index)); const a=pts[i],b=pts[i+1];
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.max(.001,Math.hypot(dx,dz));
 const nx=-dz/len,nz=dx/len;
 return {x:a[0]+(b[0]-a[0])*t+nx*offset,z:a[1]+(b[1]-a[1])*t+nz*offset,yaw:Math.atan2(dx,-dz),len};
}
function setupTrafficRoutes(){}
setupTrafficRoutes();
const SPAWN=PLAYER_SPAWN;const player=new THREE.Group();player.position.set(SPAWN.x,terrainHeight(SPAWN.x,SPAWN.z)+0.25,SPAWN.z);scene.add(player);for(const person of Object.values(characters)){player.add(person.mesh);person.mesh.visible=false;}let character='male';characters.male.mesh.visible=true;
const stride=new THREE.Vector2();
const externalCharacters={},externalVehicles=new Map(),externalNpcs=new Map();
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.10,.35,1.2);composer.addPass(bloom);composer.addPass(new OutputPass());
const realism=createRealism({renderer,composer,scene,camera,sun,collision:world.collision,water:scene.userData.water});
const cascadeLight=shadowCascade(scene,sun)
const lens=cinema(scene,camera,renderer,composer,realism.pass);
const aquatics=createAquatics({boats:world.boats,ground:groundHeight,deck:(x,z)=>driveHeight(x,z),watercourses,
 exitClear:(x,z,y)=>!blocked(x,z,.34,null,true,y),
 boardClear:(p,b)=>{
  const dx=b.x-p.x,dy=b.y+.5-p.y,dz=b.z-p.z,d=Math.hypot(dx,dy,dz);
  return d<.01||world.collision.rayDistance(p.x,p.y+.7,p.z,dx/d,dy/d,dz/d,d,.25)===Infinity;
 }});
const water=createUnderwater({scene,composer,camera,water:aquatics.water});
const roadWetness=installRoadWetness(world.roadMaterials),roadSpray=tyreMist(scene);
let tyreFxCooldown=0,boatWakeCooldown=0;
const rainCount=1800,rainPositions=new Float32Array(rainCount*6);for(let i=0;i<rainCount;i++){const n=i*6;rainPositions[n]=(Math.random()-.5)*90;rainPositions[n+1]=Math.random()*45;rainPositions[n+2]=(Math.random()-.5)*90;rainPositions[n+3]=rainPositions[n]+.12;rainPositions[n+4]=rainPositions[n+1]-.8;rainPositions[n+5]=rainPositions[n+2];}const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:'#c0d9de',transparent:true,opacity:.3,depthWrite:false}));scene.add(rain);rain.visible=false;
let previousView;
let ridePending=false
const passengerTravel={
 stations:world.railway.stations.filter(s=>s.entrance).map(s=>({name:'Rail · '+s.name,x:s.entrance.x,z:s.entrance.z})),
 async go(place,cost){
  if(ridePending)return
  if(driving||drivingPlane||passenger||cabin.active||interiors.active||metro.state.active||journey.state.aboard!=null||depot?.active())return toast('Start outdoors on foot')
  let stop
  for(const r of [2,4,7,10]){
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=place.x+r*Math.cos(a),z=place.z+r*Math.sin(a),y=driveHeight(x,z)
    if(Number.isFinite(y)&&!blocked(x,z)&&!world.collision.circleHits(x,z,.4,y+.05,y+1.75)){stop={x,y,z};break}
   }
   if(stop)break
  }
  if(!stop)return toast('No clear drop-off. Choose another destination.')
  ridePending=true
  try{
   if(!await spendMoney(cost))return toast('Fare not paid. Check the game wallet.')
   player.position.set(stop.x,stop.y+.18,stop.z);verticalSpeed=0;stride.set(0,0)
   closeDialog('market');toast((cost===30?'Auto':'Taxi')+' · '+place.name+' · ₹'+cost)
  }finally{ridePending=false}
 }
}
const shop=retail({travel:passengerTravel,saveId:identity.prefix,hour:()=>time,say:event=>say(event==='counter'?(time>=12&&time<16?'lunch':'store'):event),status:()=>estate,track:k=>inside=k,world,scene,person:createPerson,p:player.position,balance:()=>money,bank,deeds:()=>registry,toast,open:openDialog,close:closeDialog,net,id:()=>playerId,job:()=>job,route:w=>{waypoint=w;manualWaypoint=true},camera:inside=>{
 if(inside){previousView=[firstPerson,orbit,pitch];firstPerson=true;orbit=0;pitch=.1}else [firstPerson,orbit,pitch]=previousView;
 verticalSpeed=0;camera.position.copy(player.position);camera.position.y+=1.5;
}});
const keys=new Set();const dialogs=[...document.querySelectorAll('dialog')];
const billboards=createBillboards({scene,world,spend:spendMoney,earn:addMoney,toast});
const walkin=keralaTown({scene,world,player,camera,receive:shop.receive,paused:()=>paused,spend:spendMoney,toast,view:{get:()=>firstPerson,set:v=>{firstPerson=v}}});
const newCity=cityLife({scene,lift:(t,h)=>{verticalSpeed=0;stride.set(0,0);player.position.set(t.x,85.09+h,t.z);firstPerson=true},open:openDialog,close:closeDialog,toast,pay:spendMoney,balance:()=>money,audio:()=>[ambienceCtx,ambienceMaster]});
function toast(text){$('#toast').classList.toggle('contract',/^(Accepted mission|Mission complete)/.test(text));$('#toast').textContent=touch?touchHint(text):text;$('#toast').hidden=false;toastUntil=performance.now()+4300;}
const cabin=cabins({pay:spendMoney,scene,player,camera,person:createPerson,toast,world,blocked,ground:driveHeight,keys})
const touchCabin=rideUI({press:code=>window.dispatchEvent(new KeyboardEvent('keydown',{code})),release:code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}))})
function nearCabin(){
 if(driving||passenger||drivingPlane||interiors.active||metro.state.active||journey.state.aboard!=null||depot?.active())return
 let best,range=2.15
 const p=player.position
 const shared=[...remotePlayers.values()].map(g=>g.userData.vehicleObject).filter(v=>v?.remoteId)
 for(const v of [...shared,...world.parked,...world.traffic,...world.parking.fleet,...depot?.fleet||[]]){
  if(v.ai?.service||!supported(v)||!v.mesh.visible||!v.spec||Math.abs(v.mesh.position.y-p.y)>2.8)continue
  const dx=p.x-v.mesh.position.x,dz=p.z-v.mesh.position.z,a=v.mesh.rotation.y
  const dist=Math.hypot(Math.max(0,Math.abs(dx*Math.cos(a)-dz*Math.sin(a))-v.spec.width/2),Math.max(0,Math.abs(dx*Math.sin(a)+dz*Math.cos(a))-v.length/2))
  if(dist<range){range=dist;best=v}
 }
 return best
}
var ridgeLife=highPass(scene,world,toast,addMoney,()=>driving,()=>[ambienceCtx,ambienceMaster],()=>{stamina=Math.min(100,stamina+22)});
const outdoorFix=new THREE.Vector3();
function mapPosition(){
 const p=activePosition();
 if(!shop.active&&!interiors.active&&!metro.state.active)outdoorFix.copy(p);
 return outdoorFix;
}
function activePosition(){return drivingPlane?startupPlane.position:driving?driving.mesh.position:player.position;}
const viewport=renderer.domElement
viewport.tabIndex=-1
function syncPause(){
 const wasPaused=paused
 dragging=false;touchCabin('');paused=!!document.getElementById('touchMenu')?.open||!started||dialogs.some(d=>d.open)||document.hidden;keys.clear();
 if(wasPaused && !paused){
  previous=null
  viewport.focus({preventScroll:true})
 }
}
function openDialog(id){const d=$('#'+id);if(!d.open)d.showModal();syncPause();}
function closeDialog(id){$('#'+id).close();syncPause();}
for(const d of dialogs){d.addEventListener('close',syncPause);d.addEventListener('cancel',()=>setTimeout(syncPause));}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeDialog(b.dataset.close));
$('#pauseButton').onclick=()=>openDialog('pause');$('#resume').onclick=()=>closeDialog('pause');$('#leaderboardButton').onclick=()=>{openDialog('leaderboard');refreshLeaderboard();};$('#messageButton').onclick=()=>{openDialog('messages');refreshOnlinePlayers();};$('#sceneLeaderboard').onclick=()=>{openDialog('leaderboard');refreshLeaderboard();};$('#sceneMessages').onclick=()=>{openDialog('messages');refreshOnlinePlayers();};$('#sendMessage').onclick=async()=>{const to=$('#messageTo').value.trim(),text=$('#messageText').value.trim();if(!to||!text)return toast('Enter a player ID and message.');const r=await net('/api/message',{method:'POST',body:JSON.stringify({from:playerId,to,text})});if(r?.ok){$('#messageText').value='';toast('Private message sent.');}else toast('Player not found or offline.');};
export async function enterWorld(){playerName=$('#playerName').value.trim()||'Player';playerGender=$('#genderSelect').value;chooseBody();localStorage.setItem('kurukkanmoola-x-name',playerName);localStorage.setItem('kurukkanmoola-x-gender',playerGender);sessionStorage.setItem('kurukkanmoola-x-player-id',playerId);await net('/api/player',{method:'POST',body:JSON.stringify({id:playerId,name:playerName,gender:playerGender,...appearance(),x:player.position.x,z:player.position.z,score:visited.size})});if((await bank('sync')).error){throw Error('Could not load saved progress.')}startEnvironmentAudio();setEnvironmentAudioEnabled(true);await window.loadingStep?.(96);started=true;say(character+'Start');document.body.classList.remove('intro-active');$('#start').hidden=true;stopMusic();orbit=0;
 const region=new URLSearchParams(location.search).get('region')
 const startPoint=new Map([['Estate',[1250,1764]],['Dam',[1180,2190]],['Town',[155,75]],['Paddy',[-1720,-1950]]]).get(region)
 if(region==='Hospital'&&dispatch){
  const h=world.hospital,P=dispatch.v.mesh.position;
  player.position.set(P.x+2.35*h.c,P.y+.1,P.z-2.35*h.s);
  orbit=h.a+Math.PI/2;player.rotation.y=orbit;
 }else if(startPoint){const [x,z]=startPoint;player.position.set(x,terrainHeight(x,z)+.29,z);orbit=0;player.rotation.y=0}
 else if(new URLSearchParams(location.search).has('jungle')){
 player.position.set(-2800,94.52,-615);orbit=-.52;player.rotation.y=orbit;
 }else if(new URLSearchParams(location.search).has('bank')){
 player.position.set(-3318.96,279.1,1713.5);orbit=-1.107;player.rotation.y=orbit;
 }else if(new URLSearchParams(location.search).has('east')){
 player.position.set(49,85.33,6);orbit=-1.85;player.rotation.y=orbit;
 }
 camDistance=6.5;camera.position.copy(player.position).add(new THREE.Vector3(Math.sin(orbit)*6.5,2.9,Math.cos(orbit)*6.5));syncPause();toast('Press B to mark the supermarket and real estate office.');
 // Draw only after the player and camera are ready. Keep first-frame errors
 // inside the menu's retry handler instead of starting a failing render loop.
 updateLights(0);updateCamera(0);updateUI(.2);
 await window.loadingStep?.(98);
 if(renderer.getContext().isContextLost())throw Error('Graphics context lost. Retry startup.');
 renderWorld(0);
 await window.loadingStep?.(100);
 if(renderer.getContext().isContextLost())throw Error('Graphics context lost. Retry startup.');
 gameReady=true;
 queueModels();
 requestAnimationFrame(frame);
};
function resetWaterTravel(){
 if(aquatics.boat){aquatics.boat.state.speed=0;aquatics.boat=null;poseRider(characters[character].mesh,false)}
 Object.assign(aquatics.swim,newSwimState());player.rotation.x=0;wasAfloat=false;
}
$('#unstick').onclick=()=>{
 const note=$('#recoveryNote'),v=driving,origin=activePosition();
 const explain=message=>{note.textContent=message;note.hidden=false};
 if(passenger||cabin.active||drivingPlane||aquatics.boat||depot?.active()||journey.state.aboard!==null||
    journey.state.lift||metro.state.active||interiors.active||shop.active||walkin.active||inside||
    world.hospital?.inside(origin.x,origin.z)||v?.machine||inPark(origin)||kmx.target)
   return explain('Available outdoors on foot or in an ordinary road vehicle.');
 if(v&&!stoppedForExit(v.speed))return explain('Stop the vehicle first.');
 const spot=nearbyLanding(origin,{
   length:v?.length,width:v?.spec.width,yaw:v?.mesh.rotation.y,
   height:driveHeight,dry:(x,z)=>!isWater(x,z)&&!inPark({x,z})&&!world.hospital?.inside(x,z),
   blocked:(x,z,r,y)=>blocked(x,z,r,v,false,y)||!!v&&structureBlocksVehicle(x,z,r)
 });
 if(!spot)return explain('No clear ground within 12 m. Try returning to town.');
 note.hidden=true;
 resetWaterTravel();stride.set(0,0);currentSpeed=verticalSpeed=0;
 if(v){
   v.speed=v.steer=v.passBounce=v.passPitch=0;v.roadChassis=null;v.kmxFlight=null;
   v.mesh.position.set(spot.x,spot.y+(v.roll?0:.08),spot.z);
   player.position.copy(v.mesh.position);
 }else player.position.set(spot.x,spot.y+.18,spot.z);
 closeDialog('pause');toast('Moved to clear ground nearby.');
};
$('#pause').addEventListener('close',()=>{$('#recoveryNote').hidden=true});
$('#reset').onclick=()=>{
 stride.set(0,0);currentSpeed=0;
 resetWaterTravel();
 teaTransition++;
 $('#fade').classList.remove('on');
 if(interiors.active)interiors.exit();
 teaReturn=null;
 cabin.reset();shop.exit();combat.reset();if(drivingPlane){drivingPlane=null;planeSpeed=0;planeThrottle=0;startupPlane.position.copy(startupPlane.userData.home);startupPlane.rotation.set(0,0,0);player.visible=true;}if(driving){const v=driving;if(v.playerRider){v.driver?.removeFromParent();v.driver=null;v.playerRider=false;}driving.speed=0;driving=null;player.visible=true;}if(metro.state.active)metro.exit();journey.stand();journey.state.aboard=null;journey.state.lift=null;journey.state.ticket=null;player.position.set(SAFE_SPAWN.x,SAFE_SPAWN.y,SAFE_SPAWN.z);verticalSpeed=0;orbit=0;firstPerson=false;camDistance=6.5;camera.position.copy(player.position).add(new THREE.Vector3(0,2.9,6.5));closeDialog('pause');toast('Returned to the town entrance.');};
const refNames=['Character','Vehicles','Street','Overview','Buildings','NPCs','Map','Landscape target','World layout'];const refFiles=['01-character','02-vehicles','03-street','04-overview','05-buildings','06-npcs','07-map','08-landscape-target','09-world-layout'];refNames.forEach((name,i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>{document.querySelectorAll('#referenceTabs button').forEach(c=>c.classList.remove('active'));b.classList.add('active');$('#referenceImage').src='assets/references/'+refFiles[i]+'.png';$('#referenceImage').alt=name+' reference sheet';};$('#referenceTabs').appendChild(b);if(!i)b.click();});
const elephantBanks=world.fauna.wildlife.forest.elephants.filter((e,i,list)=>list.findIndex(o=>o.river===e.river)===i).map(({river,route:r})=>({name:"Elephants · "+river,x:r.x,z:r.z}));
const places=[kmxGate,...landmarks,...elephantBanks,...world.parking.lots.map(l=>({name:'P · '+l.s.name,x:l.center.x,z:l.center.z})),...world.railway.stations.filter(s=>s.entrance).map(s=>({name:'Rail · '+s.name,x:s.entrance.x,z:s.entrance.z}))];
const kmx=motorsport({scene,world,toast,rpc:(op,args)=>pf.rpc(op,args),pay:addMoney,car:()=>driving,peers:remotePlayers,ready:()=>started&&!paused&&!passenger&&!cabin.active&&journey.state.aboard===null&&!depot?.active()&&!drivingPlane&&!inside&&!metro.state.active&&!interiors.active,
 route:p=>{waypoint=p;manualWaypoint=true},place:q=>{
 if(!driving)return
 driving.kmxFlight=null;driving.speed=driving.steer=0;driving.mesh.position.set(q.x,driveHeight(q.x,q.z)+.13,q.z);driving.mesh.rotation.y=orbit=q.yaw;player.position.copy(driving.mesh.position)
 }})
const pf=paddock({scene,world,toast,car:()=>driving,pos:activePosition,quality:()=>$('#quality').value,route:p=>{waypoint=p;manualWaypoint=true},net,id:()=>playerId,keys,park:kmx,player,base:driveHeight,
 ready:()=>started&&!paused&&!passenger&&!cabin.active&&journey.state.aboard===null&&!depot?.active()&&!drivingPlane&&!inside&&!metro.state.active&&!interiors.active,open:openDialog,close:closeDialog,pay:addMoney,blocked:vehicleBlocked,enter:enterExit,presence:sendPlayerState,drain:async()=>{while(pfNetworkBusy)await new Promise(r=>setTimeout(r,20))},
 mount:v=>{driving=v;player.visible=false;player.position.copy(v.mesh.position);orbit=v.mesh.rotation.y;pitch=.21;camDistance=Math.max(5.5,v.length*1.72);gesture='';firstPerson=false;syncDriveAudio();return sendPlayerState()}})
{const b=document.createElement('button');b.textContent=kmxGate.name;b.onclick=()=>{waypoint=kmxGate;manualWaypoint=true;closeDialog('garage');toast('KMX • Eastern Bypass • Y for events inside')};$('#vehicleList').appendChild(b)}
if(depot){const b=document.createElement("button");b.textContent="Kurukkanmoola Bus Stand · 4 bays";b.onclick=()=>{waypoint={name:"Bus Stand",...world.town.bus.door};manualWaypoint=true;closeDialog("garage");toast("Follow the blue marker to the terminal")};$("#vehicleList").appendChild(b)}
let savedDispatchRoute;
const dispatch=world.hospital?.van?rescue(scene,world,driveHeight,p=>{
 if(p){savedDispatchRoute??={waypoint,manualWaypoint};waypoint=p;manualWaypoint=true}
 else if(savedDispatchRoute){({waypoint,manualWaypoint}=savedDispatchRoute);savedDispatchRoute=null}
},toast):null;
if(dispatch)world.parked.push(dispatch.v);
world.parked.forEach(v=>{const b=document.createElement('button');b.textContent=v.spec.name;b.onclick=()=>{waypoint={name:v.spec.name,get x(){return v.mesh.position.x;},get z(){return v.mesh.position.z;}};manualWaypoint=true;closeDialog('garage');toast('Find '+v.spec.name+' at the blue map marker.');};$('#vehicleList').appendChild(b);});
function driveHeight(x,z){return Math.max(eastFloor(x,z),ridgeLife?.floor(x,z)??-Infinity,world.pavementHeight(x,z,terrainHeight(x,z)),world.parking.bridgeHeight(x,z));}
// Cache only local dynamic obstacles during a movement tick; other calls keep the full list.
const probe=new VehicleProbe();
let localVehicleProbe=null,inMotionTick=false;
function collisionVehicles(){return [...depot?.fleet||[],...world.parked,...world.traffic,...world.parking.fleet,combat?.patrol];}
function blocked(x,z,r=.32,ignoreVehicle=null,swimmer=false,atY=activePosition().y){

 if(ridgeLife?.blocks(x,z,r))return true;
 if(!driving&&!drivingPlane&&towerWall(player.position,x,z))return true;
 if(!driving&&!drivingPlane&&atSite(player.position)?.grand){
  const h=gallery(x,z,player.position.y),old=gallery(player.position.x,player.position.z,player.position.y)
  if(h>player.position.y+.45||old>85.6&&h<old-.5)return true;
 }
 if(walkin.blocked(x,z,!!driving))return true;if(shop.active)return shop.blocked(x,z);
 if(metro.state.active)return !metro.canMove(x,z);
 if(!driving&&world.railway.blocks(x,z,atY,r))return true;
 // Collision: world bounds, open-water barriers, solid structures (CollisionWorld: oriented boxes in a spatial hash) and other vehicles.
 if(x<worldBounds.west+r||x>worldBounds.east-r||z<worldBounds.south+r||z>worldBounds.north-r)return true;
 if(!swimmer&&isWater(x,z)){const nearby=nearestRoad(x,z);if(nearby.distance>nearby.road.width/2-r&&!Number.isFinite(world.parking.bridgeHeight(x,z)))return true;}
 const height=ignoreVehicle?Math.max(1.75,ignoreVehicle.spec.height||0,ignoreVehicle.length>5?3.25:2):1.75;
 if(world.hospital?.hits(x,z,atY,r)||world.collision.circleHits(x,z,r,atY-.4,atY+height))return true;
 if(inMotionTick&&!localVehicleProbe){
   localVehicleProbe=probe.collect(x,z,depot?.fleet,world.parked,world.traffic,world.parking.fleet);
   if(combat?.patrol)localVehicleProbe.vehicles.push(combat.patrol);
 }
 const candidates=localVehicleProbe&&Math.abs(x-localVehicleProbe.x)<45&&Math.abs(z-localVehicleProbe.z)<45?localVehicleProbe.vehicles:collisionVehicles();
 for(const v of candidates)if(v!==ignoreVehicle&&vehicleCircleHits(v,x,z,r,atY,height))return true;
 return false;
}
function structureBlocksVehicle(x,z,r=.7){ if(Math.abs(x-2750)<19+r&&Math.abs(z-1340)<16+r)return true; return false; }
function findSafeSpawn(){
  // Start on the verge beside the starter car, never on the carriageway.
  const s=world.spawnSpot;
  if(s)for(const [dx,dz] of [[0,4.8],[0,-4.8],[4.8,0],[-4.8,0],[3.6,3.6],[-3.6,-3.6],[3.6,-3.6],[-3.6,3.6]]){const x=s.x+dx,z=s.z+dz;if(world.field.clearance(x,z)>1.3&&!isWater(x,z)&&!blocked(x,z,.34,null,false,terrainHeight(x,z)))return {x,z,y:terrainHeight(x,z)};}
  const candidates=[PLAYER_SPAWN,{x:0,z:650},{x:-80,z:650},{x:80,z:650},{x:0,z:520},{x:-120,z:520},{x:120,z:520}];
  for(const c of candidates){const y=terrainHeight(c.x,c.z);if(!isWater(c.x,c.z)&&!blocked(c.x,c.z,.34,null,false,y))return {x:c.x,z:c.z,y};}
  return {x:0,z:650,y:terrainHeight(0,650)};
}
function vehicleBlocked(x,z,v){const a=v.mesh.rotation.y,offset=v.length*.39;
 const pos=v.mesh.position,dx=x-pos.x,dz=z-pos.z,step=Math.hypot(dx,dz);
 if(step>.00001 && world.field.clearance(x,z)>1 && !world.parking.area(x,z) &&
    !Number.isFinite(world.parking.bridgeHeight(x,z))){
   const grade=(groundHeight(x,z)-groundHeight(pos.x,pos.z))/step;
   if(grade>(v.kind==='jeep'?.67:.42))return true;
 }
 for(const p of [-offset,0,offset]){const px=x-Math.sin(a)*p,pz=z-Math.cos(a)*p;
   if(blocked(px,pz,v.spec.width*.45,v))return true;
   if(structureBlocksVehicle(px,pz,Math.max(.7,v.spec.width*.42)))return true;
 }
 return false;
}
let combat;
const SAFE_SPAWN=findSafeSpawn(); const updateBirds=createBirds(scene,terrainHeight);
const signals = world.trafficSys?.signals?.heads
    ? signalModels(scene, world.trafficSys.signals.heads)
    : () => {};

const headlights = headlamps(scene);
const canFight=()=>!cabin.active&&!driving&&!drivingPlane&&!metro.state.active&&!interiors.active&&journey.state.aboard===null&&!journey.state.lift;
combat=createCombat({
 scene,world,player,person:()=>characters[character],playerBlocked:blocked,createVehicle,createPerson,box,sign,height:driveHeight,
 toast,onWarning:()=>say('fight'),
 solid:blocked,
 respawn:cop=>{resetWaterTravel();say(cop?'caught':'doctor',4);player.position.set(SAFE_SPAWN.x,SAFE_SPAWN.y+.18,SAFE_SPAWN.z);verticalSpeed=0;keys.clear();}
});
Object.assign(world.fauna.wildlife.forest.player,{
 vulnerable:()=>started&&!paused&&canFight()&&!depot?.active(),
 warn:kind=>toast("Wild "+kind+" approaching! Move away."),hit:combat.wildlifeHit
});
function createMissionBoard(){
 let spot=null;
 for(let r=8;r<=36&&!spot;r+=4)for(let i=0;i<16;i++){const a=i/16*Math.PI*2,x=SAFE_SPAWN.x+Math.cos(a)*r,z=SAFE_SPAWN.z+Math.sin(a)*r;if(world.field.clearance(x,z)>3.2&&!isWater(x,z)&&!world.collision.circleHits(x,z,1.8)){spot={x,z};break;}}
 spot||={x:SAFE_SPAWN.x+12,z:SAFE_SPAWN.z+8};
 const g=new THREE.Group();g.position.set(spot.x,terrainHeight(spot.x,spot.z),spot.z);g.rotation.y=Math.atan2(SAFE_SPAWN.x-spot.x,SAFE_SPAWN.z-spot.z);scene.add(g);
 const postGeo=new THREE.BoxGeometry(.18,2.5,.18),panelGeo=new THREE.BoxGeometry(3.6,1.8,.22),wood=M.wood;
 for(const x of [-1.45,1.45]){const post=new THREE.Mesh(postGeo,wood);post.position.set(x,1.25,0);post.castShadow=true;g.add(post);}
 const panel=new THREE.Mesh(panelGeo,wood);panel.position.set(0,2.15,0);panel.castShadow=true;g.add(panel);
 const c=document.createElement('canvas');c.width=1024;c.height=512;const ctx=c.getContext('2d');ctx.fillStyle='#193f37';ctx.fillRect(0,0,1024,512);ctx.strokeStyle='#eed098';ctx.lineWidth=10;ctx.strokeRect(18,18,988,476);ctx.textAlign='center';ctx.fillStyle='#f6e6bd';ctx.font='bold 98px Arial';ctx.fillText('MISSION BOARD',512,205);ctx.font='bold 48px Arial';ctx.fillText('PRESS F  ·  TAKE A CONTRACT',512,338);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const face=new THREE.Mesh(new THREE.PlaneGeometry(3.35,1.55),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));face.position.set(0,2.16,.125);g.add(face);
 const ring=new THREE.Mesh(new THREE.RingGeometry(1.5,1.8,40),new THREE.MeshBasicMaterial({color:'#eed098',transparent:true,opacity:.78,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.08;g.add(ring);
 return {name:'Mission Board',x:spot.x,z:spot.z};
}
missionBoard=createMissionBoard();
player.position.set(SAFE_SPAWN.x,SAFE_SPAWN.y+.18,SAFE_SPAWN.z);
// A bicycle is always available beside the player at startup.
const spawnBike=createVehicle('bicycle');
let bikeX=SAFE_SPAWN.x+2.6, bikeZ=SAFE_SPAWN.z+1.2;
for(const candidate of [[SAFE_SPAWN.x+2.6,SAFE_SPAWN.z+1.2],[SAFE_SPAWN.x-2.6,SAFE_SPAWN.z+1.2],[SAFE_SPAWN.x+2.6,SAFE_SPAWN.z-1.2],[SAFE_SPAWN.x-2.6,SAFE_SPAWN.z-1.2]]){
  if(!blocked(candidate[0],candidate[1],.55)&&world.field.clearance(candidate[0],candidate[1])>.9){bikeX=candidate[0];bikeZ=candidate[1];break;}
}
spawnBike.mesh.position.set(bikeX,terrainHeight(bikeX,bikeZ),bikeZ);
spawnBike.mesh.rotation.y=0;
scene.add(spawnBike.mesh);
world.parked.unshift(spawnBike);
// A flyable Mugeena aircraft is parked beside the player at every start.
const startupPlane=createAircraft('Mugeena');
startupPlane.userData.flyable=true;
startupPlane.userData.length=5.8;
startupPlane.userData.width=5.9;
startupPlane.userData.home=new THREE.Vector3(SPAWN.x+4.5,terrainHeight(SPAWN.x+4.5,SPAWN.z+1.2)+0.38,SPAWN.z+1.2);
startupPlane.position.copy(startupPlane.userData.home);
startupPlane.rotation.y=0;
// The starter plane was removed (it sat on the road next to the spawn point): it is never added to the scene and can never be entered.
startupPlane.visible=false;startupPlane.position.set(0,-2000,0);startupPlane.userData.home.set(0,-2000,0);
function nearestVehicle(){let best=null,d=Infinity;for(const v of world.parked){if(!v.mesh.visible)continue;const n=player.position.distanceTo(v.mesh.position);if(n<d){d=n;best=v;}}for(const v of world.traffic){if(!v.ai.active||!v.mesh.visible)continue;const n=player.position.distanceTo(v.mesh.position);if(n<d){d=n;best=v;}}return d<4.8?best:null;}
function nearestPlane(){return null;}
function updatePlane(dt){
  if(!drivingPlane){
    const ground=terrainHeight(startupPlane.position.x,startupPlane.position.z)+0.38;
    startupPlane.position.y=ground;
    planeSpeed=0;
    planePitch=0;
    planeRoll=0;
    return;
  }
  const throttleUp=keys.has('KeyW')||keys.has('ArrowUp');
  const throttleDown=keys.has('KeyS')||keys.has('ArrowDown');
  const yawLeft=keys.has('KeyA')||keys.has('ArrowLeft');
  const yawRight=keys.has('KeyD')||keys.has('ArrowRight');
  const climb=keys.has('Space');
  const descend=keys.has('ControlLeft')||keys.has('ControlRight');
  planeThrottle=THREE.MathUtils.clamp(planeThrottle+(throttleUp?.38:-.12)*dt-(throttleDown?.60*dt:0),0,1);
  const targetSpeed=planeThrottle*34;
  planeSpeed=THREE.MathUtils.damp(planeSpeed,targetSpeed,1.9,dt);
  const targetRoll=(yawRight?1:0)-(yawLeft?1:0);
  planeRoll=THREE.MathUtils.damp(planeRoll,targetRoll*0.62,3.6,dt);
  const targetPitch=(climb?1:0)-(descend?1:0);
  planePitch=THREE.MathUtils.damp(planePitch,targetPitch*0.42,3.4,dt);
  startupPlane.rotation.z=-planeRoll;
  startupPlane.rotation.x=planePitch;
  startupPlane.rotation.y+=Math.sin(planeRoll)*0.9*dt;
  const yaw=startupPlane.rotation.y,p=planePitch;
  const forward=new THREE.Vector3(-Math.sin(yaw)*Math.cos(p),Math.sin(p),-Math.cos(yaw)*Math.cos(p));
  startupPlane.position.addScaledVector(forward,planeSpeed*dt);
  // Keep the aircraft inside the master world and above terrain/water.
  startupPlane.position.x=clamp(startupPlane.position.x,worldBounds.west+12,worldBounds.east-12);
  startupPlane.position.z=clamp(startupPlane.position.z,worldBounds.south+12,worldBounds.north-12);
  const ground=Math.max(terrainHeight(startupPlane.position.x,startupPlane.position.z),isWater(startupPlane.position.x,startupPlane.position.z)?waterLevelAt(startupPlane.position.x,startupPlane.position.z):0)+1.0;
  if(startupPlane.position.y<ground){
    startupPlane.position.y=ground;
    if(planeSpeed<8)planePitch=0;
  }
  // Take off only after enough forward speed; landing happens automatically when terrain is reached.
  if(startupPlane.position.y<=ground+1.05 && planeSpeed<9){
    planePitch=0;
    planeRoll=THREE.MathUtils.damp(planeRoll,0,5,dt);
  }
  currentSpeed=planeSpeed;
  player.position.copy(startupPlane.position);
  player.rotation.y=startupPlane.rotation.y;
}

// ---- Tea shops: walk in through the door, order at the counter, leave again -----------------------------------
let teaTransition=0,teaReturn=null,savedCamDistance=6.5;
function spendMoney(n){return addMoney(-n)}
function teaShopNearby(){if(driving||drivingPlane||interiors.active)return null;for(const t of world.teaShops)if(Math.hypot(t.x-player.position.x,t.z-player.position.z)<3.2)return t;return null;}
async function fadeThen(fn){
 const transition=++teaTransition,f=$('#fade');
 f.classList.add('on');
 await new Promise(r=>setTimeout(r,240));
 // Returning to town cancels pending shop entry and exit.
 if(transition!==teaTransition)return;
 fn();
 await new Promise(r=>setTimeout(r,120));
 if(transition===teaTransition)f.classList.remove('on');
}
function enterTeaShop(t){fadeThen(()=>{teaReturn=t;interiors.enter(t);const s=interiors.state.spawn;player.position.set(s.x,s.y+.18,s.z);verticalSpeed=0;savedCamDistance=camDistance;camDistance=2.7;orbit=0;});}
function exitTeaShop(){fadeThen(()=>{const t=teaReturn||interiors.state.shop;interiors.exit();const x=t.x+Math.sin(t.yaw)*1.7,z=t.z+Math.cos(t.yaw)*1.7;player.position.set(x,terrainHeight(x,z)+.18,z);verticalSpeed=0;camDistance=savedCamDistance;orbit=t.yaw+Math.PI;});}
function openTeaMenu(){
 const box=$('#teaItems');box.innerHTML='';
 interiors.menu.forEach((it,i)=>{const b=document.createElement('button');b.innerHTML='<span><kbd>'+(i+1)+'</kbd>'+it.name+'</span><b>₹'+it.price+'</b>';b.disabled=money<it.price;b.onclick=()=>buyItem(it);box.appendChild(b);});
 $('#teaMoney').textContent='₹'+money;openDialog('teaMenu');say(time>=5&&time<11?'morning':'tea');
}
async function buyItem(it){
 if(!await spendMoney(it.price)){toast('Not enough money — '+it.name+' costs ₹'+it.price+'.');return;}
 toast('Bought '+it.name+' · −₹'+it.price+(it.kind==='drink'?' · Ahh, that hits the spot.':' · Hot and crispy!'));
 act(it.kind==='drink'?'Drink tea':'Eat');interiors.flourish(it);$('#teaMoney').textContent='₹'+money;hudText('#jobMoney','₹'+money);
 [...$('#teaItems').children].forEach((b,i)=>{b.disabled=money<interiors.menu[i].price;});
}
document.addEventListener('keydown',e=>{const d=$('#teaMenu');if(!d||!d.open)return;const n=+e.key;if(n>=1&&n<=interiors.menu.length){e.preventDefault();buyItem(interiors.menu[n-1]);}});
function openMetroMenu(ctx){
 const title=$('#railTitle'),list=$('#railDestinations');list.replaceChildren();
 if(ctx.type==='lift'){
  title.textContent='KMMR · Lift';
  ctx.lift.levels.forEach((y,i)=>{
   const b=document.createElement('button');b.textContent=['G · Ground','1 · Concourse','2 · Platform'][i];
   b.disabled=i===ctx.lift.floor||(i===2&&!journey.state.ticket);
   b.onclick=()=>{if(journey.startLift(ctx.lift,i,player.position))closeDialog('railMenu');};list.appendChild(b);
  });
 }else{
  const station=ctx.station;title.textContent=station.name+' · Tickets · ₹'+money;
  const chart=document.createElement('div');chart.className='metro-chart';
  list.before(chart);
  function refresh(){
   const rail=world.railway;
   chart.replaceChildren();
   for(const {train,boarding,seconds} of rail.departures(station.index,journey.now())){
    const count=rail.commuters.loads[train];
    const row=document.createElement('div'),bar=document.createElement('meter');
    bar.max=24;bar.value=count;
    const clock=[Math.floor(seconds/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':');
    row.append('M0'+(train+1)+' · P'+(train%2+1)+' · '+(boarding?'Departs ':'Arrives ')+clock,bar,count+' riders');
    chart.append(row);
   }
  }
  refresh();
  const timer=setInterval(refresh,1000);
  $('#railMenu').addEventListener('close',()=>{clearInterval(timer);chart.remove()},{once:true});
  for(const dest of world.railway.stations){
   if(dest.index===station.index)continue;
   const b=document.createElement('button');const fare=metroFare(world.railway.route,station,dest);
   b.textContent=dest.name+' · '+fare.metres/1000+' km · ₹'+fare.price+' · Platform '+(fare.direction+1);
   b.disabled=money<fare.price;
   b.onclick=async()=>{b.disabled=true;if(await spendMoney(fare.price)&&journey.purchase(station,dest,()=>true)){closeDialog('railMenu');toast(dest.name+' · ₹'+fare.price+' · Platform '+(fare.direction+1));}else toast('You need ₹'+fare.price);};list.appendChild(b);
  }
 }
 openDialog('railMenu');say('rail');
}
function metroInteract(){
 const ctx=journey.context(player.position);if(!ctx)return false;
 if(ctx.type==='lift'||ctx.type==='ticket')openMetroMenu(ctx);
 else if(ctx.type==='board'){journey.board(ctx);orbit=0;pitch=.03;journey.update(0,player.position,new Set(),orbit);verticalSpeed=0;toast('Aboard M0'+(ctx.train+1)+' · 0 switches track while stopped');}
 else if(ctx.type==='sit'){if(journey.sit())toast('Seated · E to stand');}
 else if(ctx.type==='stand'){journey.stand();orbit=0;}
 else if(ctx.type==='alight'){journey.alight(player.position);verticalSpeed=0;toast('Exited metro.');}
 else if(ctx.type==='needTicket')toast('Buy a ticket at the concourse counter.');
 return true;
}
function canExitPlane(){
 const ground=Math.max(terrainHeight(startupPlane.position.x,startupPlane.position.z),isWater(startupPlane.position.x,startupPlane.position.z)?waterLevelAt(startupPlane.position.x,startupPlane.position.z):0)+1.0;
 return startupPlane.position.y<=ground+2.5 && planeSpeed<=5.5
}
function stoppedForExit(speed){return Math.abs(speed)<=1.2}
function enterExit(){
 if(cabin.riding){cabin.key('KeyE',elapsed);return}
 if(depot?.active())return;
 if(aquatics.boat){const out=aquatics.disembark();if(!out){toast('Move the boat to a clear landing');return;}verticalSpeed=0;stride.set(0,0);player.position.set(out.x,out.y,out.z);player.rotation.x=0;poseRider(characters[character].mesh,false);toast(out.land?'Stepped ashore':'Jumped into the water · Space up · X dive');return;}
 if(!shop.active&&!walkin.active&&!passenger&&!metro.state.active&&!driving&&!drivingPlane&&!interiors.active&&journey.state.aboard===null&&!journey.state.lift){const b=aquatics.boardable(player.position);if(b){aquatics.board(b);stride.set(0,0);camDistance=14;orbit=b.state.yaw;toast('Boat · W/S throttle · A/D steer · E to leave');return;}}
 if(!driving&&!drivingPlane&&!metro.state.active&&!interiors.active&&!shop.active&&walkin.enter()){verticalSpeed=0;return}
 if(!driving&&!drivingPlane&&!metro.state.active&&(!interiors.active||shop.active)&&shop.use())return;
 if(!driving&&!drivingPlane&&!interiors.active&&metroInteract())return;
 if(interiors.active){const q=player.position;if(interiors.nearCounter(q)){openTeaMenu();return;}if(interiors.nearDoor(q)){exitTeaShop();return;}toast('Walk to the counter to order tea, or to the door to leave.');return;}
 {const ts=teaShopNearby();if(ts){if(time<5||time>=22){toast("Chaya kada closed · Open 5 AM to 10 PM");return;}enterTeaShop(ts);return;}}
 if(drivingPlane){
   if(!canExitPlane()){toast('Land the plane and slow down before exiting.');return;}
   const a=startupPlane.rotation.y,ox=3.2,x=startupPlane.position.x+Math.cos(a)*ox,z=startupPlane.position.z-Math.sin(a)*ox;
   if(blocked(x,z,.45)){toast('No clear place to exit the plane.');return;}
   player.position.set(x,terrainHeight(x,z)+.18,z); player.rotation.y=a; player.visible=true;
   drivingPlane=null; planeThrottle=0; planeSpeed=0; planePitch=0; planeRoll=0; startupPlane.rotation.x=0; startupPlane.rotation.z=0; firstPerson=false; camDistance=8; toast('Back on foot.');
   return;
 }
 if(driving){
 const parkingArea=world.parking.area(driving.mesh.position.x,driving.mesh.position.z);
 if(parkingArea&&parkingArea.u>=0&&parkingArea.v>0){toast('Gold bays are reserved for KMMR. Use a teal bay.');return;}
 if(!stoppedForExit(driving.speed)){toast('Brake to a stop before getting out.');return;}const v=driving;let exit=null;for(const side of [1,-1])for(const back of [0,v.length*.65,-v.length*.65]){const ox=side*(v.spec.width/2+.85),a=v.mesh.rotation.y,x=v.mesh.position.x+Math.cos(a)*ox+Math.sin(a)*back,z=v.mesh.position.z-Math.sin(a)*ox+Math.cos(a)*back;const y=driveHeight(x,z);if(Math.abs(y-v.mesh.position.y)<2&&!blocked(x,z,.32,v,false,y)){exit={x,z};break;}}if(!exit){toast('No clear exit here. Move the vehicle a little.');return;}cabin.reset();if(v.machine){v.pilot.visible=false;v.animate(0,{active:false});pf.resetReplay()}if(v.playerRider){v.driver?.removeFromParent();v.driver=null;v.playerRider=false;}player.position.set(exit.x,driveHeight(exit.x,exit.z),exit.z);player.rotation.y=v.mesh.rotation.y;player.visible=true;act('Exit',.5);v.speed=0;driving=null;firstPerson=false;camDistance=6.5;
 gameSfx.door(v.kind);const parkedAt=world.parking.spot(v);
 toast(parkedAt?'Parked at '+parkedAt.name+' · Entrance B':'Back on foot.');
 }else{
   const plane=nearestPlane();
   if(plane){drivingPlane=plane;player.visible=false;planeSpeed=0;planeThrottle=0.2;orbit=plane.rotation.y;camDistance=11;toast('Mugeena · W throttle · A/D turn · Space climb · Ctrl descend · E exit after landing');return;}
   const v=nearestVehicle();if(!v){toast('Move closer to a parked vehicle.');return;}
   if(v.ai?.service){toast(v.ai.service+' · on duty');return}
   let hijacked=false;
   if(v.ai&&v.ai.active){   // an NPC is driving it: take it by force
    if(v.ai.speed>7){toast('Too fast to jump in — wait for it to slow down.');return;}
    const info=world.trafficSys.hijack(v);if(!info)return;
    world.parked.push(v);world.npcLife.spawnEjected(info.doorX,info.doorZ,player.position);hijacked=true;
   }
   if(hijacked)say('hijack');
   else if(v.kind==='auto')say('auto');
   else if(busKind(v.kind))say('bus');
   driving=v;gameSfx.door(v.kind);syncDriveAudio();act('Enter',.42);player.visible=false;v.speed=0;v.steer=0;orbit=v.mesh.rotation.y;camDistance=Math.max(8,v.length*1.35);
   if(v.kind!=="ambulance"&&!v.machine&&!player.visible&&!v.driver&&v.visual){v.driver=seatedDriver(v);v.visual.add(v.driver);v.playerRider=true;}   // you sit at the wheel too
   toast(hijacked?'You hijacked the '+v.spec.name+'! The driver bails out.':v.spec.name+' · W/S accelerate & reverse · Space brakes'+(v.kind==='bicycle'?' · N bell':' · N horn'));
 }
}

let conversationNpc;
$('#soulsAdmin').hidden=!identity.soulAdmin;
$('#soulsAdmin').onclick=()=>window.open('/souls.html','kx-souls','noopener');
for(const button of document.querySelectorAll('[data-topic]'))button.onclick=()=>{if(conversationNpc?.profile)$('#npcWords').textContent=world.npcLife.talk(conversationNpc,button.dataset.topic)};
function talk(){const p=activePosition();let npc=world.npcs.find(n=>n.active!==false&&n.mesh.visible&&n.mesh.position.distanceTo(p)<3.5);if(!npc||driving){toast('Walk closer to someone to talk.');return;}conversationNpc=npc;$('#soulTopics').hidden=!npc.profile;$('#npcName').textContent=npc.profile?.label||npc.name;$('#npcState').hidden=!npc.profile;$('#npcState').textContent=npc.profile?npc.profile.age+' years · '+(npc.mood||'calm'):'';$('#npcWords').textContent=world.npcLife.talk(npc);openDialog('conversation');
 const role={priest:'priest',doctor:'doctor',driver:'bus',student:'student',worker:'worker',
   shopkeeper:time>=12&&time<16?'lunch':'store',police:combat.state.wanted?'caught':'resident'}[npc.role];
 const speak=cue=>say(cue,2,npc.visual);
 if(npc.archetype==='waiter')speak('stop');
 else if(npc.archetype==='ejected')speak('hijack');
 else if(npc.archetype==='home')speak('home');
 else speak(role||(time>=19||time<6?'dark':'resident'));
}
// Some input methods provide a key value without a physical key code.
function gameCode(e){
 if(e.code && e.code!=='Unidentified')return e.code
 if(e.key===' '||e.key==='Spacebar')return 'Space'
 if(/^[0-9]$/.test(e.key))return 'Digit'+e.key
 if(['Shift','Control','Alt'].includes(e.key))return e.key+(e.location===2?'Right':'Left')
 if(e.key===']')return 'BracketRight'
 return /^[a-z]$/i.test(e.key||'')?'Key'+e.key.toUpperCase():e.key
}
const mapPanel=$('#mapPanel')
mapPanel.onclick=()=>{if(!paused)openDialog('fullMap')}
mapPanel.onkeydown=e=>{
 if(e.key==='Enter'||e.key===' '){e.preventDefault();mapPanel.click()}
}
$('#prompt').onclick=()=>{
 if(!paused && $('#prompt kbd')?.textContent==='E')enterExit()
}
window.addEventListener('keydown',e=>{
 const k=gameCode(e);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(k)&&!paused)e.preventDefault();if(e.repeat)return;
 if(k==='Escape'){if(!dialogs.some(d=>d.open)&&started){e.preventDefault();openDialog('pause');}return;}
 if(paused)return;if(dispatch&&driving===dispatch.v&&dispatch.key(k,e.shiftKey)){e.preventDefault();return}if((lens.free||!driving&&!drivingPlane&&!passenger&&!cabin.riding)&&lens.control(e,keys)){if(k==='F8')toast(lens.free?'Free camera · WASD · Q/E · arrows · F8 to exit':'Camera restored');return}if(k==='BracketRight'){ridgeLife.next();return}if(k==='KeyO'&&!passenger&&!drivingPlane&&(!driving?.machine||e.shiftKey)){if(!e.repeat)ridgeLife.use();return}if(walkin.active&&['KeyE','KeyR','Backspace'].includes(k)){e.preventDefault();walkin.action(k);return}if(k==='KeyU'){crew.toggle();return}
 if(k==='Digit0'&&journey.state.aboard!==null){toast(world.railway.switchTrack(journey.now(),journey.state.aboard));return}
 if(k==='KeyM'&&driving?.machine&&e.shiftKey){pf.action(k);return}
 if(k==='KeyM'){e.preventDefault();openDialog('fullMap');return}
 if(passenger){if(k==='KeyE')bank('multi',{op:'leave'});return}
 if(!cabin.active){
  if(k==='KeyN'&&(!driving||driving.machine||inPark(driving.mesh.position)||e.shiftKey)&&!e.altKey){pf.show();return}
  if(k==='KeyY'&&driving&&inPark(driving.mesh.position)&&!e.shiftKey){kmx.toggle();return}
  if(k!=='KeyN'&&driving?.machine&&pf.action(k))return
 }
 if(cabin.active){if(cabin.key(k,elapsed))return}
 else if(!aquatics.boat&&(k==='KeyZ'||k==='KeyQ'||(driving?.cabin&&k==='KeyC'))){const v=driving||nearCabin();if(v)cabin.start(v,!!driving);else toast('Stand beside a vehicle with passenger seats');return}
 if(k==='KeyN'&&driving){if(driving.kind==='bicycle')gameSfx.play('bell');else environment?.cue('horn',.55,busKind(driving.kind)?.7:1);return}
 if(k==='KeyY'&&!shop.active&&!interiors.active&&!metro.state.active){shop.directory();return}
 if(k==='KeyI'){shop.inventory();return}
 if(k==='KeyG'&&!driving&&!drivingPlane){openDialog('gestures');return}
 if(k==='KeyR'&&driving&&driving.kind!=='bicycle'&&Math.abs(driving.speed)<1){driving.fuel=100;toast('Tank filled');return}
 if(k==='KeyP'){phone.open();say('phone');return}if(k==='KeyL'){localLife.open();return}keys.add(k);
 if((k==='KeyJ'||k==='KeyK')&&!aquatics.boat&&['grounded','wading'].includes(aquatics.swim.mode)&&canFight()&&!atSite(player.position)?.grand)combat.attack(k==='KeyJ'?'punch':'kick');
 if(k==='KeyE')enterExit();if(k==='KeyB'&&!shop.active&&!document.body.dataset.voice)shop.navigate();if(k==='KeyF'&&!shop.active)interact();if(k==='KeyV')openDialog('garage');if(k==='KeyH')document.body.classList.toggle('hide-hud');if(k==='KeyT'){const list=['sun','cloud','rain','night','nightRain','snow'];setWeather(list[(list.indexOf($('#weatherSelect').value)+1)%list.length]);}if(k==='KeyC'){firstPerson=!firstPerson;toast(firstPerson?'First-person camera':'Third-person camera');}
 if(k==='Space'&&!driving&&!drivingPlane&&!aquatics.boat&&aquatics.swim.mode==='grounded'&&verticalSpeed===0&&player.position.y<driveHeight(player.position.x,player.position.z)+.22){verticalSpeed=5;environment?.cue('hop',.31);}
});window.addEventListener('keyup',e=>keys.delete(gameCode(e)));window.addEventListener('blur',()=>{keys.clear();if(started&&!dialogs.some(d=>d.open))openDialog('pause');});document.addEventListener('visibilitychange',syncPause);
const updatePad=touch?installTouch(renderer.domElement,(dx,dy)=>{
 if(!paused){orbit-=dx*.007;pitch=clamp(pitch+dy*.005,-.12,.85)}
},syncPause):null
if(!touch)renderer.domElement.addEventListener('pointerdown',e=>{if(paused)return;viewport.focus({preventScroll:true});dragging=true;renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener('pointerup',()=>dragging=false);renderer.domElement.addEventListener('pointercancel',()=>dragging=false);renderer.domElement.addEventListener('pointermove',e=>{if(!dragging||paused)return;if(cabin.active){cabin.look(e.movementX,e.movementY);return}orbit-=e.movementX*.004;pitch=clamp(pitch+e.movementY*.003,-.12,.85);});renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();camDistance=clamp(camDistance+e.deltaY*.008,3,24);},{passive:false});renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
function sizePostProcessing(){
 // Low draws directly to the canvas. Shrink any old depth/bloom targets.
 const low=quality==='low',pixelRatio=low?1:renderer.getPixelRatio();
 if(composerRatio!==pixelRatio){composer.setPixelRatio(pixelRatio);composerRatio=pixelRatio;}
 composer.setSize(low?4:innerWidth,low?4:innerHeight);
}
function setQuality(preset){const label=['raw','ultra','high','medium','low'].includes(preset)?preset:'low';const q=renderTier(label);quality=q;renderBudget.reset();renderer.toneMapping=label==='ultra'?THREE.ACESFilmicToneMapping:THREE.NeutralToneMapping;renderer.setPixelRatio(label==='ultra'||label==='raw'?Math.min(ratio(q),1.25):ratio(q));renderer.shadowMap.enabled=q!=='low';const shadowSize=q==='high'?2048:q==='medium'?1536:512;
 const reach=q==='high'?72:54;
 Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:1,far:280});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00016;sun.shadow.normalBias=.035;
 sun.shadow.mapSize.set(shadowSize,shadowSize);sun.shadow.map?.dispose();sun.shadow.map=null;sizePostProcessing();bloom.enabled=label==='ultra'||label==='high';bloom.strength=label==='ultra'?.10:.025;$('#vignette').style.display=label==='ultra'?'':'none';$('#quality').value=label;}
$('#quality').onchange=e=>{
 $('#autoGraphics').checked=false;compactStart=false;autoQuality=false;setQuality(e.target.value);
};
$('#autoGraphics').onchange=e=>{
 autoQuality=e.target.checked;adaptation.reset();
 if(autoQuality){compactStart=true;setQuality('low')}
};
function setWeather(w){
 const storm=w==='nightRain';if(storm)w='rain';
 if(started&&w!==atmosphere&&(w==='rain'||w==='night'))say(w);
 atmosphere=w;$('#weatherSelect').value=storm?'nightRain':w;rain.visible=w==='rain';if(storm)time=22;else if(w==='night')time=21.5;else if(time>19||time<6)time=16.33;M.road.roughness=.92;M.road.metalness=0;world.roadMaterials.forEach(m=>{m.roughness=M.road.roughness;m.metalness=M.road.metalness;});$('#weather').textContent=storm?'Night monsoon':{snow:'Snowfall',sun:'Clear daylight',cloud:'Overcast',rain:'Monsoon',night:'Night'}[w];$('#lightingTime').value=time;$('#lightingTimeValue').textContent=formatLightingTime(time);$('#weatherIcon').textContent={snow:'❄',sun:'☀',cloud:'☁',rain:'☂',night:'☾'}[w];}
$('#weatherSelect').onchange=e=>setWeather(e.target.value);$('#timeToggle').onchange=e=>timeAdvances=e.target.checked;
$('#lightingTime').oninput=e=>{time=Number(e.target.value);$('#lightingTimeValue').textContent=formatLightingTime(time);};
function formatLightingTime(t){return String(Math.floor(t)).padStart(2,'0')+':'+String(Math.floor(t%1*60)).padStart(2,'0');}
wardrobe(()=>character,(id,next)=>{
 const old=characters[id],root=old.mesh;
 next.mesh.visible=root.visible;
 next.mesh.position.copy(root.position);next.mesh.quaternion.copy(root.quaternion);
 if(seatedAvatar===root){poseRider(next.mesh,true);seatedAvatar=next.mesh}
 root.removeFromParent();player.add(next.mesh);characters[id]=next;
 travellerLooks[id]=outfit(id);
 sendPlayerState();
 root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
});
$('#characterSelect').onchange=e=>{characters[character].mesh.visible=false;character=e.target.value;characters[character].mesh.visible=!drivingPlane;sendPlayerState();};
function updateLights(dt){
 if(!paused&&timeAdvances){
  const before=time;
  time=(time+dt*.004)%24;
  if(before<19&&time>=19)say('night',0);
 }
 const angle=(time-6)/12*Math.PI,day=Math.max(0,Math.sin(angle)),night=day<.05;
 const profile=lightingProfile(time,atmosphere),raw=$('#quality').value==='raw';
 const pos=activePosition();
 sunDir.set(Math.cos(angle)*.78,Math.max(.08,profile.elevation),.42).normalize();
 sky.material.uniforms.sunPosition.value.copy(sunDir).multiplyScalar(450000);
 sky.material.uniforms.turbidity.value=4.2;
 sky.material.uniforms.rayleigh.value=1.7;
 // The RAW sky follows the simulated sun. Other tiers retain the photo HDRI
 // background, and all tiers reuse the prefiltered HDRI for indirect lighting.
 sky.visible=raw&&profile.clearSky;
 sky.position.copy(pos);
 dayColor.copy(lightColors.skyDawn).lerp(lightColors.skyDay,profile.highSun)
   .lerp(atmosphere==='rain'?lightColors.skyRain:lightColors.skyCloud,profile.cover);
 skyColor.copy(lightColors.skyNight).lerp(dayColor,profile.daylight);
 scene.background=profile.clearSky&&!raw&&skyHDR?skyHDR:skyColor;
 scene.backgroundIntensity=profile.clearSky&&!raw?profile.backgroundIntensity:1;
 scene.fog.color.copy(skyColor);scene.fog.density=profile.fogDensity;
 sun.intensity=profile.sun;
 sun.color.copy(lightColors.warm).lerp(lightColors.day,profile.highSun)
   .lerp(lightColors.cloud,profile.cover).lerp(lightColors.night,1-profile.daylight);
 sun.shadow.radius=profile.shadowRadius;
 ambient.intensity=profile.ambient;scene.environmentIntensity=profile.environment;
 sun.position.copy(pos).addScaledVector(sunDir,120);sun.target.position.copy(pos);sun.target.updateMatrixWorld();
 mountainAudio(()=>[ambienceCtx,ambienceMaster],camera,world,atmosphere,night,elapsed,started&&!paused&&!interiors.active);ridgeLife.tick(pos,elapsed,night,atmosphere,started&&!paused&&!drivingPlane,quality);
 const mobileStreet=(touch||compactStart)&&quality==='low'&&started&&!drivingPlane&&!metro.state.active&&!interiors.active
 billboards.update(pos,time,paused?0:dt);walkin.update(!driving&&!drivingPlane&&!metro.state.active&&!interiors.active&&!shop.active);kmx.update(pos,paused?0:dt,night,atmosphere==='rain',quality);world.update(elapsed,pos,quality,journey.now(),mobileStreet,time);newCity.update(pos,elapsed,quality,time,atmosphere==='rain');metro.update(elapsed);
 depot?.draw(elapsed,pos,night,rain.visible);
 world.atmosphere.update(dt,elapsed,activePosition(),day,atmosphere);world.setNight(world.atmosphere.night);M.lamp.emissiveIntensity=night?2:.5;
 if(!mobileStreet)cityView(camera,scene.fog,pos,quality,!started||drivingPlane||metro.state.active||interiors.active,atmosphere==='rain'&&night&&!!driving);
 if(mobileStreet){
  if(camera.far!==330){camera.far=330;camera.updateProjectionMatrix()}
  scene.fog.density=Math.max(scene.fog.density,.005)
 }
 signals(pos,elapsed);
 headlights(night||atmosphere==='rain',driving,[...world.traffic,...world.parking.fleet,combat.patrol].filter(Boolean),pos);
 if(rain.visible&&!paused){rain.position.set(pos.x,pos.y-5,pos.z);for(let i=0;i<rainCount;i++){const n=i*6;rainPositions[n+1]-=dt*25;rainPositions[n+4]-=dt*25;if(rainPositions[n+1]<0){rainPositions[n+1]=45;rainPositions[n+4]=44.2;}}rainGeo.attributes.position.needsUpdate=true;}
 $('#clock').textContent=formatLightingTime(time);
 $('#lightingTime').value=time;$('#lightingTimeValue').textContent=formatLightingTime(time);

 const enclosed=metro.state.active||interiors.active;
 if(enclosed){sky.visible=false;scene.backgroundIntensity=1;}
 if(metro.state.active){scene.background=new THREE.Color('#9bbfcf');scene.fog.density=0;}
 if(interiors.active){sun.intensity=0;ambient.intensity=1.1;scene.environmentIntensity=.35;scene.background=new THREE.Color('#2a211a');scene.fog.density=0;}
 // Keep existing authored indoor lights; compensate camera exposure only.
 const indoorView=enclosed||!!inside||!!world.hospital?.inside(pos.x,pos.z);
 const exposureTarget=indoorView?1.15:profile.exposure;
 renderer.toneMappingExposure=adaptExposure(renderer.toneMappingExposure,exposureTarget,dt);
}
import {actions,pose} from './actions.js'
let stamina=100,tired=false,gesture='',since=0,span=0
function act(name,duration=3){gesture=name;since=elapsed;span=duration}
for(const name of actions){
 const btn=document.createElement('button');btn.textContent=name
 btn.onclick=()=>{closeDialog('gestures');act(name,name==='Dodge'?.55:4)}
 $('#gestures section').append(btn)
}
$('#directions').onclick=()=>{closeDialog('conversation');shop.navigate()}
$('#workTalk').onclick=()=>{closeDialog('conversation');localLife.open(0)}
$('#createLook').disabled=false
function chooseBody(){
 const id=$('#genderSelect').value
 if(characters[id]&&id!==character){$('#characterSelect').value=id;$('#characterSelect').onchange({target:{value:id}})}
}
let currentSpeed=0;
let seatedAvatar=null;
function rideBoat(dt){
 const b=aquatics.boat,s=b.state;currentSpeed=Math.abs(s.speed);stamina=Math.min(100,stamina+dt*12);
 // seat on the open stern deck
 player.position.set(s.x+Math.sin(s.yaw)*4.7,s.y+.5,s.z+Math.cos(s.yaw)*4.7);player.rotation.set(0,s.yaw,0);
 const body=characters[character];body.animate(0,walkPhase);poseRider(body.mesh,true);
 if(!dragging)orbit+=Math.atan2(Math.sin(s.yaw-orbit),Math.cos(s.yaw-orbit))*(1-Math.exp(-2*dt));
 boatWakeCooldown-=dt;
 if(Math.abs(s.speed)>1&&boatWakeCooldown<=0){
  boatWakeCooldown=.075;
  water.wake(s.x+Math.sin(s.yaw)*6,aquatics.water.sample(s.x,s.z)?.surface??s.y,s.z+Math.cos(s.yaw)*6,Math.abs(s.speed));
 }
 if(s.contact&&Math.abs(s.speed)>.3&&boatWakeCooldown<=.02){water.splash(s.x,s.y,s.z,2);boatWakeCooldown=.12;}
}
function swimPose(body,external,wet,moving,dt){
 const deep=aquatics.swim.mode!=='swimming';
 external?.update(dt,moving?'run':'walk');if(!external)body.animate(moving?3:1,elapsed);
 // lean the whole figure into a swimming posture, head toward the direction of travel
 player.rotation.order='YXZ';player.rotation.x=THREE.MathUtils.damp(player.rotation.x,moving?-1.15:deep?-.5:-.12,5,dt);
}
let wasAfloat=false,bubbleTimer=0;
function waterEffects(wet,dt){
 const p=player.position,surface=wet.water?.surface,inside=surface!==undefined&&p.y<surface;
 if(inside&&!wasAfloat)water.splash(p.x,surface,p.z,Math.min(6,1+Math.abs(aquatics.swim.vy)*.6));
 wasAfloat=inside;
 if(inside&&currentSpeed>.8&&p.y+1.4>surface&&Math.random()<dt*14)water.wake(p.x,surface,p.z,currentSpeed);
 if(surface!==undefined&&p.y+1.6<surface&&(bubbleTimer-=dt)<0){bubbleTimer=.18;water.bubble(p.x,p.y+1.6,p.z,surface);}
 if(wet.damage){combat.state.health=Math.max(0,combat.state.health-wet.damage);combat.state.flash=.25;
  if(!combat.state.health){combat.state.health=100;resetWaterTravel();keys.clear();const spot=findSafeSpawn();p.set(spot.x,spot.y,spot.z);verticalSpeed=0;stride.set(0,0);toast('You drowned · Recovered in town');return true;}}
}
function updatePlayer(dt){
 pf.resetReplay();
 if(!driving&&!drivingPlane&&depot){const held=depot.active();if(depot.step(dt,player.position,characters[character].mesh))return;if(held){characters[character].mesh.visible=true;poseRider(characters[character].mesh,false)}}else depot?.step(dt,activePosition(),characters[character].mesh);
 if(seatedAvatar&&(!journey.state.seat||seatedAvatar!==characters[character].mesh)){
  poseRider(seatedAvatar,false);seatedAvatar=null;
 }
 if(journey.update(dt,player.position,keys,orbit)){
  characters[character].animate(0,walkPhase);
  if(journey.state.seat){
   seatedAvatar=characters[character].mesh;poseRider(seatedAvatar,true);
  }
  return;
 }
 if(drivingPlane||driving)stride.set(0,0);
 if(drivingPlane){updatePlane(dt);return;}
 if(!driving){const py=player.position.y,pu=world.collision.pushOut(player.position.x,player.position.z,.3,py-.3,py+1.7);if(pu.hit){player.position.x=pu.x;player.position.z=pu.z;}}
 const forward=keys.has('KeyW')||keys.has('ArrowUp'),backward=keys.has('KeyS')||keys.has('ArrowDown'),left=keys.has('KeyA')||keys.has('ArrowLeft'),right=keys.has('KeyD')||keys.has('ArrowRight');
 if(aquatics.boat){rideBoat(dt);return;}
 if(driving){
  stamina=Math.min(100,stamina+dt*12)
  const v=driving
  const pedaling=v.kind==='bicycle';
  if(!pedaling)v.fuel=Math.max(0,(v.fuel??100)-Math.abs(v.speed)*dt*.006)
  if(gesture==='Enter'){
   const t=elapsed-since
   player.visible=t<span&&!firstPerson; if(v.playerRider)v.driver.visible=!player.visible
   if(player.visible){
    const person=characters[character];person.animate(0,elapsed);pose(person,'Enter',t)
    player.position.copy(v.mesh.position).addScaledVector(new THREE.Vector3(Math.cos(v.mesh.rotation.y),0,-Math.sin(v.mesh.rotation.y)),(1-t/span)*(v.spec.width/2+.55))
    player.rotation.y=v.mesh.rotation.y
    return
   }
   gesture=''
  }
  const kmxPower=kmx.physics(v,dt,keys.has('Space'));
  const state={speed:v.speed,steer:v.steer,yaw:v.mesh.rotation.y,wheelbase:v.spec.wheelbase??v.length*.62};
  const before=v.mesh.rotation.y,wet=atmosphere==='rain'||roadWetness.wet.value>.25,p=v.mesh.position;
  const onRoad=world.field.clearance(p.x,p.z)<.85||Number.isFinite(world.parking.bridgeHeight(p.x,p.z))||!!world.parking.area(p.x,p.z);
  const surface=v.machine||inPark(p)?{grip:1,speed:1}:roadGrip({onRoad,wet,offroad:['jeep','highrange','suv'].includes(v.kind)});
  const input={surfaceGrip:v.kmxGrip*surface.grip,wet,slope:v.visual.rotation.x,forward:forward&&(pedaling||v.fuel>0),backward:backward&&(pedaling||v.fuel>0),left,right,brake:(!pedaling&&!v.fuel)||keys.has('Space')};
  const load=ridgeLife.drive(v,input,dt);state.speed=v.speed;
  const delta=v.machine?pf.step(v,state,input,dt,kmxPower*load):driveStep(state,input,dt,v.spec.max*kmxPower*load*surface.speed);
  v.mesh.rotation.y=state.yaw;
  if(vehicleBlocked(v.mesh.position.x,v.mesh.position.z,v)){
   v.mesh.rotation.y=before;
   const distance=Math.sign(state.speed)*Math.hypot(delta.dx,delta.dz);
   delta.dx=-Math.sin(before)*distance;delta.dz=-Math.cos(before)*distance;
  }
  const startX=v.mesh.position.x,startZ=v.mesh.position.z;
  const hit=moveWithCollision(v.mesh.position,delta.dx,delta.dz,(x,z)=>vehicleBlocked(x,z,v));const lost=hit?Math.hypot(delta.dx-v.mesh.position.x+startX,delta.dz-v.mesh.position.z+startZ)/Math.max(.001,dt):0;
  if(lost>7)ridgeLife.damage(v,lost);if(v.machine&&lost>4)pf.crash(v,lost);if(!v.machine&&lost>13&&inPark(v.mesh.position))v.kmxWear=Math.min(.4,(v.kmxWear||0)+.08);if(lost>13){world.npcLife.incident("crash",v.mesh.position);say(v.kind==='auto'?'autoCrash':'crash',3);if(combat.state.health<=18){keys.clear();$('#reset').onclick();toast('Recovered in town · Health restored');return}combat.state.health-=18;combat.state.flash=.35;toast('Collision · −18 HP')}v.speed=v.machine?Math.sign(state.speed)*Math.max(0,Math.abs(state.speed)-lost):contactSpeed(state.speed,delta.dx,delta.dz,v.mesh.position.x-startX,v.mesh.position.z-startZ,hit);v.steer=state.steer;currentSpeed=Math.abs(v.speed);
  const q=v.mesh.position,a=v.mesh.rotation.y;
  if(v.machine){
   q.y=driveHeight(q.x,q.z)+(inPark(q)?.09:0)+(v.passBounce||0);
   const sample=Math.max(1,v.length*.35),fx=-Math.sin(a)*sample,fz=-Math.cos(a)*sample;
   const tilt=Math.atan2(driveHeight(q.x+fx,q.z+fz)-driveHeight(q.x-fx,q.z-fz),sample*2);
   v.visual.rotation.x=THREE.MathUtils.damp(v.visual.rotation.x,tilt+(v.passPitch||0),8,dt);
   v.visual.rotation.z=THREE.MathUtils.damp(v.visual.rotation.z,-v.steer*v.speed*.007,5,dt);
  }else{
   const contact=wheelContacts(q.x,q.z,a,{...v.spec,length:v.length},driveHeight);
   const narrow=v.spec.width<1.15;
   v.roadChassis=stepChassis(v.roadChassis,contact,{x:q.x,z:q.z,speed:v.speed,steer:v.steer,dt,clearance:v.roll?0:.08,heavy:v.length>6,narrow});
   q.y=v.roadChassis.y+(v.passBounce||0);
   v.visual.rotation.x=v.roadChassis.pitch+(v.passPitch||0);
   v.visual.rotation.z=v.roadChassis.roll;
  }
  kmx.jump(v,dt,startX);
  if(v.roll)rollFromMotion(v,startX,startZ,v.steer);
  else {const travel=-(q.x-startX)*Math.sin(a)-(q.z-startZ)*Math.cos(a);v.wheels.forEach(w=>w.rotation.x-=travel/(v.spec.r||.34));}
  player.position.copy(q);player.rotation.y=a;
  tyreFxCooldown-=dt;
  if(!v.machine&&!inPark(q)&&currentSpeed>3&&tyreFxCooldown<=0&&(wet||!onRoad)){
   tyreFxCooldown=quality==='low'?.18:.085;
   const back=v.length*.32,side=v.spec.width*.36;
   for(const sign of [-1,1]){
    const tx=q.x+Math.sin(a)*back+Math.cos(a)*side*sign,tz=q.z+Math.cos(a)*back-Math.sin(a)*side*sign;
    roadSpray.emit(tx,driveHeight(tx,tz),tz,wet,!onRoad);
   }
   const sample=aquatics.water.sample(q.x,q.z);
   if(sample&&q.y<sample.surface+.35&&q.y>sample.surface-.55)water.wake(q.x,sample.surface,q.z,currentSpeed);
  }

  if(!dragging)orbit+=Math.atan2(Math.sin(v.mesh.rotation.y-orbit),Math.cos(v.mesh.rotation.y-orbit))*(1-Math.exp(-3*dt));externalVehicles.get(v)?.update(dt,'drive');
 }else{
  const x=(right?1:0)-(left?1:0),z=(backward?1:0)-(forward?1:0),len=Math.hypot(x,z),crouch=keys.has('KeyX'),sprint=!tired&&!crouch&&len&&(keys.has('AltLeft')||keys.has('AltRight')),speed=crouch?1.3:sprint?7.8:(keys.has('ShiftLeft')||keys.has('ShiftRight'))?5.6:2.6;
   const wet=aquatics.step(player.position,{up:keys.has('Space'),down:keys.has('KeyX'),fast:keys.has('ShiftLeft')||keys.has('ShiftRight'),moving:len>0},dt),afloat=wet.y!==null;
   if(waterEffects(wet,dt))return;
  stamina=clamp(stamina+dt*(sprint?-18:12),0,100)
  if(stamina<=0)tired=true
  if(stamina>=30)tired=false
  const pace=combat.state.attack?.kind==='kick'?.12:combat.state.attack?.55:1;
  const goal=new THREE.Vector2(x,z).normalize().rotateAround({x:0,y:0},-orbit).multiplyScalar(wet.speed??speed*pace);
  stride.add(goal.sub(stride).clampLength(0,dt*(len?19:28)));
  const before=player.position.clone();
  const bank=(a,b)=>afloat&&driveHeight(a,b)>wet.water.surface+.9&&driveHeight(a,b)>player.position.y+1.9&&!aquatics.sampleAt(a,b,player.position.y);
   const drift=afloat?wet.water.flow:[0,0];
   moveWithCollision(player.position,(stride.x+drift[0]*.6)*dt,(stride.y+drift[1]*.6)*dt,(a,b)=>blocked(a,b,.32,null,true)||bank(a,b));
  currentSpeed=player.position.distanceTo(before)/Math.max(.0001,dt);
  if(len&&!combat.state.attack){
    const target=Math.atan2(-stride.x,-stride.y);
    player.rotation.y+=Math.atan2(Math.sin(target-player.rotation.y),Math.cos(target-player.rotation.y))*(1-Math.exp(-14*dt));
  }
  const escalator=world.railway.escalatorAt(player.position);
  if(escalator)moveWithCollision(player.position,escalator.x*dt*.85,escalator.z*dt*.85,(a,b)=>blocked(a,b));
  if(afloat){player.position.y=wet.y;verticalSpeed=0;gesture='';swimPose(characters[character],externalCharacters[character],wet,len,dt);return;}
  player.rotation.x=0;const under=aquatics.sampleAt(player.position.x,player.position.z,player.position.y);if(under&&player.position.y>under.surface-.02)aquatics.swim.vy=verticalSpeed;
  const impact=-verticalSpeed;verticalSpeed-=12*dt;const groundY=world.hospital?.floor(player.position.x,player.position.z,player.position.y)??(metro.state.active?metro.floorY:interiors.active?interiors.floorY:walkin.floor(player.position)??Math.max(deck(player.position),gallery(player.position.x,player.position.z,player.position.y),(under&&under.floor<driveHeight(player.position.x,player.position.z)-1?under.floor:driveHeight(player.position.x,player.position.z)),world.railway.floorAt(player.position.x,player.position.z,player.position.y)));const targetGround=groundY+(world.hospital?.inside(player.position.x,player.position.z)||canFight()?0:.18);player.position.y=Math.max(targetGround,player.position.y+verticalSpeed*dt);if(player.position.y<=targetGround+.001)verticalSpeed=0;
  if(started&&impact>3&&verticalSpeed===0){environment?.cue('thud',.44);gameSfx.play(footMaterial(),.28,.87)}
  else if(started)gameSfx.walk(currentSpeed*dt,currentSpeed,verticalSpeed===0&&player.position.y<=targetGround+.001,crouch,footMaterial,atmosphere==='rain'&&!metro.state.active&&!interiors.active&&!shop.active);
  walkPhase+=dt*(currentSpeed<.1?1:Math.min(1.55,currentSpeed*.43));characters[character].animate(currentSpeed,walkPhase);
  if(elapsed-since>=span||len||combat.state.attack)gesture=''
  const body=characters[character]
  if(body.wrap){body.wrap.scale.y=1;body.wrap.position.y=0}
  if(!combat.state.attack)pose(body,verticalSpeed?'Jump':crouch?'Crouch':gesture,crouch||verticalSpeed?1:Math.min(elapsed-since,span-(elapsed-since)))
  externalCharacters[character]?.update(dt,player.position.y>groundY+.3?'jump':currentSpeed>3?'run':currentSpeed>.1?'walk':'idle');
 }
}
function updateTraffic(dt){
 // Graph-based traffic (src/systems/traffic.js): left-hand lanes, junction yielding, roundabout, pooled around the active position.
 const ap=activePosition(),obstacles=[],near=p=>Math.abs(p.x-ap.x)<90&&Math.abs(p.z-ap.z)<90;
 if(driving&&driving.mesh)obstacles.push({x:driving.mesh.position.x,z:driving.mesh.position.z,r:Math.max(1.4,driving.length*.5),halfWidth:driving.spec.width*.5,yaw:driving.mesh.rotation.y});
 else if(!drivingPlane&&!cabin.riding)obstacles.push({x:player.position.x,z:player.position.z,r:.6});
 for(const n of world.npcs){const p=n.mesh.position;if(n.mesh.visible&&n.active!==false&&near(p))obstacles.push({x:p.x,z:p.z,r:.55});}
 for(const v of world.parked){const p=v.mesh.position;if(v!==driving&&near(p))obstacles.push({x:p.x,z:p.z,r:v.length*.5});}
 const day=Math.max(0,Math.sin((time-6)/12*Math.PI));
 if(combat.patrol?.mesh.visible)obstacles.push({...combat.patrol.mesh.position,r:2.4});
 // Distant proxy meshes have no visible seats. Keep their AI and routes live.
 for(const v of world.parked)if(v===driving||v.cabinOpen||v.mesh.visible&&v.visual?.visible)showPassengers(v)
 world.trafficSys.update(dt,ap,obstacles,{pass:ridgeLife,quality,time:elapsed,rain:atmosphere==='rain',night:day<.05});
 for(const v of world.traffic)if(v.ai.active&&v.mesh.visible&&(v.visual?.visible||v.cabinOpen)){
   showPassengers(v);detailDriver(v,v.mesh.position.distanceTo(ap));
 }
 world.npcLife.update(dt,ap,elapsed,{hour:time,rain:atmosphere==="rain",driving,toast,village,prefix:identity.prefix});
 combat.update(dt,canFight());
 updateDialogue(dt);
 shop.visits(timeAdvances&&!paused?dt:0);
 if(shop.active)shop.tick(timeAdvances&&!paused?dt:0,elapsed);else interiors.update(dt,elapsed,player.position);
 for(const [n,model] of externalNpcs)if(n.mesh.visible)model?.update(dt,n.speed>.1?'walk':'idle');

}
let lastHealth=100, wasWanted=false, lastStrike=null, searchAge=0, nextWarning=0;
function updateDialogue(dt){
 const {attack,health,wanted}=combat.state;
 if(wanted&&!wasWanted){
   searchAge=0;
   nextWarning=6;
   say(driving?'pursuit':'dispatch',3);
 }else if(wanted&&(searchAge+=dt)>=nextWarning){
   say(driving?'pursuit':'lookout',0);
   nextWarning+=18;
 }
 if(health<lastHealth)say(character+'Hurt',1,characters[character]?.visual);
 if(attack&&attack!==lastStrike)say(character+'Hit',0,characters[character]?.visual);
 lastStrike=attack;
 lastHealth=health;
 wasWanted=!!wanted;
}
function objectiveProgress(mission,objective){
 const state=missionProgressFor(mission);
 if(objective.kind==='landmark')return state.landmarks.includes(objective.target)?1:0;
 return Math.min(objective.count,Math.max(0,Number(state.events[objective.event])||0));
}
function objectiveComplete(mission,objective){return objectiveProgress(mission,objective)>=((objective.kind==='landmark')?1:objective.count);}
function waypointForObjective(objective,p){
 if(objective.kind==='landmark')return landmarks.find(l=>l.name===objective.target)||null;
 const sites=world.jobSites.filter(s=>objective.event==='served'?s.kind==='counter':s.kind==='vehicle');
 let best=null,d=Infinity;for(const s of sites){const n=Math.hypot(p.x-s.x,p.z-s.z);if(n<d){d=n;best=s;}}
 return best?{name:objective.event==='served'?'Nearest counter job':'Taxi or bus depot',x:best.x,z:best.z}:null;
}
let claimingMission=false,retryMissionAt=0
async function claimMission(mission){
 claimingMission=true
 try{
  const result=await bank('mission',{missionId:mission.id})
  if(result.error){
   retryMissionAt=Date.now()+5000
   toast(result.error)
   return
  }
  if(activeMissionId!==mission.id)return
  missionCompleted.add(mission.id)
  activeMissionId=null
  missionStepKey=''
  missionWaypointRef=null
  saveMissionState()
  say('paid',4)
  toast('Mission complete: '+mission.title+' · +₹'+mission.reward)
 }finally{claimingMission=false}
}
// Keep unchanged HUD nodes intact for keyboard and accessibility clients.
function hudText(selector,value){
 const node=$(selector),text=String(value)
 if(node.textContent!==text)node.textContent=text
}
function updateMission(){
 const p=activePosition();for(const l of landmarks)if(!visited.has(l.name)&&Math.hypot(p.x-l.x,p.z-l.z)<10){visited.add(l.name);toast('Discovered: '+l.name);saveProgress();}
 let mission=activeMission();
 if(mission){
  const state=missionProgressFor(mission);
  for(const objective of mission.objectives){if(objective.kind!=='landmark'||state.landmarks.includes(objective.target))continue;const target=landmarks.find(l=>l.name===objective.target);if(target&&Math.hypot(p.x-target.x,p.z-target.z)<10){state.landmarks.push(objective.target);toast('Mission stop checked: '+target.name);saveMissionState();}}
  if(mission.objectives.every(o=>objectiveComplete(mission,o))){
   if(!claimingMission&&Date.now()>=retryMissionAt)claimMission(mission)
   hudText('#missionText',claimingMission?'Confirming reward…':'Reward pending. Retrying shortly…')
   return
  }
 }
 mission=activeMission();
 if(mission){
  missionIndex=missions.indexOf(mission);
  const objective=mission.objectives.find(o=>!objectiveComplete(mission,o));
  const objectiveIndex=mission.objectives.indexOf(objective),key=mission.id+':'+objectiveIndex;
  if(key!==missionStepKey){const target=waypointForObjective(objective,p),followMission=!manualWaypoint||waypoint===missionWaypointRef;if(followMission){waypoint=target;manualWaypoint=false;}missionWaypointRef=target;missionStepKey=key;}
  if(manualWaypoint&&waypoint&&landmarks.includes(waypoint)&&Math.hypot(waypoint.x-p.x,waypoint.z-p.z)<15){manualWaypoint=false;waypoint=missionWaypointRef;}
  const done=mission.objectives.filter(o=>objectiveComplete(mission,o)).length,progress=objectiveProgress(mission,objective),needed=objective.kind==='landmark'?1:objective.count;
  hudText('#mission small','MISSION JOB · '+(missionIndex+1)+' / '+missions.length);
  hudText('#missionTitle',mission.title);
  hudText('#missionText',mission.brief+' Next: '+objective.label+' ('+progress+'/'+needed+' · '+done+'/'+mission.objectives.length+' steps).');
 }else if(nextMission()){
  const next=nextMission();missionIndex=missions.indexOf(next);missionWaypointRef=missionBoard;missionStepKey='board';
  if(!manualWaypoint)waypoint=missionBoard;
  if(manualWaypoint&&waypoint&&landmarks.includes(waypoint)&&Math.hypot(waypoint.x-p.x,waypoint.z-p.z)<15){manualWaypoint=false;waypoint=missionBoard;}
  hudText('#mission small','MISSIONS · '+missionCompleted.size+' / '+missions.length+' COMPLETE');
  hudText('#missionTitle',next.title);
  hudText('#missionText',(touch?'At the Mission Board, tap Use. Reward ₹':'Go to the Mission Board and press F to accept this contract. Reward: ₹')+next.reward+'.');
 }else{
  missionIndex=missions.length;missionWaypointRef=null;missionStepKey='complete';if(!manualWaypoint)waypoint=null;
  hudText('#mission small','ALL CONTRACTS COMPLETE');
  hudText('#missionTitle','No more missions');
  hudText('#missionText','Keep exploring or take one of the town’s regular jobs.');
 }
 const bars=missions.map(m=>'<i class="'+(missionCompleted.has(m.id)?'done':'')+'"></i>').join('');
 if($('#progress').innerHTML!==bars)$('#progress').innerHTML=bars
 hudText('#distance',waypoint?waypoint.name+' · '+Math.round(Math.hypot(mapPosition().x-waypoint.x,mapPosition().z-waypoint.z))+' m':'Free exploration');
 world.markers.forEach((g,i)=>{g.visible=p.distanceTo(g.position)<90;g.children[0].material.opacity=visited.has(landmarks[i].name)?.18:.6+Math.sin(elapsed*2)*.15;});
}
function saveProgress(){scheduleProgress();try{localStorage.setItem(identity.prefix+'perunna-v2-progress',JSON.stringify([...visited]));}catch{}}
try{const saved=JSON.parse(localStorage.getItem(identity.prefix+'perunna-v2-progress')||'[]');if(Array.isArray(saved))visited=new Set(saved.filter(x=>landmarks.some(l=>l.name===x)));}catch{}
const atlas=$('#largeMap'),view={x:0,z:0,zoom:1};
const unit=()=>Math.min(atlas.width/WORLD_WIDTH,atlas.height/WORLD_HEIGHT)*.96*view.zoom;
function locate(e){
 const r=atlas.getBoundingClientRect();
 return [(e.clientX-r.left)*atlas.width/r.width-atlas.width/2,(e.clientY-r.top)*atlas.height/r.height-atlas.height/2];
}
const labels=[];
function zoomBy(mult){
 view.zoom=Math.min(12,Math.max(1,view.zoom*mult));redraw();
}
$('#plusMap').onclick=()=>zoomBy(1.5);
$('#minusMap').onclick=()=>zoomBy(1/1.5);
function redraw(){
 $('#factor').textContent=Number(view.zoom.toFixed(1))+'×';
 const k=1-1/view.zoom;
 view.x=Math.max(-6000*k,Math.min(6000*k,view.x));
 view.z=Math.max(-4150*k,Math.min(4150*k,view.z));
 drawMap(atlas,true);
}
atlas.onwheel=e=>{
 e.preventDefault();const [x,y]=locate(e),old=unit();
 view.zoom=Math.min(12,Math.max(1,view.zoom*(e.deltaY<0?1.3:1/1.3)));
 view.x+=x*(1/old-1/unit());view.z-=y*(1/old-1/unit());redraw();
};
let grip=null;
atlas.onpointerdown=e=>{
 atlas.setPointerCapture(e.pointerId);grip={at:locate(e),...view};
};
atlas.onpointermove=e=>{
 if(!grip)return;
 const [x,y]=locate(e);
 view.x=grip.x+(grip.at[0]-x)/unit();view.z=grip.z+(y-grip.at[1])/unit();redraw();
};
atlas.onpointercancel=()=>grip=null;
atlas.onpointerup=e=>{
 if(!grip)return;
 const [a,b]=locate(e),d=Math.hypot(a-grip.at[0],b-grip.at[1]);grip=null;
 if(d>5)return;
 const x=view.x+a/unit(),z=view.z-b/unit();
 if(Math.abs(x)>6000||Math.abs(z)>4150)return;
 const hit=labels.find(([left,right,y])=>a+atlas.width/2>=left&&a+atlas.width/2<=right&&Math.abs(b+atlas.height/2-y)<9);
 waypoint=hit?.[3]||places.filter(l=>Math.hypot(l.x-x,l.z-z)*unit()<10).sort((i,j)=>Math.hypot(i.x-x,i.z-z)-Math.hypot(j.x-x,j.z-z))[0]||{x,z,name:'Custom pin'};
 if(inPark(waypoint)&&!inPark(activePosition()))waypoint=kmxGate;manualWaypoint=true;redraw();
};
$('#atlasReset').onclick=()=>{Object.assign(view,{zoom:1,x:0,z:0});redraw()};
$('#atlasClear').onclick=()=>{manualWaypoint=false;waypoint=missionWaypointRef;redraw()};
function drawMap(canvas,large=false){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,p=mapPosition(),cx=large?view.x:p.x,cz=large?view.z:p.z,scale=large?unit():h/(driving?1050:650);
 // Vehicle forward is (-sin(yaw), -cos(yaw)). Undo that bearing on the radar.
 const heading=Math.PI+(drivingPlane?startupPlane.rotation.y:driving?driving.mesh.rotation.y:player.rotation.y);
 const rotation=!large&&driving?-heading:0;
 const cos=Math.cos(rotation),sin=Math.sin(rotation);
 const point=(x,z)=>{
  const dx=(x-cx)*scale,dy=(cz-z)*scale;
  return [w/2+dx*cos-dy*sin,h/2+dx*sin+dy*cos];
 };
 if(!large)$('#radarNorth').style.transform='rotate('+rotation+'rad)';
 c.fillStyle='#10161d';c.fillRect(0,0,w,h);
 c.save();c.translate(w/2,h/2);c.rotate(rotation);
 c.drawImage(world.mapCanvas,(-6000-cx)*scale,(cz-4150)*scale,WORLD_WIDTH*scale,WORLD_HEIGHT*scale);
 c.restore();
 c.lineCap='round';
 const paths=[new Path2D(),new Path2D(),new Path2D()];
 for(const r of world.roads){
  const [x,y]=point(...r.a);
  if(x<-40||x>w+40||y<-40||y>h+40)continue;
  const path=paths[r.type==='highway'?2:r.width>=7?1:0];
  path.moveTo(x,y);path.lineTo(...point(...r.b));
 }
 for(const edge of [true,false])paths.forEach((path,i)=>{
  c.strokeStyle=edge?'#131820':['#879299','#e8eceb','#ffcb57'][i];
  c.lineWidth=(large?Math.sqrt(view.zoom):2)*[.8,1.6,2.4][i]+(edge?1.7:0);c.stroke(path);
 });
 c.save()
 if(large||inPark(p)||Math.hypot(p.x-4100,p.z-1500)<800){
 c.lineWidth=2;c.strokeStyle='#ebc581'
 for(let [,course] of kmxEvents){c.beginPath();for(let q of course.getPoints(90))c.lineTo(...point(q.x,q.z));c.stroke()}
 c.beginPath();c.moveTo(...point(3700,1500));c.lineTo(...point(4100,1500));c.stroke()
 let [kx,kz]=point(4100,1500);c.font='bold 14px Arial';c.textAlign='right';c.fillStyle='#fff';if(!large)c.fillText('🏁 KMX',kx,kz)
 if(kmx.target){c.fillStyle='#40ffd7';c.beginPath();c.arc(...point(kmx.target.x,kmx.target.z),5,0,7);c.fill()}
 }c.restore()
 let route=null;
 if(waypoint){
  navigateRoads??=makeNavigator(gpsChains);
  route=navigateRoads(p,waypoint===kmxGate?{x:3700,z:1500}:waypoint);
  if(route&&waypoint===kmxGate)route={...route,points:[...route.points,[3700,1500],[4100,1500]]};
  if(route){
   c.save();c.lineJoin='round';c.beginPath();
   for(const [rx,rz] of route.points)c.lineTo(...point(rx,rz));
   c.strokeStyle='#281238';c.lineWidth=large?8:7;c.stroke();
   c.strokeStyle='#c366ff';c.lineWidth=large?5:4;c.stroke();
   c.restore();
  }
 }
 const boxes=large?labels:[];boxes.length=0;c.font='bold 13px Arial';
 for(const l of (large?places:landmarks)){
  const [x,y]=point(l.x,l.z);if(x<0||x>w||y<0||y>h)continue;
  c.strokeStyle='#10151c';c.lineWidth=3;c.fillStyle=visited.has(l.name)?'#51e2c2':'#fff';
  c.beginPath();c.arc(x,y,large?4:3,0,7);c.stroke();c.fill();
  if(large&&l===kmxGate){
   const title='Kurukkanmoola X Motorsport Park'
   c.save()
   c.font='bold 13px Arial'
   const width=Math.ceil(c.measureText(title).width)+56
   const left=Math.max(4,Math.min(w-width-4,x-52))
   const top=y+42<h?y+14:y-40
   c.strokeStyle='#ffcb57';c.lineWidth=2
   c.beginPath();c.moveTo(x,y);c.lineTo(x,top+13);c.stroke()
   c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.stroke()
   c.fillStyle='#10161d';c.fillRect(left,top,width,26)
   c.fillStyle='#ffcb57';c.fillRect(left,top,43,26)
   c.fillStyle='#10161d';c.fillText('KMX',left+7,top+18)
   c.fillStyle='#fff';c.fillText(title,left+49,top+18)
   boxes.push([left,left+width,top+13,l])
   c.restore()
   continue
  }
  if(!large)continue;
  const len=c.measureText(l.name).width,X=x+len+10>w?x-len-9:x+9;
  if(boxes.some(([a,b,t])=>X<b+6&&X+len>a-6&&Math.abs(y-t)<18))continue;
  boxes.push([X,X+len,y,l]);c.strokeText(l.name,X,y+4);c.fillText(l.name,X,y+4);
 }
 if(waypoint){
  const [x,y]=point(waypoint.x,waypoint.z),[u,v]=point(p.x,p.z);
  const k=large?1:Math.min(1,(w/2-12)/Math.max(.01,Math.abs(x-u)),(h/2-12)/Math.max(.01,Math.abs(y-v)));
  c.beginPath();c.arc(u+(x-u)*k,v+(y-v)*k,8,0,7);c.fillStyle='#541a88';c.fill();c.stroke();
  if(!large){c.fillStyle='#131620';c.fillRect(6,h-28,84,23);c.fillStyle='#fff';c.fillText(route?(route.distance/1000).toFixed(2)+' km':'No road',14,h-12);}
 }
 const [x,y]=point(p.x,p.z);c.save();c.translate(x,y);c.rotate(heading+rotation);c.fillStyle='#f6edd0';c.strokeStyle='#172b24';c.lineWidth=2;c.beginPath();c.moveTo(0,-9);c.lineTo(-6,6);c.lineTo(0,3);c.lineTo(6,6);c.closePath();c.fill();c.stroke();c.restore();
}
const look=new THREE.Vector3(),desired=new THREE.Vector3();
function updateCamera(dt){
 if(started&&lens.free){lens.fly(paused?0:dt,player.position,ridgeLife.floor);return}
 if(cabin.active){cabin.view();return}
 pf.tick(dt,{night:time>=19||time<6,rain:atmosphere==='rain'},camera)
 if(driving?.machine&&pf.view(camera,dt))return
 if(!started){const a=elapsed*.018;camera.position.set(-35+Math.sin(a)*3,terrainHeight(-35,690)+7,690);camera.lookAt(50,terrainHeight(50,520)+3,520);return;}
 if(firstPerson && driving?.kind==='ambulance'){
  const pose=driving.mesh;
  camera.position.set(.44,1.96,-2.45).applyQuaternion(pose.quaternion).add(pose.position);
  camera.lookAt(camera.position.clone().add(new THREE.Vector3(-Math.sin(orbit),-Math.sin(pitch),-Math.cos(orbit))));
  characters[character].mesh.visible=false;return
 }
 const p=activePosition();look.copy(p);look.y+=drivingPlane?2.3:driving?Math.min(2.2,driving.length*.19+1):1.5;
 if(journey.state.aboard!==null){
  const frame=world.railway.trainFrame(journey.now(),journey.state.aboard);
  if(journey.state.seat){
   const {x,z}=journey.state.seat;
   const front=new THREE.Vector3(-Math.sign(x),0,0).applyQuaternion(frame.q);
   player.rotation.y=Math.atan2(-front.x,-front.z);
   characters[character].mesh.visible=true;
   camera.position.set(-Math.sign(x)*.33,2.18,z-Math.sign(z)*1.15).applyQuaternion(frame.q).add(frame.center);
   camera.lookAt(player.position.clone().add(new THREE.Vector3(0,1.09,0)));return;
  }
  camera.position.copy(look);camera.position.y+=.1;
  const gaze=new THREE.Vector3(-Math.sin(orbit),-Math.sin(pitch),-Math.cos(orbit)).applyQuaternion(frame.q);
  camera.lookAt(look.clone().add(gaze));characters[character].mesh.visible=false;return;
 }
 if((firstPerson||(!driving&&world.hospital?.inside(p.x,p.z)))&&!driving?.machine){desired.copy(look);desired.y+=drivingPlane?1.0:driving?.25:.12;camera.position.lerp(desired,1-Math.exp(-16*dt));camera.lookAt(desired.clone().add(new THREE.Vector3(-Math.sin(orbit)*10,-Math.sin(pitch)*10,-Math.cos(orbit)*10)));characters[character].mesh.visible=!!driving&&!drivingPlane;return;}
 characters[character].mesh.visible=!drivingPlane;
 const onMetroFloor=!driving&&!drivingPlane&&Math.abs(p.y-world.railway.floorAt(p.x,p.z,p.y))<1;
 const range=driving?.machine&&pf.closeChase?driving.length*.95+1.6:towerAt(p)?1.65:onMetroFloor?Math.min(2.5,camDistance):camDistance;
 desired.copy(look).add(new THREE.Vector3(Math.sin(orbit)*range*Math.cos(pitch),range*Math.sin(pitch)+.5,Math.cos(orbit)*range*Math.cos(pitch)));
 const dir=desired.clone().sub(look),dist=dir.length();dir.normalize();
 const obstacleKinds=['building','wall','kmx','tree'];
 const hit=world.collision.rayDistance(look.x,look.y,look.z,dir.x,dir.y,dir.z,dist,.5,obstacleKinds,.20);
 desired.copy(look).addScaledVector(dir,Number.isFinite(hit)?Math.max(.24,hit-.12):dist);
 const sea=aquatics.water.sample(desired.x,desired.z),sunk=['underwater','diving','drowning'].includes(aquatics.swim.mode);
 desired.y=Math.max((sea&&desired.y<terrainHeight(desired.x,desired.z)?groundHeight(desired.x,desired.z):terrainHeight(desired.x,desired.z))+.6,desired.y);
 if(sea&&sunk)desired.y=Math.min(desired.y,sea.surface-.35);
 else if(sea&&Math.abs(desired.y-sea.surface)<.3)desired.y=sea.surface+.3;
 camera.position.lerp(desired,1-Math.exp(-7*dt));
 const boom=camera.position.clone().sub(look),length=boom.length();
 if(length>.25){boom.multiplyScalar(1/length);const obstruction=world.collision.rayDistance(look.x,look.y,look.z,boom.x,boom.y,boom.z,length,.5,obstacleKinds,.15);if(Number.isFinite(obstruction))camera.position.copy(look).addScaledVector(boom,Math.max(.24,obstruction-.08));}
 camera.lookAt(look);
}
let uiTimer=0;
let nextMapDraw=0
const keyBar=$('#keys')
const normalHints=keyBar.innerHTML
let showingPassengerHints=false
function updateUI(dt){uiTimer+=dt;if(uiTimer<.1)return;uiTimer=0;
 const isPassenger=!!passenger||cabin.riding
 if(isPassenger!==showingPassengerHints){
  showingPassengerHints=isPassenger
  keyBar.innerHTML=isPassenger?'<span><kbd>E</kbd> Exit</span><span><kbd>M</kbd> Map</span><span><kbd>ESC</kbd> Pause</span>':normalHints
 }
 const {health,wanted,flash}=combat.state;
 hudText('#energy b',aquatics.swim.oxygen<1?'O₂ '+Math.ceil(aquatics.swim.oxygen*100)+'%':Math.ceil(stamina)+'%')
 $('#bar div').style.width=stamina+'%'
 const speedKmh=Math.abs(driving?.speed||0)*3.6
 hudText('#driveInfo',driving?.kind==='bicycle'?'BICYCLE · N bell':driving?'GEAR '+(speedKmh<1?'N':driving.speed<0?'R':Math.min(6,1+Math.floor(speedKmh/22)))+'  ·  FUEL '+Math.ceil(driving.fuel??100)+'%  ·  R to fill at rest':'')
 hudText('#lifeValue',health+'%');
 $('#lifeFill').style.width=health+'%';
 $('#lifeFill').style.background=health<=30?'#ff6559':'#67dbac';
 $('#alertState').textContent=wanted?'POLICE '+ '★'.repeat(Math.ceil(wanted/35))+' · '+Math.ceil(wanted)+'s':' ';if(estate.life?.fine)$('#alertState').textContent+=' Fine ₹'+estate.life.fine+(touch?' · More → District':' · L');
 $('#damage').style.opacity=flash;
 const p=mapPosition();hudText('#speed',Math.round(currentSpeed*3.6));hudText('#travelMode',aquatics.boat?'BOAT':drivingPlane?'PLANE':driving?driving.spec.name:'ON FOOT');hudText('#district',nearestRoad(p.x,p.z).road.name);const angle=((orbit*180/Math.PI)%360+360)%360;hudText('#heading',['S','SW','W','NW','N','NE','E','SE'][Math.round(angle/45)%8]);if(elapsed>=nextMapDraw){drawMap($('#minimap'));nextMapDraw=elapsed+(touch?.28:.16)}if($('#fullMap').open)drawMap($('#largeMap'),true);updateMission();
 const nearPlane=driving||drivingPlane?null:nearestPlane(),near=driving||drivingPlane?null:nearestVehicle(),npc=!driving&&!drivingPlane&&world.npcs.find(n=>n.mesh.visible&&n.active!==false&&n.mesh.position.distanceTo(player.position)<3.5),jobSite=!driving&&!drivingPlane?nearestJobSite():null;
 const jobText=job&&job.kind==='counter'&&customerWaiting&&jobSite===job.site?'<kbd>F</kbd> Serve customer (+₹'+job.pay+')':jobSite?(job&&job.site===jobSite?'<kbd>F</kbd> Clock out ('+job.role+')':'<kbd>F</kbd> Work here — '+jobSite.role):'';
 const boardMission=activeMission(),availableMission=nextMission(),boardPrompt=missionBoardNearby()?(boardMission?'<kbd>F</kbd> Clock out of '+boardMission.title:availableMission?'<kbd>F</kbd> Accept '+availableMission.title+' · ₹'+availableMission.reward:'All mission contracts complete'):'';
 const teaPrompt=interiors.active?(interiors.nearCounter(player.position)?'<kbd>E</kbd> Buy Tea — ₹10 · see the menu':interiors.nearDoor(player.position)?'<kbd>E</kbd> Exit the shop':''):(teaShopNearby()?(time<5||time>=22?'Closed · Opens at 5 AM':'<kbd>E</kbd> Enter chaya kada'):'');
 const rc=!driving&&!drivingPlane&&!interiors.active?journey.context(player.position):null;
 const railPrompt=rc?({lift:'<kbd>E</kbd> Call lift',ticket:'<kbd>E</kbd> Buy metro ticket',board:'<kbd>E</kbd> Board metro',alight:'<kbd>E</kbd> Exit metro',sit:'<kbd>E</kbd> Sit down',stand:'<kbd>E</kbd> Stand up · To '+(world.railway.stations[journey.state.ticket?.to]?.name||''),aboard:'To '+(world.railway.stations[journey.state.ticket?.to]?.name||'')+' · Walk to a bench to sit',needTicket:'Check ticket and platform'})[rc.type]||'':'';
 const lot=driving&&world.parking.area(p.x,p.z);
 const parkingPrompt=lot?(world.parking.spot(driving)?(stoppedForExit(driving.speed)?'<kbd>E</kbd> Park and exit · '+lot.lot.s.name:'Brake to park'):'Park within a teal bay · Gold bays for KMMR'):'';
 const local=!driving&&!drivingPlane&&depot?.context(player.position);const text=(aquatics.boat?'E · Leave boat':!driving&&!drivingPlane&&aquatics.boardable(player.position)?'E · Board boat':'')||(!driving&&!drivingPlane&&newCity.prompt(player.position))||(local&&("F · "+local.title))||(!driving&&!drivingPlane&&!walkin.active&&shop.prompt())||parkingPrompt||railPrompt||boardPrompt||teaPrompt||jobText||(drivingPlane?(canExitPlane()?'<kbd>E</kbd> Exit plane · <kbd>W</kbd> Throttle · <kbd>Space</kbd> Climb · <kbd>Ctrl</kbd> Descend':'Land and slow to exit'):driving?(stoppedForExit(driving.speed)?'<kbd>E</kbd> Exit vehicle':''):nearPlane?'<kbd>E</kbd> Fly Mugeena':near?(near.ai?.service?near.ai.service+' · on duty':near.ai&&near.ai.active?'<kbd>E</kbd> Steal the '+near.spec.name+' from its driver':'<kbd>E</kbd> Drive '+near.spec.name):npc?'<kbd>F</kbd> Talk to '+npc.name:'');const display=cabin.active?cabin.prompt():[text,(supported(driving)||nearCabin())?'<kbd>Z</kbd> Cabin':''].filter(Boolean).join(' · ')
 $('#prompt').hidden=!display;const hint=touch?touchHint(display,drivingPlane?'plane':driving||passenger||cabin.riding?'drive':'walk'):display
 if($('#prompt').innerHTML!==hint){
  $('#prompt').innerHTML=hint
  $('#prompt').style.cursor=$('#prompt kbd')?.textContent==='E'?'pointer':''
 }
 touchCabin(!started||paused||driving?.machine?'':cabin.active?(cabin.riding?((isCoach(cabin.vehicle)||cabin.vehicle?.cabin?.walk)?'bus':'car'):'driver'):(supported(driving)||nearCabin())?'near':'')
 if(cabin.riding){hudText('#travelMode','PASSENGER');hudText('#speed',Math.round(Math.abs(cabin.vehicle.ai?.speed||cabin.vehicle.speed||0)*3.6))}
 hudText('#jobRole',shop.role||(job?job.role:activeMission()?'Mission Contract':'Unemployed'));hudText('#jobMoney','₹'+money);
 if(performance.now()>toastUntil)$('#toast').hidden=true;
}
let composerRatio=renderer.getPixelRatio(),resizePending=false;
function resize(){
 resizePending=false;
 const cap=ratio(quality);
 renderer.setPixelRatio(['raw','ultra'].includes($('#quality').value)?Math.min(cap,1.25):cap);
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);sizePostProcessing();
}
window.addEventListener('resize',()=>{
 if(!resizePending){resizePending=true;requestAnimationFrame(resize)}
});
let compactStart=true,autoQuality=true,gameReady=false,renderStopped=false;
const adaptation=new AutoQuality(!touch&&renderer.getContext().getContextAttributes()?.powerPreference!=='low-power');
const historyStats=new FrameHistory();
$('#quality').value='low';setQuality('low');setWeather('sun');
function queueModels(){
// Load authored GLBs only when supplied in the manifest; failures leave playable fallbacks.
loadModelManifest().then(async m=>{manifest=m;for(const key of ['male','female'])try{externalCharacters[key]=await mountModel(m.characters?.[key],characters[key].mesh,characters[key].visual,1.93);}catch(e){console.warn('Character fallback retained:',e);toast('A custom character could not load; the built-in model is active.');}
 for(const v of world.parked)if(m.vehicles?.[v.kind])try{const model=await mountModel(m.vehicles[v.kind],v.mesh,v.visual,Math.max(1.6,v.kind.includes('bus')?3:1.6));externalVehicles.set(v,model);}catch(e){console.warn('Vehicle fallback retained:',v.kind,e);}
 for(const n of world.npcs)if(m.npcs?.[n.role])try{externalNpcs.set(n,await mountModel(m.npcs[n.role],n.mesh,n.visual,1.93));}catch(e){console.warn('NPC fallback retained:',e);}
}).catch(e=>console.warn(e));
}
// Start the clock from the first animation timestamp, after world construction.
let lastAtlasDraw=-Infinity,previous=null;
// Fixed 60 Hz input/vehicle/water simulation and separate 30 Hz world actors.
function physicsTick(dt){
 elapsed+=dt;
 aquatics.water.update(elapsed,atmosphere,dt);
 const held=k=>keys.has(k);
 aquatics.updateBoats({forward:held('KeyW')||held('ArrowUp'),backward:held('KeyS')||held('ArrowDown'),left:held('KeyA')||held('ArrowLeft'),right:held('KeyD')||held('ArrowRight')},dt,player.position);
 inMotionTick=true;
 try{if(!passenger&&!cabin.riding)updatePlayer(dt);}
 finally{localVehicleProbe=null;inMotionTick=false;}
 if(!drivingPlane)updatePlane(dt);
}
function actorTick(dt){localLife.tick(dt);updateTraffic(dt);updateJob(dt);}
function simulationTick(dt){physicsTick(dt);actorClock.advance(dt,actorTick);}
const localLife=district({scene,world,box,sign,combat,toast,bank,addMoney,openDialog,closeDialog,
 position:activePosition,car:()=>driving,status:()=>estate.life,balance:()=>money,route:w=>{manualWaypoint=!!w;waypoint=w},
 weather:()=>atmosphere,setWeather,audio:()=>[ambienceCtx,ambienceMaster],outside:()=>!drivingPlane&&!interiors.active&&!metro.state.active&&journey.state.aboard===null&&!inside&&!depot?.active()})
import {smartphone} from './phone.js'
const phone=smartphone({players:()=>crew.players(),inventory:shop.inventory,office:shop.office,market:()=>shop.navigate(),
 news:()=>[$('#clock').textContent+' · '+$('#weather').textContent,$('#onlineCount').textContent,$('#missionTitle').textContent,$('#missionText').textContent],
 photo:()=>{renderWorld(0);const a=document.createElement('a');a.download='Kurukkanmoola.png';a.href=renderer.domElement.toDataURL();a.click()},
 net,dial,id:()=>playerId,openDialog,closeDialog,localLife,landmarks,route:p=>{waypoint={...p};manualWaypoint=true},toast})
function renderWorld(dt){renderer.info.reset();eastTick(paused?0:dt,player.position);roadWetness.update(dt,atmosphere==='rain',quality);roadSpray.step(dt);
 const raw=$('#quality').value==='raw';
 cascadeLight(camera,quality==='high'&&($('#quality').value==='ultra'||raw)&&time>=6&&time<19&&!interiors.active&&!metro.state.active)
 lens.tick(dt,atmosphere,time<6||time>=19,!interiors.active&&!metro.state.active&&!inside,quality)
 realism.update(dt,{quality,raw,outdoors:!interiors.active&&!metro.state.active&&!inside&&!world.hospital?.inside(player.position.x,player.position.z),weather:atmosphere,night:time<6||time>=19,groundY:player.position.y,speed:currentSpeed});
 const shell=cabin.vehicle?.cabin?null:cabin.vehicle?.mesh,visible=shell?.visible
 if(shell)shell.visible=false
 scene.userData.water.material.userData.uniforms.uStorm.value=aquatics.water.storm;water.update(dt,elapsed,{focus:player.position,quality,day:time<6||time>=19?.2:1,weather:atmosphere,depthTexture:composer.readBuffer.depthTexture});realism.pass.enabled=!water.under;muffle(water.under);
 try{if(quality==='low')renderer.render(scene,camera);else composer.render(dt)}
 finally{if(shell)shell.visible=visible;lens.finish()}
}
function frame(now){
 if(renderStopped)return;
 try{drawFrame(now)}catch(error){
   console.error(error);stopRendering('The game hit a rendering error. Reload to restart.');return;
 }
 if(!renderStopped)requestAnimationFrame(frame);
}
function drawFrame(now){dispatch?.tick(elapsed,driving,paused);if(window.__captureFreeze){previous=now;physicsClock.reset();actorClock.reset();if(!window.__manualRender)renderer.render(scene,camera);return;}if(document.hidden||$('#pfGarage').open){syncDriveAudio();previous=now;physicsClock.reset();actorClock.reset();return}
 if(paused && started && ($('#pause').open || $('#fullMap').open)){
  // Keep the last scene on screen. The atlas still needs pan/zoom updates.
  physicsClock.reset();actorClock.reset();
  previous=now
  updatePad?.(true,'walk')
  syncDriveAudio()
  updateSoundscape(now)
  if($('#fullMap').open && now-lastAtlasDraw>=100){
   drawMap($('#largeMap'),true)
   lastAtlasDraw=now
  }
  return
 }const rawDt=previous===null?0:Math.max(0,(now-previous)/1000),dt=Math.min(rawDt,.10);previous=now;
 updatePad?.(paused||cabin.riding,driving?.machine?'race':drivingPlane?'plane':driving||passenger?'drive':'walk')
 if(started){updateSoundscape(now);phone.show();crew.show();}
 if(passenger)followDriver();
 let simDt=0;
 if(!paused){simDt=physicsClock.advance(rawDt,simulationTick).dt;}
 else{physicsClock.reset();actorClock.reset();}
 updateRemotePlayers(dt);
 if(cabin.active&&(passenger||(!cabin.riding&&cabin.vehicle!==driving)))cabin.reset();
 cabin.sync(paused?0:dt);updateLights(simDt);updateCamera(dt);updateBirds(elapsed,camera.position);updateUI(dt);renderWorld(paused?0:dt);
 syncDriveAudio();
 if(paused||document.hidden||rawDt===0){frameCount=frameTime=0;renderBudget.reset();return;}
 historyStats.add(rawDt);
 frameCount++;frameTime+=rawDt;if(frameTime>1){
  const fps=frameCount/frameTime;
  const label=$('#quality').value,cap=label==='ultra'||label==='raw'?Math.min(ratio(quality),1.25):ratio(quality),old=renderer.getPixelRatio();
  const tier=autoQuality?adaptation.sample(fps,quality,old>=cap-.01):quality;
  if(tier!==quality){compactStart=tier==='low';setQuality(tier)}
  else{
   const next=renderBudget.scale(fps,old,cap,label);
   if(Math.abs(next-old)>.01){renderer.setPixelRatio(next);sizePostProcessing();}
  }
  const info=renderer.info.render,mem=renderer.info.memory,{p95ms,stalls}=historyStats.report();
  $('#telemetry').title='V29 · '+p95ms+' ms p95 · '+stalls+' frames ≥100 ms · '+info.calls+' draws · '+
    Math.round(info.triangles||0).toLocaleString()+' triangles · '+mem.geometries+' geometries · '+mem.textures+' textures · '+
    renderer.getPixelRatio().toFixed(2)+'× scale · 60 Hz physics · '+Math.round(physicsClock.dropped*1000)+' ms skipped';
  $('#telemetry').textContent=Math.round(frameCount/frameTime)+' FPS · '+(autoQuality?'AUTO ':'')+$('#quality').value.toUpperCase();frameCount=0;frameTime=0;}
}

let pfNetworkBusy=false
// Both cadences share a lock. Slow snapshots can't pile up or arrive out of order.
async function pollPresence(racing){
 if(!gameReady||renderStopped||!!driving?.machine!==racing||pfNetworkBusy||document.hidden||$('#pfGarage').open)return;
 pfNetworkBusy=true;
 try{await syncOnline()}finally{pfNetworkBusy=false}
}
setInterval(()=>pollPresence(true),180);
setInterval(()=>pollPresence(false),1000);
setInterval(()=>{if($('#leaderboard').open)refreshLeaderboard();},3000);
function stopRendering(reason){
 if(renderStopped)return;
 renderStopped=true;paused=true;keys.clear();syncDriveAudio();setEnvironmentAudioEnabled(false);
 $('#graphicsReason').textContent=reason;
 $('#graphicsError').showModal();
}
$('#graphicsError').addEventListener('cancel',event=>event.preventDefault());
$('#reloadGraphics').onclick=()=>location.reload();
renderer.domElement.addEventListener('webglcontextlost',event=>{
 event.preventDefault();
 if(gameReady)stopRendering('The graphics device disconnected. Reload to rebuild the scene.');
});
// Opt-in inspection hook used by the included smoke test, absent in normal play.
if(new URLSearchParams(location.search).has('debug'))window.__PERUNNA__={frameStats:()=>({...historyStats.report(),dropped:physicsClock.dropped,quality,autoQuality}),aquatics,pf,renderFrame(dt=.016){renderWorld(dt)},combat,captureMetro(mode){window.__captureFreeze=true;
 if(mode==='parking'){
  const l=world.parking.lots[0],time=l.bays[0].arrival+10;
  camera.position.copy(l.pos(0,-8.6,8.4));camera.lookAt(l.pos(0,2.5,.7));
  world.parking.update(time,camera.position);world.railway.update(time,camera.position);
  renderer.render(scene,camera);return;
 }
 if(mode==='seated'){
  started=true;player.visible=true;
  const rail=world.railway,frame=rail.trainFrame(24,0);
  rail.update(24,frame.center);
  journey.state.ticket={from:0,to:1,direction:0};
  journey.board({type:'board',train:0});journey.state.local.z=4.8;
  if(!journey.sit())throw Error('seat unavailable');
  player.position.copy(journey.state.local).applyQuaternion(frame.q).add(frame.center);
  poseRider(characters[character].mesh,true);
  const saved=journey.now;journey.now=()=>24;
  updateCamera(0);renderer.render(scene,camera);
  journey.now=saved;
  return;
 }
 const captureStation=world.railway.stations[mode==='second'?1:0],a=captureStation.architecture;
 if(['exterior','concourse','stairs','platform','tracks','train','second','queue','board','ride','exit'].includes(mode)){
  const views={
   exterior:[[54,8,-58],[0,-2,-6]],
   concourse:[[3.4,-4.16,-13.3],[0,-4.1,2]],
   queue:[[4,-4.32,7],[1,-4.55,1.5]],
   board:[[6.9,2.41,-5],[3.5,2.2,0]],
   ride:[[2.2,2.26,.3],[2.2,1.93,5.5]],
   exit:[[6.9,2.41,5],[3.5,2.2,0]],
   train:[[2.2,2.46,-1.8],[2.2,2.14,5]],second:[[34,-7,44],[0,-3,0]],
   stairs:[[14,-18,-53],[16,-8,-25]],
   platform:[[6,2.5,-18],[3,2.6,15]],
   tracks:[[22,12,-48],[0,1,12]]
  };
  if(mode==='stairs'){const ac=a.access.get(1);views.stairs=[[34,ac.g+6,ac.dir*(32+ac.run)],[16,ac.g+ac.rise*.42,ac.dir*(24+ac.run*.65)]];} 
  const [eye,target]=views[mode];camera.position.copy(a.pos(...eye));camera.lookAt(a.pos(...target));
  world.railway.update(({queue:-72.7,board:11.7,ride:24,exit:5.4})[mode]??0,camera.position);renderer.render(scene,camera);return;
 }

 started=true;paused=false;document.body.classList.remove('intro-active');$('#start').hidden=true;
 const st=world.railway.stations[0];
 if(mode==='inside'||mode==='train'){
  metro.enter(0);
  if(mode==='train'){metro.state.paid=true;metro.state.train=0;}
  player.position.set(mode==='train'?3.7:-2,metro.floorY+.18,mode==='train'?0:-4);
  camera.position.set(mode==='train'?3.8:-4.5,metro.floorY+1.9,mode==='train'?-5:-16);
  camera.lookAt(mode==='train'?4:-1,metro.floorY+1.7,mode==='train'?5:8);
 }else{
  const f=world.railway.route.frame(st.distance);
  player.position.copy(f.p);player.position.y+=2;
  camera.position.copy(f.p).addScaledVector(f.right,42).addScaledVector(f.forward,-52);camera.position.y+=23;
  camera.lookAt(f.p.x,f.p.y+4,f.p.z);
 }
 metro.update(0);renderer.render(scene,camera);
},depot,interact,getDriving:()=>driving,enterTeaShop,exitTeaShop,openTeaMenu,buyItem,interiors,spendMoney,getMoney:()=>money,setMoney:v=>{money=v;},teaShopNearby,renderer,scene,camera,player,world,dispatch,terrainHeight,groundHeight,waterLevelAt,get driving(){return driving;},get drivingPlane(){return drivingPlane},get startupPlane(){return startupPlane},get paused(){return paused;},blocked,vehicleBlocked,setWeather,enterExit,get visited(){return [...visited];},setQuality,updateUI,updateMission,uiState(){return {pos:activePosition().toArray(),uiTimer,waypoint};},teleport(x,z,yaw=0){driving=null;drivingPlane=null;player.visible=true;player.position.set(x,terrainHeight(x,z)+.18,z);player.rotation.y=yaw;orbit=yaw;verticalSpeed=0;camera.position.copy(player.position).add(new THREE.Vector3(Math.sin(yaw)*6.5,3,Math.cos(yaw)*6.5));updateLights(.01);updateCamera(1);updateUI(.2);renderer.render(scene,camera);},step(dt){const sim=physicsClock.advance(dt,simulationTick).dt;updateUI(.2);updateLights(sim);updateCamera(dt);},get missionIndex(){return missionIndex;}};
