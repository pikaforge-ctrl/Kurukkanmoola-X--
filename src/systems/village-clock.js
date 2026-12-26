// One game day lasts 6,000 real seconds, matching the renderer.
const STEP=30000, DAY=200
const bound=n=>Math.min(100,Math.max(0,n))
export function simulate(previous,tick,count=145){
 if(previous&&tick<=previous.tick)return previous
 let people=previous?.people
 let start=(previous?.tick??-1)+1
 // Every midnight resets the daily plan. Skip whole days without losing
 // the day number or changing the result of a long restart.
 const midnight=tick-tick%DAY
 if(!people||people.length!==count||start<=midnight)start=midnight
 for(let t=start;t<=tick;t++){
  const day=Math.floor(t/DAY),slot=t%DAY,h=slot*24/DAY
  if(!slot)people=Array.from({length:count},(_,i)=>({
   hunger:20+(i*7+day)%30,fatigue:50+i%35,lonely:(i*11+day)%60,
   goal:'sleep',meals:0,visits:0,worked:0
  }))
  people=people.map((old,i)=>{
   const p={...old},offset=((i*17+day)%11)/10
   const friend=(i+1)%count
   const asleep=h<5.5+offset||h>=21+offset
   if(asleep)p.goal='sleep'
   else if(p.hunger>=76)p.goal='eat'
   else if(p.fatigue>=85)p.goal='rest'
   else if(p.lonely>=78||h>=16+offset&&h<16.6+offset)p.goal='visit'
   else if(h>=7+offset&&h<16+offset)p.goal='work'
   else p.goal='home'
   if(p.goal==='visit'&&old.goal!=='visit'){p.visits++;p.lastFriend=friend}
   if(p.goal==='eat')p.meals++
   if(p.goal==='work')p.worked++
   p.hunger=bound(p.hunger+(p.goal==='eat'?-68:asleep?0:2))
   p.fatigue=bound(p.fatigue+(asleep?-4:p.goal==='rest'?-40:p.goal==='work'?2:1))
   p.lonely=bound(p.lonely+(p.goal==='visit'?-52:asleep?0:1))
   return p
  })
 }
 return {tick,people}
}
export async function startVillage(sql,now=Date.now,interval=setInterval){
 await sql('CREATE TABLE IF NOT EXISTS kx_town(id INTEGER PRIMARY KEY,epoch INTEGER NOT NULL,tick INTEGER NOT NULL,state TEXT NOT NULL)')
 await sql('INSERT OR IGNORE INTO kx_town VALUES(1,?, -1, ?)',now()-4082500,'null')
 const row=await sql('SELECT epoch,tick,state FROM kx_town WHERE id=1')
 let state=JSON.parse(row.state),saved=row.tick,busy=false
 function current(){
  const elapsed=Math.max(0,now()-row.epoch)
  state=simulate(state,Math.floor(elapsed/STEP))
  return {...state,day:1+Math.floor(state.tick/DAY),hour:(elapsed%6000000)/250000}
 }
 async function pulse(){
  if(busy)return
  busy=true
  try{
   const s=current()
   if(s.tick>saved){
    await sql('UPDATE kx_town SET tick=?,state=? WHERE id=1 AND tick<?',s.tick,JSON.stringify({tick:s.tick,people:s.people}),s.tick)
    saved=s.tick
   }
  }finally{busy=false}
 }
 await pulse()
 const timer=interval(()=>pulse().catch(()=>console.warn('Village checkpoint deferred')),STEP)
 timer.unref?.()
 return {current,pulse,timer}
}
