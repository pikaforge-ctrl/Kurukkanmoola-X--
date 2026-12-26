export function societyPanel({sim,life,all,page,btn,toast,mark,travel}){
 const back=()=>btn('Town life',main)
 const main=()=>{
  page('Town life · Day '+sim.state.day,sim.event()+' · '+sim.school()+' · Local simulation')
  btn('Families and relationships',()=>choose('Households',family))
  btn('KSCB · Household banking',()=>choose('Accounts',account))
  btn('Rent, ownership and furniture',()=>choose('Homes',home))
  btn('Interviews and employment',()=>choose('Employment',work))
  btn('Shop owners and inventory',()=>choose('Business owners',shops))
  btn('School and exams',school)
  btn('Taluk Hospital',hospital)
  btn('Taxi, auto and rail',transport)
  btn('Town events and recent activity',events)
 }
 function choose(title,show){
  page(title,'Choose a household')
  for(const f of life.families)btn(f.parent.profile.name+' · '+f.parent.profile.job,()=>show(f))
  back()
 }
 const action=(title,f,op,next,arg)=>btn(title,()=>{
  const err=sim.change(f,op,arg)
  if(err)toast(err)
  else next(f)
 })
 function family(f){
  const a=sim.stats(f)
  page(f.parent.profile.name,sim.mood(f)+' · '+sim.relation(f)+' · '+(a.partner?'Married to '+a.partner:'Single')+' · '+(f.children.map(c=>c.name+' ('+c.age+')').join(', ')||'No children'))
  if(!a.partner)action('Marriage with '+f.partnerName,f,'marry',family)
  if(a.social!==sim.state.day){
   action('Friendly chat',f,'chat',family)
   action('Disagree',f,'argue',family)
  }
  btn('Neighbours',()=>{
   const ties=sim.neighbours(f)
   page('Neighbourhood',ties.map(t=>t.name+' · '+(t.score>=2?'Friend':t.score<=-2?'Rival':'Acquaintance')).join(' / ')||'No neighbours yet')
   btn('Return',()=>family(f))
  })
  btn('Recent memories',()=>{page('Memories',a.memory.join(' / ')||'No recent events');btn('Return',()=>family(f))})
  btn('Housing',()=>home(f));btn('Bank account',()=>account(f));btn('Employment',()=>work(f))
  btn('Mark home',()=>mark(f.home));back()
 }
 function account(f){
  const a=sim.stats(f)
  page('KSCB · '+f.parent.profile.name,'Household cash ₹'+a.cash+' · Savings ₹'+a.bank+' · Debt ₹'+a.debt+(a.debt?' · Next instalment due day '+a.due:''))
  action('Deposit ₹500',f,'deposit',account);action('Withdraw ₹500',f,'withdraw',account)
  if(a.debt)action('Pay ₹1,000 instalment now',f,'repay',account)
  else action('Borrow ₹6,000 · 6 monthly payments of ₹1,000',f,'loan',account)
  btn('Housing',()=>home(f));back()
 }
 function home(f){
  const a=sim.stats(f)
  page(f.parent.profile.name+' · Home',(a.owned?'Owned':'Rent ₹350 every 7 days')+' · Overdue ₹'+a.arrears+' · Cash ₹'+a.cash+' · Savings ₹'+a.bank)
  if(a.arrears)action('Settle unpaid rent',f,'rent',home)
  if(!a.owned)action('Purchase residence · ₹8,000 from savings',f,'buy',home)
  for(const item of ['Sofa','Bookshelf','Dining table'])if(!a.items.includes(item))action(item+' · ₹400 cash',f,'furnish',home,item)
  btn('Mark residence',()=>mark(f.home));back()
 }
 function work(f){
  const a=sim.stats(f),n=f.parent,v=n.application
  page(n.profile.name,n.profile.job+' · Grade '+a.level+' · '+a.days+' paid shifts'+(n.profile.employment==='employed'?' · ₹'+(200+a.level*100)+' per shift':''))
  if(v){
   action('Interview at '+v.name,f,'interview',work,v)
   if(a.interview)action('Accept job at '+v.name,f,'hire',work,v)
   btn('Mark interview location',()=>mark(v))
  }
  if(n.workplace){
   if(a.level<3)action('Promote after '+3*a.level+' shifts',f,'promote',work)
   action('Resign',f,'quit',work)
   btn('Mark workplace',()=>mark(n.workplace))
  }
  back()
 }
 function shops(f){
  page('Businesses · '+f.parent.profile.name,'Select a shop to manage its inventory')
  for(const v of life.sites.filter(v=>v.owner===f))btn(v.name+' · '+sim.trading(v).stock+' units',()=>business(v))
  back()
 }
 function business(v){
  const a=sim.trading(v)
  page(v.name+' · '+v.owner.parent.profile.name,'Stock '+a.stock+' · Sold '+a.sold+' · Till ₹'+a.till+' · Gross profit ₹'+a.profit)
  action('Restock 10 units · ₹200 from till',v.owner,'restock',()=>business(v),v)
  action('Transfer up to ₹500 profit to savings',v.owner,'dividend',()=>business(v),v)
  btn('Mark shop',()=>mark(v));back()
 }
 function school(){
  page('Government School',sim.school()+' · Bus 7 am and 4 pm · Exams every third day unless school is closed')
  for(const f of life.families.filter(f=>f.children.length)){
   const a=sim.stats(f)
   btn(f.children.map(c=>c.name).join(' & ')+' · Attendance '+a.attendance+' · Last exam '+(a.marks??'pending'),()=>family(f))
  }
  back()
 }
 function hospital(){
  page('Taluk Hospital','Ambulance takes one game hour. Dr Meera can treat admitted residents. Recovery takes two game hours.')
  for(const f of life.families){
   const a=sim.stats(f)
   if(a.care==='Admitted')action('Treat '+f.parent.profile.name,f,'treat',hospital)
   else if(!a.care)action('Send ambulance for '+f.parent.profile.name,f,'ambulance',hospital)
   else btn(f.parent.profile.name+' · '+a.care,()=>family(f))
  }
  back()
 }
 function events(){
  page('Town events · '+sim.event(),sim.state.log.slice(0,5).join(' / ')||'No recent events')
  for(const name of sim.events)btn('Simulate · '+name,()=>{sim.trigger(name);events()})
  back()
 }
 function transport(){
  page('Passenger services','Player fares use your game wallet. Start outdoors on foot. Rail tickets are sold at station counters.')
  if(sim.event()==='Transport strike')btn('Local service suspended today',events)
  else{
   for(const [mode,cost] of [['Auto',30],['Taxi',65]])btn(mode+' · ₹'+cost,()=>{
    page(mode+' · ₹'+cost,'Choose a destination for instant travel')
    for(const place of [...all.filter(v=>v.r.service),...(travel?.stations||[])])btn(place.name,()=>travel?.go(place,cost))
    back()
   })
  }
  for(const v of travel?.stations||[])btn('Mark '+v.name+' ticket counter',()=>mark(v))
  back()
 }
 return {main,family,account,work,school,hospital,business,transport}
}
