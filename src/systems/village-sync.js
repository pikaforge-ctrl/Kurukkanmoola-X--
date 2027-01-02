// NPC data uses the same guest secret or signed-in session as other game saves.
export function mergeMemory(a={},b={}){
 const newer=(a.updated||0)>(b.updated||0)?a:b
 const latest=(a.eventAt||0)>(b.eventAt||0)?a:b
 const result={...a,...b,...newer,visits:Math.max(a.visits||0,b.visits||0)}
 if(latest.event){result.event=latest.event;result.eventAt=latest.eventAt||0}
 const sim=(a.simAt||0)>(b.simAt||0)?a:b
 for(const k of ['simAt','hunger','fatigue','lonely','happiness','sadness','anger','fear','hope','bond','opportunity'])if(sim[k]!=null)result[k]=sim[k]
 const social=(a.socialAt||0)>(b.socialAt||0)?a:b
 if(social.ties)result.ties=social.ties
 for(const k of ['prayerDay','answerId','socialAt','topicAt','answerAt'])if(a[k]!=null||b[k]!=null)result[k]=Math.max(a[k]||0,b[k]||0)
 return result
}
export function villageSync(identity,secret){
 const key=identity.prefix+'kx-village-v1'
 let records={},revision=-1,base={},running,timer,delay=2000
 try{const value=JSON.parse(localStorage.getItem(key));if(value&&typeof value==='object'&&!Array.isArray(value))records=value}catch{}
 function cache(){try{localStorage.setItem(key,JSON.stringify(records))}catch{}}
 function schedule(ms){if(!timer)timer=setTimeout(()=>{timer=null;flush()},ms)}
 function save(){cache();schedule(1800)}
 async function send(leaving){
  for(let round=0;round<10;round++){
   const changes={}
   if(revision>=0){
    for(const [id,m] of Object.entries(records)){
     if(JSON.stringify(m)===base[id])continue
     changes[id]=structuredClone(m)
     if(Object.keys(changes).length===64)break
    }
    if(!Object.keys(changes).length)return true
   }
   const response=await fetch('/api/economy',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'village',username:identity.name,secret,revision,changes}),keepalive:!!leaving,signal:AbortSignal.timeout(10000)})
   if(response.status===409){revision=-1;continue}
   if(!response.ok)throw Error('Village save unavailable')
   const data=await response.json()
   if(!Number.isSafeInteger(data.revision)||(!data.saved&&!data.records))throw Error('Invalid village response')
   revision=data.revision
   if(data.saved){
    for(const [id,m] of Object.entries(changes))base[id]=JSON.stringify(m)
   }else{
    base={}
    for(const [id,m] of Object.entries(data.records)){
     base[id]=JSON.stringify(m)
     records[id]=mergeMemory(records[id],m)
    }
    cache()
   }
  }
  return false
 }
 function flush(leaving=false){
  if(running)return running
  running=send(leaving).catch(()=>false).then(ok=>{
   running=null
   if(!ok){schedule(delay);delay=Math.min(60000,delay*2)}else delay=2000
   return ok
  })
  return running
 }
 return {records,save,flush,key}
}

