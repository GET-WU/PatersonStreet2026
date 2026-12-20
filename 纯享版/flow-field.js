// Every page bends the same sheet. Scene changes interpolate its geometry and
// ink palette from the pose currently on screen, even when a swipe reverses.
const cues=[
 [ .02, .00,.00,1.00,'9271f3','ff9786','bdffe3',.60],
 [-.37,-.14,.18,1.16,'cc476c','ff9c61','fff6ab',.24],
 [ .52, .14,.24,1.03,'7044ac','a786fb','d7edff',.13],
 [-.22, .23,.04,1.17,'8d7036','e9a969','fff0bb',.18],
 [ .69,-.16,.29,1.11,'087e89','77c8c6','e6f7ce',.17],
 [-.58, .08,.36,1.21,'c24494','ff95ba','fee6a4',.22],
 [ .46,-.18,.14,1.08,'9c382e','f38a3d','ffeaa0',.18],
 [-.70,-.04,.24,1.17,'795019','dda536','fff0af',.025],
 [ .14, .17,.08,1.38,'532e58','a2668e','e4a7be',.10],
 [ .82,-.14,.36,1.04,'4757b6','91b6ca','e4fac6',.25],
 [-.16, .02,.15,1.14,'8659c9','d7a6dc','c7ffef',.36],
 [-.36, .04,.19,1.24,'7659a6','b19fdf','dbf7ef',.28],
 [ .72,-.12,.35,1.06,'7138b3','e785cb','99ffdc',.34],
 [-.27, .13,.10,1.16,'734ea9','ce9cce','fff3cd',.24],
 [-.41, .12,.13,1.20,'665183','bc9abe','e9dcc3',.16],
 [ .67,-.08,.39,1.04,'7543b6','ea8bcf','b9ffcf',.32]
];
function state(n){
 const [turn,shift,bend,zoom,...ink]=cues[n]||cues[0];
 const rgb=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 return [turn,shift,bend,zoom,...rgb(ink[0]),...rgb(ink[1]),...rgb(ink[2]),ink[3],Number(n===12||n===15)];
}
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)};
const vertex='attribute vec2 pos;varying vec2 uv;void main(){uv=vec2(.5+.5*pos.x,.5-.5*pos.y);gl_Position=vec4(pos,0.,1.);}';
const fragment=`precision mediump float;varying vec2 uv;uniform sampler2D sheet;
uniform vec4 shape;uniform vec3 inkA,inkB,inkC;uniform float time,nativeInk,cinema;
void main(){
 vec2 p=uv-.5;float t=time*.46;
 float angle=shape.x+.16*sin(4.3*p.y+t)+shape.z*1.8*sin(3.4*p.x-1.7*p.y+t*.72);
 float ca=cos(angle),sa=sin(angle);
 vec2 q=vec2(ca*p.x-sa*p.y,sa*p.x+ca*p.y)/shape.w;
 q+=vec2(shape.y+.05*sin(q.y*6.+t),shape.z*.28+.047*cos(q.x*6.3-t*.78));
 q=1.-abs(mod(q+.5,2.)-1.);
 vec3 src=texture2D(sheet,q).rgb;
 float l=dot(src,vec3(.23,.59,.18)),power=max(max(src.r,src.g),src.b);
 float v=clamp(l*.74+power*.26,0.,1.);
 vec3 col=mix(vec3(.044,.030,.068),inkA,smoothstep(.055,.42,v));
 col=mix(col,inkB,smoothstep(.36,.72,v));col=mix(col,inkC,smoothstep(.67,.96,v));
 col=mix(col,src,nativeInk);
 vec3 nearLight=texture2D(sheet,clamp(q+vec2(.012,-.013),0.,1.)).rgb;
 col+=.28*nearLight*smoothstep(.53,.9,v)*(1.-col);
 float phi=atan(p.y,p.x),ring=length(p*vec2(.96,1.12))+.04*cos(3.*phi+t);
 float pulse=exp(-580.*pow(ring-.48-.035*sin(t*2.),2.))*(.35+.65*pow(.5+.5*cos(2.*phi-time*3.1),3.));
 col+=cinema*pulse*(.55+.45*cos(phi+time*.8+vec3(0.,2.,4.)));
 gl_FragColor=vec4(col,1.);
}`;
function gpu(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,depth:false,antialias:false,powerPreference:'low-power'});
 if(!gl)return null;
 const program=gl.createProgram();
 for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'pos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 for(const par of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,par,gl.CLAMP_TO_EDGE);
 for(const par of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,par,gl.LINEAR);
 const u=Object.fromEntries(['shape','inkA','inkB','inkC','time','nativeInk','cinema'].map(k=>[k,gl.getUniformLocation(program,k)]));
 return {budget:540000,interval:32,setImage(im){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im)},
  draw(s,t){gl.viewport(0,0,canvas.width,canvas.height);gl.uniform4fv(u.shape,s.slice(0,4));
   gl.uniform3fv(u.inkA,s.slice(4,7));gl.uniform3fv(u.inkB,s.slice(7,10));gl.uniform3fv(u.inkC,s.slice(10,13));
   gl.uniform1f(u.time,t);gl.uniform1f(u.nativeInk,s[13]);gl.uniform1f(u.cinema,s[14]);gl.drawArrays(gl.TRIANGLES,0,3);
  },dispose(){gl.deleteTexture(tex);gl.deleteBuffer(buffer);gl.deleteProgram(program)}};
}
// Low-resolution sampling of the same sheet, with a reusable gradient lookup.
function cpu(canvas){
 const ctx=canvas.getContext('2d',{alpha:false}),size=384;
 let pixels,frame;const gradient=new Uint8ClampedArray(256*3);
 return {budget:43000,interval:75,setImage(im){
  const temp=document.createElement('canvas');temp.width=temp.height=size;const c=temp.getContext('2d');c.drawImage(im,0,0,size,size);pixels=c.getImageData(0,0,size,size).data;
 },draw(s,time){
  const w=canvas.width,h=canvas.height,t=time*.46;
  if(!frame||frame.width!==w||frame.height!==h)frame=ctx.createImageData(w,h);
  for(let j=0;j<256;j++){const v=j/255;
   for(let k=0;k<3;k++){let c=.045+(s[4+k]-.045)*smooth((v-.055)/.365);
    c+=(s[7+k]-c)*smooth((v-.36)/.36);c+=(s[10+k]-c)*smooth((v-.67)/.29);gradient[j*3+k]=255*c;}
  }
  const mirror=p=>1-Math.abs(((p+.5)%2+2)%2-1);
  let i=0;for(let y=0;y<h;y++){const py=(y+.5)/h-.5;
   for(let x=0;x<w;x++,i+=4){const px=(x+.5)/w-.5;
    const a=s[0]+.16*Math.sin(4.3*py+t)+s[2]*1.8*Math.sin(3.4*px-1.7*py+t*.72);
    const ca=Math.cos(a),sa=Math.sin(a),qx=(ca*px-sa*py)/s[3],qy=(sa*px+ca*py)/s[3];
    const u=mirror(qx+s[1]+.05*Math.sin(qy*6+t)),v=mirror(qy+s[2]*.28+.047*Math.cos(qx*6.3-t*.78));
    const p=4*(Math.floor(v*(size-1))*size+Math.floor(u*(size-1)));
    const r=pixels[p],g=pixels[p+1],b=pixels[p+2],j=Math.round(.74*(.23*r+.59*g+.18*b)+.26*Math.max(r,g,b))*3;
    let pulse=0;if(s[14]>.01){const phi=Math.atan2(py,px),ring=Math.hypot(px*.96,py*1.12)+.04*Math.cos(3*phi+t);
     pulse=s[14]*Math.exp(-580*(ring-.48-.035*Math.sin(t*2))**2)*(.35+.65*(.5+.5*Math.cos(2*phi-time*3.1))**3);}
    for(let k=0;k<3;k++)frame.data[i+k]=gradient[j+k]*(1-s[13])+pixels[p+k]*s[13]+pulse*180*(.65+.35*Math.cos(k*2+time*.8));
    frame.data[i+3]=255;
   }
  }
  ctx.putImageData(frame,0,0);
 },dispose(){}};
}
export function mountFlowField(host=document.querySelector('.inkfield')){
 const reduced=matchMedia('(prefers-reduced-motion:reduce)'),wide=matchMedia('(min-aspect-ratio:1/1)');
 let to=state(Number(document.body.dataset.page)),from=to.slice(),current=to.slice();
 let time=0,start=-2,previous=0,last=-Infinity,raf=0,ready=false,revision=0,stopped=false;
 let canvas,engine;
 function install(software=false){
  canvas=document.createElement('canvas');canvas.className='poster-flow';
  if(!software){try{engine=gpu(canvas)}catch{engine=null}}
  if(!engine){canvas=document.createElement('canvas');canvas.className='poster-flow';engine=cpu(canvas)}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.remove();engine=null;ready=false;install(true)});
  host.append(canvas);resize();load();
 }
 function resize(){const w=host.clientWidth,h=host.clientHeight,scale=Math.min(devicePixelRatio||1,Math.sqrt(engine.budget/Math.max(1,w*h)));
  canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));last=-Infinity;schedule();}
 async function load(){
  const id=++revision,im=new Image(),source=getComputedStyle(host).getPropertyValue(wide.matches?'--fluid-wide':'--fluid-mobile').trim();
  im.src=source.replace(/^url\(["']?|["']?\)$/g,'');
  try{await im.decode();if(id!==revision||stopped)return;engine.setImage(im);ready=true;last=-Infinity;schedule()}catch{}
 }
 const theme=document.querySelector('meta[name="theme-color"]');
 // iOS can paint the Home Screen's outer edges using the document background.
 const tintBrowser=!document.documentElement.classList.contains('home-screen');
 let previousTop,previousBottom;
 function tint(s){
  if(!tintBrowser)return;
  const hex=(i,strength)=>'#'+s.slice(i,i+3).map(v=>Math.round(255*v*strength).toString(16).padStart(2,'0')).join('');
  const top=hex(4,.50),bottom=hex(7,.28);
  if(top!==previousTop){if(theme)theme.content=top;document.documentElement.style.backgroundColor=top;previousTop=top}
  if(bottom!==previousBottom){document.body.style.backgroundColor=bottom;previousBottom=bottom}
 }
 function change(){from=current.slice();to=state(Number(document.body.dataset.page));start=time;last=-Infinity;schedule()}
 function schedule(){if(!raf&&!stopped&&!document.hidden)raf=requestAnimationFrame(draw)}
 function draw(now){raf=0;if(document.hidden||stopped)return;
  if(previous)time+=Math.min(.12,(now-previous)/1000);previous=now;
  const v=reduced.matches?1:smooth((time-start)/1.15);current=from.map((a,i)=>a+(to[i]-a)*v);
  if(ready&&now-last>=engine.interval){tint(current);engine.draw(current,reduced.matches?0:time);canvas.style.opacity='1';last=now}
  if(!reduced.matches)schedule();
 }
 function visible(){previous=0;if(!document.hidden)schedule()}
 install();const obs=new MutationObserver(change);obs.observe(document.body,{attributes:true,attributeFilter:['data-page']});
 const size=new ResizeObserver(resize);size.observe(host);wide.addEventListener('change',load);reduced.addEventListener('change',change);document.addEventListener('visibilitychange',visible);
 return ()=>{stopped=true;cancelAnimationFrame(raf);size.disconnect();obs.disconnect();wide.removeEventListener('change',load);reduced.removeEventListener('change',change);document.removeEventListener('visibilitychange',visible);engine.dispose();canvas.remove()};
}
