import {villageSync} from './systems/village-sync.js'
const el=id=>document.getElementById(id)
async function api(route,data={}){
  const r=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  const result=await r.json()
  if(!r.ok)throw Error(result.error||'Please retry.')
  return result
}
export const identity=await api('session')
identity.prefix=identity.name?'kx:'+identity.name+':':''

export function setupAccount(secret,sync){
  const box=el('accountBox'),form=el('credentials'),input=form.elements
  let register=false
  el('who').textContent=identity.name?'Signed in as '+identity.name:'Guest · Save on this device'
  el('signin').hidden=el('signup').hidden=!!identity.name
  el('signout').hidden=!identity.name
  function open(create){
    register=create
    form.reset()
    el('accountError').textContent=''
    el('accountTitle').textContent=el('submitAccount').textContent=create?'Create account':'Sign in'
    el('accountHint').textContent=create?'Link this guest save to a username. Keep your password safe. There is no password reset yet.':'Restore your saved progress on this device. Your guest save stays separate.'
    input.password.autocomplete=create?'new-password':'current-password'
    input.repeat.required=create
    el('repeatLabel').hidden=!create
    box.showModal()
    input.username.focus()
  }
  el('signin').onclick=()=>open(false)
  el('signup').onclick=()=>open(true)
  el('closeAccount').onclick=()=>box.close()
  box.onkeydown=e=>e.stopPropagation()
  function reload(){
    sessionStorage.removeItem('kurukkanmoola-x-player-id')
    location.reload()
  }
  el('signout').onclick=async()=>{
    try{await village.flush();await api('logout');reload()}catch{el('who').textContent='Sign out failed. Please retry.'}
  }
  form.onsubmit=async e=>{
    e.preventDefault()
    const name=input.username.value.trim(),password=input.password.value
    el('submitAccount').disabled=true
    el('accountError').textContent=''
    try{
      if(register){
        if(password!==input.repeat.value)throw Error('Passwords do not match.')
        await village.flush()
        if((await sync()).error)throw Error('Could not load guest save. Retry or sign in.')
      }
      const result=await api(register?'register':'login',{name,password,secret:register?secret:undefined})
      if((await api('session')).name!==result.name)throw Error('Enable cookies and sign in again.')
      if(register && localStorage.getItem('kx-account-secret')===secret){
        localStorage.setItem('kx:'+result.name+':kx-village-v1',JSON.stringify(village.records))
        for(const key of ['kx-village-v1','kx-account-secret','kurukkanmoola-x-mission-jobs-v1','perunna-v2-progress','kurukkanmoola-x-money'])localStorage.removeItem(key)
      }
      reload()
    }catch(err){el('accountError').textContent=err.message}
    finally{el('submitAccount').disabled=false}
  }
}

const accountKey='kx-account-secret'
export const secret=identity.name?undefined:localStorage.getItem(accountKey)||Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')
if(secret)localStorage.setItem(accountKey,secret)

export const village=villageSync(identity,secret)
village.town=identity.town
setInterval(async()=>{
 if(document.hidden)return
 try{
  const session=await api('session')
  if(session.name===identity.name&&session.town)village.town=session.town
 }catch{} // keep simulating locally until the next checkpoint
},30000)
village.flush()
window.addEventListener('pagehide',()=>village.flush(true))
document.addEventListener('visibilitychange',()=>{if(document.hidden)village.flush(true)})
// Link the guest even when the 3D renderer cannot start. Existing cloud state wins.
setupAccount(secret,async()=>{
 const saved=JSON.parse(localStorage.getItem('kurukkanmoola-x-mission-jobs-v1')||'{}')||{}
 const visited=JSON.parse(localStorage.getItem('perunna-v2-progress')||'[]')
 return api('economy',{action:'sync',secret,initial:Number(localStorage.getItem('kurukkanmoola-x-money'))||0,
  progress:{completed:saved.completed||[],missions:saved.progress||{},active:saved.active||null,visited}})
})
