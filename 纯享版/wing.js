import * as T from './vendor/three.module.js';
import {mesh,rod,tube,surface,texture} from './model-parts.js?v=11.1';

// Repeatable value noise, shared by the dry scorch marks and the bubbled skin.
const lerp=T.MathUtils.lerp;
const smooth=T.MathUtils.smoothstep;
function noiseField(random){
 const field=Float32Array.from({length:256*256},random);
 function value(i,j){return field[(i&255)+((j&255)<<8)]}
 return (x,y)=>{
  const i=Math.floor(x),j=Math.floor(y);
  const u=smooth(x-i,0,1),v=smooth(y-j,0,1);
  return lerp(lerp(value(i,j),value(i+1,j),u),lerp(value(i,j+1),value(i+1,j+1),u),v);
 };
}

function glazeMaterial(noise){
 // R is relief, G roughness, B toasted edges. The lacquer catches the softbox
 // most strongly in the valleys between the blisters.
 const width=384,height=256;
 const data=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const pore=noise(x*.47,y*.50);
  const bubble=noise(x*.19,y*.18);
  const fat=noise(x*.046,y*.058);
  const blister=smooth(bubble,.47,.92);
  const toast=smooth(.58*bubble+.42*pore,.55,.95);
  const k=4*(x+y*width);
  data[k]=255*(.23*pore+.46*blister+.31*fat);
  data[k+1]=255*(.29+.15*fat+.23*toast);
  data[k+2]=255*toast;
  data[k+3]=255;
 }
 const skin=new T.DataTexture(data,width,height);
 skin.generateMipmaps=true;
 skin.minFilter=T.LinearMipmapLinearFilter;
 skin.magFilter=T.LinearFilter;
 skin.wrapT=T.RepeatWrapping;
 skin.needsUpdate=true;
 const glaze=new T.MeshPhysicalMaterial({
  vertexColors:true,roughness:1,roughnessMap:skin,bumpMap:skin,bumpScale:.0024,
  clearcoat:.29,clearcoatRoughness:.23
 });
 glaze.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   diffuseColor.rgb *= 1. - texelRoughness.b * vec3(.59,.78,.84);
  `);
 };
 return glaze;
}

export function wing(){
 let state=1127;
 const random=()=>((state=(1664525*state+1013904223)>>>0)/4294967296);
 const noise=noiseField(random);
 // Centre line, width and depth of the drumette, paired bones and folded tip.
 const sections=[
  [-1.10,-.015,.018,.023],[-1.04,.023,.142,.14],[-.91,.092,.263,.225],
  [-.76,.136,.326,.27],[-.56,.122,.278,.244],[-.39,.050,.215,.195],
  [-.29,.012,.248,.156],[-.15,.006,.301,.162],[.036,.056,.292,.164],
  [.26,.144,.242,.146],[.45,.22,.194,.133],[.57,.225,.163,.116],
  [.67,.120,.131,.098],[.76,-.04,.104,.077],[.91,-.197,.075,.05],
  [1.06,-.347,.040,.03],[1.11,-.385,.007,.006]
 ];
 const curve=new T.CatmullRomCurve3(sections.map(([x,y])=>new T.Vector3(x,y,0)));
 const radii=new T.CatmullRomCurve3(sections.map((s,i)=>new T.Vector3(s[2],s[3],i)));
 const points=[],colors=[],uv=[],indices=[],rings=136,sides=68,stride=sides+1;
 const fat=new T.Color('#f0b055'),honey=new T.Color('#cf631b'),roast=new T.Color('#9e3810');
 const char=new T.Color('#3a160c'),fold=new T.Color('#e19a66');
 const color=new T.Color();
 for(let i=0;i<=rings;i++){
  const t=i/rings,c=curve.getPoint(t),r=radii.getPoint(t);
  // Blend into the elbow gradually, keeping the inside radius free of folds.
  const angle=.62*smooth(t,.31,.59)-1.45*smooth(t,.59,.87);
  const across=Math.cos(angle),lean=Math.sin(angle);
  for(let j=0;j<=sides;j++){
   const a=2*Math.PI*j/sides,u=Math.cos(a),v=Math.sin(a);
   const h=u*r.x;
   const x=c.x-lean*h,y=c.y+across*h;
   const grain=noise(x*24,y*27+v*3);
   const crisp=noise(x*49+v,y*55);
   const fire=noise(x*6+grain*.43,y*7+v*.6);
   const knuckle=Math.exp(-Math.pow((x+.355+.30*y)/.05,2));
   const middle=smooth(t,.29,.44)*(1-smooth(t,.60,.72));
   const valley=Math.exp(-26*(u+.12)*(u+.12))*middle;
   const relief=.032*(grain-.5)+.014*(crisp-.5)+.035*(fire-.5);
   const thickness=r.y*(1-.22*valley-.13*knuckle)+relief*smooth(r.y,.01,.12);
   const z=v*thickness+.043*Math.sin(10*t)*smooth(t,0,.23);
   points.push(x+u*relief*.23,y+u*relief*.4,z);
   uv.push(t,j/sides);
   const heat=.61*fire+.23*grain+.16*crisp;
   color.copy(fat).lerp(honey,smooth(heat,.07,.57));
   color.lerp(roast,smooth(heat,.36,.84));
   color.lerp(fold,.47*knuckle+.16*valley);
   // Broken grill contact, darker at the thin tip and skin ridges.
   const line=x-.57*y+.037*(grain-.5);
   const bars=Math.min(Math.abs(line+.76),Math.abs(line+.57),Math.abs(line+.056),Math.abs(line-.16));
   const marks=(1-smooth(bars,.006,.043))*smooth(heat,.31,.68)*smooth(Math.abs(v),.41,.89);
   const edges=smooth(heat+.18*Math.abs(u)+.22*smooth(t,.72,1),.66,.97);
   color.lerp(char,Math.max(.91*marks,.93*edges));
   colors.push(color.r,color.g,color.b);
   if(i<rings&&j<sides){
    const k=i*stride+j;
    indices.push(k,k+1,k+stride,k+1,k+1+stride,k+stride);
   }
  }
 }
 for(let j=1;j<sides-1;j++)indices.push(0,j+1,j,rings*stride,rings*stride+j,rings*stride+j+1);
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geom.setIndex(indices);
 geom.computeVertexNormals();
 const g=new T.Group();
 mesh(g,geom,glazeMaterial(noise));
 const bamboo=texture(72,256,(ctx,w,h)=>{
  const stain=ctx.createLinearGradient(0,0,0,h);
  for(const [at,col] of [[0,'#eacc91'],[.15,'#c68c4c'],[.21,'#7c4324'],[.75,'#6a3620'],[.84,'#aa6226'],[1,'#e1b576']])stain.addColorStop(at,col);
  ctx.fillStyle=stain;ctx.fillRect(0,0,w,h);
  for(let i=0;i<75;i++){
   ctx.fillStyle=random()>.55?'#55311433':'#ffeeb63d';
   ctx.fillRect(random()*w,random()*h-h*.4,.75,h*(.18+random()*.8));
  }
 });
 const stick=new T.MeshStandardMaterial({map:bamboo,roughness:.64});
 rod(g,[-1.61,.005,-.029],[1.19,.154,-.029],.031,stick);
 const tip=tube(g,0,.031,.18,surface('#e2b574',.72,0),1.28,.159,-.029,12);
 tip.rotation.z=-1.518;
 const seeds=new T.InstancedMesh(new T.SphereGeometry(1,10,7),surface('#ffdfa2',.49,0),12);
 const seed=new T.Object3D(),axis=new T.Vector3(0,0,1),normal=new T.Vector3();
 for(let i=0;i<seeds.count;i++){
  const ring=Math.floor(12+i*6.7+random()*4),side=Math.floor(7+random()*19),index=ring*stride+side;
  seed.position.fromBufferAttribute(geom.attributes.position,index);
  normal.fromBufferAttribute(geom.attributes.normal,index).normalize();
  seed.position.addScaledVector(normal,.006);
  seed.quaternion.setFromUnitVectors(axis,normal);seed.rotateZ(random()*Math.PI);
  const length=.023+random()*.013;
  seed.scale.set(length,length*.49,.009);
  seed.updateMatrix();seeds.setMatrixAt(i,seed.matrix);
 }
 g.add(seeds);
 return g;
}
