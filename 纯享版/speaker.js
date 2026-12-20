import * as T from './vendor/three.module.js';
import {mesh,group,box,tube,surface,texture,outline,mould} from './model-parts.js?v=11.1';

// Seamless pebbled rubber, with the recesses kept matte under the studio lights.
function rubber(){
 const grain=texture(256,256,(ctx,w,h)=>{
   let seed=27;
   function random(){seed=seed*16807%2147483647;return seed/2147483647}
   const cells=20,sites=Array.from({length:cells*cells},()=>[random(),random()]);
   const pixels=ctx.createImageData(w,h);
   for(let i=0;i<w*h;i++){
     const x=i%w*cells/w,y=Math.floor(i/w)*cells/h;
     let near=3,second=3;
     for(let v=Math.floor(y)-1;v<=Math.floor(y)+1;v++){
       for(let u=Math.floor(x)-1;u<=Math.floor(x)+1;u++){
         const site=sites[((v+cells)%cells)*cells+(u+cells)%cells];
         const d=(u+site[0]-x)**2+(v+site[1]-y)**2;
         if(d<near){second=near;near=d}else if(d<second)second=d;
       }
     }
     const value=48+137*Math.min(1,Math.sqrt(second-near)*1.65)+random()*34;
     pixels.data.set([value,value,value,255],i*4);
   }
   ctx.putImageData(pixels,0,0);
 });
 grain.colorSpace=T.NoColorSpace;
 grain.wrapS=grain.wrapT=T.RepeatWrapping;
 grain.repeat.set(2.1,2.1);
 return new T.MeshStandardMaterial({color:0x252528,bumpMap:grain,bumpScale:.0062,roughness:.69});
}

function wovenGrille(){
 // One tile contains four interlaced warp/weft crossings. Mipmaps filter the
 // weave as the speaker rotates away from the camera.
 const weave=texture(64,64,(ctx,w,h)=>{
   ctx.fillStyle='#090809';ctx.fillRect(0,0,w,h);
   for(let direction=0;direction<2;direction++){
     ctx.save();
     if(direction)ctx.transform(0,1,1,0,0,0);
     for(let row=0;row<2;row++){
       const y=row*32+16;
       for(let col=-1;col<3;col++){
         const x=col*32+16;
         const high=(row+col+direction)%2===0;
         const length=high?22:9;
         const glint=ctx.createLinearGradient(0,y-6,0,y+6);
         glint.addColorStop(0,'#292726');
         glint.addColorStop(.33,high?'#b6b2a2':'#6e6b65');
         glint.addColorStop(.63,high?'#71716c':'#413e3a');
         glint.addColorStop(1,'#2a2828');
         ctx.fillStyle=glint;
         ctx.fillRect(x-length,y-6,length*2,12);
       }
     }
     ctx.restore();
   }
 });
 weave.wrapS=weave.wrapT=T.RepeatWrapping;
 weave.repeat.set(32,14);
 const mat=new T.MeshStandardMaterial({map:weave,bumpMap:weave,bumpScale:.0035,roughness:.43,metalness:.42});
 const geometry=new T.ShapeGeometry(outline(2.622,1.115,.19),10);
 const p=geometry.attributes.position,uv=geometry.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/2.622+.5,p.getY(i)/1.115+.5);
 return {geometry,mat};
}

