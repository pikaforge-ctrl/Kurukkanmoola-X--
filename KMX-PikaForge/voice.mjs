const sessions = new Map()
setInterval(()=>{
  for(const [key,s] of sessions) if(Date.now()-s.time>3000) sessions.delete(key)
},1000).unref()

export function relay(players,p,now=Date.now()){
  const {key,id,team,near,audio}=p
  if(!players.has(id)||typeof key!=='string'||!/^[-a-f0-9]{36}$/.test(key)||
     typeof team!=='string'||team.length>32||(!near&&!team)||
     typeof audio!=='string'||(audio && !/^[A-Za-z0-9+/]{3414}==$/.test(audio))) return null
  let s=sessions.get(key)
  if(!s){
    if(sessions.size>=128)return null
    sessions.set(key,s={id,team,near,inbox:[]})
  }
  if(s.id!==id||s.team!==team||s.near!==near)return null
  s.time=now
  function allowed(a,b){
    const x=players.get(a.id),y=players.get(b.id)
    if(!x||!y||x===y||now-Math.min(x.last,y.last)>4000)return false
    return a.near ? Math.hypot(x.x-y.x,x.y-y.y,x.z-y.z)<=30 : a.team===b.team
  }
  if(audio){
    for(const other of sessions.values()){
      if(now-other.time<2000&&allowed(s,other)){
        other.inbox.push({key,audio,now})
        if(other.inbox.length>32)other.inbox.shift()
      }
    }
  }
  return s.inbox.splice(0).flatMap(f=>{
    const sender=sessions.get(f.key)
    return sender&&now-f.now<400&&allowed(sender,s)?[{id:sender.id,audio:f.audio}]:[]
  })
}
