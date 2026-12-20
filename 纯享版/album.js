import {poseSettings} from './pose-settings.js?v=9.9';
import {burstConfetti} from './confetti.js?v=11.3';
import {mountTilt} from './tilt.js?v=9.3';
import {prepareAlbum} from './startup.js?v=11.12';
import {albumMusic,sceneSong,createSoundtrack} from './soundtrack.js?v=11.12';
import {artworkURL,entranceDuration,printMaps} from './opening.js?v=11.15';
import {mountFlowField} from './flow-field.js?v=11.16';
import {fadeCopy,revealCopy} from './scene-copy.js?v=10.2';
import {story} from './story-data.js?v=11.14';

const $=id=>document.getElementById(id),drawer=$('drawer'),stage=$('stage'),copy=$('copy');
// On the Home Screen the title and date share the player's safe-area grid.
if(document.documentElement.classList.contains('home-screen'))
 $('stageWrap').before(document.querySelector('.event-poster'));
// Enable a specific occasion here only when the album design calls for a toast.
const toastScenes=new Set();
let toastTimer;
function clearToast(){
 clearTimeout(toastTimer);$('toast').hidden=true;$('toast').textContent='';
}
function showToast(scene,text){
 if(!toastScenes.has(scene))return;
 clearToast();$('toast').textContent=text;$('toast').hidden=false;
 toastTimer=setTimeout(clearToast,2600);
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
// The stage and music use fixed scene IDs. All navigation follows this sequence.
const first=0,trackList=1,rewind=2,memory=9,finale=13;
const pages=new Map([
 [first,{menu:'百德新街二周目'}],
 [trackList,{menu:'曲目表',title:'百德新街二周目',meta:'製作人 GET　／　發行商 GEE',lines:[story.sleeveNote]}],
 [rewind,{}],
 ...story.tracks.map(t=>[t.track+2,{menu:'0'+t.track+'　'+t.title,title:t.title,meta:'TRACK 0'+t.track+'　／　'+t.date,lines:t.lines}]),
 [memory,{menu:'猿糞',title:'猿糞真係好神奇',meta:'12.19　／　第二屆群聚',lines:story.memory}],
 [finale,{menu:'06　炫彩記憶球'}]
]);
const order=[...pages.keys()];
$('albumNote').textContent=story.sleeveNote;
const poses=poseSettings();
const songs=[];
const music=createSoundtrack(state=>{$('sound').hidden=!state});
function cuePage(n,duration){
 const track=sceneSong(n);
 music?.cue(songs[track]||null,duration);
}
const dateLabels=[];
for(let day=Date.UTC(2026,11,19);day>=Date.UTC(2026,7,10);day-=86400000){
 const iso=new Date(day).toISOString();dateLabels.push(iso.slice(5,7)+'.'+iso.slice(8,10));
}
function dateColumn(){
 const window=document.createElement('span'),strip=document.createElement('span');
 const current=document.createElement('b'),next=document.createElement('b');
 for(const row of [current,next])row.append(document.createElement('span'),document.createElement('span'));
 window.className='date-column';strip.append(current,next);window.append(strip);
 return {window,strip,current,next};
}
const month=dateColumn(),dayNumber=dateColumn();
$('dates').replaceChildren(month.window,'.',dayNumber.window);
function roll(column,current,next,fraction){
 for(const [row,value] of [[column.current,current],[column.next,next]]){
  if(row.textContent!==value){row.firstChild.textContent=value[0];row.lastChild.textContent=value[1]}
 }
 // Rotate two complete faces of a drum; neither glyph crosses a clipping edge.
 const angle=fraction*Math.PI/2,up=Math.cos(angle),down=Math.sin(angle);
 column.current.style.transform='translateY('+(-.49*down)+'em) scaleY('+up+')';
 column.next.style.transform='translateY('+(.49*up)+'em) scaleY('+down+')';
 column.current.style.opacity=up;column.next.style.opacity=down;
}
// Give each of the four month boundaries a readable roll inside the short rewind.
const stops=[0];
for(let i=1;i<dateLabels.length;i++){
 const sameMonth=dateLabels[i].slice(0,2)===dateLabels[i-1].slice(0,2);
 stops.push(stops[i-1]+(sameMonth?1:7));
}
function dateAt(progress){
 const position=progress*stops.at(-1);
 const index=Math.max(0,stops.findIndex((end,i)=>i===stops.length-1||end<=position&&stops[i+1]>position));
 const fraction=index===stops.length-1?0:(position-stops[index])/(stops[index+1]-stops[index]);
 const [m,d]=dateLabels[index].split('.');
 const [nextM,nextD]=dateLabels[Math.min(index+1,dateLabels.length-1)].split('.');
 roll(month,m,nextM,m===nextM?0:fraction);roll(dayNumber,d,nextD,fraction);
}
let page=-1,epoch=0,busy=false,showing=true,clock=0,prevTime=0,controller=null;
let finaleBurstPending=false;
let dateStart=null,dateFade=null;
const accents=['999+','磁帶基','啊姨死爹嚕喲～','22 隻雞翼唔使囉。','金色記憶球'];
function para(text){
 const el=document.createElement('p');
 text.split('**').forEach((part,i)=>{
  if(i%2){const strong=document.createElement('strong');strong.textContent=part;el.append(strong);return}
  const accent=accents.find(word=>part.includes(word));
  if(!accent){el.append(part);return}
  const at=part.indexOf(accent),mark=document.createElement('mark');mark.textContent=accent;
  el.append(part.slice(0,at),mark,part.slice(at+accent.length));
 });return el;
}
function heading(item,n){
 const h=$('title');h.replaceChildren();
 const lead=({1:'百德新街',6:'18',7:'濕趴',9:'猿糞'})[n];
 if(!lead){h.textContent=item.title;return}
 const span=document.createElement('span');span.textContent=lead;h.append(span,item.title.slice(lead.length));
}
function textAt(n){
 if(n===first)return document.querySelector('.event-poster');
 if(n===rewind)return $('dateReel');
 if(n===finale)return $('result');
 return copy;
}
function setPage(n,from=-1){
 if(page===2)music?.stopRewind();
 if(sharing.open&&n!==13)cancelShare();
 if(from===finale&&n===first)controller?.fadeResult?.();
 const fadingDate=from===2&&n!==2&&!reduced&&$('dateReel').style.visibility==='visible';
 dateFade?.cancel();dateFade=null;
 document.querySelector('.finale-confetti')?.remove();
 finaleBurstPending=n===finale&&!reduced;
 clearToast();
 epoch++;busy=false;clock=0;prevTime=performance.now();
 cuePage(n,n===2?1120:from<0?0:entranceDuration(n));
 page=n;document.body.dataset.page=n;
 document.body.classList.toggle('finale',n===finale);
 document.body.classList.toggle('hero',n<3);
 $('result').hidden=n!==finale;
 $('dateReel').hidden=n!==2&&!fadingDate;
 if(fadingDate){
  dateFade=$('dateReel').animate([{opacity:1},{opacity:0}],{duration:340,easing:'cubic-bezier(.68,0,.32,1)',fill:'forwards'});
  dateFade.finished.then(()=>{if(page!==2)$('dateReel').hidden=true},()=>{});
 }
 $('menu').hidden=n===finale;
 $('player').style.setProperty('--percent',((order.indexOf(n)+1)/order.length*100)+'%');
 $('advance').disabled=true;
 if(n===2){dateStart=null;$('dateReel').style.visibility='hidden';dateAt(0)}
 const item=pages.get(n);
 if(item.lines){
  heading(item,n);$('meta').textContent=item.meta;
  $('lines').replaceChildren(...item.lines.map(para));$('media').replaceChildren();
 }
 controller?.setLayoutPage?.(n);
 controller.setPage(n,from);
 window.scrollTo(0,0);
 revealCopy(n===2?null:textAt(n));
}
function afterTextExit(action,destination){
 if(busy)return;
 const text=page===2?null:textAt(page);
 const fade=fadeCopy(text,page===13?360:210);
 const exit=fade?(page===13?360:210):0;
 const entrance=reduced?0:entranceDuration(destination);
 if(destination!==2&&destination!==undefined)cuePage(destination,exit+entrance);
 busy=true;syncAdvance();const stamp=epoch;
 Promise.resolve(fade?.finished).then(()=>{
  if(epoch!==stamp)return;
  busy=false;action();
 }).finally(()=>{fade?.cancel();if(epoch===stamp)busy=false});
}
function navigate(n){
 if(!pages.has(n)||busy||n===page)return;
 afterTextExit(()=>setPage(n,page),n);
}

function ready(){
 return showing&&!busy&&!drawer.open&&!sharing.open&&!!controller?.entryComplete();
}
function canAdvance(){return pages.has(page)&&page!==finale&&page!==rewind&&ready()}
function syncAdvance(){
 const disabled=!canAdvance();
 if($('advance').disabled!==disabled)$('advance').disabled=disabled;
}
function advance(){
 if(canAdvance())navigate(order[order.indexOf(page)+1]);
}
function previous(){
 if(page===first||page===rewind||!ready())return;
 const index=order.indexOf(page);
 // The date rewind plays forward automatically, so a back swipe skips it.
 const back=order[index-1];
 navigate(back===rewind?order[index-2]:back);
}
$('advance').onclick=advance;
$('restart').onclick=()=>navigate(first);
const sharing=$('sharing');
const shareURL=new URL('./',location.href).href;
let sharingNow=false;
function cancelShare(){
 if(sharing.open)sharing.close();
 $('shareURL').value='';
}
async function openShare(){
 if(page!==finale||busy||sharingNow)return;
 sharingNow=true;
 const data={url:shareURL,title:document.title};
 try{
  if(navigator.share&&(!navigator.canShare||navigator.canShare(data))){
   await navigator.share(data);
   cancelShare();return;
  }
  if(navigator.clipboard?.writeText){
   await navigator.clipboard.writeText(shareURL);
   if(page===finale)shareStatus('已複製純享版連結','',shareURL);
   return;
  }
 }catch(error){
  if(error.name==='AbortError')return;
 }finally{sharingNow=false}
 if(page===finale)shareStatus('長撳複製純享版連結',navigator.share?'開啟分享選單':'',shareURL);
}
function shareStatus(message,action='',url=''){
 sharing.setAttribute('aria-busy',String(!action&&!url));
 $('shareStatus').textContent=message;
 $('shareAgain').hidden=!action;
 $('shareAgain').textContent=action;
 $('shareURL').hidden=!url;
 $('shareURL').value=url;
 if(!sharing.open)sharing.showModal();
 if(url)$('shareURL').select();
}
$('share').onclick=openShare;
$('shareAgain').onclick=openShare;
$('cancelShare').onclick=cancelShare;
sharing.addEventListener('cancel',e=>{e.preventDefault();cancelShare()});
window.addEventListener('pagehide',cancelShare);
let touch=null,lastSwipe=-Infinity;
$('player').addEventListener('touchstart',e=>{if(e.touches.length!==1||(e.target.closest('button,label,dialog')&&!e.target.closest('#advance'))){touch=null;return}touch={x:e.touches[0].clientX,y:e.touches[0].clientY,scroll:window.scrollY}}, {passive:true});
$('player').addEventListener('touchend',e=>{if(!touch)return;const dx=e.changedTouches[0].clientX-touch.x,dy=e.changedTouches[0].clientY-touch.y;
 if(dx>58&&Math.abs(dx)>Math.abs(dy)*1.25){lastSwipe=performance.now();previous()}else if(Math.abs(dy)>40&&Math.abs(dy)>Math.abs(dx)&&Math.abs(window.scrollY-touch.scroll)<8){lastSwipe=performance.now();if(dy<0)advance();else previous()}touch=null},{passive:true});
$('player').addEventListener('click',e=>{if(performance.now()-lastSwipe<450||e.target.closest('button,input,label,dialog,header,footer'))return;advance()});
let wheelSum=0,wheelEnd=0,wheelUsed=false;
window.addEventListener('wheel',event=>{
 if(drawer.open||sharing.open||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
 if(document.documentElement.scrollHeight>innerHeight+3)return;
 const now=performance.now();if(now-wheelEnd>220){wheelSum=0;wheelUsed=false}wheelEnd=now;
 wheelSum+=event.deltaY*(event.deltaMode===1?16:1);
 if(!wheelUsed&&Math.abs(wheelSum)>55){wheelUsed=true;if(wheelSum>0)advance();else previous()}
},{passive:true});
document.addEventListener('keydown',e=>{
 if(drawer.open||sharing.open||e.repeat||e.target.closest('button,input'))return;
 if(['ArrowRight','ArrowDown',' '].includes(e.key)){e.preventDefault();advance()}
 if(['ArrowLeft','ArrowUp'].includes(e.key)){e.preventDefault();previous()}
});
$('menu').onclick=()=>{if(busy)return;music?.stopRewind();drawer.showModal();syncAdvance()};$('close').onclick=()=>drawer.close();drawer.addEventListener('close',()=>{prevTime=performance.now();syncAdvance()});
for(const [n,item] of pages){
 if(!item.menu)continue;
 const b=document.createElement('button');b.textContent=item.menu;
 b.onclick=()=>{drawer.close();navigate(n)};
 $('entries').append(b);
}
function tilt(x,y,direct=false){
 if(controller){controller.aim(x,y,direct);return}
 if(!reduced){stage.style.setProperty('--yaw',Math.max(-1,Math.min(1,x))*5+'deg');stage.style.setProperty('--pitch',Math.max(-1,Math.min(1,y))*4+'deg')}
}
mountTilt($('sensor'),showToast,tilt);
window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')tilt(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1)});
document.addEventListener('visibilitychange',()=>{
 showing=!document.hidden;prevTime=performance.now();music?.setPaused(!showing);
});
window.addEventListener('pagehide',()=>music.setPaused(true));
window.addEventListener('pageshow',e=>{if(e.persisted)music.setPaused(document.hidden)});

function tick(now){
 const dt=Math.max(0,now-prevTime);prevTime=now;
 if(showing&&!drawer.open){
   clock+=dt;
   if(page===2){
    controller?.rewindTo(clock);controller?.render(now);
    const reel=$('dateReel');
    if(dateStart===null&&controller&&controller.discTop()>reel.getBoundingClientRect().bottom+2){
     dateStart=clock;reel.style.visibility='visible';
     if(!reduced)reel.animate([{opacity:0},{opacity:1}],{duration:135,easing:'ease-in-out'});
    }
    if(dateStart!==null){
     const duration=Math.max(220,2440-dateStart);
     const t=Math.min(1,(clock-dateStart)/duration);
     music?.rewind(duration,t);
     dateAt(.58*t+.42*t*t*(3-2*t));
     if(t===1&&clock>=2650)navigate(order[order.indexOf(rewind)+1]);
    }
   }else controller.render(now);
  if(finaleBurstPending&&controller?.entryComplete()){
   finaleBurstPending=false;burstConfetti();
  }
 }
 syncAdvance();requestAnimationFrame(tick)
}
const query=new URLSearchParams(location.search);
const start=query.get('scene')==='06'?finale:query.get('scene')==='memory'?memory:first;
const boot=window.coverBoot;
const display=import('./display.js?v=11.15').catch(()=>null);
await boot.styles;
boot.begin();
const fonts=Promise.allSettled([document.fonts.load('800 18px "Recap Latin"','TRACK 06'),
 document.fonts.load('24px "Paterson Event"','百德新街')]);
async function preloadImage(src,crossOrigin=false){
 const image=new Image();
 if(crossOrigin)image.crossOrigin='anonymous';
 image.src=src;
 await image.decode();
}
async function artwork(){
 const urls=['art/acrylic-004.webp','art/easy-ride.webp',artworkURL('art/track-lettering.webp'),...Object.values(printMaps)];
 const poster=matchMedia('(min-aspect-ratio:1/1)').matches?'sleeve-w':'sleeve-p';
 const images=urls.map(src=>preloadImage(src,true));
 images.push(preloadImage('art/posters/'+poster+'.webp'));
 await Promise.all([...images,fonts,display]);
}
const media=prepareAlbum({boot,tracks:albumMusic,songs,music,artwork});
const view=await display;
await fonts;
try{
 if(!view)throw Error('未能開啟立體預覽');
 controller=view.gallery(stage,poses);
 document.body.classList.add('live-model');
}catch(error){
 console.info('使用三維模型定格預覽',error.message);
 const {flatGallery}=await import('./still-display.js?v=11.15');
 controller=flatGallery(stage,poses);
}
await media;
await new Promise(resolve=>requestAnimationFrame(resolve));
boot.ready();
$('albumLoader').hidden=true;
$('player').inert=false;
setPage(start);mountFlowField();requestAnimationFrame(tick);
