import * as T from 'three'
export function shopping({scene,camera,models,player,spend,receive,toast,goods,refresh,paused}){
 const hud=document.createElement('div'),dot=document.createElement('div')
 hud.style.cssText='position:fixed;z-index:24;left:50%;bottom:18%;transform:translateX(-50%);max-width:90vw;background:#082a28ed;color:white;padding:10px 16px;border-radius:12px;font:600 14px/1.55 system-ui;text-align:center'
 dot.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:7px;height:7px;border:1px solid #111;background:white;border-radius:50%;pointer-events:none;z-index:25'
 hud.hidden=dot.hidden=true;document.body.append(hud,dot)
 const line=document.createElement('div'),summary=document.createElement('div')
 hud.append(line,summary)
 const ray=new T.Raycaster(),outline=new T.Box3Helper(new T.Box3(),0xffcc47)
 outline.visible=false;scene.add(outline)
 const marker=new T.Mesh(new T.ConeGeometry(.095,.19,6),new T.MeshBasicMaterial({color:0xffce50}))
 marker.rotation.z=Math.PI;marker.visible=false;scene.add(marker)
 let unit=null,meshes=[],basket=[],target=null,busy=false,near=false
 const total=()=>basket.reduce((a,b)=>a+b.price,0)
 function redraw(m){
  const {indices,missing}=m.userData,slot=m.geometry.attributes._slot
  m.geometry.setIndex(Array.from(indices).filter(k=>!missing.has(slot.getX(k))))
 }
 function switchTo(next){
  if(next===unit)return
  if(basket.length&&!busy)toast('Unpaid items returned to the shelves')
  for(const m of meshes){scene.remove(m);m.geometry.dispose();m.userData.matrix.inUse=false}
  unit=next;meshes=[];basket=[];target=null;outline.visible=false
  marker.visible=false;hud.hidden=dot.hidden=!unit
  for(const matrix of unit?.displays||[]){
   matrix.inUse=true
   const src=models.getObjectByName(matrix.key),g=src.geometry.clone()
   const m=new T.Mesh(g,src.material)
   m.matrixAutoUpdate=false;m.matrix.copy(matrix);m.updateMatrixWorld(true)
   m.userData={matrix,indices:g.index.array,missing:new Set()}
   scene.add(m);meshes.push(m)
  }
  refresh(player.position,true)
 }
 function aim(){
  target=null;outline.visible=false
  if(!unit||!camera)return
  camera.updateMatrixWorld()
  ray.setFromCamera({x:0,y:0},camera);ray.far=2.45
  const hit=ray.intersectObjects(meshes,false)[0]
  if(!hit)return
  const m=hit.object,g=m.geometry,slot=g.attributes._slot,id=slot.getX(hit.face.a)
  if(!id)return
  const list=goods[unit.kind][1].split(','),[name,cost]=list[(id-1)%list.length].split(':')
  target={m,id,name,price:Number(cost)}
  const bounds=outline.box.makeEmpty(),v=new T.Vector3()
  for(let i=0;i<slot.count;i++)if(slot.getX(i)===id)bounds.expandByPoint(v.fromBufferAttribute(g.attributes.position,i))
  bounds.applyMatrix4(m.matrixWorld);outline.visible=true
 }
 function distance(){
  const c=unit.counter,p=player.position,dx=p.x-c.x,dz=p.z-c.z
  return Math.hypot(Math.max(0,Math.abs(dx*c.cos-dz*c.sin)-c.hw),Math.max(0,Math.abs(dx*c.sin+dz*c.cos)-.37))
 }
 function update(next){
  switchTo(next)
  if(!unit)return
  near=distance()<1.35;aim()
  marker.visible=basket.length>0
  marker.position.set(unit.counter.x,unit.counter.y+1.89+.055*Math.sin(performance.now()*.004),unit.counter.z)
  line.textContent=busy?'Paying…':target?'E · Pick up '+target.name+'  ₹'+target.price:'Aim at an item within reach'
  dot.style.background=target?'#ffcf55':'white'
  summary.textContent=basket.length?basket.length+' in basket · ₹'+total()+' · Backspace Undo · '+(near?'R Pay':'Counter '+distance().toFixed(1)+' m'):'Take items to the counter · I Inventory'
 }
 async function action(k){
  if(!unit||busy||paused?.())return
  if(k==='KeyE'){
   aim();if(!target)return
   const {m,id}=target;m.userData.missing.add(id);redraw(m);basket.push(target);toast(target.name+' added')
  }else if(k==='Backspace'){
   const it=basket.pop();if(it){it.m.userData.missing.delete(it.id);redraw(it.m)}
  }else if(k==='KeyR'){
   if(!basket.length)return toast('Basket is empty')
   if(distance()>=1.35)return toast('Move closer to the counter')
   const order=basket.slice(),cost=total(),original=basket
   busy=true
   try{
    if(!await spend(cost))return toast('Payment declined. Check your balance.')
    original.length=0
    receive(order.map(it=>it.name))
    toast('Paid ₹'+cost+' · '+order.length+' added to inventory')
   }catch{toast('Check wallet and inventory before retrying')}finally{busy=false}
  }
 }
 for(const [label,k] of [['Pick up','KeyE'],['Undo','Backspace'],['Pay','KeyR']]){
  const b=document.createElement('button');b.textContent=label;b.style.cssText='margin:5px 4px 0;padding:6px 12px;border-radius:8px'
  b.onclick=()=>{b.blur();action(k)};hud.append(b)
 }
 return {update,action,get active(){return !!unit}}
}
