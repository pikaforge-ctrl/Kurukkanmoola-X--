if(matchMedia('(any-pointer: coarse)').matches){
 document.querySelector('#trip aside').lastChild.textContent='Drag the left stick farther to run. Swipe the scene to look around.'
}
import {key,outfit,fields} from './src/look.js'
const el=id=>document.getElementById(id)
const play=el('play'),trip=el('trip'),music=el('gameMusic'),gender=el('genderSelect'),name=el('playerName')
const self=sessionStorage.getItem('kurukkanmoola-x-player-id')||''
const request=async path=>(await fetch('/api/'+path)).json()
async function players(){
  const data=await request('players?self='+encodeURIComponent(self))
  el('population').textContent=data.players.length+' online'
  return data.players
}
players().catch(()=>el('population').textContent='Offline')
for(const id of ['leaderboard','messages']){
  const dialog=el(id)
  dialog.querySelector('.close').onclick=()=>dialog.close()
}
el('leaderboardButton').onclick=async()=>{
  const box=el('leaderboardList')
  el('leaderboard').showModal()
  box.textContent='Loading…'
  try{
    const {players}=await request('leaderboard')
    box.textContent=players.length?'':'No players yet.'
    players.forEach((p,i)=>{
      const row=document.createElement('p')
      row.textContent='#'+(i+1)+'　'+p.name+' · '+p.score
      box.append(row)
    })
  }catch{box.textContent='Leaderboard unavailable.'}
}
el('messageButton').onclick=async()=>{
  el('messages').showModal()
  el('messageInbox').textContent='Enter the world to send private messages.'
  el('sendMessage').disabled=true
  el('messageTo').replaceChildren(...(await players()).map(p=>new Option(p.name,p.id)))
}
const editor=document.createElement('dialog')
editor.id='menuLook'
editor.innerHTML=fields
document.body.append(editor)
const form=editor.querySelector('form')
form.querySelector('button').onclick=()=>editor.close()
form.oninput=()=>{
  const mundu=form.elements.bottom.value==='Mundu'
  form.elements.trousers.parentElement.hidden=mundu
  form.elements.border.parentElement.hidden=!mundu
}
let body
el('createLook').onclick=()=>{
  body=gender.value==='female'?'female':'male'
  const look=outfit(body)
  for(const input of form.elements)if(input.name)input[input.type==='checkbox'?'checked':'value']=look[input.name]
  form.oninput()
  editor.showModal()
}
form.onsubmit=e=>{
  e.preventDefault()
  const look=outfit(body)
  for(const input of form.elements)if(input.name)look[input.name]=input.type==='checkbox'?input.checked:input.value
  localStorage.setItem(key(body),JSON.stringify(look))
  editor.close()
  el('createLook').textContent='Edit character'
}
let stallTimer
const retry=el('retryLoad')
retry.onclick=()=>location.reload()
function fail(error){
  clearTimeout(stallTimer)
  console.error(error)
  music.pause()
  trip.hidden=true
  el('start').hidden=false
  document.body.classList.add('intro-active')
  el('loadError').hidden=false
  el('loadError').textContent=el('loadStage').textContent+' — '+(error?.message||'Loading failed')
  play.disabled=false
  play.textContent='Retry startup'
  play.onclick=()=>location.reload()
}
const art=new Image()
art.src='journey.png'
// Yield to input and painting without waiting indefinitely on a background tab.
const paint=()=>new Promise(resolve=>{
 const timer=setTimeout(resolve,100)
 requestAnimationFrame(()=>{clearTimeout(timer);setTimeout(resolve,0)})
})
window.loadingStep=async value=>{
  clearTimeout(stallTimer)
  retry.hidden=true
  if(value<100)stallTimer=setTimeout(()=>{retry.hidden=false},35000)
  const stage=value<18?'Starting':value<45?'Models & textures':value<58?'Sky':value<72?'Building textures':
    value<77?'Streets & shops':value<82?'Districts & plants':value<84?'Rivers':value<88?'People & roads':
    value<89?'Terrain':value<92?'Finishing town':value<96?'Saved progress':value<100?'First view':'Ready'
  el('loadStage').textContent=stage
  el('meter').value=value
  el('percent').textContent=value+'%'
  await paint()
}
try{
  const {identity}=await import('./src/account.js?v=dialogue1')
  name.value=identity.name||localStorage.getItem('kurukkanmoola-x-name')||''
  gender.value=localStorage.getItem('kurukkanmoola-x-gender')||'male'
  play.disabled=false
  play.onclick=async()=>{
    if(play.disabled)return
    play.disabled=true
    play.blur()
    el('sendMessage').disabled=false
    el('messageInbox').replaceChildren()
    trip.hidden=false
    music.volume=.3
    music.play().catch(console.warn)
    try{
      await window.loadingStep(5)
      const game=await import('./src/game.js?v=29')
      await window.loadingStep(92)
      await game.enterWorld()
      trip.hidden=true
      delete window.loadingStep
    }catch(error){fail(error)}
  }
  name.onkeydown=e=>{if(e.key==='Enter')play.click()}
}catch(error){fail(error)}
