import * as T from 'three'
import {fleet,categories,tyres,lookup,tune} from './pf-fleet.js'
import {buildRacer} from './pf-model.js'

const option=(items)=>items.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')
export function workshop({issue,service,car,close,quality}){
 const el=document.querySelector('#pfGarage')
 const $=id=>el.querySelector('#pf'+id)
 el.innerHTML=`<header><strong><i>KMX</i> &nbsp; MOTORSPORTS GARAGE</strong><span>PIKAFORGE &nbsp; / &nbsp; 35 VEHICLES</span><button id="pfClose" aria-label="Close">×</button></header>
 <section><main><div class="pfTitle"><small id="pfMark"></small><h2 id="pfName"></h2></div>
 <div id="pfStage"></div><div class="pfBar"><button id="pfPrev">‹ Previous</button><span>Drag to rotate</span><button id="pfNext">Next ›</button></div>
 <div id="pfStats"></div><div id="pfCompare"></div></main>
 <aside><label>Class<select id="pfCat">${option(categories)}</select></label><label>Model<select id="pfModel"></select></label>
 <div class="pfPair"><label>Paint<input type="color" id="pfPaint"></label><label>Number<input id="pfNumber" type="number" min="1" max="99"></label>
 <label>Livery<select id="pfLivery">${option(['Ice stripe','Carbon','Saffron'])}</select></label><label>Rims<select id="pfRim">${option(['Alloy','Bronze','Graphite'])}</select></label></div>
 <label>Tyres<select id="pfTyre">${option(tyres)}</select></label>
 <label>Suspension<select id="pfSpring"><option value=".75">Soft</option><option value="1">Factory</option><option value="1.25">Firm</option></select></label>
 <div class="pfPair"><label>Final drive<select id="pfRatio"><option value=".89">Long</option><option value="1">Stock</option><option value="1.15">Short</option></select></label>
 <label>Engine<select id="pfPower"><option value="1">Stock</option><option value="1.1">Stage 1</option><option value="1.2">Stage 2</option></select></label></div>
 <button id="pfPin">Pin for comparison</button>
 <button id="pfLaunch">Start park rental · Free</button>
 <button id="pfService">Wash, repair &amp; refuel current vehicle · ₹10</button>
 <small id="pfMessage" role="status">Collect at the service apron. One rental per player.</small></aside></section>`
 let renderer,scene,camera,model,s=fleet[0],angle=-.68,drag=null,compare=null,busy=false
 function setup(){
  if(renderer)return
  renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.toneMapping=T.ACESFilmicToneMapping
  $('Stage').append(renderer.domElement)
  scene=new T.Scene();camera=new T.PerspectiveCamera(33,1,.04,45)
  scene.add(new T.HemisphereLight(0xfff8eb,0x8293ae,1.6))
  for(let [x,y,z,k] of [[4,6,-5,2.1],[-4,3,3,2],[0,2,-6,1.4]]){
   let l=new T.DirectionalLight(0xfff4e3,k);l.position.set(x,y,z);scene.add(l)
  }
  let env=new Float32Array(128*64*4)
  for(let y=0;y<64;y++)for(let x=0;x<128;x++){
   let f=y<27?.12:y>44?.6:y>39||x%32<5?2.9:.24
   env.set([f,f*.98,f*1.04,1],(y*128+x)*4)
  }
  let t=new T.DataTexture(env,128,64,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true;scene.environment=t
  const shadow=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35}));shadow.rotation.x=-Math.PI/2;shadow.name='shadow';scene.add(shadow)
  let c=renderer.domElement
  c.onpointerdown=e=>{drag=e.clientX;c.setPointerCapture(e.pointerId)}
  c.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.011;drag=e.clientX;draw()}}
  c.onpointerup=c.onpointercancel=()=>drag=null
 }
 function draw(){
  if(!model||!el.open)return
  let w=$('Stage').clientWidth,h=$('Stage').clientHeight
  if(!w||!h)return
  if(cached!==w+'/'+h){renderer.setSize(w,h,false);cached=w+'/'+h}
  camera.aspect=w/h;camera.updateProjectionMatrix()
  let d=Math.max(s.length*.69/camera.aspect,s.height*.76,s.length*.348)/Math.tan(.287)
  camera.position.set(0,d*.205+s.height*.48,-d);camera.lookAt(0,s.height*.48,0)
  model.mesh.rotation.y=angle
  let sh=scene.getObjectByName('shadow');sh.scale.set(s.width*.68,s.length*.56,1);sh.rotation.order='YXZ';sh.rotation.y=angle
  renderer.render(scene,camera)
 }
 let cached=''
 function getSetup(){
  let c={};for(let k of ['Paint','Number','Livery','Rim','Tyre','Spring','Ratio','Power'])c[k.toLowerCase()]=$(k).value
  return tune(s,c)
 }
 function stats(spec,c){
  const t=spec.grip*(c.tyre===10?.95:1)
  return [Math.round(spec.top/c.ratio),Math.round(spec.hp*c.power),Math.round(spec.torque*c.power),spec.mass,(27.78/Math.min(9.8*t,800*spec.hp*c.power/((spec.mass+75)*24))).toFixed(1),Math.round(39.35/t),Math.min(99,Math.round(spec.wheelbase*12+spec.grip*43)),spec.off?Math.min(99,Math.round(55+spec.travel*95)):28,Math.round(70*t),Math.min(99,Math.round(50+spec.mass/60+spec.travel*52))]
 }
 function build(){
  let c=getSetup()
  model?.dispose();model=buildRacer(s.id,c,quality(),true);scene.add(model.mesh)
  $('Mark').textContent=s.brand.toUpperCase()+'    /    '+s.drive+'    /    '+String(s.index+1).padStart(2,'0')+' OF 35'
  $('Name').textContent=s.name
  const labels=['km/h target','hp','Nm','kg','0–100 s est.','brake m est.','handling','off-road','traction','durability']
  $('Stats').innerHTML=stats(s,c).map((v,i)=>'<div><b>'+(i===4&&s.top/c.ratio<100?'—':v)+'</b><small>'+labels[i]+'</small></div>').join('')
  $('Compare').textContent=compare?'Pinned   /   '+compare.name+'   ·   '+compare.data[0]+' km/h   ·   '+compare.data[1]+' hp   ·   '+compare.data[2]+' Nm   ·   '+compare.data[3]+' kg':'Performance figures are estimates. Ratings use a 100-point scale.'
  draw()
 }
 function load(spec){
  s=spec;$('Cat').value=s.cat
  $('Model').innerHTML=fleet.filter(f=>f.cat===s.cat).map(f=>'<option value="'+f.id+'">'+f.name+'</option>').join('');$('Model').value=s.id
  let cfg
  try{cfg=JSON.parse(localStorage.getItem('pf/'+s.id))}catch{}
  const setup=tune(s,cfg||{})
  for(let [k,v] of Object.entries(setup))$(k[0].toUpperCase()+k.slice(1)).value=v
  build()
 }
 $('Cat').onchange=()=>load(fleet.find(x=>x.cat===+$('Cat').value))
 $('Model').onchange=()=>load(lookup[$('Model').value])
 $('Prev').onclick=()=>load(fleet[(s.index+34)%35]);$('Next').onclick=()=>load(fleet[(s.index+1)%35])
 for(let id of ['Paint','Number','Tyre','Livery','Rim','Power','Ratio','Spring'])$(id).onchange=build
 $('Pin').onclick=()=>{compare={name:s.name,data:stats(s,getSetup())};build()}
 $('Launch').onclick=async()=>{
  if(busy)return
  busy=true;$('Launch').disabled=true
  try{
   let cfg=getSetup(),chosen=s
   const result=await issue(chosen,cfg)
   if(result){$('Message').textContent=result;return}
   localStorage.setItem('pf/'+chosen.id,JSON.stringify(cfg));close()
  }finally{busy=false;$('Launch').disabled=false}
 }
 $('Service').onclick=async()=>{if(!busy){busy=true;try{$('Message').textContent=await service()}finally{busy=false}}}
 $('Close').onclick=()=>{if(!busy)close()}
 el.addEventListener('cancel',e=>{if(busy)e.preventDefault()})
 el.addEventListener('close',()=>{if(el.open)return;model?.dispose();model=null;renderer?.renderLists.dispose()})
 window.addEventListener('resize',draw)
 let prev=[]
 function poll(){
  if(!el.open)return
  let gamepad=navigator.getGamepads?.()?.find?.(q=>q?.connected)
  if(gamepad){
   const held=gamepad.buttons.map(b=>b.pressed)
   if(held[14]&&!prev[14])$('Prev').click()
   if(held[15]&&!prev[15])$('Next').click()
   if(held[0]&&!prev[0])$('Launch').click()
   if(held[1]&&!prev[1])$('Close').click()
   if(Math.abs(gamepad.axes[0])>.22){angle+=gamepad.axes[0]*.04;draw()}
   prev=held
  }
  requestAnimationFrame(poll)
 }
 return ()=>{setup();requestAnimationFrame(poll);$('Service').hidden=!car()?.machine;load(car()?.machine?car().spec:s)}
}
