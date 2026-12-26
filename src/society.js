// All values in this module belong to simulated households, never player accounts.
const events=['Quiet day','Festival','Road accident','Power cut','Transport strike','Market day','School holiday']
const partners=['Devika','Arun','Latha','Shyam','Nisha','Ravi','Jaya','Faisal']
const shopKey=v=>[v.kind,Math.round(v.x*10),Math.round(v.z*10)].join('/')
export function society({life,pupils,all,storage,key,hour,notify=()=>{}}){
 let saved
 try{saved=JSON.parse(storage?.getItem(key)||'null')}catch{}
 const state=saved?.schema===5?saved:{schema:5,day:1,clock:null,people:{},shops:{},log:[],event:null}
 const families=life.families,sites=life.sites
 let revision=0,warning=false
 const time=()=>Math.floor(hour())
 const event=()=>state.event||events[(state.day-1)%events.length]
 const schoolOpen=()=>!['School holiday','Transport strike'].includes(event())
 const classNow=()=>schoolOpen()&&hour()>=8&&hour()<16
 const busNow=()=>schoolOpen()&&[7,16].includes(time())
 const school=()=>!schoolOpen()?'Holiday':busNow()?'School bus':!classNow()?'Home':state.day%3===0?'Exam':time()<11?'Mathematics':time()<13?'Malayalam':'Science'
 const stats=f=>state.people[f.id]
 const trading=v=>state.shops[shopKey(v)]
 const log=t=>{state.log.unshift('Day '+state.day+' · '+t);state.log.length=Math.min(24,state.log.length)}
 const save=()=>{
  revision++
  try{storage?.setItem(key,JSON.stringify(state))}
  catch{if(!warning)notify('Town save unavailable. Changes will last for this session.');warning=true}
 }
 const memory=(f,msg)=>{
  const a=stats(f);a.memory.unshift(msg);a.memory.length=Math.min(6,a.memory.length)
  log(f.parent.profile.name+' · '+msg)
 }
 function neighbours(f){
  return families.filter(o=>o!==f).map(o=>({name:o.parent.profile.name,score:stats(f).ties?.[o.id]||0}))
 }
 function meet(f,g,amount){
  const a=stats(f),b=stats(g)
  a.ties??={};b.ties??={}
  const previous=a.ties[g.id]||0
  const value=Math.min(5,Math.max(-5,previous+amount))
  a.ties[g.id]=value;b.ties[f.id]=value
  if(previous!==value&&Math.abs(value)===2){
   const text=value>0?'Became friends with ':'Became rivals with '
   memory(f,text+g.parent.profile.name);memory(g,text+f.parent.profile.name)
  }
 }
 const mood=f=>{
  const a=stats(f)
  return a.care?'Worried':a.arrears?'Stressed':a.trust>=3?'Happy':a.trust<=-2?'Upset':'Calm'
 }
 const relation=f=>stats(f).trust>=3?'Friend':stats(f).trust<=-2?'Rival':'Acquaintance'
 for(const [i,f] of families.entries()){
  const a=state.people[f.id]??={cash:3500,bank:2500,debt:0,due:0,arrears:0,owned:false,items:[],days:0,level:1,trust:0,memory:[],partner:i%2===0?partners[i%partners.length]:'',care:null,attendance:0,marks:null,paid:0}
  f.parent.societyState=a
  f.children=pupils.filter(c=>c.home===f.home)
  f.partnerName=partners[i%partners.length]
  if(f.children.length&&i===0){
   const sibling={name:'Kiran',age:8,guardian:f.parent.profile.name,home:f.home,school:f.children[0].school}
   f.children.push(sibling)
   if(!pupils.some(c=>c.name===sibling.name))pupils.push(sibling)
  }
  for(const c of f.children)c.siblings=f.children.filter(o=>o!==c).map(o=>o.name)
 }
 for(const [i,v] of sites.entries()){
  v.owner=families[i%families.length]
  state.shops[shopKey(v)]??={stock:18,profit:0,sold:0,till:2000}
 }
 function change(f,op,arg){
  if(!families.includes(f))return 'Unknown household'
  const a=stats(f),n=f.parent,site=n.workplace
  let msg
  switch(op){
   case 'chat':case 'argue':
    if(a.social===state.day)return 'Try again tomorrow'
    a.social=state.day;a.trust=Math.max(-5,Math.min(5,a.trust+(op==='chat'?1:-1)))
    msg=op==='chat'?'Shared a friendly conversation':'Had a disagreement';break
   case 'marry':
    if(a.partner)return 'Already married'
    a.partner=f.partnerName;msg='Married '+a.partner;break
   case 'deposit':
    if(a.cash<500)return 'Insufficient household cash'
    a.cash-=500;a.bank+=500;msg='Deposited ₹500';break
   case 'withdraw':
    if(a.bank<500)return 'Insufficient savings'
    a.bank-=500;a.cash+=500;msg='Withdrew ₹500';break
   case 'loan':
    if(a.debt)return 'Repay the existing loan first'
    a.bank+=6000;a.debt=6000;a.due=state.day+30;msg='Borrowed ₹6,000 · six monthly payments of ₹1,000';break
   case 'repay':{
    const amount=Math.min(1000,a.debt)
    if(!amount||a.bank<amount)return 'No debt or insufficient savings'
    a.bank-=amount;a.debt-=amount;a.due=a.debt?Math.max(a.due,state.day)+30:0
    msg='Paid ₹'+amount+' toward the loan';break
   }
   case 'buy':
    if(a.owned||a.bank<8000||a.arrears)return 'Clear rent due and save ₹8,000 first'
    a.bank-=8000;a.owned=true;msg='Purchased the family home';break
   case 'rent':
    if(!a.arrears||a.bank<a.arrears)return 'No overdue rent or insufficient savings'
    a.bank-=a.arrears;a.arrears=0;msg='Cleared overdue rent';break
   case 'furnish':
    if(!['Sofa','Bookshelf','Dining table'].includes(arg)||a.items.includes(arg)||a.cash<400)return 'Unavailable'
    a.cash-=400;a.items.push(arg);msg='Added '+arg+' to the house';break
   case 'interview':
    if(!n.application||n.application!==arg||arg.candidate!==n)return 'No matching vacancy'
    a.interview=shopKey(arg);msg='Interview passed at '+arg.name;break
   case 'hire':
    if(!arg||a.interview!==shopKey(arg)||n.application!==arg||!life.hire(n,arg))return 'Complete the matching interview first'
    a.interview=null;a.days=0;a.level=1;msg='Joined '+arg.name;break
   case 'promote':
    if(!site||a.level>=3||a.days<3*a.level)return 'Complete three shifts per promotion'
    a.level++;msg='Promoted to grade '+a.level;break
   case 'quit':
    if(!site||!life.resign(n))return 'No managed job'
    a.days=0;a.level=1;msg='Resigned from '+site.name;break
   case 'ambulance':
    if(a.care||!all.some(v=>v.kind==='hospital'))return 'Ambulance unavailable'
    a.care='Ambulance dispatched';a.sent=state.day*24+time();msg=a.care;break
   case 'treat':
    if(a.care!=='Admitted')return 'Wait for admission'
    a.care='Recovering';a.treated=state.day*24+time();msg='Treated by Dr Meera';break
   case 'restock':{
    if(!sites.includes(arg)||arg.owner!==f)return 'Unknown shop'
    const b=trading(arg)
    if(b.till<200||b.stock>90)return 'Stockroom full or till too low'
    b.stock+=10;b.till-=200;msg='Restocked '+arg.name+' · 10 units';break
   }
   case 'dividend':{
    if(!sites.includes(arg)||arg.owner!==f)return 'Unknown shop'
    const b=trading(arg),amount=Math.min(500,b.till,b.profit-(b.drawn||0))
    if(amount<=0)return 'No distributable profit'
    b.till-=amount;b.drawn=(b.drawn||0)+amount;a.bank+=amount;msg='Received ₹'+amount+' from '+arg.name;break
   }
   default:return 'Unknown action'
  }
  memory(f,msg);save();return ''
 }
 function sale(v,count=1,price=35){
  const b=trading(v)
  if(!b||!Number.isSafeInteger(count)||count<1||event()==='Power cut')return 0
  const q=Math.min(count,b.stock);b.stock-=q;b.sold+=q;b.till+=q*price;b.profit+=q*(price-20)
  return q
 }
 function trigger(name){
  if(!events.includes(name))return
  state.event=name;log(name);notify('Town · '+name)
  if(name==='Road accident'){
   const f=families.find(f=>!stats(f).care)
   if(f)change(f,'ambulance')
  }
  save()
 }
 function hourly(h){
  if(h===0){
   state.day++;state.event=null;trigger(event())
   for(const f of families){
    const a=stats(f)
    if(!a.owned&&(state.day-1)%7===0){
     if(a.bank>=350){a.bank-=350;memory(f,'Paid ₹350 weekly rent')}
     else{a.arrears+=350;memory(f,'Missed rent payment')}
    }
    if(a.debt&&state.day>=a.due){
     if(a.bank>=1000){a.bank-=1000;a.debt-=1000;a.due=a.debt?a.due+30:0;memory(f,'Monthly instalment paid')}
     else memory(f,'Loan instalment overdue')
    }
   }
  }
  if(h===18&&families.length>1){
   for(let i=0;i<families.length;i+=2){
    const f=families[i],g=families[(i+1)%families.length]
    if(!stats(f).care&&!stats(g).care)meet(f,g,event()==='Festival'?2:i%4===0?1:-1)
   }
  }
  if(h===12)for(const v of sites)sale(v,event()==='Festival'?12:event()==='Market day'?9:4)
  for(const f of families){
   const a=stats(f),now=state.day*24+h
   if(a.care&&h>=8&&h<=16)a.sickDay=state.day
   if(a.care==='Ambulance dispatched'&&now>a.sent){a.care='Admitted';memory(f,'Arrived at Taluk Hospital')}
   if(a.care==='Admitted'&&now>=a.sent+6){a.care='Recovering';a.treated=now;memory(f,'Doctor completed a ward round')}
   if(a.care==='Recovering'&&now>=a.treated+2){a.care=null;memory(f,'Discharged from hospital')}
   if(h===15&&schoolOpen()&&f.children.length){
    a.attendance++
    if(state.day%3===0){a.marks=Math.min(100,58+a.attendance*2+(a.items.includes('Bookshelf')?8:0));memory(f,'School exam · '+a.marks+'/100')}
   }
   if(h===16&&!a.care&&a.sickDay!==state.day&&a.paid!==state.day&&f.parent.profile.employment==='employed'){
    const wage=300+100*(a.level-1)
    a.bank+=wage;a.paid=state.day;a.days++
    memory(f,'Salary deposited · ₹'+wage)
   }
  }
 }
 function update(){
  const h=time()
  if(h===state.clock)return
  const old=state.clock;state.clock=h
  if(old!=null){
   const delta=(h-old+24)%24
   // Ignore large clock jumps caused by weather controls.
   if(delta<=6)for(let i=1;i<=delta;i++)hourly((old+i)%24)
  }
  save()
 }
 update()
 return {neighbours,state,events,event,trigger,update,stats,change,school,schoolOpen,classNow,busNow,relation,mood,trading,sale,save,get version(){return revision}}
}
