// A pair of compressed-air jets. Positions are in screen pixels at z=0.
// Paper flutters broadside on descent; each streamer is a flexible chain
// with its own inertia, drag and length constraints, not a painted trail.
export function burstConfetti(){
 const layer=document.createElement('canvas');
 layer.className='finale-confetti';layer.setAttribute('aria-hidden','true');
 const ctx=layer.getContext('2d');
 if(!ctx)return;
 document.body.append(layer);
 const {width:w,height:h}=layer.getBoundingClientRect();
 const dpr=Math.min(devicePixelRatio||1,2),focal=h*1.35;
 layer.width=w*dpr;layer.height=h*dpr;ctx.scale(dpr,dpr);
 // Three tones of the same foil, from the reverse to the specular glint.
 const palette=[
  ['#bf1f58','#ff4871','#ffbac6'],['#df541d','#ff9145','#ffdb97'],
  ['#b45bc2','#f39ad6','#ffecfb'],['#5942c5','#9770ff','#ddccff'],
  ['#3365c3','#56ceff','#c4f7ff'],['#c48219','#ffcf49','#fff8cb'],
  ['#62ab58','#c3f953','#faffd6']
 ];
 const rand=(a,b)=>a+Math.random()*(b-a),turn=Math.PI*2;
 const scale=Math.min(1.45,Math.max(.8,w/390)),parts=[];
 for(const side of [1,-1]){
  for(let i=0;i<85;i++){
   const ribbon=i%10===0,phase=rand(0,turn),mass=rand(.72,1.35);
   const span=rand(.52,1.16)*scale;
   const count=ribbon?16:1,length=(ribbon?rand(60,106):rand(7,15))*span;
   const angle=rand(.21,1.14),speed=rand(1.42,2.23);
   const vx=side*w*speed*Math.cos(angle)*1.54,vy=-h*speed*Math.sin(angle)*1.24;
   const x=side===1?-6:w+6,y=h*rand(.61,.65),z=rand(-.13,.08)*h;
   const len=length/count,dx=len*vx/Math.hypot(vx,vy),dy=len*vy/Math.hypot(vx,vy);
   const nodes=Array.from({length:count},(_,j)=>({
    x:x-j*dx,y:y-j*dy,ox:0,oy:0,vx:vx*(1-j*.016),vy:vy*(1-j*.016)
   }));
   parts.push({nodes,z,vz:rand(-.8,1.15)*h,phase,mass,len,length,
    width:span*(ribbon?rand(3,5.2):rand(4,8)),angle:rand(0,turn),
    roll:rand(6,14),spin:rand(-16,16),colour:palette[i%palette.length],
    delay:rand(0,.09)+(side<0?.026:0),done:false});
  }
 }
 function move(p,t,dt){
  const nodes=p.nodes,n=nodes.length;
  const flutter=p.phase+t*p.roll;
  p.z+=p.vz*dt;p.vz*=Math.exp(-3.25*dt);
  p.angle+=dt*(p.spin/(1+4*t)+Math.sin(flutter)*2.9);
  for(let i=0;i<n;i++){
   const a=nodes[i],phi=flutter-i*.42;
   a.ox=a.x;a.oy=a.y;
   const falling=a.vy>0;
   // A shared air current moves nearby pieces together. Vary the exposed
   // surface with the fold angle, with extra lift as the paper turns over.
   const breeze=w*(.10*Math.sin(3.8*t+a.y*.008)+.065*Math.cos(a.x*.011-t*2));
   const flutterWind=(falling?.25:.055)*w*Math.sin(phi);
   const area=.35+.65*Math.abs(Math.cos(phi));
   const dragX=(2.55+area*1.5)/p.mass;
   const dragY=falling?(3.4+3.5*area)/p.mass:(1.18+.76*area)/p.mass;
   a.vx+=(breeze+flutterWind-a.vx)*dragX*dt;
   a.vy+=dt*(h*1.6-a.vy*dragY);
   a.x+=a.vx*dt;a.y+=a.vy*dt;
  }
  if(n===1)return;
  // Let the ends tug on each other rather than forcing the ribbon to
  // follow the tip. Alternate directions to avoid a bias at either end.
  for(let pass=0;pass<4;pass++)for(let k=1;k<n;k++){
   const j=pass%2?k:n-k,a=nodes[j-1],b=nodes[j];
   const dx=b.x-a.x,dy=b.y-a.y;
   const force=.5*(1-p.len/Math.max(.01,Math.sqrt(dx*dx+dy*dy)));
   a.x+=dx*force;a.y+=dy*force;b.x-=dx*force;b.y-=dy*force;
  }
  for(const a of nodes){a.vx=(a.x-a.ox)/dt;a.vy=(a.y-a.oy)/dt}
 }
 function paint(p,t){
  const depth=focal/(focal-p.z);
  const nodes=p.nodes,a=nodes[0],phase=t*p.roll+p.phase;
  const x=(a.x-w*.5)*depth+w*.5,y=(a.y-h*.5)*depth+h*.5;
  if(y>h+depth*p.length&&a.vy>0){p.done=true;return}
  ctx.save();ctx.translate(x,y);ctx.scale(depth,depth);
  ctx.globalAlpha=Math.min(1,.9*depth);
  if(nodes.length===1){
   const tilt=Math.cos(phase),width=p.width*(.08+.92*Math.abs(tilt));
   ctx.rotate(p.angle);
   ctx.fillStyle=p.colour[tilt<0?0:tilt>.95?2:1];
   ctx.fillRect(-width/2,-p.len/2,width,p.len);
  }else{
   let lx,ly,rx,ry;
   for(let i=0;i<nodes.length;i++){
    const b=nodes[i],c=nodes[Math.max(0,i-1)],d=nodes[Math.min(i+1,nodes.length-1)];
    const dx=d.x-c.x,dy=d.y-c.y,fold=Math.cos(phase*.68-i*.61);
    const k=p.width*(.08+.42*Math.abs(fold))/Math.max(.1,Math.sqrt(dx*dx+dy*dy));
    const u=b.x-a.x,v=b.y-a.y,sx=dy*k,sy=-dx*k;
    if(i){
     ctx.fillStyle=p.colour[fold<0?0:fold>.89?2:1];
     ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(rx,ry);
     ctx.lineTo(u-sx,v-sy);ctx.lineTo(u+sx,v+sy);ctx.fill();
    }
    lx=u+sx;ly=v+sy;rx=u-sx;ry=v-sy;
   }
  }
  ctx.restore();
 }
 const start=performance.now(),step=1/90;
 let time=0;
 function draw(now){
  if(!layer.isConnected)return;
  const elapsed=(now-start)/1000;
  if(elapsed>6){layer.remove();return}
  ctx.clearRect(0,0,w,h);
  while(time+step<=elapsed){
   time+=step;
   for(const p of parts)if(!p.done&&time>=p.delay)move(p,time-p.delay,step);
  }
  for(const p of parts)if(!p.done&&time>=p.delay)paint(p,time-p.delay);
  if(parts.every(p=>p.done))layer.remove();else requestAnimationFrame(draw);
 }
 requestAnimationFrame(draw);
}