// Raised brass script, independent of the brushed control knob.
function nameplate(parent){
 const strokes=[
   [[0,12],[6,17],[11,33],[17,55],[22,63],[23,36],[22,11],[32,38],[47,65],[45,44],[39,15],[42,10],[51,16]],
   [[3,42],[4,49],[10,54],[20,52],[29,53]],
   [[73,35],[66,40],[57,36],[50,23],[50,13],[55,10],[64,16],[75,36],[68,14],[71,11],[81,17]],
   [[79,13],[88,39],[87,34],[97,40],[100,37],[96,30]],
   [[97,17],[111,38],[114,42],[115,35],[122,20],[118,12],[109,10],[104,14],[111,15],[124,20],[134,32],[147,60],[145,65],[138,58],[128,14],[137,28],[146,36],[151,33],[146,14],[149,11],[157,17]],
   [[181,35],[174,39],[166,36],[158,25],[157,14],[162,10],[170,16],[182,37],[176,14],[180,11],[190,20],[202,42],[208,61],[204,64],[197,56],[187,19],[189,12],[196,12],[209,28],[220,51],[222,65],[215,62],[206,37],[202,16],[205,11],[216,17],[222,25]]
 ];
 // Sweep a shallow crown and rolled shoulders along each pen stroke. The
 // broad front keeps a continuous reflection at the phone's display scale.
 const section=[
  [-1,-.7,-1,0],[-1,.04,-1,.06],[-.91,.32,-.79,.61],
  [-.71,.48,-.26,.97],[0,.55,0,1],[.71,.48,.26,.97],
  [.91,.32,.79,.61],[1,.04,1,.06],[1,-.7,1,0]
 ];
 const positions=[],normals=[],indices=[],stride=section.length;
 const halfWidth=.0195;
 for(const stroke of strokes){
   const path=new T.CatmullRomCurve3(stroke.map(([x,y])=>new T.Vector3((x-111)*.00525,(y-34)*.00525,0)));
   const steps=stroke.length*5,base=positions.length/3;
   for(let i=0;i<=steps;i++){
     const p=path.getPoint(i/steps),t=path.getTangent(i/steps);
     for(let j=0;j<stride;j++){
       const [w,h,u,v]=section[j],k=positions.length/3;
       positions.push(p.x+t.y*w*halfWidth,p.y-t.x*w*halfWidth,h*halfWidth);
       normals.push(t.y*u+p.x*.74*v,-t.x*u+p.y*.6*v,v);
       if(i&&j)indices.push(k-stride-1,k-stride,k,k-stride-1,k,k-1);
     }
   }
   // Flat cut ends have independent normals, keeping the bevel crisp.
   for(const end of [0,1]){
     const cap=positions.length/3,t=path.getTangent(end).multiplyScalar(end?1:-1);
     for(let j=0;j<stride;j++){
       const k=3*(base+end*steps*stride+j);
       positions.push(positions[k],positions[k+1],positions[k+2]);
       normals.push(t.x,t.y,0);
       if(j>=2){
         if(end)indices.push(cap,cap+j-1,cap+j);
         else indices.push(cap,cap+j,cap+j-1);
       }
     }
   }
 }
 const lettering=new T.BufferGeometry();
 lettering.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 lettering.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 lettering.setIndex(indices);
 const backing=mesh(parent,lettering,surface('#241709',.6,.25),0,-.008,.45);
 backing.scale.set(1.006,1.025,1);
 const metal=new T.MeshStandardMaterial({
   color:0xffda93,metalness:.97,roughness:.21,envMapIntensity:.69
 });
 mesh(parent,lettering,metal,0,0,.468);
}

export function speaker(){
 const body=new T.Group(),leather=rubber();
 const seam=surface('#100f12',.52),lip=surface('#393839',.41,.12);
 const brass=surface('#e6bd79',.31,.72);
 mould(body,2.9,1.38,.833,.294,.069,leather,0);
 const grille=wovenGrille();
 for(const side of [1,-1]){
   const end=group(body,0,0,side*.382);
   if(side<0)end.rotation.y=Math.PI;
   mould(end,2.86,1.34,.065,.268,.014,seam,.012,0,0,.094);
   mould(end,2.81,1.298,.078,.254,.018,leather,.028,0,0,.082);
   mould(end,2.676,1.17,.038,.216,.007,lip,.057,0,0,.032);
   mesh(end,grille.geometry,grille.mat,0,0,.054);
 }
 nameplate(body);
 const control=group(body,0,.687,0);
 tube(control,.202,.208,.028,seam);
 tube(control,.173,.182,.043,brass,0,.027);
 tube(control,.159,.159,.003,surface('#d6a75a',.46,.6),0,.05);
 box(control,.13,.008,.018,brass,0,.054);
 box(control,.018,.008,.13,brass,0,.054);
 tube(control,.079,.085,.019,seam,-.91,.001);
 tube(control,.065,.065,.014,lip,-.91,.013);
 const meter=mould(body,.51,.152,.02,.05,.005,seam,.0,.875,.69);
 meter.rotation.x=-Math.PI/2;
 const segments=new T.InstancedMesh(new T.BoxGeometry(.024,.006,.078),new T.MeshStandardMaterial({roughness:.32}),10);
 for(let i=0;i<10;i++){
   segments.setMatrixAt(i,new T.Matrix4().makeTranslation(.682+i*.043,.702,0));
   segments.setColorAt(i,new T.Color(i<7?'#ff4935':'#452629'));
 }
 body.add(segments);
 for(const x of [-.92,.92]){
   const foot=mould(body,.56,.28,.033,.074,.012,seam,0,x,-.691);
   foot.rotation.x=Math.PI/2;
 }
 const socket=mould(body,.246,.103,.027,.051,.006,seam,0,1.45,0);
 socket.rotation.y=Math.PI/2;
 box(body,.008,.016,.147,lip,1.466,0,0);
 return body;
}
