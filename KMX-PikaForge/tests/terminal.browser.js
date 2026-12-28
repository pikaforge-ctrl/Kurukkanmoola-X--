// Run in a fresh paused debug session with ?debug, before starting play.
// Uses the game's real scene, collision grid, interactions and wallet.
export function checkTerminal(game=window.__PERUNNA__){
 const {world,player,depot,interact,getMoney,setMoney}=game;
 const origin=player.position.clone(),cash=getMoney(),site=world.town.bus;
 const at=(x,z)=>player.position.set(site.x+x*Math.cos(site.rot)+z*Math.sin(site.rot),
   site.y,site.z-x*Math.sin(site.rot)+z*Math.cos(site.rot));
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 try{
  check(!world.collision.all.some(o=>o.ref==='busStand'),'Depot reserved as solid');
  setMoney(100);at(18.6,-8.65);interact();check(getMoney()===90,'Tea payment');
  at(-9,-11);interact();check(depot.active(),'Bench');interact();
  for(const [kind,x,z,seconds] of [['private',-5,1,36],['auto',10.7,8,14]]){
   const vehicle=depot.fleet.find(v=>v.kind===kind),start=vehicle.mesh.position.clone();
   at(x,z);interact();check(depot.active(),kind+' boarding');
   let max=0;
   for(let i=0;i<seconds*10;i++){
    depot.step(.1,player.position,player.children[0]);
    max=Math.max(max,vehicle.mesh.position.distanceTo(start));
   }
   check(max>10&&!depot.active(),kind+' return');
  }
  check(getMoney()===60,'Auto fare');
  return 'Terminal checks passed';
 } finally {setMoney(cash);player.position.copy(origin)}
}
