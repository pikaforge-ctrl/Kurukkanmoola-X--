import assert from 'node:assert/strict'
import {society} from '../src/society.js'
import {households} from '../src/households.js'
import {townServices} from '../src/town-services.js'
import {societyPanel} from '../src/society-panel.js'
const disk=new Map(),storage={getItem:k=>disk.get(k),setItem:(k,v)=>disk.set(k,v)}
let h=7
function setup(){
 const all=['hut','hut','bakery','grocery','school','hospital','bank'].map((kind,i)=>({name:kind,kind,x:i*12,z:1,r:{door:{x:i*12,z:1}}}))
 const adults=[1,3].map(index=>({profile:{name:'Name '+index,id:'n'+index,index,employment:'unemployed'}}))
 const pupils=[{name:'Asha',home:all[0],age:10}]
 const life=households(all,adults,pupils,'jobs',storage)
 const sim=society({life,pupils,all,storage,key:'society',hour:()=>h})
 life.update(h)
 return {all,adults,life,sim,pupils}
}
const {all,adults,life,sim,pupils}=setup()
const [f,g]=life.families,a=sim.stats(f),shop=all[2]
const ok=(op,arg)=>assert.equal(sim.change(f,op,arg),'',op)
const tick=()=>{h=(h+1)%24;life.update(h);sim.update()}
const until=n=>{while(h!==n)tick()}
assert.deepEqual(pupils[0].siblings,['Kiran'])
assert.equal(sim.change(g,'marry'),'');assert(sim.stats(g).partner)
assert(sim.change(g,'marry'))
assert(sim.busNow())
const stops=all.map((v,i)=>({...v,edge:i}))
const traffic=['swift','van'].map(kind=>({kind,length:10,mesh:{position:{x:0,z:0}},ai:{active:true}}))
const services=townServices({world:{households:life,town:{serviceStops:stops},traffic},sim,all,sign:()=>({rotation:{}})})
services.update(h);assert.equal(traffic[0].ai.service,'School bus')
tick();services.update(h);assert(!traffic[0].ai.service);assert(sim.classNow())
assert(sim.change(f,'hire',shop));ok('interview',shop);ok('hire',shop)
assert.equal(f.parent.profile.job,'Baker')
ok('chat');assert(sim.change(f,'chat'))
ok('deposit');ok('withdraw');assert.equal(a.cash,3500)
ok('loan');assert(sim.change(f,'loan'));ok('buy');assert.equal(a.bank,500)
ok('furnish','Bookshelf');assert(sim.change(f,'furnish','Bookshelf'))
assert.equal(sim.sale(shop,2),2);assert.equal(sim.trading(shop).profit,30)
ok('restock',shop);ok('dividend',shop);assert.equal(a.bank,530)
sim.trigger('Power cut');assert.equal(sim.sale(shop,3),0)
sim.trigger('Quiet day');until(16);assert.equal(a.bank,830);sim.update();assert.equal(a.bank,830)
for(let day=2;day<=3;day++){until(8);ok('chat');until(16)}
assert.equal(sim.relation(f),'Friend');assert(a.marks>0);assert.equal(a.days,2);assert.equal(a.care,null);assert.equal(a.sickDay,3);until(8);until(16);assert.equal(a.days,3)
ok('promote');assert.equal(a.level,2)
sim.trigger('Road accident');services.update(h)
assert.equal(traffic[1].ai.service,'Ambulance')
tick();services.update(h);assert.equal(a.care,'Admitted');assert(!traffic[1].ai.service)
ok('treat');tick();tick();assert.equal(a.care,null)
sim.trigger('Transport strike');assert(!sim.schoolOpen())
sim.trigger('School holiday');assert(!sim.busNow())
while(sim.state.day<31)tick()
assert(sim.neighbours(f)[0].score>=2);assert.equal(a.debt,5000);assert.equal(sim.stats(g).bank,1100)
const restored=setup();assert.equal(restored.sim.stats(restored.life.families[0]).debt,5000)
assert.equal(restored.life.families[0].parent.workplace,restored.all[2])
ok('quit');assert.equal(adults[0].profile.employment,'unemployed')
assert(!shop.staff)
let buttons=new Map(),ride=null
const panel=societyPanel({life,sim,all:all.map(v=>({...v,r:{service:true}})),page:()=>buttons.clear(),btn:(text,fn)=>buttons.set(text,fn),toast:()=>{},mark:()=>{},travel:{stations:[],go:(v,fare)=>ride=fare}})
panel.main();assert(buttons.size>=8);panel.transport()
buttons.get('Taxi · ₹65')();buttons.get('school')();assert.equal(ride,65)
panel.transport();buttons.get('Auto · ₹30')();buttons.get('hospital')();assert.equal(ride,30)
console.log('Passed 31 simulated days: kinship, memory, hiring, salary, promotion, rent, furnishing, EMI, shops, school, dispatch, care, events, travel menus and reload')
