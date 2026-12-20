import {tiltAngle} from './tilt.js?v=9.3';
import {openingMs,openingPose,insertionPose,driveLayout,memoryGrid,gatherDuration,gatherStagger,gatherOrigins,entranceDuration,settledFloat,artworkURL,printMaps} from './opening.js?v=11.15';
import {compositePrints} from './print-fallback.js?v=11.15';

// These are transparent studio renders of the same meshes, used on devices without WebGL.
const prints=['art/print-01.webp','art/print-02.webp','art/print-03.webp','art/print-04.webp','art/print-05.webp','art/print-06.webp'];
export function flatGallery(host,settings){
 const cards=[],photos={},all=[];
 const group=(src,ratio=1)=>{
  const el=document.createElement('div');el.className='baked';el.style.aspectRatio=ratio;
  const im=new Image();im.src=src==='art/case-open.webp'?src+'?v=11.4':artworkURL(src);im.alt='';el.append(im);host.append(el);all.push(el);el.hidden=true;
  return el;
 };
 const still=group('art/still-0.webp'),tray=group('art/case-open.webp',708/372),disc=group('art/disc.webp'),orb=group('art/prism.webp');
 const back=group('art/drive-back.webp',2),front=group('art/drive-front.webp',2);
 for(let i=0;i<6;i++)cards.push(group(prints[i],i===0?714/634:582/714));
 cards.slice(1).forEach(el=>el.classList.add('coated-print'));
 const frame=cards[5];
 still.classList.add('baked-track');orb.classList.add('baked-orb');
 const orbPhoto=new Image();orbPhoto.alt='';orbPhoto.className='orb-photo';orb.append(orbPhoto);
 frame.classList.add('memory-print');
 for(const [number,url] of Object.entries(printMaps)){
  const image=new Image();image.className='baked-photo';image.alt='';
  image.src=url;photos[number]=url;cards[number-1].append(image);
 }
 orbPhoto.src=printMaps[6];
 let rewind=0,opening=0,entry=0;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(x*(x*6-15)+10)};
 const mix=(a,b,t)=>a+(b-a)*t;
 let page=-1,from=-1,time=0,xTilt=0,yTilt=0,generation=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function rect(){const a=document.querySelector('#stageWrap').getBoundingClientRect();return {x:a.x+a.width/2,y:a.y+a.height/2,w:a.width,h:a.height}}
 function put(el,x,y,w,angle=0,yaw=0,pitch=0,id,weight=1){
  let turn='';
  const offset=id&&settings?.values(page)[id];
  if(offset){
   const [dx,dy,dz,rx,ry,rz,size=100]=offset;
   const unit=innerWidth*weight/100,distance=Math.max(innerWidth,innerHeight)*1.9;
   const depth=distance/(distance-dz*unit);
   x=innerWidth/2+(x-innerWidth/2+dx*unit)*depth;
   y=innerHeight/2+(y-innerHeight/2-dy*unit)*depth;
   w*=depth*mix(1,size/100,weight);
   turn=' rotateX('+(-rx*weight)+'deg) rotateY('+(ry*weight)+'deg) rotateZ('+(-rz*weight)+'deg)';
  }
  el.hidden=false;el.style.width=w+'px';el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%) perspective(1000px)'+turn+' rotateX('+pitch+'deg) rotateY('+yaw+'deg) rotateZ('+angle+'deg)';
 }
 function arrange(){
  const a=rect(),w=innerWidth,h=innerHeight;
  const yaw=xTilt*(tiltAngle.yaw*180/Math.PI),pitch=-yTilt*(tiltAngle.pitch*180/Math.PI);
  if(page>=3&&page<=7)put(still,a.x,a.y,Math.min(a.w,a.h)*(page===6?1.25:1),0,yaw,pitch);
  if(page===0||page===1){
   const goal=page,elapsed=(performance.now()-time)/openingMs;
   opening=reduced?(page===1&&performance.now()-time<2450?.5:goal):entry+Math.sign(goal-entry)*Math.min(Math.abs(goal-entry),elapsed);
   const {spread,release:lift,float,focus}=openingPose(opening);
   const trayWidth=mix(Math.min(a.w*.85,a.h*1.10),Math.min(a.w*1.89,a.h*1.85),focus);
   const trayY=a.y+a.h*.15*(1-focus),trayX=a.x+trayWidth*.255*focus;
   put(tray,trayX,trayY,trayWidth,0,yaw,pitch,'sleeve');
   tray.style.opacity=String(spread);tray.hidden=opening<=0;
   if(opening<.23){
    put(still,a.x-a.w*.12*spread,a.y+spread*a.h*.12,Math.min(a.w,a.h)*(1-spread*.24),0,-48*spread+yaw,pitch);
    still.style.opacity=String(1-spread);
   }else still.hidden=true;
   // The 708 × 372 render has its spindle at (534, 193). Project that
   // local point through the same CSS perspective and rotations as the tray.
   const attached=1-float,unit=parseFloat(tray.style.width)/708;
   put(disc,mix(trayX,a.x,float),mix(trayY,a.y-a.h*.105,float),
    mix(trayWidth*300/708,Math.min(a.w*.70,a.h*.65),float),-2*float,yaw,pitch+8*float,'sleeve',attached);
   const dx=180*unit*attached,dy=(7*unit-lift*a.h*.10)*attached;
   disc.style.transform+=' translate('+dx+'px,'+dy+'px) scaleY('+mix(Math.cos(.34),1,float)+')';
   disc.style.opacity=String(smooth((opening-.16)/.065));disc.hidden=opening<=.16;
  }
  if(page===2){
   const sz=Math.min(a.w*.7,a.h*.65),{align,hand,motor}=insertionPose(rewind);
   const {unit,slotY}=driveLayout(sz,h),lift=reduced?1:smooth((performance.now()-time)/520);
   const center=slotY+unit*(.945+1.8*(1-lift));
   put(back,w/2,center,4.5*unit);put(front,w/2,center,4.5*unit);
   back.style.zIndex=1;disc.style.zIndex=2;front.style.zIndex=3;
   put(disc,mix(a.x,w/2,align),mix(mix(a.y-a.h*.105,slotY,hand),slotY+sz*.55,motor),sz,-2*(1-align),yaw*(1-align),(8+pitch)*(1-align));
  }
  if(page===9){
   const unit=Math.min(a.w/6.65,a.h/5.35),rx=-pitch*Math.PI/180,ry=yaw*Math.PI/180;
   const stackDepth=[];
   cards.forEach((el,i)=>{
    const [x,y,roll]=memoryGrid[i],depth=i*.24;
    const dx=x*Math.cos(ry)+depth*Math.sin(ry),z=depth*Math.cos(ry)-x*Math.sin(ry);
    const dy=y*Math.cos(rx)-z*Math.sin(rx);
    stackDepth.push({el,z:z*unit+(settings?.values(page)['track'+(i+1)]?.[2]||0)*w/100});
    put(el,a.x+dx*unit,a.y-dy*unit,unit*(i===0?1.84:1.77),-roll*180/Math.PI,yaw,pitch,'track'+(i+1));
   });
   stackDepth.sort((a,b)=>a.z-b.z).forEach(({el},i)=>{el.style.zIndex=String(i+1)});
  }
  if(page===13){const s=Math.min(a.w*.66,a.h*.58);put(frame,a.x-s*.11,a.y,s,12,yaw,pitch,'print');put(orb,a.x+s*.36,a.y+s*.40,s*.55,0,0,0,'orb')}
 }
 function showStill(){
  if(!(page<=1||page>=3&&page<=7))return;
  const stamp=++generation,number=page<=1?0:page;still.firstElementChild.src=artworkURL('art/still-'+number+'.webp');
  if(page>=3&&photos[page-2])compositePrints(page,photos).then(src=>{if(stamp===generation)still.firstElementChild.src=src}).catch(()=>{});
 }
 function setPage(n,previous=-1){
  const sharedFrame=(n===9||n===13)&&(previous===9||previous===13);
  const offset=host.style.getPropertyValue('--model-float')||'0px';
  const startPose=sharedFrame&&!frame.hidden?'translateY('+offset+') '+getComputedStyle(frame).transform:null;
  const startWidth=startPose?getComputedStyle(frame).width:null;
  for(const el of all){
   const keepCase=previous<=1&&n<=1||previous===1&&n===2&&el===disc;
   if(previous>=0&&!reduced&&!el.hidden&&!keepCase&&!(el===frame&&sharedFrame)){
    const ghost=el.cloneNode(true),style=getComputedStyle(el);
    Object.assign(ghost.style,{transform:style.transform,width:style.width,opacity:style.opacity});
    ghost.style.translate="0 "+offset;ghost.inert=true;ghost.setAttribute('aria-hidden','true');host.append(ghost);
    const sign=n>=previous?-1:1;
    const exit=el===front||el===back?'translateY(42vh) '+style.transform:n===0&&previous===13?style.transform:'translateY('+(sign*113)+'vh) '+style.transform+' rotateY(68deg)';
    const motion=ghost.animate([{transform:style.transform,opacity:style.opacity},{transform:exit,opacity:0}],{duration:850,easing:'cubic-bezier(.68,0,.32,1)',fill:'forwards'});
    motion.finished.then(()=>ghost.remove(),()=>ghost.remove());
   }
   el.getAnimations().forEach(a=>a.cancel());el.hidden=true;el.style.zIndex='';el.style.opacity='1';el.style.transition='none';
  }
  host.style.setProperty('--model-float','0px');
  from=previous;page=n;entry=opening;
  if(n===1&&previous!==0)entry=previous===2?.22:0;
  if(n===0&&previous!==1)entry=0;
  time=performance.now();rewind=0;generation++;
  showStill();arrange();
  if(n===0&&previous!==1&&!reduced)still.animate([{transform:'translateY(108vh) '+still.style.transform},{transform:still.style.transform}],{duration:1050,delay:previous===13?170:0,fill:'backwards',easing:'cubic-bezier(.68,0,.32,1)'});
  if(startPose&&!reduced)frame.animate([{transform:startPose,width:startWidth},{transform:frame.style.transform,width:frame.style.width}],{duration:970,easing:'cubic-bezier(.68,0,.32,1)'});
  if(n===13&&!reduced){
   orb.animate([{transform:'translateX(80vw) '+orb.style.transform+' rotate(185deg)'},{transform:orb.style.transform}],{duration:1250,easing:'cubic-bezier(.68,0,.32,1)'});
  }
  if(n===9&&!reduced)cards.forEach((el,i)=>{if(el===frame&&startPose)return;const origin='translate('+gatherOrigins[i][0]*innerWidth+'px,'+(-gatherOrigins[i][1]*innerHeight)+'px) '+el.style.transform+' scale(.87)';el.animate([{transform:origin,opacity:0},{transform:el.style.transform,opacity:1}],{duration:gatherDuration,delay:i*gatherStagger,easing:'cubic-bezier(.68,0,.32,1)',fill:'backwards'})});
  if(n>=3&&n<=7&&!reduced)still.animate([{transform:'translateY(92vh) '+still.style.transform+' rotateY(-70deg)'},{transform:still.style.transform}],{duration:900,easing:'cubic-bezier(.68,0,.32,1)'});
 }
 function exitPage(){if(page>=3&&page<=7&&!reduced)still.animate([{transform:still.style.transform},{transform:still.style.transform+' translateY(-65vh) rotateY(75deg)'}],{duration:460,fill:'forwards'})}
 function aim(x,y,direct=false){if(reduced&&!direct)return;xTilt=x;yTilt=y;
  host.style.setProperty('--film-glint',(50+x*34+y*10)+'%');arrange()}
 window.addEventListener('resize',arrange);
 return {setPage,exitPage,discTop:()=>disc.getBoundingClientRect().top,entryComplete(){
  if(page===1)return opening>=1;
  if(page===0&&from===1)return opening<=0&&(reduced||performance.now()-time>=710);
  return reduced||performance.now()-time>=entranceDuration(page)
 },rewindTo(t){rewind=t},
 render(now){if(page<=2)arrange();if(!reduced)host.style.setProperty('--model-float',-settledFloat(page,now-time)+'px')},aim};
}
