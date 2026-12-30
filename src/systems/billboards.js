import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {landmarks,roadChains,isWater,terrainHeight,nearestRoad} from '../world-layout.js';

// name | category | colour | three "Malayalam/English" lines  (all brands are fictional)
const BRANDS=`Ponkathir Gold|jewel|#6d1430|പൊന്നിൻ തിളക്കം/Gold for every bride;വിശ്വാസത്തിന്റെ മാറ്റ്/Purity you can trust;പണിക്കൂലിയിൽ ഇളവ്/Lower making charges
Kasavu Mahal|textile|#0f5c4a|കസവിന്റെ ചാരുത/Handloom elegance;കല്യാണ പുടവകൾ/Wedding sarees;കുടുംബത്തിനാകെ/Styles for the family
Veloz Motors|auto|#17304f|പുതിയ വഴികൾ/Drive the new Veloz;എളുപ്പ തവണകൾ/Easy monthly plans;മലകയറാൻ കരുത്ത്/Built for the hills
Minnal Mobile|phone|#3b1d70|മിന്നൽ വേഗം/Minnal 5G;തെളിമയുള്ള ചിത്രങ്ങൾ/Night camera;രണ്ടു നാൾ ബാറ്ററി/Two-day battery
Nattuchantha|market|#8a2f12|വീട്ടിലേക്കെല്ലാം/Your family supermarket;പുത്തൻ പച്ചക്കറി/Farm-fresh daily;വീട്ടുപടിക്കൽ/Home delivery
Sahyadri Bank|bank|#0b4a7a|നാളേക്കായി കരുതാം/Save for tomorrow;സ്വർണ്ണ വായ്പ/Gold loans;വീടിനൊരു വായ്പ/Home loans
Malanadu Tea|tea|#1f5a22|ഒരു ചൂടു ചായ/The taste of the hills;കടുപ്പം കൂടും/Strong and fresh;തോട്ടത്തിൽ നിന്ന്/Straight from the estate
Churuli Mist Resort|resort|#12555c|മഞ്ഞിൽ ഒരു രാത്രി/Stay above the clouds;കുടുംബ അവധി/Family holidays;മലമുകളിൽ സദ്യ/Hilltop dining
Thanal Homes|realty|#5a3b1a|സ്വന്തം വീട്/Villas near town;പ്ലോട്ടുകൾ വിൽപ്പനയ്ക്ക്/Plots for sale;താക്കോൽ കൈമാറും/Ready to move in
Karimpara Cement|cement|#43484d|ഉറപ്പുള്ള അടിത്തറ/Strong foundations;മഴയെ ചെറുക്കും/Monsoon proof;തലമുറകൾക്കായി/Built for generations
Kuthippu Sports|sport|#a11d1d|ഓടൂ മുന്നോട്ട്/Run ahead;കളിക്കളം നിങ്ങളുടേത്/Own the field;പുതിയ ബൂട്ടുകൾ/New boots are in
Vidyadeepam College|edu|#1d2f6b|അറിവിന്റെ വെളിച്ചം/Admissions open;എൻട്രൻസ് പരിശീലനം/Entrance coaching;തൊഴിൽ ഉറപ്പാക്കാം/Career courses
Sneha Hospital|health|#06707a|കരുതലോടെ എന്നും/Care around the clock;ഹൃദയ പരിശോധന/Heart check-ups;അടിയന്തര സേവനം/24 hour emergency
Kurukkanmoola FM|radio|#c23a00|നാടിന്റെ ശബ്ദം/The voice of our town;രാവിലെ പാട്ടുകൾ/Morning melodies;നാട്ടുവാർത്തകൾ/Local news hourly
Kaattukurukkan|movie|#201020|ഇന്നു മുതൽ/Now showing;കുടുംബസമേതം കാണാം/A family thriller;വൻ വിജയം/Running to full houses
Mazhavillu Veedu|movie|#14284a|ഉടൻ വരുന്നു/Coming soon;ചിരിയുടെ പൂരം/A comedy feast;ഈ ഓണത്തിന്/This Onam
Ruchi Spices|food|#7a1500|അമ്മയുടെ രുചി/Mother’s recipe;സാമ്പാർ പൊടി/Sambar powder;ശുദ്ധമായ മുളകുപൊടി/Pure chilli powder
Theeram Tours|travel|#075a8c|കേരളം കാണാം/See Kerala;കായൽ യാത്ര/Backwater cruises;തീർത്ഥാടന യാത്ര/Pilgrim trips
Puthuvelicham Solar|solar|#8c6200|വെയിലിൽ നിന്ന് വൈദ്യുതി/Power from sunlight;ബിൽ കുറയ്ക്കാം/Cut your bills;സൗജന്യ സർവേ/Free site survey
Arogya Coconut Oil|oil|#2d6a1f|നാടൻ വെളിച്ചെണ്ണ/Pure coconut oil;ചക്കിലാട്ടിയത്/Cold pressed;മുടിക്കും രുചിക്കും/For hair and cooking`
.split('\n').map(l=>{const [name,cat,col,lines]=l.split('|');return{name,cat,col,lines:lines.split(';').map(s=>s.split('/'))};});
const ADS=BRANDS.flatMap(b=>b.lines.map(([ml,en],v)=>({...b,ml,en,v})));
const FONT='"Noto Sans Malayalam","Manjari","Nirmala UI",sans-serif';
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const rnd=(()=>{let s=77;return()=>(s=s*16807%2147483647)/2147483647;})();

