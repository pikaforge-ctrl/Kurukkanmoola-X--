import {soulIdentity,developEmotion,wishFor,prayerTarget,applyAnswer,completeOpportunity,converse,meetSoul} from './living-souls.js'
import {arrive} from '../lines.js'
import {boardNPC} from '../seats.js'
import {decide,remember} from './resident-brain.js'
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pos=p=>p.mesh.position
const pick=(a,i)=>a?.[i%a.length]
const names=['Biju Saji Shibu Manoj Nandu Rafi Anil Jomon Vishnu Faisal Aju Rajan','Anu Rani Deepa Fathima Mini Asha Rema Latha Meera Jisha Nisha Arya']
const houses='Meleparambil Kallara Puthenveettil Thottathil Cheriyil Kurup Palliyil Kunnath Chakkalakkal Vadakkethil Panackal Kizhakkethil'.split(' ')
export function community({people,busStops,trafficVehicles,collision,surfaceHeight,town,field}){
 let now=0,ctx={},player,key,records={},nextScan=0,nextLine=0
 let nextThink=0,nextSave=0
 const save=()=>{if(ctx.village)return ctx.village.save();try{localStorage.setItem(key,JSON.stringify(records))}catch{}}
 const line=(p,s)=>{if(now>=nextLine&&distance(pos(p),player)<22){ctx.toast?.(p.profile.name+' · '+s);nextLine=now+4}}
 const shelters=busStops.map(s=>({...s,x:s.x+2*Math.sin(s.rot),z:s.z+2*Math.cos(s.rot)}))
 // Use clear entrance approaches, never the building collider itself.
 const worship={temple:[],church:[],mosque:[]}
 for(const r of town.placed??[]){
  if(!worship[r.type]||!r.door)continue
  for(const offset of [2,3,4,5,6,8,10]){
   const x=r.door.x+Math.sin(r.rot)*offset,z=r.door.z+Math.cos(r.rot)*offset
   if(!collision.circleHits(x,z,.55)){worship[r.type].push({x,z,place:r.type});break}
  }
 }
 const homes=(town.placed??[]).filter(r=>['villa','traditionalHouse','hut'].includes(r.type))
 const workplaces=(town.placed??[]).filter(r=>['shopHouse','workshop','hotel','supermarket'].includes(r.type))
 for(const [i,p] of people.entries()){
  const family=Math.floor(i/3), name=p.localName||pick(names[+!!p.female].split(' '),i)+' '+pick(houses,family)
  const seeking=p.archetype==='walker'&&i%5===0&&p.role!=='student'
  const residence=pick(homes,family)
  const job=seeking?'Job seeker':['walker','crosser'].includes(p.archetype)&&p.role==='student'?'Student':p.trade||p.name
  if(job==='Student')p.words='ക്ലാസ് തുടങ്ങാറായി. I need to get to college.'
  if(seeking)p.words='I am looking for a job. Are any shops hiring?'
  p.profile={housing:residence?.type,employment:seeking?'unemployed':/student/i.test(job)?'student':'employed',index:i,id:p.archetype+i,name,label:name+' · '+job,job,family,temper:pick(['bold','shy','helpful','curious','friendly'],i),
   home:residence?.door||pick(town.gardenSpots,family)||pos(p).clone(),work:seeking?null:pick(workplaces,i)?.door||pick(town.standSpots,i),tea:pick(town.teaShops,i)}
  Object.assign(p.profile,soulIdentity(p.profile.id))
  p.origin=pos(p).clone();p.mood='calm'
 }
 const byId=new Map(people.map(p=>[p.profile.id,p]))
 const memory=p=>records[p.profile.id]??={}
 function talk(p,topic){
  if(!p.profile)return p.words
  const m=memory(p)
  if(topic){
   if(Date.now()-(m.topicAt||0)<3000)return 'ഒരു നിമിഷം. — Give me a moment.'
   const answer=converse(m,topic);m.updated=m.topicAt=Date.now();if(topic==='encourage')completeOpportunity(m,'chat');save();p.visual?.speak?.(3);return answer
  }
  const i=m.visits=Math.min(1000000,(m.visits||0)+1)
  m.updated=m.met=Date.now()
  m.trust=Math.min(100,(m.trust??55)+2);m.lonely=0
  save()
  p.visual?.speak?.(3)
  p.chat=now+3
  if(m.event&&m.trust<65&&i%3!==0)return m.event==='attack'?'അന്ന് തല്ലുണ്ടാക്കിയത് ഓർമ്മയുണ്ട്. I remember that fight.':m.event==='crash'?'അന്ന് വണ്ടി ഇടിച്ചത് ഓർമ്മയുണ്ടോ? Remember the crash?':'അന്ന് എന്നെ ഇടിച്ചേനേ! You nearly hit me last time.'
  if(m.rumour&&i%2)return 'നാട്ടിലൊക്കെ അറിഞ്ഞു. Word got around about '+m.rumour+'.'
  if(p.daily&&i%4===0){
   const d=p.daily
   if(d.visits&&people[d.lastFriend])return 'ഇന്ന് കണ്ടിരുന്നു. I caught up with '+people[d.lastFriend].profile.name+' today.'
   if(d.meals)return 'ഭക്ഷണം കഴിച്ചു. I’ve already eaten today.'
  }
  if(m.trust>=78&&i%2)return 'വാ, ചായ എന്റെ വക! Good to see an old friend.'
  p.mood='happy'
  if(ctx.rain&&i%2)return 'മഴ തോർന്നിട്ട് പോകാം. Let’s wait for the rain to ease.'
  if(p.societyState){
   const a=p.societyState
   if(a.trust<=-2)return 'I still remember our disagreement. Give me some space.'
   if(a.trust>=3)return 'Good to see you again, friend! How about tea?'
   if(a.memory.length&&i%2===0)return a.memory[0]
  }
  if(i===1)return 'നമസ്കാരം! '+p.words
  if(i%4===2)return 'വീണ്ടും കണ്ടല്ലോ! '+(p.activity||'Nice to see you again.')
  if(i%5===0&&p.familyMember)return 'വീട്ടിൽ എല്ലാവർക്കും സുഖം. My family is well. '+p.familyMember.profile.name+' is expecting me for dinner.'
  const other=i%4===3?p.friend:p.rival
  return other?(i%4===3?'ചായ കുടിച്ചാലോ? I usually meet '+other.profile.name+' for tea.':'ഇന്നും വഴക്കായി. '+other.profile.name+' and I argued again.') : p.words
 }
 function reset(p){if(p.state==='sit')p.elbows[0].rotation.x=.24;p.anchor=null;p.busy=false;p.task=null;p.mood='calm';p.calling?.(false);p.chat=0}
 function act(p,type,target,seconds,mood){
  p.anchor??=pos(p).clone()
  p.task={type,target,end:now+seconds}
  p.mood=mood
 }
 function incident(type,at,victim,intervene){
  if(!player)return
  let helped=false,called=false
  for(const p of people){
   const d=distance(pos(p),at)
   if(!p.mesh.visible||p.active===false||d>19||Math.abs(pos(p).y-at.y)>5)continue
   if(type==='near'&&p!==victim&&d>8)continue
   if(p===victim||type!=='near')remember(memory(p),type)
   else memory(p).rumour='the close call'
   if(p.reaction||p===victim||p.task?.type==='dodge')continue
   const t=p.familyMember===victim?'bold':p.profile.temper
   if(type==='attack'&&!helped&&t==='bold'&&d<9&&intervene&&p.state!=='sit'){
    helped=true;intervene(p);continue
   }
   const flee=type==='attack'&&(t==='shy'||d<4)
   const call=!called&&!flee&&type!=='near'&&t!=='shy'
   if(call)called=true
   const dest=flee?{x:pos(p).x+6*(pos(p).x-at.x)/(d||1),z:pos(p).z+6*(pos(p).z-at.z)/(d||1)}:{x:at.x,z:at.z}
   act(p,flee?'flee':call?'call':type==='near'?'watch':'gather',dest,6+d*.25,flee?'fear':'curious')
   if(call)line(p,'സഹായം വേണം! I’m calling for help!')
  }
  save()
 }
 function safe(c){return !ctx.driving||Math.abs(ctx.driving.speed)<.5||distance(player,c)>Math.max(12,Math.abs(ctx.driving.speed)*3)}
 function timetable(p,h){
  const a=p.profile,student=a.job==='Student'||a.job==='College student'
  if(h<6||h>=20){p.activity='I’m heading home.';p.destination=a.home}
  else if(h>=16){p.activity='Meet me at the chaya kada.';p.destination=a.tea}
  else if(a.employment==='unemployed'){p.activity='I am asking about vacancies.';p.destination=p.application?.r.door||pick(workplaces,a.index+Math.floor(h))?.door||a.home}
  else if(student){p.activity='I have class at the college.';p.destination=town.landmarkRecs?.college?.door}
  else{p.activity='I’m on my way to work.';p.destination=a.work}
 }
 function buses(){
  for(const v of trafficVehicles){
   const s=v.ai
   if(!s.active||(!s.service&&!['bus','swift','private','ksrtc'].includes(v.kind)))continue
   for(const b of busStops){
    if(b.edge!==s.e?.id)continue
    const dx=b.roadX-pos(v).x,dz=b.roadZ-pos(v).z
    if(Math.hypot(dx,dz)>32){if(s.lastStop===b)s.lastStop=null;continue}
    if(distance(pos(v),b)>Math.hypot(dx,dz)+7)continue
    const ahead=dx*s.fx+dz*s.fz
    if(s.lastStop!==b&&ahead>=0&&ahead<2+s.speed*s.speed/15+s.speed*.28){
     s.lastStop=b;s.stopUntil=now+10
    }
    if(s.lastStop!==b||s.stopUntil<=now||s.speed>.15||distance(pos(v),b)>9)continue
    arrive(s,b)
    if(s.service)continue
    const queue=people.filter(p=>p.stop===b&&p.mesh.visible&&!p.reaction)
    queue.forEach((p,i)=>{
     if(p.task&&p.task.type!=='board')return
     const d=distance(b,pos(v))||1,k=(1.35+i*.85)/d
     act(p,'board',{x:pos(v).x+(b.x-pos(v).x)*k,z:pos(v).z+(b.z-pos(v).z)*k},.6,'calm')
     if(!i&&p.task&&distance(pos(p),p.task.target)<.35&&boardNPC(v,p)){
      p.aboard=now+90;p.mesh.visible=false;reset(p);p.anchor=null;pos(p).copy(p.origin)
     }
    })
   }
  }
 }
 function scan(h){
  buses()
  const near=[],think=now>=nextThink,at=Date.now()
  if(think)nextThink=now+5
  if(now>=nextSave){nextSave=now+60;if(now>5)save()}
  for(const p of people){
   if(p.visiting)continue
   if(think){
    timetable(p,h)
    const world=ctx.village?.town,daily=world?.people?.[p.profile.index],m=memory(p)
    if(daily&&world.tick!==p.worldTick){
     p.worldTick=world.tick;p.daily=daily
     // Immediate local reactions take priority over the background simulation.
     if(!p.task&&!p.reaction&&at-(m.answerAt||0)>600000){
      for(const k of ['hunger','fatigue','lonely'])m[k]=daily[k]
      m.simAt=at
     }
    }
    const friendships=Object.entries(m.ties||{}).sort((a,b)=>b[1]-a[1])
    if(friendships[0]?.[1]>=60)p.friend=byId.get(friendships[0][0])||p.friend
    const rival=friendships.at(-1)
    if(rival?.[1]<=30)p.rival=byId.get(rival[0])||p.rival
    decide(p,m,h,at,people,town.teaShops)
    if(applyAnswer(m,ctx.village?.outcomes?.get(p.profile.id)))save()
    if(!p.task&&!p.reaction)p.mood=developEmotion(m,p)
    if(daily&&!p.task&&!p.reaction&&h>=6&&h<21){
     if(daily.goal==='eat'&&p.profile.tea){p.goal='eat';p.destination=p.profile.tea}
     if(daily.goal==='rest')p.goal='rest'
     if(daily.goal==='visit'){
      const other=people[daily.lastFriend]
      if(other?.mesh.visible&&other.active!==false){p.goal='visit';p.destination=pos(other)}
     }
    }
   }
   const opportunity=memory(p).opportunity
   if(!p.task&&!p.reaction&&h>=6&&h<21&&opportunity){
    if(opportunity==='food'&&p.profile.tea){p.goal='eat';p.destination=p.profile.tea}
    else if(opportunity==='rest'){p.goal='rest';p.destination=p.profile.home}
    else if(['company','courage','hope'].includes(opportunity)){
     const other=[p.friend,p.familyMember].find(q=>q&&q!==p&&q.mesh.visible&&q.active!==false&&distance(pos(p),pos(q))<50)
     if(other){p.goal='visit';p.destination=pos(other)}
    }
   }
   const day=ctx.village?.town?.day
   const mSoul=memory(p)
   const canPray=day&&['walker','home','stander','landmark'].includes(p.archetype)&&!p.stop&&!p.aboard&&!p.asleep&&p.state!=='sit'&&!p.reaction
   const shrine=canPray?prayerTarget(p,worship,h,day,mSoul):null
   if(shrine&&!p.task&&p.active!==false&&p.mesh.visible){
    const range=distance(pos(p),shrine)
    // Walkers follow the road graph until they are close enough for the final approach.
    if(p.archetype==='walker'){p.destination=shrine;p.goal='pray';p.activity='പ്രാർത്ഥിക്കാൻ പോകുന്നു. I am going to pray.'}
    if(range<26&&distance(pos(p),player)<75&&(p.chat||0)<=now){act(p,'worship',shrine,Math.max(20,range/1.2+14),'calm');p.prayerDay=day;p.nextChoice=now+35}
   }
   if(p.active===false||p.reaction)continue
   const d=distance(pos(p),player)
   if(p.aboard){
    if(now<p.aboard)continue
    const ride=p.seatedIn
    if(ride?.riders?.get(p.seatNumber)===p)ride.riders.delete(p.seatNumber)
    p.seatedIn=null;p.seatNumber=null
    if(d<22)continue
    p.aboard=0;p.mesh.visible=true
   }
   const closed=p.archetype==='stander'?(h<7||h>=21):p.archetype==='sitter'?(h<5||h>=22):p.archetype==='home'||p.stop?h<5||h>=23:false
   if(!p.task&&(closed||p.asleep)&&(d>18||!closed)){p.asleep=closed;if(closed||d<85)p.mesh.visible=!closed}
   if(!p.mesh.visible||d>65)continue
   near.push(p)
   const m=memory(p)
   if(!p.task&&!p.reaction&&!p.stop&&p.state!=='cross'&&p.state!=='sit'&&(p.chat||0)<=now&&now>=(p.nextChoice||0)){
    const dest=p.destination,range=dest?distance(pos(p),dest):Infinity
    const mobile=p.archetype==='walker'||p.archetype==='home'||p.archetype==='stander'
    if(mobile&&m.trust<30&&d<4&&!ctx.driving){
     const scale=4/Math.max(.1,d)
     act(p,'avoid',{x:pos(p).x+(pos(p).x-player.x)*scale,z:pos(p).z+(pos(p).z-player.z)*scale},2,'fear')
     p.nextChoice=now+16
    }else if(mobile&&!ctx.rain&&p.goal==='visit'&&range<15){
     act(p,'visit',dest,Math.min(12,range+3),'happy')
     p.nextChoice=now+30
    }else if(mobile&&!ctx.rain&&p.goal==='eat'&&range<14){
     act(p,'meal',dest,22,'happy');p.nextChoice=now+40
    }else if(mobile&&p.goal==='rest'){
     act(p,'rest',pos(p).clone(),24,'calm');p.nextChoice=now+40
    }
   }
   if(ctx.rain&&!p.task&&p.archetype==='walker'){
    const roof=[...shelters,...town.teaShops].find(s=>distance(pos(p),s)<16)
    if(roof)act(p,'shelter',roof,12,'fear')
   }
  }
  for(const p of near){
   if(p.task||p.state==='cross'||p.chat>now)continue
   const q=near.find(q=>q!==p&&!q.task&&q.state!=='cross'&&distance(pos(p),pos(q))<3.2)
   if(!q)continue
   const m=memory(p),n=memory(q)
   if(m.event&&!n.event&&!n.rumour){n.rumour=m.event==='attack'?'the fight':m.event==='near'?'the close call':'the crash';save()}
   if(now<(p.socialUntil||0)||now<(q.socialUntil||0))continue
   const rival=q===p.rival&&p.profile.family!==q.profile.family
   for(const [a,b] of [[p,q],[q,p]]){
    a.socialUntil=now+25;const m=memory(a);m.lonely=Math.max(0,(m.lonely??50)-25)
    m.bond=meetSoul(m,b.profile.id,rival);m.socialAt=m.updated=Date.now()
    m.happiness=Math.max(0,Math.min(100,(m.happiness??50)+(rival?-5:5)))
    a.visual?.speak?.(1.92,null,a===p?0:2)
    act(a,'chat',pos(b),4,rival?'anger':'happy')
   }
   if(distance(player,pos(p))<6)line(p,rival?'വീണ്ടും തുടങ്ങിയോ? Here we go again!':h>=16?'ഒരു ചായ കുടിച്ചാലോ? Tea?':'എന്തൊക്കെയുണ്ട്? How are you?')
  }
 }
 for(const [i,p] of people.entries()){
  p.familyMember=people.find(q=>q!==p&&q.profile.family===p.profile.family);p.friend=pick(people,i+3);p.rival=pick(people,i+5)
 }
 function move(p,target,speed,dt,stop){
  const m=pos(p),dx=target.x-m.x,dz=target.z-m.z,d=Math.hypot(dx,dz)
  if(d>.01){
   const a=Math.atan2(-dx,-dz)-p.mesh.rotation.y
   p.mesh.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*9)
  }
  if(d<=stop||!speed||p.state==='sit')return false
  const step=Math.min(speed*dt,d-stop)
  for(const angle of [0,.75,-.75,1.35,-1.35]){
   const x=m.x+step*(dx*Math.cos(angle)-dz*Math.sin(angle))/d,z=m.z+step*(dz*Math.cos(angle)+dx*Math.sin(angle))/d
   if(collision.circleHits(x,z,.29))continue
   if(p.task?.type==='worship'&&field?.clearance(x,z)<0&&trafficVehicles.some(v=>v.ai?.active&&v.ai.speed>.8&&distance(pos(v),{x,z})<20))continue
   const y=surfaceHeight(x,z)
   if(Math.abs(y-m.y)>.65)continue
   m.set(x,y,z);p.phase+=dt*speed*.48;p.animate(speed,p.phase);return true
  }
  return false
 }
 function update(dt,at,time,context){
  now=time;player=at;ctx=context
  const k=(ctx.prefix||'')+'kx-village-v1'
  if(ctx.village){records=ctx.village.records;key=k}
  else if(key!==k){key=k;try{const data=JSON.parse(localStorage.getItem(k));records=data&&typeof data==='object'?data:{}}catch{records={}}}
  if(now>=nextScan){nextScan=now+.25;scan(ctx.hour??12)}
  for(const p of people){
   p.busy=false
   if(p.active===false||!p.mesh.visible||p.reaction){p.calling?.(false);continue}
   const d=distance(pos(p),at)
   if(d>85&&!p.task)continue
   if(d>100&&p.task){if(p.anchor)pos(p).copy(p.anchor);p.anchor=null;reset(p);continue}
   const v=ctx.driving
   if(v&&Math.abs(v.speed)>6&&d<16&&Math.abs(pos(p).y-at.y)<3&&now>=(p.cool||0)&&p.state!=='sit'){
    const a=v.mesh.rotation.y,dx=pos(p).x-at.x,dz=pos(p).z-at.z
    const front=-(dx*Math.sin(a)+dz*Math.cos(a))*Math.sign(v.speed),side=dx*Math.cos(a)-dz*Math.sin(a)
    if(front>0&&front<Math.abs(v.speed)*1.15+v.length/2&&Math.abs(side)<v.spec.width/2+1.2){
     p.cool=now+12;incident('near',at,p)
     const step=(side<0?-1:1)*2.7
     act(p,'dodge',{x:pos(p).x+step*Math.cos(a),z:pos(p).z-step*Math.sin(a)},1.6,'fear')
     line(p,'ഡാ, കണ്ണില്ലേ നിനക്ക്? Watch where you’re going!')
    }
   }
   if(p.task&&(now>=p.task.end||p.task.type==='shelter'&&!ctx.rain)){
    if(p.task.type==='return'&&distance(pos(p),p.anchor)>.15&&d<25)p.task.end=now+2
    else if(distance(pos(p),p.anchor)>.15)act(p,'return',p.anchor,14,'calm')
    else{p.anchor=null;reset(p)}
   }
   if(!p.task&&p.chat>now)act(p,'chat',at,p.chat-now,p.mood)
   if(d<12||p.blinking)for(const f of p.visual.expressions||[])f(d<12&&(now+p.phase)%4.1<.12?.12:1,p.mood)
   p.blinking=d<12
   const t=p.task
   p.calling?.(t?.type==='call')
   if(!t)continue
   p.busy=true
   if(t.type==='visit'&&distance(pos(p),t.target)<2.3){p.visual?.speak?.(4);t.type='chat';t.end=now+5;memory(p).lonely=0}
   if(t.type==='worship'&&distance(pos(p),t.target)<1.6){
    t.arrived??=now;t.end=Math.max(t.end,t.arrived+10)
    if(now-t.arrived>=5){
     const m=memory(p)
     if(m.prayerDay!==p.prayerDay&&ctx.village?.soulPray?.({npc:p.profile.id,name:p.profile.name,place:t.target.place,wish:wishFor(m),day:p.prayerDay})){
      m.prayerDay=p.prayerDay;m.hope=Math.min(100,(m.hope??55)+8);m.updated=Date.now();save()
     }
    }
   }
   if(t.type==='meal'&&distance(pos(p),t.target)<2.5||t.type==='chat'||t.type==='rest'){
    t.started??=now
    if(now-t.started>=2&&completeOpportunity(memory(p),t.type))save()
   }
   const speed=({worship:1.4,visit:1.45,meal:1.5,avoid:2,dodge:5,flee:3.8,shelter:3,board:1.4,gather:1.5,return:1.5})[t.type]||0
   if(!move(p,t.target,speed,dt,t.type==='gather'?4:t.type==='meal'||t.type==='worship'?1.25:.1)){
    if(p.state!=='sit')p.animate(0,p.phase)
    else p.elbows[0].rotation.x=.24
    if(t.type==='meal'&&distance(pos(p),t.target)<2.5){p.arms[0].rotation.x=.45;p.elbows[0].rotation.x=2+.32*Math.sin(now*3)}
    else if(t.type==='worship'&&t.arrived!=null){p.arms[0].rotation.x=p.arms[1].rotation.x=.45;p.elbows[0].rotation.x=p.elbows[1].rotation.x=1.4}
    else if(t.type==='call'){p.arms[0].rotation.x=.32;p.elbows[0].rotation.x=2.7}
    else if(t.type==='chat'||t.type==='dodge'){p.arms[0].rotation.x=.55+.19*Math.sin(now*4+p.phase);p.elbows[0].rotation.x=1.1}
   }
  }
 }
 return {update,incident,talk,safe,reset}
}

