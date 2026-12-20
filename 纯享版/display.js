import {tiltAngle} from './tilt.js?v=9.3';
import {openingMs,openingPose,insertionPose,driveLayout,memoryGrid,gatherDuration,gatherStagger,gatherOrigins,entranceDuration,settledFloat} from './opening.js?v=11.15';
import * as T from './vendor/three.module.js';
import {makeDisplay} from './objects.js?v=11.15';

import {highlightPass} from './highlight-pass.js?v=8.2';

const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)};
const mix=T.MathUtils.lerp;
function pose(x,y,z,s,rx=0,ry=0,rz=0){
 return {pos:new T.Vector3(x,y,z),q:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),s};
}
function read(m){return {pos:m.position.clone(),q:m.quaternion.clone(),s:m.scale.x}}
function place(m,target,origin,t=1){
 if(origin){m.position.lerpVectors(origin.pos,target.pos,t);m.quaternion.slerpQuaternions(origin.q,target.q,t);m.scale.setScalar(mix(origin.s,target.s,t))}
 else{m.position.copy(target.pos);m.quaternion.copy(target.q);m.scale.setScalar(target.s)}
}
export function gallery(host,settings,editing=false){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(1.75,devicePixelRatio||1));renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;host.prepend(renderer.domElement);
 const draw=highlightPass(renderer);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,1,20000);
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFShadowMap;
 const art=makeDisplay(renderer),key=art.lights(scene);
 const {jewel,pages,stacked,drive}=art,card=stacked[5],disc=jewel.disc;
 // Store the centre defined by the model before the disc is detached for flight.
 const trayCentre=disc.position.clone();
 const {orb}=art;scene.add(jewel.object,disc,...pages,...stacked,orb,drive.back,drive.front);
 // Restrict the shadow pass to objects that cast onto a nearby surface.
 for(const object of [...pages.slice(1,4),...stacked,disc]){
  object.traverse(part=>{
   if(!part.isMesh||part.material.transparent)return;
   part.castShadow=true;
   part.receiveShadow=true;
  });
 }
 jewel.object.traverse(part=>{if(part.isMesh)part.receiveShadow=true});
 const pageRoll=[-.055,-.03,.04,-.07,.055];
 const bounds=pages.map((obj,i)=>{
  obj.updateMatrixWorld(true);
  const box=new T.Box3();
  obj.traverse(node=>{
   if(!node.isMesh||node.userData.excludeFromBounds)return;
   const shape=node.isInstancedMesh?node:node.geometry;
   if(!shape.boundingBox)shape.computeBoundingBox();
   box.union(shape.boundingBox.clone().applyMatrix4(node.matrixWorld));
  });
  const center=box.getCenter(new T.Vector3());
  const paperFace=obj.children[0],euler=new T.Euler(-.075,0,pageRoll[i]);
  const corners=[[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]].map(([u,v])=>
   paperFace.localToWorld(new T.Vector3(u*(i?1.77:2.79),v*(i?2.17:2.49),0)).sub(center).applyEuler(euler));
  return {center,size:box.getSize(new T.Vector3()),corners,fit:1};
 });
 const all=[jewel.object,disc,...pages,...stacked,orb,drive.back,drive.front];
 const byPage=[
  {sleeve:['CD 盒',jewel.object]},
  {sleeve:['CD 盒',jewel.object],disc:['CD 碟',disc]},
  {drive:['CD 機',drive.back,drive.front],disc:['CD 碟',disc]},
  {sleeve:['陳奕迅 CD 盒',pages[0].children[0]]},
  ...['喇叭','旋轉木馬','雞全翼','金色記憶球'].map((label,i)=>({
   print:['拍立得',pages[i+1].children[0]],prop:[label,pages[i+1].children[1]]
  })),
  {},Object.fromEntries(stacked.map((obj,i)=>['track'+(i+1),[i===0?'01 CD 盒':('0'+(i+1)+' 拍立得'),obj]])),
  {},{}, {},
  {print:['06 拍立得',card],orb:['炫彩記憶球',orb]}
 ];
 let layoutPage=0;
 const original=new Map(),pivot=new T.Vector3(),pointWorld=new T.Vector3(),shift=new T.Vector3();
 const rotation=new T.Quaternion(),worldQ=new T.Quaternion(),parentQ=new T.Quaternion(),angles=new T.Euler();
 function restoreLayout(){
  for(const [m,base] of original){m.position.copy(base.pos);m.quaternion.copy(base.q);m.scale.copy(base.scale)}
  original.clear();
 }
 function applyLayout(){
  const modelSet=byPage[layoutPage],values=settings?.values(layoutPage);
  if(!modelSet||!values)return;
  for(const [key,offset] of Object.entries(values)){
   const entry=modelSet[key];
   if(!entry||!Array.isArray(offset)||offset.length!==7||!offset.every(Number.isFinite)||(offset[6]===100&&!offset.slice(0,6).some(Boolean)))continue;
   const [,anchor,...parts]=entry;
   if(!anchor.visible||!anchor.parent.visible)continue;
   anchor.getWorldPosition(pivot);
   // The drive takes control of the disc during the final pull into its slot.
   const weight=layoutPage===2&&key==='disc'&&!editing?1-insertionPose(rewind).motor:1;
   const factor=1+(offset[6]/100-1)*weight;
   shift.set(offset[0],offset[1],offset[2]).multiplyScalar(w*weight/100);
   const radians=weight*Math.PI/180;
   rotation.setFromEuler(angles.set(offset[3]*radians,offset[4]*radians,offset[5]*radians));
   for(const m of [anchor,...parts]){
    original.set(m,{pos:m.position.clone(),q:m.quaternion.clone(),scale:m.scale.clone()});
    m.getWorldPosition(pointWorld).sub(pivot).multiplyScalar(factor).applyQuaternion(rotation).add(pivot).add(shift);
    m.getWorldQuaternion(worldQ).premultiply(rotation);
    m.parent.getWorldQuaternion(parentQ).invert();
    m.position.copy(m.parent.worldToLocal(pointWorld));m.quaternion.copy(parentQ.multiply(worldQ));m.scale.multiplyScalar(factor);
   }
  }
 }
 let page=-1,source=-1,start=0,leaving=0,lastDraw=0,aimX=0,aimY=0,tx=0,ty=0;
 let childOrigins=new Map(),origins=new Map(),w=1,h=1,zone;
 let directTilt=false;
 let casePhase=0,phaseAtEntry=0,rewind=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function resize(){
  w=host.clientWidth;h=host.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);
  const distance=1.9*Math.max(w,h);
  const span=Math.max(.79*w,.56*h);
  key.position.setLength(distance*1.8);
  Object.assign(key.shadow.camera,{left:-span,right:span,bottom:-span,top:span,near:distance*.7,far:distance*2.9});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=span/390;
  camera.aspect=w/h;camera.position.z=distance;camera.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*distance)));
  camera.near=distance*.12;camera.far=distance*3;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  const box=document.getElementById('stageWrap').getBoundingClientRect();
  zone={x:box.left+box.width/2-w/2,y:h/2-box.top-box.height/2,width:box.width,height:box.height};
  // Match the apparent area of the paper itself, including its depth in each cluster.
  // Solve at layout time so a turn of the phone never changes the scale.
  for(const [i,b] of bounds.entries()){
   const target=Math.min(zone.width*(i===0?.66:.61),zone.height*.76)**2;
   let lo=0,hi=Math.min(zone.width*1.05/b.size.x,zone.height*.98/b.size.y);
   for(let n=0;n<11;n++){
    const scale=(lo+hi)/2;
    const poly=b.corners.map(v=>{const k=distance/(distance-v.z*scale);return [(v.x*scale+zone.x)*k,(v.y*scale+zone.y)*k]});
    const area=Math.abs(poly.reduce((sum,[x,y],j)=>{const q=poly[(j+1)%4];return sum+x*q[1]-y*q[0]},0))*.5;
    if(area>target)hi=scale;else lo=scale;
   }
   b.fit=(lo+hi)/2;
  }
 }
 const observer=new ResizeObserver(resize);observer.observe(host);observer.observe(document.getElementById('stageWrap'));resize();
 function framed(x,y,z,size,rx=0,ry=0,rz=0){
  const scale=1-z/camera.position.z;return pose(x*scale,y*scale,z,size*scale,rx,ry,rz);
 }
 function setPage(n,from=-1){
  origins=new Map(all.filter(m=>m.visible && page>=0).map(m=>[m,read(m)]));
  // The departing cluster keeps its last drawn child transforms in local space.
  childOrigins=new Map();
  for(const group of pages)if(group.visible&&page>=0){
   for(const child of group.children.slice(0,2))childOrigins.set(child,{
    pos:child.position.clone(),q:child.quaternion.clone(),scale:child.scale.clone()
   });
  }
  restoreLayout();
  phaseAtEntry=casePhase;
  if(n===1&&from!==0)phaseAtEntry=from===2?.22:0;
  if(n===0&&from!==1)phaseAtEntry=0;
  source=from;page=n;rewind=0;start=performance.now();leaving=0;all.forEach(m=>m.visible=false);resize();
  render(start,true);
 }
 function render(now,force=false){
  if(!force&&now-lastDraw<32)return;lastDraw=now;
  restoreLayout();
  all.forEach(m=>m.visible=false);
  const age=editing?openingMs+3000:Math.max(0,now-start),enter=reduced?1:ease(age/900),exit=leaving&&!reduced?ease((now-leaving)/460):0;
  tx+=((reduced&&!directTilt?0:aimX)-tx)*.14;ty+=((reduced&&!directTilt?0:aimY)-ty)*.14;
  const yaw=editing?0:tx*tiltAngle.yaw,pitch=editing?0:ty*tiltAngle.pitch;
  art.setTime?.(editing||reduced?0:now/1000);
  const {width:zw,height:zh,x,y}=zone;
  function show(m,to,t=enter,init=null){m.visible=true;place(m,to,origins.get(m)||init,t)}
  if(page<=2){
   // The disc rides the tray until the lid has physically swung past its edge.
   const goal=page===0?0:1,distance=Math.abs(goal-phaseAtEntry);
   const travel=distance<.001?1:clamp(age/(openingMs*distance));
   casePhase=page===2?1:reduced?(page===1&&age<2450?.5:goal):mix(phaseAtEntry,goal,travel);
   const {lid,focus,spread}=openingPose(casePhase);
   jewel.hinge.rotation.y=-lid*2.69;
   const closedSize=Math.min(zw*.84/3.35,zh*.86/3.3);
   const openSize=Math.min(zw*.83/6.0,zh*.61/3.2);
   const closed=pose(x,y,0,closedSize,-.16+pitch,yaw+.17,.115);
   const open=pose(x+openSize*1.36,y-zh*.13,0,openSize,-.34+pitch,-.04+yaw,.015);
   const size=Math.min(zw*.70/2.72,zh*.65/2.72);
   const hovering=framed(0,y+zh*.105,openSize*2.8,size,-8*Math.PI/180+pitch,yaw,-.025);
   if(page<2){
    jewel.object.visible=true;place(jewel.object,open,closed,spread);
    if(focus>0){
     jewel.object.updateMatrixWorld(true);
     const center=jewel.object.worldToLocal(jewel.inner.getWorldPosition(new T.Vector3()));
     const closeup=pose(x,y,0,Math.min(zw*.88/3.12,zh*.91/2.94),-.025+pitch,-(Math.PI-2.69)+yaw,-.012);
     closeup.pos.sub(center.multiplyScalar(closeup.s).applyQuaternion(closeup.q));
     place(jewel.object,closeup,read(jewel.object),focus);
    }
    if(page===0&&source!==1&&!reduced){
     const rise=ease((age-(source===13?170:0))/1050);
     jewel.object.position.y-=(1-rise)*(h+closedSize*2.2);jewel.object.rotation.y+=(1-rise)*.17;
    }
    if(page===1&&source===0&&age<550&&origins.has(jewel.object))place(jewel.object,read(jewel.object),origins.get(jewel.object),ease(age/550));
    if(source===2&&age<650&&origins.has(jewel.object))place(jewel.object,read(jewel.object),origins.get(jewel.object),ease(age/650));
    // Author the independent hover pose first. Constrain it to the tray after
    // layout, tilt and the transition from the preceding scene have all run.
    disc.visible=true;place(disc,hovering);
   }else{
    if(age<800&&!reduced){
     const a=origins.get(jewel.object)||open;
     show(jewel.object,pose(a.pos.x,a.pos.y-h*1.15,-a.s,a.s*.86,-.7,.18,-.04),ease(age/800),a);
    }
    const a=editing?hovering:origins.get(disc)||hovering;
    const {align,hand,motor}=insertionPose(editing?600:rewind);
    const k=1-a.pos.z/camera.position.z;
    const {unit,slotY}=driveLayout(2.744*a.s/k,h),slot=h/2-slotY;
    const lift=reduced?1:ease(age/520);
    const deckY=slot-(1-lift)*unit*1.8;
    const driveDepth=a.pos.z;
    show(drive.back,framed(0,deckY,driveDepth-unit*.45,unit),1);
    show(drive.front,framed(0,deckY,driveDepth+unit*.36,unit),1);
    const centerY=mix(mix(a.pos.y/k,slot,hand),slot-(a.s/k)*1.48,motor);
    const target=framed(0,centerY,a.pos.z,a.s/k);
    disc.visible=true;place(disc,target);
    disc.quaternion.slerpQuaternions(a.q,target.q,align);

   }
  }else if(page>=3&&page<=7){
   const i=page-3,m=pages[i],b=bounds[i];
   const s=b.fit;
   const rot=new T.Euler(-.075+pitch,yaw-(1-enter)*1.14+exit*1.32,pageRoll[i]);
   const c=b.center.clone().multiplyScalar(s).applyEuler(rot);
   m.visible=true;m.scale.setScalar(s);m.rotation.copy(rot);
   m.position.set(x-c.x,y-c.y-(1-enter)*h*.91+exit*h*.72,-c.z);
  }else if(page===9){
   const size=Math.min(zw/6.65,zh/5.35);
   const groupRotation=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0));
   stacked.forEach((m,i)=>{
    const [cx,cy,roll]=memoryGrid[i],scale=size*(i===0?.66:1);
    const offset=new T.Vector3(cx,cy,i*.24).multiplyScalar(size).applyQuaternion(groupRotation);
    const to=pose(x+offset.x,y+offset.y,offset.z,scale,0,0,roll);
    to.q.premultiply(groupRotation);
    const t=reduced?1:ease((age-i*gatherStagger)/gatherDuration);
    const [dx,dy]=gatherOrigins[i];
    const initial=pose(to.pos.x+dx*w,to.pos.y+dy*h,to.pos.z,to.s*.87);
    initial.q.copy(to.q);
    show(m,to,t,initial);
   });
  }
  if(source===2&&page!==2&&!reduced&&age<580){
   for(const part of [drive.front,drive.back]){
    const startPose=origins.get(part);if(!startPose)continue;
    const {pos,s}=startPose;
    show(part,pose(pos.x,pos.y-h*.42,pos.z,s),ease(age/580));
   }
  }
  if(page===13){
   const s=Math.min(zw*.66/1.77,zh*.80/2.45);
   const to=pose(x-s*.23,y+s*.12,0,s,-.32+pitch,.12+yaw,-.19);
   const b=s*.52,flight=reduced?1:ease(age/1250);
   orb.visible=true;orb.scale.setScalar(b);
   orb.position.set(mix(w*.75,x+b*1.18,flight),y+s*.12-b*1.38,b*1.32);
   orb.rotation.set(.18,-(1-flight)*4,.25);
   const initial=pose(to.pos.x,to.pos.y-h*.95,to.pos.z,to.s*.83,-.2,.78,-.15);
   show(card,to,reduced?1:ease(age/970),initial);
  }
  // Both generations occupy one scene throughout a turn. The outgoing model
  // continues from its last drawn pose while the new one is already arriving.
  if(age<950&&!reduced&&!(page===0&&source===13)){
   const t=ease(age/950),direction=page>=source?1:-1;
   for(const [m,a] of origins){
    if(m===drive.front||m===drive.back||m.visible||page<=2&&(m===jewel.object||m===disc)||source===2&&m===disc)continue;
    const exitPose=pose(a.pos.x-direction*w*.27,a.pos.y+direction*h*1.35,a.pos.z-65,a.s*.78,-.14,direction*1.4,-.20*direction);
    m.visible=true;place(m,exitPose,a,t);
   }
  }
  const drift=reduced||editing?0:settledFloat(page,age);
  if(drift)for(const m of all)if(m.visible)m.position.y+=drift;
  applyLayout();
  if(!editing&&!reduced){
   for(const [child,seen] of childOrigins){
    if(!child.parent.visible||child.parent===pages[page-3])continue;
    original.set(child,{pos:child.position.clone(),q:child.quaternion.clone(),scale:child.scale.clone()});
    child.position.copy(seen.pos);child.quaternion.copy(seen.q);child.scale.copy(seen.scale);
   }
   // A reused object has two independently authored poses. Blend from the
   // adjusted outgoing pose into the animated, adjusted incoming one.
   if(age<550){
    const t=ease(age/550);
    const shared=page<=1?[jewel.object,disc]:page===2?[disc]:
     page===9?stacked:page===13?[card]:[];
    for(const m of shared)if(m.visible&&origins.has(m))place(m,read(m),origins.get(m),t);
   }
  }
  if(page===0||page===1){
   const {release,float}=openingPose(casePhase);
   if(float<1){
    const seated=read(jewel.object);
    seated.pos.copy(trayCentre);
    seated.pos.z+=release*.73;
    jewel.object.localToWorld(seated.pos);
    place(disc,read(disc),seated,float);
   }
  }
  art.lightPaper(orb.visible?orb:pages[4].visible?pages[4].children[1]:null,orb.visible);
  draw(scene,camera);
 }
 function aim(a,b,direct=false){directTilt=direct;aimX=Math.max(-1,Math.min(1,a));aimY=Math.max(-1,Math.min(1,b))}
 function fadeResult(){
  if(reduced)return;
  const image=document.createElement('canvas'),source=renderer.domElement;
  image.width=source.width;image.height=source.height;image.getContext('2d').drawImage(source,0,0);
  image.className='result-afterimage';image.setAttribute('aria-hidden','true');host.append(image);
  const fade=image.animate([{opacity:1},{opacity:0}],{duration:820,easing:'ease-in-out',fill:'forwards'});
  fade.finished.then(()=>image.remove(),()=>image.remove());
 }
 const rimPoints=Array.from({length:96},(_,i)=>{const a=2*Math.PI*i/96;return new T.Vector3(1.372*Math.cos(a),1.372*Math.sin(a),.008)});
 const point=new T.Vector3();
 setPage(0);return {setPage,fadeResult,setLayoutPage(n){layoutPage=n},layoutItems(n){return Object.entries(byPage[n]||{}).map(([id,item])=>[id,item[0]])},discTop(){
  let top=h;for(const v of rimPoints){point.copy(v).applyMatrix4(disc.matrixWorld).project(camera);top=Math.min(top,(1-point.y)*h/2)}return top;
 },entryComplete(){
  if(page===1)return casePhase>=1;
  if(page===0&&source===1)return casePhase<=0&&(reduced||lastDraw-start>=710);
  return reduced||lastDraw-start>=entranceDuration(page)
 },rewindTo(value){rewind=value},exitPage(){leaving=performance.now()},render,aim};
}
