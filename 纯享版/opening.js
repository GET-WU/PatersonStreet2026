// Start at the open booklet. Keep the original hold, release and lift timing.
const trackListStart=.33;
export const openingMs=5400*(1-trackListStart);
export function trackListPhase(age,reduced){
 if(reduced)return age<2450?.5:1;
 return Math.min(1,trackListStart+age/5400);
}
function ramp(phase,start,end){
 const t=Math.max(0,Math.min(1,(phase-start)/(end-start)));
 return t*t*t*(t*(t*6-15)+10);
}
export function openingPose(phase){
 return {
  focus:1-ramp(phase,.69,.84),
  release:ramp(phase,.835,.91),
  float:ramp(phase,.91,1)
 };
}

// Pixel coordinates, shared by the perspective scene and its baked counterpart.
export function driveLayout(discWidth,height){
 const unit=discWidth*1.055/3.77;
 return {unit,slotY:height-Math.min(height*.19,unit*1.42)};
}
// Ease down to the slot, pause with half of the disc visible, then engage the drive.
export function insertionPose(ms){
 return {align:ramp(ms,0,360),hand:ramp(ms,0,1120),motor:ramp(ms,1380,1910)};
}

// Positions in one rigid local plane, read left to right in each row.
export const memoryGrid=[
 [-2.04,.94,.055],[0,1.32,-.045],[2.02,.73,-.075],
 [-2.11,-1.31,-.055],[-.08,-.99,.045],[1.97,-1.55,-.035]
];

export const gatherDuration=1690;
export const gatherStagger=82;
// Entry offsets are measured in viewport widths/heights from the resting pose.
export const gatherOrigins=[[-.86,.58],[.12,.87],[.83,.50],[-.81,-.46],[-.10,-.82],[.82,-.49]];
// One phase per composition keeps layers, the disc slot and the finale registered.
export function entranceDuration(page){
 return page===1?openingMs:page===2?1910:page===9?gatherDuration+5*gatherStagger:page===13?1250:page===0?1220:970;
}
export function settledFloat(page,age){
 const elapsed=age-entranceDuration(page);
 if(elapsed<=0)return 0;
 return 4*Math.sin(elapsed*(2*Math.PI/4400))*ramp(elapsed,0,850);
}
export function artworkURL(url){
 if(url.includes('?')||!/^(?:\.\/)?art\//.test(url))return url;
 if(url.endsWith('/still-4.webp')||url.endsWith('/speaker-front.webp'))return url+'?v=11.7';
 return url+(url.endsWith('/still-0.webp')?'?v=11.2':'?v=11.1');
}

// Literal asset paths also let the offline player include the original print maps.
export const printMaps={
 2:artworkURL('art/memory-02.webp'),
 3:artworkURL('art/memory-03.webp'),
 4:artworkURL('art/memory-04.webp'),
 5:artworkURL('art/memory-05.webp'),
 6:'art/memory-06.jpg?v=5860e37d'
};
