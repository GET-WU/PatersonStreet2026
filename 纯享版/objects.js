import {artworkURL,printMaps} from './opening.js?v=11.15';
import * as T from './vendor/three.module.js';
import {story} from './story-data.js?v=11.14';

import {surface,mesh,group,tube,tile,texture,outline,mould} from './model-parts.js?v=11.1';
import {speaker} from './speaker.js?v=11.7';
import {carousel} from './carousel.js?v=11.1';
import {wing} from './wing.js?v=11.1';

const PI=Math.PI, ink='#211b37', paper='#fff8ea';
function type(g,text,x,y,size,color,weight=800,font='"Recap Latin", Arial, "PingFang HK", sans-serif'){
  g.fillStyle=color;g.font=weight+' '+size+'px '+font;g.fillText(text,x,y);
}
function contour(g,x,y,r,colors){
 g.save();g.translate(x,y);g.rotate(-.42);
 for(let i=1;i<69;i++){const s=i/68;g.beginPath();for(let j=0;j<=220;j++){const a=j*PI/110;
 const d=r*s*(1+.19*Math.sin(5*a+4*s)+.08*Math.cos(2*a-5*s));
 const u=Math.cos(a)*d+20*Math.sin(s*2),v=.81*Math.sin(a)*d;
 if(j)g.lineTo(u,v);else g.moveTo(u,v);}
 g.strokeStyle=colors;g.lineWidth=1+2*s;g.stroke()}g.restore();
}

