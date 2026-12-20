// Safari requests permission only from a real gesture. Treat the first valid
// sensor sample as confirmation, not the permission dialog's return value.
export const tiltAngle={yaw:.37*1.5,pitch:.23*1.5};
export function mountTilt(button,showToast,aim){
 const O=window.DeviceOrientationEvent,M=window.DeviceMotionEvent;
 const mobile=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;
 if(!mobile)return;
 const permissionAPI=[O,M].find(api=>typeof api?.requestPermission==='function');
 const radians=Math.PI/180;
 // Core Motion reports gravity pointing down. The W3C motion convention points up.
 const appleMobile=/iP(ad|hone|od)/.test(navigator.platform)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const motionSign=appleMobile?-1:1;
 let orientationTime=-Infinity,pending=false,explicit=false;
 let triedFromGesture=false;
 let samples=0,reportTimer=0;
 const limit=x=>Math.max(-1,Math.min(1,x));
 // Resolve world-up along the displayed screen's right, top and outward axes.
 // At 45 degrees the top and outward components are equal, at every compass heading.
 function updateFromUp(x,y,z){
  const angle=(screen.orientation?.angle??window.orientation??0)*radians;
  const right=x*Math.cos(angle)-y*Math.sin(angle);
  const top=x*Math.sin(angle)+y*Math.cos(angle);
  const pitch=Math.atan2(top,z)-Math.PI/4;
  aim(limit(-right*3.3*Math.SQRT2),limit(pitch*3.3),explicit);
  if(samples++===0){clearTimeout(reportTimer);button.hidden=true}
 }
 function orientation(e){
  if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  const beta=e.beta*radians,gamma=e.gamma*radians;
  orientationTime=performance.now();
  updateFromUp(-Math.cos(beta)*Math.sin(gamma),Math.sin(beta),Math.cos(beta)*Math.cos(gamma));
 }
 function motion(e){
  if(performance.now()-orientationTime<800)return;
  const a=e.accelerationIncludingGravity;
  if(!a||![a.x,a.y,a.z].every(Number.isFinite))return;
  const linear=e.acceleration;
  const x=a.x-(linear?.x??0),y=a.y-(linear?.y??0),z=a.z-(linear?.z??0);
  const length=Math.hypot(x,y,z);
  if(!Number.isFinite(length)||length<1)return;
  const scale=motionSign/length;
  updateFromUp(x*scale,y*scale,z*scale);
 }
 function listen(){
  // Re-register after approval for engines that suppress pre-permission listeners.
  window.removeEventListener('deviceorientation',orientation);window.removeEventListener('devicemotion',motion);
  window.addEventListener('deviceorientation',orientation);window.addEventListener('devicemotion',motion);
 }
 function watch(){
  clearTimeout(reportTimer);reportTimer=setTimeout(()=>{
   if(samples)return;button.hidden=false;button.textContent='重試傾斜';
   showToast('tilt-unavailable','暫時收唔到感應，可以左右拖動畫面。');
  },2600);
 }
 async function request(){
  if(pending)return;explicit=true;pending=true;
  try{
   let granted=true;
   if(permissionAPI){
    try{granted=await permissionAPI.requestPermission()==='granted'}catch{granted=false}
   }
   if(!granted){
    button.hidden=false;button.textContent='重試傾斜';showToast('tilt-denied','未開啟感應，可以喺瀏覽器設定允許，或者左右拖動。');return;
   }
   listen();watch();
  }finally{pending=false}
 }
 button.onclick=request;
 if(permissionAPI){
  listen();
  const firstGesture=e=>{
   if(navigator.userActivation?.isActive===false||samples||pending||triedFromGesture||!e.isTrusted||e.target.closest('#sensor')||Number(document.body.dataset.page)>=11)return;
   triedFromGesture=true;
   // Keep the permission call on Safari's trusted event stack, before page navigation.
   request();
  };
  const player=document.getElementById('player');
  for(const type of ['pointerup','touchend','click'])player.addEventListener(type,firstGesture,{capture:true,passive:true});
 }else if(O||M){listen();watch()}
 let start=null;
 document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!e.target.closest('button,dialog,input,video'))start=[e.clientX,e.clientY]},{passive:true});
 document.addEventListener('pointermove',e=>{
  if(!start||e.pointerType!=='touch'||samples)return;
  const dx=e.clientX-start[0],dy=e.clientY-start[1];if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>5)aim(limit(dx/90),limit(-dy/100),true);
 },{passive:true});
 for(const name of ['pointerup','pointercancel'])document.addEventListener(name,()=>{if(start&&!samples)aim(0,0,true);start=null},{passive:true});
}