function paint(g,a){ // 512x256 design
  const gr=g.createLinearGradient(0,0,512,256);gr.addColorStop(0,a.col);gr.addColorStop(1,'#0b0b12');g.fillStyle=gr;g.fillRect(0,0,512,256);
  g.fillStyle='#ffd36a';g.strokeStyle='#ffd36a';
  if(a.v===0){g.beginPath();g.arc(440,100,78,0,7);g.globalAlpha=.22;g.fill();g.globalAlpha=1;}
  else if(a.v===1)for(let i=0;i<5;i++){g.lineWidth=5;g.beginPath();g.arc(512,0,50+i*24,1.5,3.2);g.stroke();}
  else{g.beginPath();g.moveTo(350,0);g.lineTo(512,0);g.lineTo(512,200);g.lineTo(420,200);g.globalAlpha=.25;g.fill();g.globalAlpha=1;}
  const icon={jewel:'◆',textile:'❖',auto:'⬢',phone:'▮',market:'✚',bank:'▲',tea:'☘',resort:'☀',realty:'⌂',cement:'■',sport:'➤',edu:'✎',health:'✚',radio:'◉',movie:'★',food:'✿',travel:'≋',solar:'☀',oil:'❧'}[a.cat];
  g.textAlign='center';g.font='80px sans-serif';g.fillText(icon,442,126);
  g.textAlign='left';g.fillStyle='#fff';g.font=`800 44px ${FONT}`;g.fillText(a.ml,22,104,366);
  g.font='600 27px system-ui';g.fillText(a.en,22,152,366);
  g.fillStyle='#ffd36a';g.fillRect(0,196,512,60);g.fillStyle=a.col;g.font='900 34px system-ui';g.fillText(a.name.toUpperCase(),22,237,468);
  for(let i=0;i<350;i++){g.fillStyle=`rgba(90,70,40,${rnd()*.12})`;g.fillRect(rnd()*512,rnd()*256,1+rnd()*2,1+rnd()*14);} // rain streaks
}
function noiseTex(base,spread,rust){const c=canvas(128,128),g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,128,128);
  for(let i=0;i<1400;i++){g.fillStyle=rust&&i%3===0?'rgba(130,60,20,.5)':`rgba(0,0,0,${rnd()*spread})`;g.fillRect(rnd()*128,rnd()*128,2+rnd()*3,2+rnd()*3);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}

