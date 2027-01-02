const clamp=v=>Math.max(0,Math.min(100,Math.round(v)))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function remember(m,event,at=Date.now()){
 m.fear=clamp((m.fear??0)+(event==='attack'?65:40));m.anger=clamp((m.anger??0)+(event==='attack'?60:15));m.event=event;m.eventAt=m.updated=at
 m.trust=clamp((m.trust??55)-(event==='attack'?45:event==='near'?30:15))
}
export function decide(p,m,h,at,people,teaShops){
 const a=p.profile,night=h<6||h>=21,here=p.mesh.position
 // Coarse catch-up keeps inactive residents cheap. No physics runs offline.
 const seconds=Math.max(0,Math.min(3600,(at-(m.simAt||at))/1000))
 const seed=parseInt(a.id.replace(/\D/g,''),10)||0
 const last=p.goal
 const eating=last==='eat'&&((p.task?.type==='meal'&&distance(here,p.task.target)<2.5)||p.state==='sit'||!p.mesh.visible)
 const resting=night||p.asleep||p.task?.type==='rest'
 m.hunger=clamp((m.hunger??(seed*29%70))+seconds*(eating?-3:night?.04:.28))
 m.fatigue=clamp((m.fatigue??(seed*13%65))+seconds*(resting?-1:.18))
 m.lonely=clamp((m.lonely??(seed*17%75))+seconds*(p.task?.type==='chat'?-6:.2))
 m.simAt=at
 if(m.eventAt&&at-m.eventAt>86400000&&m.trust<55&&seconds>=5)m.trust=Math.min(55,m.trust+1)
 let goal=night?'home':'routine',score=night?110:55
 const offer=(name,value,target)=>{
  if(value+(last===name?8:0)>score&&target){score=value;goal=name;p.destination=target}
 }
 let cafe=a.tea
 for(const t of teaShops)if(!cafe||distance(here,t)<distance(here,cafe))cafe=t
 const friend=[p.familyMember,p.friend].find(q=>q&&q!==p&&q.mesh.visible&&!q.reaction&&q.active!==false&&distance(here,q.mesh.position)<25)
 if(night)p.destination=a.home
 else{
  offer('eat',m.hunger+(h>=12&&h<14?16:0),cafe)
  offer('rest',m.fatigue,a.home)
  offer('visit',m.lonely+(a.temper==='friendly'?12:0),friend?.mesh.position)
 }
 p.goal=goal
 if(goal==='eat')p.activity='വിശക്കുന്നു. I’m looking for something to eat.'
 if(goal==='rest')p.activity='ഒന്ന് വിശ്രമിക്കണം. I need a rest.'
 if(goal==='visit')p.activity='I’m going to see '+friend.profile.name+'.'
 return goal
}

// Follow the pavement network to the closest reachable point, including detours.
export function pavementRoute(edges,hub){
 const links=new Map()
 for(const edge of edges){
  for(const from of [edge.e.a,edge.e.b]){
   if(from===hub)continue
   if(!links.has(from))links.set(from,[])
   links.get(from).push(edge)
  }
 }
 return (start,choices,target)=>{
  if(!target||choices.length<2)return choices[0]
  const queue=[{node:start,length:0}],cost=new Map([[start,0]])
  let best=Infinity,answer
  while(queue.length){
   queue.sort((a,b)=>b.length-a.length)
   const item=queue.pop()
   if(item.length>cost.get(item.node))continue
   for(const edge of item.first?links.get(item.node)||[]:choices){
    const {e,S}=edge,forward=e.a===item.node,next=forward?e.b:e.a
    if(next===hub)continue
    const first=item.first||edge
    for(const point of S){
     const score=distance(point,target)+.08*(item.length+(forward?point.s:e.len-point.s))
     if(score<best){best=score;answer=first}
    }
    const length=item.length+e.len
    if(length<(cost.get(next)??Infinity)&&length*.08<best){
     cost.set(next,length);queue.push({node:next,length,first})
    }
   }
  }
  return answer
 }
}

