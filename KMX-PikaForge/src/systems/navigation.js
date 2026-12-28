import {buildRoadGraph} from './road-graph.js';

// Keep every bend. Shared interior vertices also connect named roads.
export function makeNavigator(chains){
 const graph=buildRoadGraph(chains), vertices=new Map(), segments=[];
 function vertex(x,z){
  const key=x.toFixed(4)+','+z.toFixed(4);
  if(!vertices.has(key))vertices.set(key,{x,z,links:[]});
  return vertices.get(key);
 }
 const junctions=graph.nodes.map(n=>vertex(n.x,n.z));
 for(const e of graph.edges){
  let a=junctions[e.a];
  for(let i=1;i<e.pts.length;i++){
   const b=i===e.pts.length-1?junctions[e.b]:vertex(...e.pts[i]);
   const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
   if(len){
    a.links.push([b,len]);b.links.push([a,len]);
    segments.push({a,b,dx,dz,len});
   }
   a=b;
  }
 }
 function snap(p,connected=false){
  let best=Infinity,result;
  for(const s of segments){
   if(connected&&!Number.isFinite(s.a.cost))continue;
   const t=Math.max(0,Math.min(1,((p.x-s.a.x)*s.dx+(p.z-s.a.z)*s.dz)/(s.len*s.len)));
   const x=s.a.x+t*s.dx,z=s.a.z+t*s.dz,d=(p.x-x)**2+(p.z-z)**2;
   if(d<best){best=d;result={x,z,s,t};}
  }
  return result;
 }
 let end,tx,tz,last;
 // Reverse shortest paths are reused as the player moves.
 function target(goal){
  tx=goal.x;tz=goal.z;end=snap(goal);last=null;
  for(const v of vertices.values()){v.cost=Infinity;v.next=null;}
  const queue=[];
  function relax(v,cost,next){
   if(cost>=v.cost)return;
   v.cost=cost;v.next=next;
   if(!v.queued){queue.push(v);v.queued=true;}
  }
  relax(end.s.a,end.t*end.s.len,end);
  relax(end.s.b,(1-end.t)*end.s.len,end);
  for(let i=0;i<queue.length;i++){
   const v=queue[i];v.queued=false;
   for(const [n,d] of v.links)relax(n,v.cost+d,v);
  }
 }
 return (p,goal)=>{
  if(!segments.length)return null;
  if(tx!==goal.x||tz!==goal.z)target(goal);
  if(last&&Math.hypot(last.x-p.x,last.z-p.z)<2)return last;
  const start=snap(p,true),{a,b,len}=start.s;
  const left=a.cost+start.t*len,right=b.cost+(1-start.t)*len;
  let next=left<right?a:b,distance=Math.min(left,right);
  if(start.s===end.s&&Math.abs(start.t-end.t)*len<=distance){
   next=end;distance=Math.abs(start.t-end.t)*len;
  }
  const points=[[start.x,start.z]];
  for(let n=next;n;n=n.next)points.push([n.x,n.z]);
  return last={x:p.x,z:p.z,points,distance};
 };
}
