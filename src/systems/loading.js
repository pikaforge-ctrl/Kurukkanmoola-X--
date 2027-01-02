// Yield to the browser between chunks. A resolved Promise alone never permits paint.
export function yieldTask(){
  return globalThis.scheduler?.yield?.() ?? new Promise(resolve=>setTimeout(resolve,0));
}

export async function buildInSlices(iterator,{budget=8,now=()=>performance.now(),pause=yieldTask}={}){
  let deadline=now()+budget;
  for(;;){
    const step=iterator.next();
    if(step.done)return step.value;
    if(now()>=deadline){
      await pause();
      deadline=now()+budget;
    }
  }
}

// Existing tools can still build synchronously, using exactly the same geometry.
export function buildNow(iterator){
  let step;
  do {step=iterator.next();} while(!step.done);
  return step.value;
}

// Keep at most one batch of source segments alongside the final model buffer.
export async function loadSegments(count,size,read,batchSize=3){
  const bytes=new Uint8Array(size);
  let offset=0;
  for(let i=0;i<count;i+=batchSize){
    const group=await Promise.all(Array.from({length:Math.min(batchSize,count-i)},(_,j)=>read(i+j)));
    for(const chunk of group){
      if(!chunk.byteLength||offset+chunk.byteLength>size)throw Error('Invalid geometry segment');
      bytes.set(new Uint8Array(chunk),offset);
      offset+=chunk.byteLength;
    }
  }
  if(offset!==size)throw Error('Incomplete geometry');
  return bytes.buffer;
}
