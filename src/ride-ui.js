export function rideUI({press,release}){
 const root=document.createElement('div')
 root.style.cssText='position:fixed;right:10px;bottom:18%;z-index:90;max-width:min(340px,89vw);display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px;pointer-events:none'
 root.id='ridePad'
 document.body.append(root)
 const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
 let last=''
 return function update(mode){
  const state=touch?mode:''
  if(state===last)return
  const compact=state==='near'||state==='driver'
  root.style.bottom=compact?'calc(138px + env(safe-area-inset-bottom))':'18%'
  root.style.right=compact?'144px':'10px'
  root.style.maxWidth=compact?'calc(100vw - 154px)':'min(340px,89vw)'
  last=state;root.replaceChildren()
  if(!state)return
  const commands=state==='near'?[['Z','Cabin']]:state==='driver'?[['Z','Exterior'],['C','View'],['J','Invite']]:
   [...(state==='bus'?[['W','Forward'],['S','Back'],['Q','Sit / stand'],['T','Ticket']]:[]),
   ...['1','2','3','4'].map(n=>[n,n]),['C','View'],['J','Invite'],['R','Stop'],['E','Exit']]
  for(const [k,name] of commands){
   const b=document.createElement('button'),key=(/\d/.test(k)?'Digit':'Key')+k
   b.textContent=name
   b.style.cssText='pointer-events:auto;touch-action:none;color:white;background:#123338ef;border:1px solid #94ccbc;border-radius:12px;min-width:44px;min-height:44px;padding:8px;font:600 14px system-ui'
   b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);press(key)}
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>release(key)
   root.append(b)
  }
 }
}
