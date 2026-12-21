import {randomUUID} from 'node:crypto'

const stock={hatch:500,taxi:750,jeep:900}
const stops=[{name:'Town centre',x:0,z:0},{name:'South gate',x:0,z:650},{name:'College',x:850,z:-250}]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const code=id=>id.slice(0,10)
const modes=['Auto','Taxi','Ride','Delivery','Chase']
export function multiplayer(now){
 const online=new Map(),pairs=new Map(),notes=new Map()
 function end(pair,message){
  for(const id of [pair.a,pair.b]){
   pairs.delete(id)
   notes.set(id,message)
  }
 }
 return function channel({q,me,run,get,all,balance,add,ownerOf,life}){
  const t=now()
  for(const [id,p] of online)if(t-p.time>20000){
   if(pairs.has(id))end(pairs.get(id),'Partner disconnected')
   online.delete(id);notes.delete(id)
  }
  const p=q.presence
  if(p && typeof p.id==='string' && p.id.length<=80 && typeof p.name==='string' &&
     Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.y)){
   online.set(me,{id:p.id,name:p.name.slice(0,18),x:p.x,y:p.y,z:p.z,time:t,
    vehicle:typeof p.vehicle==='string'?p.vehicle.slice(0,20):'',free:p.free===true})
  }
  const here=online.get(me)
  const peer=id=>({...online.get(id),code:code(id)})
  const target=typeof q.to==='string'?[...online.keys()].find(id=>code(id)===q.to&&id!==me):null
  const partner=key=>get('SELECT member FROM partners WHERE property=? AND accepted=1',key)?.member
  function split(key,id,amount){
   const other=partner(key),half=other?Math.trunc(amount/2):0
   add(id,amount-half)
   if(half)add(other,half)
  }
  const car=id=>get('SELECT * FROM cars WHERE id=?',id)
  function action(){
   const {op,key,amount,mode}=q
   const valid=Number.isSafeInteger(amount)&&amount>0&&amount<=1000000
   const pair=pairs.get(me)
   if(op==='leave' && pair){end(pair,'Activity ended');return}
   if(pair&&t>=pair.until)return 'Activity expired'
   if(op==='accept' && pair && pair.b===me&&!pair.active && pair.id===q.invite){
    pair.active=true;pair.start=t;pair.until=t+(pair.mode==='Chase'?120000:900000)
    return
   }
   if(op==='invite'){
    if(!here||!target||!modes.includes(mode)||!Number.isInteger(q.stop)||!stops[q.stop])return 'Choose a player and destination'
    if(pair||pairs.has(target))return 'Player already in an activity'
    const match={id:randomUUID(),a:me,b:target,mode,until:t+60000,stop:stops[q.stop]}
    pairs.set(me,match);pairs.set(target,match);return
   }
   if(op==='board'&&pair?.active&&pair.a===me&&['Auto','Taxi','Ride'].includes(pair.mode)){
    const driver=online.get(pair.b)
    if(pair.riding||!here?.free||!driver?.vehicle||distance(here,driver)>10||Math.abs(here.y-driver.y)>5)return 'Stand within 10 m of the car'
    if(['Auto','Taxi'].includes(pair.mode)&&(driver.vehicle!==pair.mode.toLowerCase()||balance()<40||distance(driver,pair.stop)<100))return 'Need the requested vehicle, ₹40 and a destination over 100 m away'
    pair.riding=true;return
   }
   if(op==='pay'){
    if(!target||!valid||balance()<amount)return 'Check recipient, amount and balance'
    add(me,-amount);add(target,amount);notes.set(target,'Received ₹'+amount+' from '+code(me));return
   }
   if(op==='joinProperty'||op==='leaveProperty'){
    if(typeof key!=='string'||!get('SELECT 1 FROM partners WHERE property=? AND member=?',key,me))return 'Invitation unavailable'
    if(op==='joinProperty')run('UPDATE partners SET accepted=1 WHERE property=?',key)
    else run('DELETE FROM partners WHERE property=?',key)
    return
   }
   if(op==='share'||op==='revoke'){
    if(typeof key!=='string'||ownerOf(key)!==me||! /^(House|Supermarket|Shop|Building|Apartment) /.test(key))return 'Owner only'
    if(op==='revoke'){run('DELETE FROM partners WHERE property=?',key);return}
    if(!target||get('SELECT 1 FROM partners WHERE property=?',key))return 'Select a player or revoke the existing share'
    run('INSERT INTO partners VALUES(?,?,0)',key,target);notes.set(target,'Property invite · U → Property · '+key);return
   }
   if(op==='dealer'&&typeof q.model==='string'&&Object.hasOwn(stock,q.model)){
    if(balance()<stock[q.model])return 'Insufficient funds'
    add(me,-stock[q.model]);run('INSERT INTO cars VALUES(?,?,?,?,?)',randomUUID(),q.model,me,0,'');return
   }
   const v=typeof key==='string'&&car(key)
   if(!v)return 'Select a vehicle'
   if(op==='offer'&&v.owner===me&&valid){
    if(q.direct&&!target)return 'Select an online buyer'
    run('UPDATE cars SET price=?,buyer=? WHERE id=?',amount,q.direct?target:'',key);return
   }
   if(op==='cancel'&&v.owner===me){run("UPDATE cars SET price=0,buyer='' WHERE id=?",key);return}
   if(op==='purchase'&&v.owner!==me&&v.price>0&&v.price===amount&&(!v.buyer||v.buyer===me)){
    if(balance()<amount)return 'Insufficient funds'
    add(me,-amount);add(v.owner,amount)
    run("UPDATE cars SET owner=?,price=0,buyer='' WHERE id=?",me,key)
    notes.set(v.owner,'Vehicle sold · ₹'+amount);return
   }
   return 'Offer or activity unavailable'
  }
  function view(){
   let a=pairs.get(me),activity=null
   if(a){
    const x=online.get(a.a),y=online.get(a.b),first=a.a===me
    const finish=msg=>{end(a,msg);a=null}
    if(t>=a.until)finish(a.active&&a.mode==='Chase'?'Thief escaped':'Activity expired')
    else if(a.active){
     if(a.mode==='Chase'&&t-a.start>=10000&&distance(x,y)<=5&&Math.abs(x.y-y.y)<5)finish('Police caught the thief')
     else if(a.mode==='Delivery'){
      const site=a.loaded?a.stop:stops[1]
      if(distance(x,site)<60&&distance(y,site)<60){
       if(!a.loaded){a.loadedAt=t;a.loaded=true;a.stop=a.stop===stops[1]?stops[0]:a.stop}
       else if(t-a.loadedAt>=12000){add(a.a,120);add(a.b,120);finish('Delivered · ₹120 each')}
      }
     }else if(a.riding){
      if(!y.vehicle||['Auto','Taxi'].includes(a.mode)&&y.vehicle!==a.mode.toLowerCase())finish('Driver left the vehicle')
      else if(['Auto','Taxi'].includes(a.mode)&&distance(y,a.stop)<60){
       const funds=get('SELECT balance FROM wallets WHERE account=?',a.a).balance
       if(funds>=40){add(a.a,-40);add(a.b,40);finish(a.mode+' arrived · ₹40 paid')}
       else finish('Fare unpaid · insufficient funds')
      }
     }
    }
    if(a)activity={id:a.id,mode:a.mode,first,active:!!a.active,riding:!!a.riding,other:peer(first?a.b:a.a),
      seconds:Math.ceil((a.until-t)/1000),loaded:!!a.loaded,
      stop:a.mode==='Delivery'&&!a.loaded?stops[1]:a.stop}
   }
   const note=notes.get(me);notes.delete(me)
   return {activity,note,stock,stops,peers:[...online.keys()].filter(id=>id!==me).map(peer),
    shares:all('SELECT property,member,owner,accepted FROM partners JOIN deeds USING(property) WHERE owner=? OR member=?',me,me)
      .map(r=>({key:r.property,accepted:!!r.accepted,mine:r.owner===me,other:code(r.owner===me?r.member:r.owner)})),
    cars:all("SELECT * FROM cars WHERE owner=? OR (price>0 AND (buyer='' OR buyer=?))",me,me)
      .map(v=>({id:v.id,model:v.model,mine:v.owner===me,price:v.price,direct:!!v.buyer}))}
  }
  return {action,view,partner,split}
 }
}

