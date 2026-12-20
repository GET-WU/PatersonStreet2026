const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const curve='cubic-bezier(.68,0,.32,1)';

// Fade the existing typeset node while its original grid and page styles still apply.
export function fadeCopy(element,duration){
 if(reduced.matches||!element||!element.getClientRects().length)return null;
 return element.animate([{opacity:getComputedStyle(element).opacity},{opacity:0}],{duration,easing:curve,fill:'forwards'});
}
export function revealCopy(element){
 if(!reduced.matches&&element&&!element.hidden)
  element.animate([{opacity:0},{opacity:1}],{duration:540,easing:curve});
}
