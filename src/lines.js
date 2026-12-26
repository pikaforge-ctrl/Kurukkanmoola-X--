// Choose a line of real roadside stops and route buses along the traffic graph.
export function lines(stops,edges){
 const valid=new Set(edges.map(e=>e.id))
 const points=stops.filter(s=>valid.has(s.edge))
 const names=new Map(points.map((s,i)=>[s,'Stop '+(i+1)]))
 const routes=[]
 if(points.length<2)return routes
 const origin=points.slice().sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0]
 for(const side of [1,-1]){
  const others=points.filter(s=>s!==origin).sort((a,b)=>side*(b.x-a.x))
  const end=others.find(s=>s.edge!==origin.edge)||others[0],mid=others.filter(s=>s!==end&&s.edge!==origin.edge&&s.edge!==end.edge).sort((a,b)=>Math.hypot(a.x-(origin.x+end.x)/2,a.z-(origin.z+end.z)/2)-Math.hypot(b.x-(origin.x+end.x)/2,b.z-(origin.z+end.z)/2))[0]
  const path=[origin,mid,end].filter(Boolean)
  routes.push({code:side===1?'K1':'K2',path,names})
 }
 return routes
}
export function toward(out,node,opts,target){
 if(!target)return
 const queue=opts.map(first=>({first,step:first})),seen=new Set([node])
 for(let i=0;i<queue.length;i++){
  const {first,step}=queue[i]
  if(step.e.id===target.edge)return first
  const next=step.dir>0?step.e.b:step.e.a
  if(seen.has(next))continue
  seen.add(next)
  for(const o of out[next]||[])queue.push({first,step:o})
 }
}
export function arrive(s,b){
 if(!s.line||s.line.path[s.destination]!==b)return
 s.previous=b
 s.destination=(s.destination+1)%s.line.path.length
 s.next=null
}
export function itinerary(s){
 if(!s?.line)return 'Local service'
 const l=s.line
 return l.code+' · '+l.path.map(b=>(b===l.path[s.destination]?'→ ':'')+l.names.get(b)).join('  /  ')
}
