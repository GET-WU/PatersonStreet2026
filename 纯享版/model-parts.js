import * as T from './vendor/three.module.js';

const surface=(color,roughness=.58,metalness=.04)=>new T.MeshStandardMaterial({color,roughness,metalness});
const printed=map=>new T.MeshBasicMaterial({map,side:T.DoubleSide});
function mesh(parent,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;
}
function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function box(p,w,h,d,c,x=0,y=0,z=0){return mesh(p,new T.BoxGeometry(w,h,d),c?.isMaterial?c:surface(c),x,y,z)}
function tube(p,rt,rb,h,c,x=0,y=0,z=0,segments=36){return mesh(p,new T.CylinderGeometry(rt,rb,h,segments),c?.isMaterial?c:surface(c),x,y,z)}
function rod(p,a,b,r,c){const u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u);const m=tube(p,r,r,d.length(),c,0,0,0,10);m.position.copy(u.add(v).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m}
function tile(p,w,h,tex,x=0,y=0,z=0){return mesh(p,new T.PlaneGeometry(w,h),printed(tex),x,y,z)}
function texture(w,h,paint){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d'),w,h);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
// Extrude a real rounded outline and bevel both faces. The dimensions include the bevel.
function outline(w,h,r,target=new T.Shape()){
 const x=w*.5,y=h*.5;target.moveTo(-x+r,-y);target.lineTo(x-r,-y);
 target.quadraticCurveTo(x,-y,x,-y+r);target.lineTo(x,y-r);target.quadraticCurveTo(x,y,x-r,y);
 target.lineTo(-x+r,y);target.quadraticCurveTo(-x,y,-x,y-r);target.lineTo(-x,-y+r);
 target.quadraticCurveTo(-x,-y,-x+r,-y);target.closePath();return target;
}
function mould(p,w,h,d,r,edge,material,z,x=0,y=0,railWidth=0){
 const shape=outline(w-2*edge,h-2*edge,Math.max(.006,r-edge));
 if(railWidth)shape.holes.push(outline(w-2*railWidth+2*edge,h-2*railWidth+2*edge,Math.max(.005,r-railWidth+edge),new T.Path()));
 const geo=new T.ExtrudeGeometry(shape,{depth:d-2*edge,bevelEnabled:true,bevelSize:edge,
   bevelThickness:edge,bevelSegments:3,curveSegments:7,steps:1});
 geo.translate(0,0,-d*.5+edge);
 return mesh(p,geo,material,x,y,z);
}

export {surface,mesh,group,box,tube,rod,tile,texture,outline,mould};
