// Positions use viewport width, rotations use degrees, and uniform size uses percent.
const released={
 0:{sleeve:[0,0,0,1,-2,0,100]},
 1:{sleeve:[4.5,0,0,0,0,0,100]},
 3:{sleeve:[0,0,0,1,22,0,100]},
 4:{print:[-11.5,-6,-22.5,-7,7,-1,100],prop:[20,-2,43.5,-20,-33,-17,100]},
 5:{print:[0,0,0,-4,9,6,100],prop:[0.5,-5,0,30,32,-26,110]},
 6:{print:[15.5,4.5,0,-9,-20,-12,100],prop:[-30.5,-8,10,-16,52,-34,130]},
 7:{print:[0,5.5,0,0,7,19,100],prop:[6,-5,0,0,0,0,95]},
 9:{track1:[-3,1,0,0,0,0,116]},
 13:{orb:[0.5,-12.5,3,0,0,0,72],print:[6,-7,0,22,-12,12,100]}
};
export function poseSettings(){
 // Keep the print and orb on the same scale when the phone turns sideways.
 let ratio,landscape;
 return {values(page){
  if(page!==13||innerWidth<=innerHeight)return released[page]||{};
  const scale=innerHeight/innerWidth;
  if(scale!==ratio){
   ratio=scale;
   landscape=Object.fromEntries(Object.entries(released[13]).map(([key,[x,y,z,...rest]])=>
    [key,[x*scale,y*scale,z*scale,...rest]]));
  }
  return landscape;
 }};
}
