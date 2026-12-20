// Use the projections of the real models on phones that can only display the baked renders.
import {artworkURL} from './opening.js?v=11.15';
let layouts,wear;
function image(url){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=artworkURL(url)})}
function polygon(path,corners){
 path.moveTo(...corners[0]);
 corners.slice(1).forEach(p=>path.lineTo(...p));
 path.closePath();
}
// Invert the plane-to-screen homography so an imported square meets all four
// printed edges even on phones using the perspective scene's still render.
function projectPhoto(picture,quadrilateral,gloss){
 const [a,b,c,d]=quadrilateral.map(([x,y])=>[x*720,y*720]);
 const dx1=b[0]-c[0],dx2=d[0]-c[0],dy1=b[1]-c[1],dy2=d[1]-c[1];
 const sx=a[0]-b[0]+c[0]-d[0],sy=a[1]-b[1]+c[1]-d[1],det=dx1*dy2-dx2*dy1;
 const g=(sx*dy2-dx2*sy)/det,h=(dx1*sy-sx*dy1)/det;
 const H=new DOMMatrix([b[0]*(1+g)-a[0],b[1]*(1+g)-a[1],0,g,
  d[0]*(1+h)-a[0],d[1]*(1+h)-a[1],0,h,0,0,1,0,a[0],a[1],0,1]).inverse();
 const image=document.createElement('canvas');image.width=image.height=720;
 const ctx=image.getContext('2d',{willReadFrequently:true}),side=Math.min(picture.naturalWidth,picture.naturalHeight);
 ctx.drawImage(picture,(picture.naturalWidth-side)/2,(picture.naturalHeight-side)/2,side,side,0,0,720,720);
 if(gloss){
  ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.50;ctx.drawImage(gloss,0,0,720,720);ctx.restore();
  const strip=ctx.createLinearGradient(0,720,720,0);
  for(const [at,alpha] of [[0,0],[.34,0],[.50,.16],[.64,.03],[1,0]])strip.addColorStop(at,'rgba(235,245,255,'+alpha+')');
  ctx.fillStyle=strip;ctx.fillRect(0,0,720,720);
 }
 const source=ctx.getImageData(0,0,720,720).data,target=ctx.createImageData(720,720);
 const xs=[a,b,c,d].map(p=>p[0]),ys=[a,b,c,d].map(p=>p[1]);
 const left=Math.max(0,Math.floor(Math.min(...xs))),top=Math.max(0,Math.floor(Math.min(...ys)));
 const right=Math.min(720,Math.ceil(Math.max(...xs))),bottom=Math.min(720,Math.ceil(Math.max(...ys)));
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
  const px=x+.5,py=y+.5,weight=H.m14*px+H.m24*py+H.m44;
  const u=(H.m11*px+H.m21*py+H.m41)/weight,v=(H.m12*px+H.m22*py+H.m42)/weight;
  if(u<0||v<0||u>1||v>1)continue;
  const src=4*(Math.min(719,Math.floor(v*720))*720+Math.min(719,Math.floor(u*720))),out=4*(y*720+x);
  for(let i=0;i<4;i++)target.data[out+i]=source[src+i];
 }
 ctx.putImageData(target,0,0);return image;
}
// The same softly feathered memory appears in the baked renderer inside the emitting body.
function memoryInset(picture){
 const c=document.createElement('canvas');c.width=c.height=192;
 const g=c.getContext('2d'),size=Math.min(picture.naturalWidth,picture.naturalHeight);
 g.filter='grayscale(1)';g.drawImage(picture,(picture.naturalWidth-size)/2,(picture.naturalHeight-size)/2,size,size,0,0,192,192);g.filter='none';
 const edge=g.createRadialGradient(96,96,36,96,96,90);edge.addColorStop(0,'#000');edge.addColorStop(1,'transparent');
 g.globalCompositeOperation='destination-in';g.fillStyle=edge;g.fillRect(0,0,192,192);
 return c;
}
function insetAt(g,picture,x,y,r){
 g.save();g.globalCompositeOperation='multiply';g.globalAlpha=.30;
 g.drawImage(memoryInset(picture),x-r,y-r,2*r,2*r);g.restore();
}
export async function compositePrints(page,photos){
 layouts??=fetch(artworkURL('./art/photo-layout.json')).then(r=>r.json());
 const cards=(await layouts)[page]||[];
 const base=await image('art/still-'+page+'.webp');
 const canvas=document.createElement('canvas');canvas.width=canvas.height=720;
 const g=canvas.getContext('2d');g.drawImage(base,0,0,720,720);g.scale(720,720);
 for(const [i,card] of cards.entries()){
   if(!photos[card.track])continue;
   const picture=await image(photos[card.track]);g.save();
   for(const above of cards.slice(i+1)){const mask=new Path2D();mask.rect(0,0,1,1);polygon(mask,above.border);g.clip(mask,'evenodd')}
   g.drawImage(projectPhoto(picture,card.face,card.track>1?await (wear??=image('art/acrylic-004.webp')):null),0,0,1,1);g.restore();
 }
 const foreground={4:'art/speaker-front.webp',5:'art/carousel-front.webp',6:'art/wing-front.webp',7:'art/gold-front.webp'};
 if(foreground[page]&&photos[page-2]){
  const front=await image(foreground[page]);
  const face=new Path2D();polygon(face,cards[0].face);
  g.save();g.clip(face);g.drawImage(front,0,0,1,1);g.restore();
  if(page===7)insetAt(g,await image(photos[5]),0.74722,0.31528,0.16250);
 }
 return canvas.toDataURL('image/webp',.94);
}
