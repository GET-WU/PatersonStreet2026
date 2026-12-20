// Cache encoded files only. Decode once per visit before enabling navigation.
// A stalled connection can resume at the first missing byte on a Range server.
function mediaFile(url,type,expected){
 const parts=[];
 let offset=0,tag=null;
 return async report=>{
  const abort=new AbortController();
  let idle;
  function heartbeat(){
   clearTimeout(idle);
   idle=setTimeout(()=>abort.abort(),18000);
  }
  heartbeat();
  try{
   const headers={};
   if(offset){
    headers.Range='bytes='+offset+'-';
    if(tag)headers['If-Range']=tag;
   }
   const res=await fetch(url,{headers,signal:abort.signal,cache:offset?'no-store':'force-cache'});
   if(!res.ok)throw Error(url+' HTTP '+res.status);
   if(res.status===206){
    const range=res.headers.get('Content-Range');
    if(range!==`bytes ${offset}-${expected-1}/${expected}`){
     parts.length=offset=0;throw Error('錯誤嘅檔案範圍');
    }
   }else{
    parts.length=offset=0;
    tag=res.headers.get('ETag');
   }
   function append(bytes){
    parts.push(bytes);offset+=bytes.byteLength;
    heartbeat();report(Math.min(.99,offset/expected));
   }
   const reader=res.body?.getReader();
   if(reader){
    try{
     for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      append(value);
     }
    }finally{reader.releaseLock()}
   }else append(new Uint8Array(await res.arrayBuffer()));
   if(offset!==expected)throw Error('檔案長度唔啱 '+url);
   const blob=new Blob(parts,{type});
   parts.length=offset=0;
   return blob;
  }catch(error){
   if(offset>=expected)parts.length=offset=0;
   throw error;
  }finally{clearTimeout(idle)}
 };
}

export async function prepareAlbum({boot,tracks,songs,music,artwork}){
 const retry=document.getElementById('loadRetry');
 const tasks=[];
 function job(label,weight,run){
  const task={label,weight,run,fraction:0,done:false};
  tasks.push(task);return task;
 }
 const graphics=job('相片',1150000,artwork);
 const files=tracks.map(({url,bytes,frames,lead},i)=>{
  const fetchSong=mediaFile(url,'audio/mp4',bytes);
  return job('配樂',bytes,async report=>{
   songs[i]=await music.prepareTrack(await fetchSong(report),frames,lead);
  });
 });
 const projector=mediaFile('music/projector-switch.m4a?v=11.12','audio/mp4',25147);
 files.unshift(job('過片聲',25147,async report=>music.prepareProjector(await projector(report))));
 const total=tasks.reduce((sum,t)=>sum+t.weight,0);
 let watchdog;
 function update(){
  const sum=tasks.reduce((sum,t)=>sum+t.weight*t.fraction,0);
  boot.report(5+Math.floor(93*sum/total));
  if(!retry.hidden){retry.hidden=true;retry.onclick=null}
  clearTimeout(watchdog);
  watchdog=setTimeout(()=>boot.failed(),45000);
 }
 async function run(t){
  if(!t||t.done)return;
  for(let attempt=0;attempt<3;attempt++){
   try{
    await t.run(f=>{t.fraction=f;update()});
    t.fraction=1;t.done=true;update();return;
   }catch(error){
    console.warn(t.label,error);
    if(attempt<2)await new Promise(resolve=>setTimeout(resolve,700*(attempt+1)));
   }
  }
 }
 async function retryTask(){
  clearTimeout(watchdog);
  retry.hidden=false;
  await new Promise(resolve=>retry.onclick=resolve);
  retry.hidden=true;retry.onclick=null;
 }
 // Keep both music download slots active while preparing the artwork.
 while(tasks.some(t=>!t.done)){
  update();
  const queue=files.filter(t=>!t.done);
  async function drain(){while(queue.length)await run(queue.shift())}
  await Promise.all([run(graphics),drain(),drain()]);
  const failed=tasks.find(t=>!t.done);
  if(failed)await retryTask();
 }
 clearTimeout(watchdog);
 boot.report(99);
}
