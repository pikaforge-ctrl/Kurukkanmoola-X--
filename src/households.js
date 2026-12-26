// Local simulation only. No account balances or server-side permissions are changed.
const trades={grocery:'Grocer',veg:'Produce seller',bakery:'Baker',restaurant:'Cook',tea:'Tea vendor',hotel:'Receptionist',workshop:'Mechanic',mobile:'Mobile technician',textile:'Sales assistant',hardware:'Storekeeper',super:'Cashier',fish:'Fish seller',meat:'Butcher',jewel:'Sales assistant',stall:'Vendor',petrol:'Pump attendant',closed:'Clerk'}
export function households(all,walkers,pupils,key,storage){
 const homes=all.filter(v=>v.kind==='hut')
 const sites=all.filter(v=>trades[v.kind])
 const applicants=walkers.filter(n=>n.profile?.employment==='unemployed')
 const adults=[...applicants,...walkers.filter(n=>n.profile?.employment==='employed')]
 const families=homes.slice(0,adults.length).map((home,i)=>{
  const parent=adults[i],child=pupils.find(c=>c.home===home)
  const f={home,parent,child,id:parent.profile.id}
  parent.profile.home=home.r.door
  home.family=f
  if(child)child.guardian=parent.profile.name
  return f
 })
 const address=v=>[v.kind,v.x.toFixed(1),v.z.toFixed(1)].join('/')
 let saved={},lastSlot=-1,version=0
 try{saved=JSON.parse(storage?.getItem(key)||'{}')||{}}catch{}
 function hire(n,v,loading=false){
  if(!n||!v||!applicants.includes(n)||!sites.includes(v)||v.staff||n.profile.employment!=='unemployed')return false
  const a=n.profile
  v.staff=n;n.workplace=v
  Object.assign(a,{job:trades[v.kind],employment:'employed',work:{x:v.x,z:v.z},label:a.name+' · '+trades[v.kind]})
  n.words='I work at '+v.name+' from 8 am to 4 pm.'
  n.activity=n.words;n.destination=a.work
  if(n.application)delete n.application.candidate
  delete n.application
  saved[a.id]=address(v);version++
  if(!loading)try{storage?.setItem(key,JSON.stringify(saved))}catch{}
  return true
 }
 for(const n of applicants)hire(n,sites.find(v=>address(v)===saved[n.profile.id]),true)
 function resign(n){
  const v=n.workplace
  if(!v||v.staff!==n)return false
  delete saved[n.profile.id];delete v.staff;delete n.workplace
  n.onShift=false;n.words='I am looking for work.'
  Object.assign(n.profile,{job:'Job seeker',employment:'unemployed',work:null,label:n.profile.name+' · Job seeker'})
  n.destination=n.profile.home
  try{storage?.setItem(key,JSON.stringify(saved))}catch{}
  version++;return true
 }
 function update(h){
  const slot=Math.floor(h)
  if(slot===lastSlot)return
  lastSlot=slot
  for(const n of applicants){
   if(n.profile.employment!=='unemployed')continue
   if(!n.application){
    const pos=n.profile.home
    let best=Infinity
    for(const v of sites){
     if(v.staff||v.candidate)continue
     const d=Math.hypot(pos.x-v.x,pos.z-v.z)
     if(d<best){best=d;n.application=v}
    }
    if(n.application){n.application.candidate=n;version++}
   }
   if(n.application&&h>=12&&h<16&&n.profile.index%2===0&&!n.societyState?.interview)hire(n,n.application)
  }
 }
 function activity(n,h){
  if(h<6||h>=22)return 'Sleeping'
  if(h<8)return 'Breakfast at home'
  if(h<16)return n.profile.employment==='unemployed'?'Job hunting':'Working'
  return h<19?'Family time':'Dinner at home'
 }
 return {families,sites,hire,resign,activity,update,get version(){return version}}
}