function coverTexture(){return texture(900,900,(g,w,h)=>{
 g.fillStyle='#f6a7d2';g.fillRect(0,0,w,h);g.fillStyle='#c9fe35';g.fillRect(0,0,w,95);
 type(g,'PATERSON STREET',32,62,42,ink,950);type(g,'2026',735,62,42,ink,900);
 contour(g,560,495,403,ink);
 g.save();g.translate(32,65);
 // Leave a narrow ink knockout where the headline crosses the line work.
 g.font='950 140px "Recap Latin", Arial, "PingFang HK", sans-serif';
 g.lineJoin='round';g.lineWidth=8;g.strokeStyle='#f6a7d2';g.fillStyle='#241534';
 for(const [label,x,y] of [['百德新街',0,168],['二周目',0,317]]){
   g.strokeText(label,x,y);g.fillText(label,x,y);
 }
 g.restore();
 g.fillStyle='#241534';g.fillRect(0,789,w,111);
 type(g,'製作人  GET     /     發行商  GEE',27,837,34,'#c9fe35',800);
 type(g,'第二屆群聚    ·    2026.12.19',27,877,25,'#f6a7d2',650);
 for(let n=0;n<32;n++){g.fillStyle='#c9fe35';g.fillRect(700+n*5.4,815,1+n%3,48)}
})}
// Three spot inks form a spiral rosette. The gaps expose the live optical coating.
function discInk(){
 return texture(1536,1536,g=>{
  g.scale(1.5,1.5);
  const inks=['#2b163c','#ff9cd1','#c6f43d'];
  g.save();g.translate(512,512);g.rotate(-.28);
  for(let i=0;i<38;i++){
   const phase=i*2*PI/38;
   g.save();g.rotate(phase);
   g.beginPath();g.moveTo(142,-4);
   g.bezierCurveTo(226,-17,317,-174,448,-123);
   g.bezierCurveTo(364,-118,267,10,143,7);
   g.closePath();g.fillStyle=inks[i<15?0:i<28?1:2];g.fill();g.restore();
  }
  g.restore();
  g.strokeStyle='#422638';g.lineWidth=2;g.beginPath();g.arc(512,512,464,0,2*PI);g.stroke();
  function rim(text,angle,size){
   g.save();g.translate(512,512);g.fillStyle='#29172f';g.textAlign='center';
   g.font='800 '+size+'px "Recap Latin", Arial, "PingFang HK", sans-serif';
   for(const letter of text){const step=(g.measureText(letter).width+3)/474;
    g.save();g.rotate(angle+step/2);g.translate(0,-474);g.fillText(letter,0,0);g.restore();angle+=step}
   g.restore();
  }
  rim('百德新街二周目',-.75,26);rim('GET  ×  GEE',1.5,20);rim('2026.12.19',3.55,20);
 });
}
function booklet(){
 return texture(1024,1024,g=>{
  g.fillStyle='#28172e';g.fillRect(0,0,1024,1024);
  g.fillStyle='#d1f540';g.fillRect(0,0,1024,198);
  type(g,'百德新街二周目',51,78,45,ink,800);
  type(g,'曲目表',46,165,82,ink,950);
  const tracks=[...story.tracks.map(t=>[t.title,t.date]),['炫彩記憶球','12.19']];
  tracks.forEach(([name,date],i)=>{
   const y=279+i*119;type(g,'0'+(i+1),57,y,43,'#ffa2d1',850);
   type(g,name,155,y,54,'#fff4e4',900);type(g,date,832,y-2,36,'#f7c0d9',750);
   g.fillStyle='#71516d';g.fillRect(55,y+31,909,2);
  });
  type(g,'製作人 GET     ／     發行商 GEE',57,989,33,'#d6ef68',750);
 });
}
function opticalDisc(){
 const outer=1.36,hole=.205,matrix=.343;
 const g=new T.Group();
 const foil=new T.MeshPhysicalMaterial({
   color:'#cfd1d3',metalness:.92,roughness:.24,clearcoat:.9,clearcoatRoughness:.10,side:T.DoubleSide
 });
 const inkMask=discInk();
 foil.onBeforeCompile=shader=>{
   shader.uniforms.labelMask={value:inkMask};
   shader.vertexShader='varying vec2 groovePosition; varying vec3 discAxisX; varying vec3 discAxisY;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     groovePosition=position.xy/1.36;
     discAxisX=normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.));
     discAxisY=normalize(mat3(modelViewMatrix)*vec3(0.,1.,0.));`);
   shader.fragmentShader=`
     varying vec2 groovePosition;
     varying vec3 discAxisX;
     varying vec3 discAxisY;
     uniform sampler2D labelMask;
     vec3 spectralOrder(float lambda){
       vec3 delta=(vec3(lambda)-vec3(615.,538.,457.))/vec3(45.,38.,31.);
       return exp(-.5*delta*delta);
     }
     vec3 grating(vec3 eye,vec3 light,vec3 radial,vec3 tangent){
       vec3 path=eye+light;
       float grooveMismatch=dot(path,tangent);
       float spread=exp(-6.5*grooveMismatch*grooveMismatch);
       float opticalPath=1600.*abs(dot(path,radial));
       return spread*(spectralOrder(opticalPath)+.56*spectralOrder(opticalPath*.5)+.20*spectralOrder(opticalPath/3.));
     }
   `+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 r=normalize(groovePosition);
     vec3 radial=normalize(r.x*discAxisX+r.y*discAxisY);
     vec3 tangent=normalize(-r.y*discAxisX+r.x*discAxisY);
     vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
     vec3 dispersed=vec3(0.);
     #if NUM_DIR_LIGHTS > 0
       dispersed+=grating(eye,normalize(directionalLights[0].direction),radial,tangent)*directionalLights[0].color*.47;
     #endif
     #if NUM_DIR_LIGHTS > 1
       dispersed+=grating(eye,normalize(directionalLights[1].direction),radial,tangent)*directionalLights[1].color*.41;
     #endif
     float radius=length(groovePosition);
     float land=smoothstep(.248,.29,radius)*(1.-smoothstep(.96,.986,radius));
     float rings=.5+.5*cos(radius*590.);
     vec4 ink=texture2D(labelMask,groovePosition*.5+.5);
     float facet=dot(reflect(-eye,normalize(normal)),tangent);
     float glint=exp(-23.*facet*facet);
     float flare=smoothstep(.08,1.,glint);
     vec3 alloy=min(vec3(1.4),outgoingLight*.76)+vec3(.165,.17,.185);
     vec3 foil=alloy*(.955+.045*rings)+vec3(.18,.20,.23)*glint;
     foil+=dispersed*land*1.42;
     vec3 lacquer=ink.rgb*(.80+.13*flare)+.055*alloy;
     outgoingLight=mix(foil,lacquer,ink.a);
     #include <opaque_fragment>`);
 };
 mesh(g,new T.RingGeometry(matrix,outer,160),foil);
 const nickel=surface('#a6a5ad',.25,.81);
 const clear=new T.MeshPhysicalMaterial({color:'#dde1ec',metalness:.13,roughness:.15,clearcoat:1,
   clearcoatRoughness:.15,transparent:true,opacity:.38,side:T.DoubleSide,depthWrite:false});
 mesh(g,new T.RingGeometry(hole,matrix+.002,100),clear);
 const edge=mesh(g,new T.CylinderGeometry(outer,outer,.027,160,1,true),nickel,0,0,-.0135);
 edge.rotation.x=PI/2;
 const reverse=mesh(g,new T.RingGeometry(matrix,outer,128),nickel,0,0,-.027);
 reverse.rotation.y=PI;
 edgeRing(g,outer-.006,.008,nickel,0,0,0);
 edgeRing(g,hole+.007,.01,nickel,0,0,-.005);
 edgeRing(g,.319,.009,clear,0,0,.002);
 edgeRing(g,matrix,.007,nickel,0,0,.001);
 edgeRing(g,.373,.004,clear,0,0,.006);
 return g;
}
// The lid and the album insert have distinct optical surfaces. Only the clear
// polystyrene reflects the studio softbox, which moves with the viewing angle.
let caseWear;
function glassStock(width,height,tint){
 caseWear??=new T.TextureLoader().load(new URL('./art/acrylic-004.webp',import.meta.url).href);
 const mat=new T.MeshPhysicalMaterial({
   color:tint,roughness:.18,clearcoat:.5,clearcoatRoughness:.14,
   transparent:true,opacity:.1,depthWrite:false,envMapIntensity:.34
 });
 mat.onBeforeCompile=shader=>{
   shader.uniforms.caseWear={value:caseWear};
   shader.uniforms.windowSize={value:new T.Vector2(width,height)};
   shader.vertexShader='varying vec3 vMould;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vMould=position;');
   shader.fragmentShader=`
     varying vec3 vMould;
     uniform sampler2D caseWear;
     uniform vec2 windowSize;
   `+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 viewDir=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
     vec3 reflection=reflect(-viewDir,normalize(normal));
     vec2 uv=vMould.xy/windowSize;
     vec2 reflected=reflection.xy+uv*.22;
     vec2 panel=mat2(.87,-.49,.49,.87)*reflected-vec2(.565,.15);
     float broad=exp(-dot(panel*vec2(5.6,1.8),panel*vec2(5.6,1.8)));
     float highlight=(1.-smoothstep(.063,.15,abs(panel.x+.045)))*(1.-smoothstep(.27,.52,abs(panel.y)));
     float fresnel=pow(1.-clamp(dot(normal,viewDir),0.,1.),4.);
     float wear=smoothstep(.026,.53,texture2D(caseWear,uv+.5).r);
     float rim=smoothstep(.473,.50,max(abs(uv.x),abs(uv.y)));
     float scatter=wear*(.095+.44*broad);
     vec3 softbox=mix(vec3(.82,.89,1.),vec3(1.,.94,.87),broad);
     outgoingLight=mix(min(outgoingLight,vec3(2.)),softbox,.46*broad+.24*highlight)+scatter;
     diffuseColor.a=clamp(.028+.095*broad+.105*highlight+.18*rim+.55*fresnel+scatter,.02,.84);
     #include <opaque_fragment>`);
 };
 return mat;
}
function polished(tint,roughness=.22){
 return new T.MeshPhysicalMaterial({color:tint,roughness,metalness:.12,clearcoat:.78,
   clearcoatRoughness:.16,envMapIntensity:.82});
}
function faceCylinder(parent,radius,depth,material,x,y,z,segments=64){
 const hub=tube(parent,radius,radius,depth,material,x,y,z,segments);
 hub.rotation.x=PI/2;
 return hub;
}
function edgeRing(parent,radius,gauge,material,x,y,z){
 return mesh(parent,new T.TorusGeometry(radius,gauge,8,96),material,x,y,z);
}
// Parallel ribs are moulded in one operation. Instancing keeps the spine and
// hub teeth inexpensive when both cases are visible during a transition.
function repeatedBoxes(parent,dimensions,material,count,place){
 const ribs=new T.InstancedMesh(new T.BoxGeometry(...dimensions),material,count);
 const pose=new T.Object3D();
 for(let i=0;i<count;i++){
  place(pose,i);pose.updateMatrix();ribs.setMatrixAt(i,pose.matrix);
 }
 ribs.computeBoundingBox();
 parent.add(ribs);
 return ribs;
}
function caseRim(parent,w,h,z,rail,lip){
 mould(parent,w,h,.068,.076,.011,rail,z,0,0,.049);
 mould(parent,w-.036,h-.036,.024,.062,.005,lip,z-.038,0,0,.042);
 mould(parent,w-.097,h-.097,.025,.044,.004,rail,z-.005,0,0,.014);
}
function caseDetails(parent,w,h,z,stock,edge,hinge){
 const x=-w/2+.155;
 mould(parent,.205,h-.11,.07,.028,.012,stock,z-.025,x);
 repeatedBoxes(parent,[.007,h-.15,.012],edge,12,(pose,i)=>pose.position.set(x-.086+i*.0156,0,z+.014));
 const pin=surface('#a7a4a5',.29,.6);
 for(const sign of [-1,1]){
  const y=sign*(h/2-.175);
  mould(parent,.093,.245,.10,.026,.008,hinge,z-.03,-w/2+.043,y);
  tube(parent,.041,.041,.175,stock,-w/2+.04,y,z+.007,16);
  tube(parent,.018,.018,.20,pin,-w/2+.04,y,z+.012,12);
  // Translucent booklet retainers and their darker roots.
  for(const u of [-.25,.31]){
   const at=sign*(h/2-.074);
   mould(parent,.225,.043,.019,.018,.004,edge,z+.009,u*w,at);
   mould(parent,.158,.013,.011,.006,.002,hinge,z+.021,u*w,at);
  }
  mould(parent,.048,.205,.081,.019,.007,edge,z-.044,w/2-.031,.31*h*sign);
 }
}
function albumInsert(parent,w,h,map,x,z){
 const insert=tile(parent,w,h,map,x,0,z);
 insert.material=new T.MeshStandardMaterial({map,roughness:.83,envMapIntensity:.32});
 insert.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 margin=min(vMapUv,1.-vMapUv);
    float distanceToEdge=min(margin.x,margin.y);
    float paperShade=.77+.23*smoothstep(.0,.019,distanceToEdge);
    outgoingLight=(.41*outgoingLight+.59*diffuseColor.rgb)*paperShade;
    #include <opaque_fragment>`);
 };
 return insert;
}
function cdCase(){
 // Pivot on the inside edge of the cover. Keep its closed Z at .014:
 // the insert sits .25 above the lid origin, the tray lip at .226.
 const object=new T.Group(),hinge=group(object,-1.637,0,.244),lid=group(hinge,1.637,0,-.230);
 const plastic=polished('#352338',.37),edge=polished('#e7c8d5'),rail=polished('#b28299');
 const recess=surface('#261b2f',.44,.065),black=polished('#4c364f',.32);
 mould(object,3.27,3.04,.135,.084,.018,plastic,-.013);
 caseRim(object,3.27,3.04,.094,rail,plastic);
 // The tray sidewall meets the closing lid; a fine seam separates the two shells.
 mould(object,3.24,3.011,.125,.07,.01,plastic,.158,0,0,.052);
 mould(object,3.235,3.005,.022,.064,.004,rail,.215,0,0,.044);
 mould(object,.148,2.917,.188,.031,.012,plastic,.145,-1.509);
 for(const side of [-1,1]){
  mould(object,.119,.35,.22,.022,.01,rail,.147,-1.565,1.282*side);
  faceCylinder(object,.032,.028,plastic,-1.563,1.335*side,.251,16);
 }
 // A continuous pin through alternating tray and lid knuckles.
 tube(object,.031,.031,2.98,plastic,-1.637,0,.244);
 tube(hinge,.047,.047,2.22,rail);
 for(const side of [-1,1]){
  tube(object,.056,.056,.321,plastic,-1.637,1.28*side,.244);
  tube(hinge,.052,.052,.061,edge,0,1.48*side,0);
  mould(hinge,.098,.302,.067,.014,.006,rail,.033,.041,side*1.254);
 }
 // Recessed tray, raised perimeter shoulder, moulded catch and centre lock.
 faceCylinder(object,1.415,.023,recess,.09,0,.062,128);
 edgeRing(object,1.425,.024,black,.09,0,.084);
 edgeRing(object,1.388,.009,plastic,.09,0,.078);
 edgeRing(object,.426,.015,plastic,.09,0,.085);
 edgeRing(object,1.226,.006,plastic,.09,0,.077);
 repeatedBoxes(object,[.016,.086,.014],black,32,(pose,i)=>{
  const a=i*PI/16;
  pose.position.set(.09+1.328*Math.sin(a),1.328*Math.cos(a),.081);
  pose.rotation.z=-a;
 });
 faceCylinder(object,.331,.035,plastic,.09,0,.09);
 faceCylinder(object,.194,.055,black,.09,0,.118);
 edgeRing(object,.263,.015,rail,.09,0,.112);
 repeatedBoxes(object,[.052,.106,.095],plastic,12,(pose,i)=>{
  const a=i*PI/6;
  pose.position.set(.09+.136*Math.sin(a),.136*Math.cos(a),.183);
  pose.rotation.z=-a;
 });
 faceCylinder(object,.065,.069,recess,.09,0,.173,24);
 for(const side of [-1,1]){
  faceCylinder(object,.119,.014,recess,1.241,side*1.014,.082);
  edgeRing(object,.117,.011,plastic,1.241,side*1.014,.089);
  mould(object,.085,.19,.095,.036,.012,rail, .118,1.553,.82*side);
 }
 const disc=opticalDisc();disc.position.set(.09,0,.22);object.add(disc);
 caseRim(lid,3.27,3.05,.292,edge,rail);
 mould(lid,3.24,3.005,.042,.062,.006,edge,.235,0,0,.042);
 mould(lid,3.174,2.959,.024,.052,.006,glassStock(3.174,2.959,'#f8eff6'),.302);
 albumInsert(lid,2.968,2.922,coverTexture(),.096,.286);
 caseDetails(lid,3.27,3.05,.302,plastic,edge,rail);
 const inner=albumInsert(lid,3.119,2.925,booklet(),0,.25);
 inner.rotation.y=PI;
 const pane=mould(lid,3.151,2.95,.012,.054,.003,glassStock(3.151,2.95,'#f4e9f6'),.24);
 pane.rotation.y=PI;
 return {object,hinge,disc,inner};
}
function jewelAlbum(catalog){
 const g=new T.Group(),w=2.79,h=2.49;
 const stock=polished('#35362b',.42),rim=polished('#c6be99',.23),joint=polished('#747155',.26);
 mould(g,w,h,.157,.076,.016,stock,-.022);
 mould(g,w-.071,h-.091,.031,.054,.006,joint,.063);
 // The transparent border compresses the square insert against the black tray.
 const insert=albumInsert(g,2.38,2.35,catalog,.102,.086);insert.userData.print=1;
 caseRim(g,w,h,.109,rim,stock);
 mould(g,w-.072,h-.069,.029,.052,.006,glassStock(w-.072,h-.069,'#f1ecd8'),.119);
 caseDetails(g,w,h,.133,stock,rim,joint);
 return g;
}
// The slot lies at local y=0. Its two lips straddle the moving disc in depth.
function slotDrive(){
 const back=new T.Group(),front=new T.Group();
 const aluminium=surface('#c9bdc6',.32,.68);
 const rim=surface('#d9cbd3',.24,.75);
 const dark=surface('#392f3e',.35,.55);
 const felt=surface('#120e18',.93,0);
 mould(back,4.38,.56,.115,.154,.026,dark,-.065,0,-.11);
 mould(back,4.325,.49,.045,.137,.012,aluminium,.013,0,-.105);
 mould(back,3.84,.194,.042,.082,.009,dark,.046,0,.028);
 mould(back,3.77,.144,.027,.069,.007,felt,.071,0,.018);
 mould(front,4.38,1.96,.14,.14,.021,dark,.045,0,-.98);
 mould(front,4.334,1.91,.056,.123,.012,rim,.139,0,-.978);
 mould(front,4.288,1.84,.052,.106,.012,aluminium,.179,0,-.973);
 const panel=texture(1024,410,(ctx,w,h)=>{
  // Fine directional satin grain, with the manufacturer's silk screen in the same UV space.
  const stripe=ctx.createLinearGradient(0,0,w,0);
  ['#988e9b','#ecdee9','#c4bfcc','#e5dfea','#aca6b8'].forEach((c,i)=>stripe.addColorStop(i/4,c));
  ctx.fillStyle=stripe;ctx.fillRect(0,0,w,h);
  for(let y=0;y<h;y++){
   const density=.033+.033*Math.sin(y*7.17+Math.sin(y*72.9));
   ctx.fillStyle='rgba(44,32,59,'+density+')';ctx.fillRect(0,y,w,1);
  }
  type(ctx,'PATERSON',44,79,39,'#231f2c',900);
  type(ctx,'COMPACT DISC PLAYER',46,110,15,'#3c3240',700);
 });
 const fascia=tile(front,4.18,1.68,panel,0,-.98,.207);
 fascia.material=new T.MeshStandardMaterial({map:panel,metalness:.36,roughness:.43,envMapIntensity:.53});
 mould(front,3.79,.047,.039,.017,.006,dark,.184,0,-.032);
 mould(front,3.71,.013,.017,.006,.002,rim,.211,0,-.053);
 // Recessed smoked display and physical cut-outs for the grille.
 const display=texture(512,150,(ctx,w,h)=>{
  ctx.fillStyle='#120f1b';ctx.fillRect(0,0,w,h);
  ctx.shadowColor='#cffb50';ctx.shadowBlur=12;
  type(ctx,'▶   DISC  /  01',35,96,42,'#d6ff73',700,'"Recap Latin", monospace');
  ctx.shadowBlur=0;ctx.fillStyle='#1810274a';
  for(let x=0;x<w;x+=5)ctx.fillRect(x,0,1,h);
 });
 mould(front,1.018,.348,.033,.044,.008,dark,.221,-.026,-.437);
 tile(front,.969,.29,display,-.026,-.437,.24);
 mould(front,.981,.303,.018,.03,.005,glassStock(.981,.303,'#b3acba'),.251,-.026,-.437);
 repeatedBoxes(front,[.034,.208,.012],felt,8,(pose,i)=>pose.position.set(.75+i*.053,-.437,.212));
 repeatedBoxes(front,[.009,.19,.014],rim,8,(pose,i)=>pose.position.set(.733+i*.053,-.437,.213));
 faceCylinder(front,.205,.032,dark,1.625,-.438,.22);
 edgeRing(front,.178,.012,rim,1.625,-.438,.252);
 faceCylinder(front,.154,.053,aluminium,1.625,-.438,.245);
 faceCylinder(front,.142,.024,dark,1.625,-.438,.274);
 mesh(front,new T.CircleGeometry(.069,3),surface('#fff8e7',.42,.13),1.638,-.438,.288);
 return {back,front};
}
const fxClock={value:0};
function memoryBall(multicolour=false){
 const orb=new T.Group();
 const colours={value:multicolour?1:0};
 // A soft aureole behind the solid silhouette. It can spill over the paper edge.
 const halo=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{colours},
  vertexShader:`varying vec2 disk;void main(){
   disk=uv*2.-1.;vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
   center.xy+=position.xy*vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz));
   gl_Position=projectionMatrix*center;
  }`,
  fragmentShader:`varying vec2 disk;uniform float colours;void main(){
   float r=length(disk);
   float a=.54*exp(-6.5*max(r-.50,0.))*(1.-smoothstep(.76,.99,r));
   vec3 hue=mix(vec3(1.,.51,.07),mix(vec3(1.,.34,.43),vec3(.33,.20,.98),smoothstep(-.25,.58,disk.x)),colours);
   gl_FragColor=vec4(hue,a);
   #include <colorspace_fragment>
  }`
 });
 const cloud=mesh(orb,new T.PlaneGeometry(3.68,3.68),halo,0,0,-.14);cloud.userData.excludeFromBounds=true;
 const heart=new T.ShaderMaterial({
  uniforms:{time:fxClock,colours,memory:{value:null},hasMemory:{value:0},crop:{value:new T.Vector2(1,1)}},
  vertexShader:`varying vec3 sphere;varying vec3 sight;varying vec3 viewNormal;varying vec3 viewLocal;
   void main(){sphere=normalize(position);vec4 mv=modelViewMatrix*vec4(position,1.);
    sight=-mv.xyz;viewNormal=normalMatrix*normal;
    viewLocal=sight*mat3(modelViewMatrix);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec3 sphere,sight,viewNormal,viewLocal;uniform float time,colours,hasMemory;uniform sampler2D memory;uniform vec2 crop;
   void main(){
    vec3 shell=normalize(sphere),nv=normalize(viewNormal);
    // Different depths of the luminous vapour move relative to each other as
    // the eye travels across the sphere. Each chord terminates at the rim.
    vec3 inward=-normalize(viewLocal);
    float path=clamp(-dot(shell,inward),0.,1.);
    vec3 n=shell+inward*path*.25;
    vec3 core=shell+inward*path*.93;
    vec3 rear=shell+inward*path*1.51;
    float face=clamp(dot(nv,normalize(sight)),0.,1.);
    float t=time*.12;
    // Broad, slow currents inside the light, anchored to the turning sphere.
    float drift=sin(3.1*n.y+1.8*n.x+1.25*sin(2.4*n.z-t)+t);
    float curl=sin(3.6*n.x-2.1*n.y+.9*sin(3.5*n.z+t)-t*.7);
    float mist=.53+.25*drift+.22*curl;
    vec3 gold=mix(vec3(.49,.105,.006),vec3(1.,.64,.095),mist);
    float ribbon=smoothstep(-.40,.38,n.x+.45*n.y+.29*drift);
    vec3 opal=mix(vec3(.94,.028,.21),vec3(.03,.09,.73),ribbon);
    opal=mix(opal,vec3(.58,.42,.92),.40*(1.-abs(ribbon*2.-1.)));
    vec3 body=mix(gold,mix(vec3(.99,.20,.055),opal,.82),colours);
    float inner=exp(-3.2*dot(nv.xy-vec2(-.20,.08),nv.xy-vec2(-.20,.08)))*face;
    vec3 light=mix(body,mix(vec3(1.,.93,.64),vec3(1.,.75,.87),colours),inner*(.22+.31*mist));
    // Unequal, folded paths form luminous bands at three apparent depths.
    float phase=5.6*n.y+2.8*n.x+1.9*sin(3.3*n.x-1.8*n.z-time*.30)-time*.63;
    float innerPhase=7.4*rear.z-3.6*rear.y+1.5*sin(3.5*rear.x+time*.23)+time*.41;
    float outerPhase=9.6*core.y-2.7*core.x+2.6*sin(core.z*3.8+time*.18)-time*.37;
    float taper=.5+.5*sin(3.5*n.x+2.8*n.z-.31*time);
    float thread=pow(clamp(.5+.5*cos(phase),.00001,1.),mix(6.,31.,taper)),under=pow(clamp(.5+.5*cos(innerPhase),.00001,1.),mix(5.,18.,1.-taper));
    float filament=pow(clamp(.5+.5*cos(outerPhase),.00001,1.),mix(16.,44.,.5+.5*cos(innerPhase*.48)));
    vec3 amber=vec3(.64,.17,.019),honey=vec3(1.,.86,.26);
    vec3 opalescent=mix(vec3(.94,.12,.28),vec3(.28,.055,.84),.5+.5*cos(innerPhase*.34+time*.16));
    light=mix(light,mix(amber,opalescent,colours),.38*(1.-thread)*(.4+.6*face));
    vec3 stream=mix(honey,mix(vec3(.46,.36,1.),vec3(1.,.55,.87),ribbon),colours);
    light=mix(light,stream,.57*thread+.18*under);
    light+=(.19*filament+.24*under)*mix(vec3(1.,.57,.12),vec3(.45,.32,.89),colours);
    float density=1.-smoothstep(.02,.71,length(core.xy+vec2(.18,-.14)));
    light+=mix(vec3(1.,.68,.16),vec3(.98,.17,.31),colours)*density*density*.78;
    // Two drifting layers of angular gold dust. Normalized sphere coordinates keep
    // each grain attached to the orb as the viewer tilts it.
    for(int layer=0;layer<2;layer++){
     float k=float(layer);
     float angle=(.13+.045*k)*time+.48*sin(n.y*3.+k);
     vec3 flow=mix(shell,rear,k*.78);
     flow.xz=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*flow.xz;
     vec3 grid=flow*(19.+k*8.)+vec3(.13*sin(time*.38+k),0.,k*3.);
     vec3 id=floor(grid);
     vec3 seed=fract(sin(vec3(dot(id,vec3(12.1,71.7,31.4)),dot(id,vec3(54.3,17.1,62.7)),dot(id,vec3(83.2,49.7,15.1))))*4375.1);
     vec3 delta=abs(fract(grid)-(.25+.50*seed));
     float dust=(1.-smoothstep(.045,.28,length(delta*vec3(.86,1.14,.90))))*smoothstep(.28,.77,seed.y);
     float twinkle=.40+.60*pow(clamp(.5+.5*sin(time*(1.0+seed.y)+seed.z*31.),.00001,1.),3.);
     light=mix(light,mix(vec3(1.,.94,.60),vec3(1.,.85,.92),colours),dust*twinkle*.93);
     light+=vec3(.66,.38,.08)*dust*twinkle;
    }
    if(hasMemory>.5){
     vec2 at=.5+(.44*nv.xy+.04*n.xy)*crop;
     float luma=dot(texture2D(memory,at).rgb,vec3(.2126,.7152,.0722));
     float fade=1.-smoothstep(.38,.94,length(nv.xy));
     light*=1.-.46*fade*(1.-sqrt(max(.0,luma)));
    }
    float rim=1.-smoothstep(.03,.39,face);
    vec3 warm=mix(vec3(1.,.82,.28),vec3(1.,.62,.85),colours);
    float limb=pow(clamp(1.-face,0.,1.),2.);
    light*=.69+.31*smoothstep(0.,.72,face);
    light+=warm*(.34*rim+.62*limb);
    // A curved softbox glint gives the glow a readable exterior surface.
    vec3 reflected=reflect(-normalize(sight),nv);
    vec2 softbox=(reflected.xy-vec2(-.56,.55))*vec2(3.6,8.);
    float sheen=exp(-dot(softbox,softbox))*smoothstep(.05,.52,reflected.z);
    light+=vec3(1.,.91,.87)*(.52*sheen+.14*pow(max(0.,dot(nv,normalize(vec3(-.5,.62,.5)))),19.));
    gl_FragColor=vec4(light,1.);
    #include <colorspace_fragment>
   }`
 });
 mesh(orb,new T.SphereGeometry(.99,64,40),heart);
 orb.userData.setMemory=map=>{
  heart.uniforms.memory.value=map;heart.uniforms.hasMemory.value=map?1:0;
  if(map)heart.uniforms.crop.value.copy(map.repeat);
 };
 return orb;
}
function studioLights(scene,environment){
 scene.environment=environment;
 scene.add(new T.HemisphereLight(0xfff9ef,0x777091,.52));
 const key=new T.DirectionalLight(0xfff1db,1.86);
 key.position.set(-2.55,3.85,6.4).normalize().multiplyScalar(1800);
 key.castShadow=true;
 key.shadow.mapSize.set(512,512);
 key.shadow.normalBias=1.05;
 key.shadow.bias=-.0003;
 key.shadow.radius=2.9;
 scene.add(key);
 const fill=new T.DirectionalLight(0xdceaff,.76);fill.position.set(4.4,.9,3.7);scene.add(fill);
 const rim=new T.DirectionalLight(0xffdbdc,1.72);rim.position.set(1.,3.4,-4.5);scene.add(rim);
 return key;
}
function studioEnvironment(renderer){
 // Neutral strip boxes generate material reflections. Spectral CD colour is calculated separately.
 const studio=new T.Scene();studio.background=new T.Color('#383642');
 const panels=[
   [[-3.6,3.0,3.0],[2.4,4.7],3.45,0xfff5e5],
   [[4.1,.9,2.2],[1.05,5.5],3.2,0xddeaff],
   [[.5,4.2,-2.0],[6.0,2.0],2.7,0xffebe4],
   [[.7,-1.7,4.0],[3.6,.75],1.35,0xd1d0e0]
 ];
 for(const [pos,size,power,tint] of panels){
   const light=mesh(studio,new T.PlaneGeometry(...size),new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(power),side:T.DoubleSide}),...pos);light.lookAt(0,0,0);
 }
 const pmrem=new T.PMREMGenerator(renderer),target=pmrem.fromScene(studio,.04,.1,20);
 pmrem.dispose();studio.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});return target;
}
export function makeDisplay(renderer){
 const environment=studioEnvironment(renderer);
 const catalog=new T.TextureLoader().load(new URL('./art/easy-ride.webp',import.meta.url).href);catalog.colorSpace=T.SRGBColorSpace;
 const jewel=cdCase();
 // One colour-managed texture per photograph, shared by the single print and the group.
 const loader=new T.TextureLoader(),photographs={};
 for(const [n,path] of Object.entries(printMaps)){
   const photo=loader.load(new URL(path,import.meta.url).href);
   photo.colorSpace=T.SRGBColorSpace;
   photo.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
   photographs[n]=photo;
 }
 const markerAtlas=new T.TextureLoader().load(new URL(artworkURL('./art/track-lettering.webp'),import.meta.url).href);
 markerAtlas.colorSpace=T.SRGBColorSpace;markerAtlas.anisotropy=4;
 const stock=surface(paper,.84,.01);
 const backing=surface('#312932',.64,.03);
 backing.side=T.BackSide;
 const pearl=new T.MeshPhysicalMaterial({color:'#fffdfa',roughness:.25,metalness:.06,
   clearcoat:.9,clearcoatRoughness:.13,iridescence:.95,iridescenceIOR:1.38,iridescenceThicknessRange:[160,390]});
 // Sheet-space coordinates join the rails; their view-space normals move the reflection.
 pearl.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec2 sheetCoord; varying vec2 vSheet;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSheet=sheetCoord;');
   shader.fragmentShader='varying vec2 vSheet;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
     vec3 refl=reflect(-eye,normalize(normal));
     float band=dot(vSheet,vec2(2.2,1.6))+dot(refl,vec3(4.,2.,.6));
     vec3 nacre=.5+.5*cos(band+vec3(.25,2.35,4.45));
     float glint=pow(clamp(.5+.5*cos(band*.85),.00001,1.),4.);
     vec3 fibre=mix(vec3(.91,.90,.87),.36+.64*nacre,.26+.42*glint);
     outgoingLight=fibre*(.56+.44*min(outgoingLight,vec3(1.12)))+.05*glint;
     #include <opaque_fragment>`);
 };
 // An embossed staggered dot matrix in local sheet coordinates stays on the stock
 // as the print turns. Derivatives fade it smoothly below pixel resolution.
 const spill={value:new T.Vector4()},spillColour={value:new T.Color()};
 const emitterPosition=new T.Vector3(),emitterScale=new T.Vector3();
 function lightPaper(emitter,multicolour){
  if(!emitter){spill.value.w=0;return}
  emitter.getWorldPosition(emitterPosition);emitter.getWorldScale(emitterScale);
  spill.value.set(emitterPosition.x,emitterPosition.y,emitterPosition.z,emitterScale.x);
  spillColour.value.set(multicolour?'#ff6599':'#ffb73b');
 }
 function bounceLight(shader){
   shader.uniforms.spill=spill;shader.uniforms.spillColour=spillColour;
   shader.vertexShader='varying vec3 paperWorld;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n paperWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
   shader.fragmentShader=`
     varying vec3 paperWorld;
     uniform vec4 spill;
     uniform vec3 spillColour;
     vec3 bounce(vec3 colour){
       if(spill.w<=0.)return colour;
       vec3 offset=(paperWorld-spill.xyz)/spill.w;
       float power=exp(-.52*max(dot(offset,offset)-1.,0.));
       return colour*(1.-.20*power)+spillColour*(.54*power);
     }
   `+shader.fragmentShader;
 }
 for(const mat of [stock,pearl]){
  const original=mat.onBeforeCompile;
  mat.onBeforeCompile=function(shader,renderer){
   original.call(this,shader,renderer);
   bounceLight(shader);
   shader.uniforms.markerInk={value:markerAtlas};
   shader.vertexShader='attribute float sheetNumber; varying float inkRow;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n inkRow=sheetNumber;');
   shader.fragmentShader='uniform sampler2D markerInk; varying float inkRow;\n'+shader.fragmentShader;
   if(mat===stock){
    shader.vertexShader='attribute vec2 sheetCoord; varying vec2 vSheet;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSheet=sheetCoord;');
    shader.fragmentShader='varying vec2 vSheet;\n'+shader.fragmentShader;
   }
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 cell=vSheet*43.;cell.x+=.5*mod(floor(cell.y),2.);
    vec2 p=fract(cell)-.5;float aa=max(fwidth(vSheet.x),fwidth(vSheet.y))*43.;
    float pit=1.-smoothstep(.11,.30+aa*.20,length(p));
    float lip=1.-smoothstep(.07,.23+aa*.20,length(p-vec2(.09,-.11)));
    outgoingLight*=1.+(.09*lip-.16*pit)*(1.-smoothstep(.48,1.05,aa));
    float fibreNoise=fract(sin(dot(floor(vSheet*635.),vec2(43.23,27.51)))*256.61);
    outgoingLight=bounce(outgoingLight*(.977+.038*fibreNoise));
    vec2 label=(vSheet-vec2(-.795,-.97))/vec2(1.59,.30);
    if(all(greaterThanEqual(label,vec2(0.)))&&all(lessThanEqual(label,vec2(1.)))){
     vec4 ink=texture2D(markerInk,vec2(label.x,(6.-inkRow+label.y)/5.));outgoingLight=mix(outgoingLight,ink.rgb,ink.a);
    }
    #include <opaque_fragment>`);
  };
 }
 function print(n){
   const g=new T.Group();
   if(n===1)return jewelAlbum(catalog);
   // The stock, raised border and recessed emulsion remain separate meshes.
   const finish=n===6?pearl:stock;
   // Cut a real aperture in the stock. No paper face sits behind the emulsion.
   const frame=outline(1.762,2.162,.038);
   const hole=new T.Path();hole.moveTo(-.79,-.605);hole.lineTo(-.79,.945);hole.lineTo(.79,.945);hole.lineTo(.79,-.605);hole.closePath();frame.holes.push(hole);
   const sheet=new T.ExtrudeGeometry(frame,{depth:.022,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2});
   sheet.translate(0,0,-.011);
   const vertex=sheet.attributes.position,coords=[];
   for(let i=0;i<vertex.count;i++)coords.push(vertex.getX(i),vertex.getY(i));
   sheet.setAttribute('sheetCoord',new T.Float32BufferAttribute(coords,2));
   sheet.setAttribute('sheetNumber',new T.Float32BufferAttribute(new Float32Array(vertex.count).fill(n),1));
   mesh(g,sheet,finish).receiveShadow=true;
   // A sealed dark reverse sits behind the emulsion. It shows on the turning edge.
   mesh(g,new T.PlaneGeometry(1.594,1.564),backing,0,.17,-.009);
   const coat=new T.MeshPhysicalMaterial({map:photographs[n],roughness:.43,
     clearcoat:1,clearcoatRoughness:.14,metalness:0,envMapIntensity:.30});
   coat.onBeforeCompile=shader=>{
    bounceLight(shader);
    shader.uniforms.filmWear={value:caseWear};
    shader.uniforms.printDensity={value:photographs[n]?1:0};
    shader.fragmentShader='uniform float printDensity; uniform sampler2D filmWear;\n'+shader.fragmentShader;
    shader.vertexShader='varying vec2 filmUv;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n filmUv=uv;');
    shader.fragmentShader='varying vec2 filmUv;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
      vec3 ray=reflect(-eye,normalize(normal));
      float pane=dot(filmUv-.5,vec2(.86,.58))+dot(ray.xy,vec2(.90,.42));
      float sheen=exp(-26.*(pane-.11)*(pane-.11));
      float line=1.-smoothstep(.015,.051,abs(pane-.265));
      vec2 edge=min(filmUv,1.-filmUv);
      float seal=.82+.18*smoothstep(0.,.013,min(edge.x,edge.y));
      float grazing=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
      vec3 printLayer=mix(diffuseColor.rgb,min(outgoingLight,vec3(1.25)),mix(.43,.26,printDensity))*seal;
      outgoingLight=bounce(printLayer)+vec3(.85,.94,1.)*(.113*sheen+.028*line+.16*grazing)*mix(1.,.38,printDensity);
      float scuff=smoothstep(.030,.52,texture2D(filmWear,filmUv).r);
      outgoingLight+=vec3(.91,.88,.89)*scuff*(.145+.65*sheen);
      #include <opaque_fragment>`);
   };
   const img=mesh(g,new T.PlaneGeometry(1.58,1.55),coat,0,.17,.006);
   img.receiveShadow=true;
   img.userData.print=n;
   return g;
 }
 function composition(n){
   const g=new T.Group(),photo=print(n);g.add(photo);
   if(n===1){photo.rotation.set(-.055,-.17,.075);return g}
   const prop=({2:speaker,3:carousel,4:wing,5:memoryBall})[n]();g.add(prop);
   if(n===5)prop.userData.setMemory(photographs[5]);
   // Keep each cluster on two distinct depth planes. The full wing sits over the lower paper margin.
   const layouts={
     2:{photo:[.14,-.11,.93,.215,1.52],prop:[-.88,1.64,-.70,.13,.23,-.10,.86]},
     3:{photo:[-.14,.065,.88,-.20,1.55],prop:[1.60,-.40,2.13,.12,-.24,.06,.66]},
     4:{photo:[-.095,.12,.09,.17,1.50],prop:[.77,-.30,1.11,.21,-.18,-.46,.86]},
     5:{photo:[-.08,-.07,.92,-.20,1.55],prop:[1.20,1.12,1.94,.17,.19,.18,.77]}
   };
   const a=layouts[n].photo,b=layouts[n].prop;
   photo.position.set(...a.slice(0,3));photo.rotation.set(-.035,.085,a[3]);photo.scale.setScalar(a[4]);
   prop.position.set(...b.slice(0,3));prop.rotation.set(...b.slice(3,6));prop.scale.setScalar(b[6]);
   return g;
 }
 const pages=Array.from({length:5},(_,i)=>composition(i+1)),stack=new T.Group();
 const stacked=Array.from({length:6},(_,i)=>{const m=print(i+1);stack.add(m);return m});
 const orb=memoryBall(true);
 orb.userData.setMemory(photographs[6]);
 return {jewel,pages,stack,stacked,drive:slotDrive(),lightPaper,orb,setTime:seconds=>{fxClock.value=seconds},lights:scene=>studioLights(scene,environment.texture)};
}