export function createBillboards({scene,world,spend,earn,toast}){
  const mobile=matchMedia('(pointer:coarse)').matches,S=mobile?.5:1;
  const atlases=[0,1].map(()=>{const c=canvas(2048*S,2048*S),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=mobile?2:8;return{c,t};});
  const cell=i=>({a:i>>5,x:(i%32)%4,y:(i%32)>>2});
  const drawAll=()=>ADS.forEach((ad,i)=>{const {a,x,y}=cell(i),g=atlases[a].c.getContext('2d');g.setTransform(S,0,0,S,x*512*S,y*256*S);paint(g,ad);atlases[a].t.needsUpdate=true;});
  drawAll();document.fonts?.load(`800 44px ${FONT}`,'മലയാളം').then(drawAll).catch(()=>{});
  const faceMats=atlases.map(({t})=>new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:'#ffffff',emissiveIntensity:0,roughness:.72}));
  const face=(i,w,h,torn)=>{const g=new THREE.PlaneGeometry(w,h),uv=g.attributes.uv,{x,y}=cell(i);
    for(let k=0;k<4;k++)uv.setXY(k,(x+.004+uv.getX(k)*.992)/4,1-(y+1-.004-uv.getY(k)*.992)/8);
    if(torn){const p=g.attributes.position;p.setXY(3,w*.4,-h*.32);}return g;};

  const steel=new THREE.MeshStandardMaterial({map:noiseTex('#777d82',.3,true),roughnessMap:noiseTex('#bbbbbb',.5),metalness:.6});
  const concrete=new THREE.MeshStandardMaterial({map:noiseTex('#9b968c',.35),roughness:.95});
  const lamp=new THREE.MeshStandardMaterial({color:'#333',emissive:'#fff1c4',emissiveIntensity:0});
  const cube=new THREE.BoxGeometry(1,1,1),chunks=new Map(),dummy=new THREE.Object3D(),boards=[];
  const chunk=(x,z)=>{const k=(x/400|0)+':'+(z/400|0);let c=chunks.get(k);if(!c)chunks.set(k,c={x,z,parts:new Map(),faces:[[],[]]});return c;};

  // kind: [width, height, bottom height, post thickness]
  const KINDS={highway:[12,6,6,.45],gantry:[12,3,6.5,.4],led:[8,4,4,.5],tower:[4,2,4,.35],flex:[10,5,2,.18],shelter:[2.4,1.2,1,.08],pole:[1,.5,2.2,.14],wall:[5,2.5,.3,0],roof:[6,3,.8,.15],mounted:[4,2,3,0]};
  function build(kind,x,y,z,yaw,adIndex,postHalf){
    const [w,h,base,t]=KINDS[kind],c=chunk(x,z),cos=Math.cos(yaw),sin=Math.sin(yaw);
    const at=(lx,ly,lz)=>[x+lx*cos+lz*sin,y+ly,z-lx*sin+lz*cos];
    const part=(mat,lx,ly,lz,sx,sy,sz,rz=0)=>{dummy.position.set(...at(lx,ly,lz));dummy.rotation.set(0,yaw,rz,'YXZ');dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
      if(!c.parts.has(mat))c.parts.set(mat,[]);c.parts.get(mat).push(dummy.matrix.clone());};
    if(t){const half=postHalf??(kind==='pole'?0:w*.36);
      for(const s of half?[-1,1]:[1]){const px=s*half,top=base+(kind==='gantry'?h:h*.8);
        part(steel,px,top/2,kind==='pole'?.01:-.2,t,top,t);
        if(kind!=='pole'&&kind!=='roof'){part(concrete,px,.1,-.2,t*3,.7,t*3);for(const bx of[-1,1])part(steel,px+bx*t,.5,-.2+t,.08,.12,.08);
          const [wx,,wz]=at(px,0,-.2);world.collision.add({x:wx,z:wz,w:t*2,d:t*2,rot:yaw,baseY:y,height:top,kind:'pole'});}}}
    if(kind!=='wall'&&kind!=='pole'){for(const e of[0,h])part(steel,0,base+e,-.02,w+.2,.14,.14);for(const s of[-1,1])part(steel,s*w/2,base+h/2,-.02,.14,h,.14);
      if(h>=3){part(steel,0,base+h/2,-.18,Math.hypot(w,h),.09,.09,Math.atan2(h,w));part(steel,w*.3,base/2,-.3,.05,base,.05);
        for(const s of[-.3,0,.3]){part(steel,s*w,base-.1,.45,.06,.06,.9);part(lamp,s*w,base-.05,.9,.35,.18,.2);}}}
    if(kind==='wall')part(concrete,0,base+h/2,-.03,w+.3,h+.6,.22);
    const n=kind==='tower'?3:1,b={kind,x,y,z,yaw,ad:adIndex,pos:at(0,base+h/2,.09)};
    for(let i=0;i<n;i++){const id=(adIndex+i*3)%ADS.length,pos=at(0,base+h/2+i*(h+.25),.09);
      if(kind==='led'){const m=new THREE.MeshBasicMaterial({map:atlases[cell(id).a].t}),mesh=new THREE.Mesh(face(0,w,h),m);mesh.position.set(...pos);mesh.rotation.y=yaw;scene.add(mesh);b.screen=mesh;b.chunk=c;show(b,id);}
      else{const g=face(id,w,h,kind==='flex'&&boards.length%3===0);g.rotateY(yaw);g.translate(...pos);
        if(kind==='gantry'){const back=face(id,w,h);back.rotateY(yaw+Math.PI);const q=at(0,base+h/2,-.12);back.translate(...q);c.faces[cell(id).a].push(back);}
        c.faces[cell(id).a].push(g);}}
    boards.push(b);return b;
  }
  function show(b,id){const {a,x,y}=cell(id),uv=b.screen.geometry.attributes.uv;
    for(let k=0;k<4;k++)uv.setXY(k,(x+(k%2))/4,1-(y+(k>>1))/8);uv.needsUpdate=true;b.screen.material.map=atlases[a].t;}

  // ---- placement ----
  const clear=(x,z,r,gap=1.6)=>{if(world.town.placed.some(s=>s.type==='shopHouse'&&Math.hypot(s.door.x-x,s.door.z-z)<14))return false;if(isWater(x,z)||world.collision.circleHits(x,z,r)||world.railway.excludesVegetation(x,z))return false;
    if(world.field.clearance(x,z)<gap)return false;if(boards.some(b=>Math.hypot(b.x-x,b.z-z)<28))return false;
    return Math.abs(terrainHeight(x+r,z)-terrainHeight(x-r,z))<1.4&&Math.abs(terrainHeight(x,z+r)-terrainHeight(x,z-r))<1.4;};
  const wide=(x,z,yaw,w)=>[-.5,-.25,0,.25,.5].every(s=>clear(x+Math.cos(yaw)*w*s,z-Math.sin(yaw)*w*s,1));
  const CATS={town:['jewel','textile','market','phone','bank'],mountain:['resort','tea','travel','auto'],view:['resort','travel','tea'],tea:['tea','travel'],farm:['oil','cement','food','solar']};
  let serial=0;
  const pick=(x,z)=>{const l=landmarks.reduce((a,b)=>Math.hypot(b.x-x,b.z-z)<Math.hypot(a.x-x,a.z-z)?b:a),n=serial++;
    const list=CATS[l.kind]&&n%3?ADS.map((a,i)=>[a,i]).filter(([a])=>CATS[l.kind].includes(a.cat)).map(p=>p[1]):null;return list?list[n%list.length]:n%ADS.length;};
  const spots=[];for(const c of roadChains){let carry=0;for(let i=1;i<c.pts.length;i++){const [ax,az]=c.pts[i-1],[bx,bz]=c.pts[i],len=Math.hypot(bx-ax,bz-az);carry+=len;if(carry<55||!len)continue;carry=0;spots.push({x:(ax+bx)/2,z:(az+bz)/2,dx:(bx-ax)/len,dz:(bz-az)/len,w:c.width});}}
  for(let i=spots.length-1;i>0;i--){const j=rnd()*(i+1)|0;[spots[i],spots[j]]=[spots[j],spots[i]];}
  // landmark surroundings first, so every destination gets boards
  spots.sort((a,b)=>near(a)-near(b));function near(s){return landmarks.some(l=>Math.hypot(l.x-s.x,l.z-s.z)<220)?0:1;}
  const quota={gantry:8,highway:24,led:12,tower:10,flex:14,wall:20,pole:30,shelter:14};
  for(const s of world.town.serviceStops||[]){if(!quota.shelter)break;const x=s.x,z=s.z;if(x===undefined)continue;
    const r=nearestRoad(x,z,true),yaw=s.yaw??s.rot??0;const bx=x+Math.cos(yaw)*3.2,bz=z-Math.sin(yaw)*3.2;if(r.road&&clear(bx,bz,1.3,1)){build('shelter',bx,terrainHeight(bx,bz),bz,yaw,pick(bx,bz));quota.shelter--;}}
  const order=['highway','led','pole','wall','flex','pole','tower','highway','shelter','gantry'];let turn=0;
  for(const s of spots){if(boards.length>=140)break;
    let kind;for(let i=0;i<order.length;i++){const k=order[(turn+i)%order.length];if(quota[k]>0){kind=k;break;}}if(!kind)break;
    const [w,,,t]=KINDS[kind];
    for(const side of rnd()<.5?[1,-1]:[-1,1]){
      if(kind==='gantry'){const half=s.w/2+2.2,yaw=Math.atan2(s.dx,s.dz),ends=[-1,1].map(e=>[s.x+Math.cos(yaw)*half*e,s.z-Math.sin(yaw)*half*e]);
        if(s.w>12||!ends.every(([x,z])=>clear(x,z,1,1.2)))break;build(kind,s.x,nearestRoad(s.x,s.z,true).height,s.z,yaw,pick(s.x,s.z),half);quota[kind]--;turn++;break;}
      const off=s.w/2+(t?3.5:4.5)+(w>6?3:0),x=s.x-s.dz*off*side,z=s.z+s.dx*off*side,yaw=Math.atan2(s.dz*side,-s.dx*side);
      if(!wide(x,z,yaw,w))continue;build(kind,x,terrainHeight(x,z),z,yaw,pick(x,z));quota[kind]--;turn++;break;}
  }
  // rooftop and wall-mounted boards: ray-test the real building surfaces
  const solids=[];scene.updateMatrixWorld();scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh)solids.push(o);});
  const ray=new THREE.Raycaster();let roofs=8,mounts=8;
  for(const r of world.town.placed){if(!roofs&&!mounts)break;if(!/shop|bank|store|hotel|market|commercial/i.test(r.type))continue;
    if(boards.some(b=>Math.hypot(b.x-r.cx,b.z-r.cz)<28))continue;
    if(roofs){ray.set(new THREE.Vector3(r.cx,r.y+60,r.cz),new THREE.Vector3(0,-1,0));const hit=ray.intersectObjects(solids,false)[0];
      if(hit&&hit.point.y>r.y+3&&hit.point.y<r.y+25&&r.hw>=3){build('roof',r.cx,hit.point.y,r.cz,r.rot,pick(r.cx,r.cz));roofs--;continue;}}
    if(mounts&&r.hw>=2.5){const n=new THREE.Vector3(Math.sin(r.rot),0,Math.cos(r.rot)),side=new THREE.Vector3(n.z,0,-n.x);
      ray.set(new THREE.Vector3(r.cx,r.y+4,r.cz).addScaledVector(side,30),side.clone().negate());const hit=ray.intersectObjects(solids,false)[0];
      if(hit&&hit.distance<30&&hit.distance>20){const p=hit.point.clone().addScaledVector(side,.12);build('mounted',p.x,r.y,p.z,Math.atan2(side.x,side.z),pick(p.x,p.z));mounts--;}}}

  for(const c of chunks.values()){const g=c.group=new THREE.Group();scene.add(g);
    for(const [mat,list] of c.parts){const m=new THREE.InstancedMesh(cube,mat,list.length);list.forEach((x,i)=>m.setMatrixAt(i,x));m.computeBoundingSphere();m.castShadow=m.receiveShadow=true;g.add(m);}
    c.faces.forEach((f,i)=>{if(f.length){const m=new THREE.Mesh(mergeGeometries(f),faceMats[i]);m.receiveShadow=true;g.add(m);}});}

  // ---- rent / own, seasons, radio ----
  const KEY='kmx-ads';let save={rent:{},own:{}};try{save={...save,...JSON.parse(localStorage.getItem(KEY))};}catch{}
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch{}};
  const custom=(b,text)=>{const c=canvas(512,256),g=c.getContext('2d');paint(g,{col:'#14503c',v:0,cat:'market',ml:text,en:'Visit today',name:'Local business'});
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(KINDS[b.kind][0],KINDS[b.kind][1]),new THREE.MeshBasicMaterial({map:t}));
    m.position.set(...b.pos);m.position.x+=Math.sin(b.yaw)*.04;m.position.z+=Math.cos(b.yaw)*.04;m.rotation.y=b.yaw;if(b.custom)scene.remove(b.custom);scene.add(b.custom=m);};
  for(const [i,v] of Object.entries(save.rent))if(boards[i]&&v.until>Date.now())custom(boards[i],v.text);
  const button=(label,css,fn)=>{const e=document.createElement('button');e.textContent=label;e.style.cssText='position:fixed;z-index:20;padding:8px 12px;border-radius:8px;'+css;e.onclick=()=>{e.blur();fn();};document.body.append(e);return e;};
  let near_=-1,busy=false,radio=false,clock=0,spot=0,pay=0,turnLed=0;
  const rentBtn=button('','left:12px;top:40%',async()=>{const i=near_;if(i<0||busy)return;
    const text=prompt('Your shop, property or event (₹500, 24 hours):')?.trim().slice(0,40);if(!text)return;busy=true;
    if(await spend(500)){save.rent[i]={text,until:Date.now()+864e5};persist();custom(boards[i],text);toast('Your advertisement is up.');}else toast('Not enough money.');busy=false;});
  const ownBtn=button('','left:12px;top:48%',async()=>{const i=near_;if(i<0||busy||save.own[i])return;busy=true;
    if(await spend(5000)){save.own[i]=1;persist();toast('You own this board. It earns ₹10 a minute while you play.');}else toast('Not enough money.');busy=false;});
  const radioBtn=button('📻 FM ads: off','right:12px;top:40%',()=>{radio=!radio;clock=55;if(!radio)speechSynthesis?.cancel();radioBtn.textContent='📻 FM ads: '+(radio?'on':'off');});
  const season=()=>{const m=new Date().getMonth();return m===11||m===0?'ക്രിസ്മസ് പുതുവത്സര ഓഫർ':m===7||m===8?'ഓണം ഓഫർ':m===3?'വിഷു ഓഫർ':'';};
  return {boards,ads:ADS,update(p,hour,dt){
    const night=hour<6||hour>18.3;for(const m of faceMats)m.emissiveIntensity=night?.55:0;lamp.emissiveIntensity=night?2.5:0;
    const far=mobile?350:800;for(const c of chunks.values())c.group.visible=Math.hypot(c.x-p.x,c.z-p.z)<far;
    turnLed+=dt;const flip=turnLed>8;if(flip)turnLed=0;
    near_=-1;let best=14;boards.forEach((b,i)=>{const d=Math.hypot(b.x-p.x,b.z-p.z);
      if(b.screen){b.screen.visible=d<far;if(flip&&!b.custom)show(b,b.ad=(b.ad+7)%ADS.length);}
      if(b.custom){b.custom.visible=d<far;if(save.rent[i]?.until<Date.now()){scene.remove(b.custom);b.custom=null;delete save.rent[i];persist();}}
      if(d<best&&b.kind!=='gantry'){best=d;near_=i;}});
    rentBtn.hidden=near_<0;ownBtn.hidden=near_<0||!!save.own[near_];rentBtn.textContent='Rent this ad space · ₹500';ownBtn.textContent='Buy this board · ₹5000';
    pay+=dt;if(pay>60){pay=0;const n=Math.min(10,Object.keys(save.own).length);if(n)earn(n*10);}
    clock+=dt;if(radio&&clock>60&&window.speechSynthesis){clock=0;const a=ADS[(spot++*7)%ADS.length];
      const u=new SpeechSynthesisUtterance(`കുറുക്കൻമൂല എഫ് എം. ${season()} ${a.name}. ${a.ml}.`);u.lang='ml-IN';speechSynthesis.speak(u);toast('Kurukkanmoola FM · '+a.name+' — '+a.en);}
  }};
}
