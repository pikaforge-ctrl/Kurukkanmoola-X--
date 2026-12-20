import * as T from 'three';
import {createPerson} from './entities.js';

const key=id=>'kx-wardrobe-1-'+id;
export function outfit(id){
 const female=id==='female';
 const defaults={top:'Shirt',bottom:'Pants',color:female?'#973e32':'#275453',trousers:'#283644',border:'Gold',hair:female?'Ponytail':'Short',watch:true,pack:true,earrings:female,shades:false};
 try{return {...defaults,...JSON.parse(localStorage.getItem(key(id)))}}catch{return defaults}
}

export function wardrobe(current,apply){
 const select=document.querySelector('#characterSelect');
 select.options[0].text='Male traveller';
 select.options[1].text='Female traveller';
 const button=document.createElement('button');
 button.textContent='Customize character';button.id='customize';
 select.closest('label').after(button);
 const d=document.createElement('dialog');
 d.id='wardrobe';
 d.innerHTML=`<style>
 #wardrobe{width:min(780px,94vw);max-height:93dvh;overflow:auto;padding:0;background:#112c2b;color:#fff9eb;border:1px solid #54736c;border-radius:20px}
 #wardrobe .layout{display:grid;grid-template-columns:44% 56%}
 #wardrobe .view{background:linear-gradient(#789d91,#ece0c4);position:relative;display:grid;align-items:center;min-width:0}
 #wardrobe canvas{display:block;width:100%;height:auto}
 #wardrobe .turn{position:absolute;bottom:8px;left:15%;width:70%;accent-color:#133c37}
 #wardrobe form{padding:22px;display:grid;gap:13px;margin:0}
 #wardrobe h2{font:32px Georgia;margin:0;color:#ffe7ba}
 #wardrobe label{display:flex;align-items:center;justify-content:space-between;margin:0;gap:6px;color:inherit;font-size:14px}
 #wardrobe select{width:58%;padding:7px;color:#172f29;background:#fff9eb;border-radius:6px}
 #wardrobe input[type=color]{width:58%;height:29px;padding:0;border:0;background:none;cursor:pointer}
 #wardrobe .pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}
 #wardrobe input[type=checkbox]{width:17px;height:17px;accent-color:#f5c678}
 #wardrobe [hidden]{display:none}
 #wardrobe button{margin:0;padding:10px;border-radius:9px}
 @media(max-width:580px){#wardrobe .layout{grid-template-columns:1fr}#wardrobe canvas{height:31dvh;width:auto;margin:auto}#wardrobe form{gap:8px;padding:14px}#wardrobe .view{position:sticky;top:0;z-index:1}}
 </style><div class="layout"><div class="view"><canvas></canvas><input class="turn" aria-label="Rotate preview" type="range" min="-180" max="180"></div>
 <form><h2>Wardrobe</h2>
 <label>Top<select name="top"><option>Shirt</option><option>T-shirt</option><option>Jacket</option></select></label>
 <label>Top colour<input name="color" type="color"></label>
 <label>Bottom<select name="bottom"><option>Pants</option><option>Mundu</option></select></label>
 <label>Pants colour<input name="trousers" type="color"></label>
 <label>Border<select name="border"><option>Gold</option><option>Green</option></select></label>
 <label>Hair<select name="hair"><option>Short</option><option>Waves</option><option>Bun</option><option>Ponytail</option></select></label>
 <div class="pair"><label>Backpack<input name="pack" type="checkbox"></label><label>Watch<input name="watch" type="checkbox"></label><label>Sunglasses<input name="shades" type="checkbox"></label><label>Earrings<input name="earrings" type="checkbox"></label></div>
 <small>Saved on this device. Other players can see your outfit.</small>
 <div class="pair"><button type="button">Cancel</button><button class="primary" type="submit">Wear outfit</button></div></form></div>`;
 document.body.append(d);
 const form=d.querySelector('form'),turn=d.querySelector('.turn'),scene=new T.Scene(),camera=new T.OrthographicCamera(-.68,.68,1.04,-1.04,.1,15);
 camera.position.set(0,.92,-4);camera.lookAt(0,.92,0);
 const sun=new T.DirectionalLight(0xffeedb,2);sun.position.set(3,5,-4);
 scene.add(sun,new T.HemisphereLight(0xfffaff,0xe0c9bb,1.7));
 let renderer,model,id,look,frame;
 function draw(){model.mesh.rotation.y=Number(turn.value)*Math.PI/180;renderer.render(scene,camera)}
 function release(){
  if(!model)return;
  scene.remove(model.mesh);
  model.mesh.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
  model=null;
 }
 function rebuild(){
  cancelAnimationFrame(frame);
  form.elements.trousers.parentElement.hidden=look.bottom==='Mundu';
  form.elements.border.parentElement.hidden=look.bottom!=='Mundu';
  release();model=createPerson('traveller',id==='female',look);model.animate(0,0);
  scene.add(model.mesh);draw();
 }
 button.onclick=()=>{
  id=current();look=outfit(id);turn.value=-14;
  for(const el of form.elements)if(el.name)el[el.type==='checkbox'?'checked':'value']=look[el.name];
  d.showModal();
  if(!renderer){renderer=new T.WebGLRenderer({canvas:d.querySelector('canvas'),alpha:true,antialias:true});renderer.setSize(680,1040,false)}
  rebuild();
 };
 form.oninput=({target:t})=>{
  if(!t.name)return;
  look[t.name]=t.type==='checkbox'?t.checked:t.value;
  cancelAnimationFrame(frame);frame=requestAnimationFrame(rebuild);
 };
 turn.oninput=()=>{if(model)draw()};
 d.onkeydown=e=>e.stopPropagation();
 d.querySelector('button').onclick=()=>d.close();
 d.onclose=()=>{cancelAnimationFrame(frame);release()};
 form.onsubmit=e=>{
  e.preventDefault();rebuild();
  localStorage.setItem(key(id),JSON.stringify(look));
  scene.remove(model.mesh);model.mesh.rotation.y=0;apply(id,model);model=null;d.close();
 };
}
