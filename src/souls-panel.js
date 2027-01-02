import {wishes} from './systems/living-souls.js'
const $=id=>document.getElementById(id)
let username,prayers=[],working=false
async function post(route,data={}){
 const r=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)})
 const result=await r.json();if(!r.ok)throw Error(result.error||'Request failed.');return result
}
const node=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
function render(){
 const root=$('prayers');root.replaceChildren()
 for(const [id,status] of [['pending','pending'],['granted','granted'],['opportunities','opportunity']])$(id).textContent=prayers.filter(p=>p.status===status).length
 const list=prayers.filter(p=>$('filter').value==='all'||p.status===$('filter').value)
 if(!list.length)root.append(node('p','No matching prayers yet. Residents will submit a wish after reaching a place of worship and praying.'))
 for(const p of list){
  const a=node('article','');a.append(node('small','Day '+p.day+' · '+p.place+' · '+p.npc),node('h2',p.name),node('p',wishes[p.wish]?.ml||''),node('p',wishes[p.wish]?.en||'','translation'),node('p',p.status,'badge'))
  if(p.status==='pending'){
   const actions=node('div','','actions')
   for(const [label,status] of [['Grant wish','granted'],['Create opportunity','opportunity']]){
    const b=node('button',label);b.disabled=working;b.onclick=()=>resolve(p.id,status);actions.append(b)
   }
   a.append(actions)
  }
  root.append(a)
 }
}
async function load(){const r=await post('souls',{username,action:'list'});prayers=r.prayers;render()}
async function resolve(id,status){
 if(working)return;working=true;render()
 try{await post('souls',{username,action:'resolve',id,status});await load();$('status').textContent='Decision recorded. The resident will respond on the next game sync.'}
 catch(e){$('status').textContent=e.message}finally{working=false;render()}
}
$('filter').onchange=render
$('refresh').onclick=async()=>{try{await load();$('status').textContent='Updated.'}catch(e){$('status').textContent=e.message}}
try{
 const session=await post('session')
 if(!session.soulAdmin)throw Error('Sign in to an account configured as a Living Souls administrator on this server.')
 username=session.name;await load();$('desk').hidden=false;$('status').textContent='Signed in as '+username+' · Your simulated village'
}catch(e){$('status').textContent=e.message}
