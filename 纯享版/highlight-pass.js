import * as T from './vendor/three.module.js';

// Collect only radiance above diffuse white, before sRGB conversion. This keeps
// printed ink and silhouettes out of the blur. Use physical shading alone on
// devices without renderable floating-point targets.
export function highlightPass(renderer){
 if(!renderer.extensions.has('EXT_color_buffer_float'))return (scene,camera)=>renderer.render(scene,camera);
 const hdr=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:Math.min(2,renderer.capabilities.maxSamples)});
 const small=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const horizontal=small(),vertical=small(),size=new T.Vector2();
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const quad=new T.Mesh(geometry),screen=new T.Scene(),lens=new T.Camera();
 quad.frustumCulled=false;screen.add(quad);
 const vertexShader='varying vec2 coord; void main(){coord=.5+.5*position.xy;gl_Position=vec4(position,1.);}';
 function pass(fragmentShader,uniforms){
  return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:'varying vec2 coord;\n'+fragmentShader,depthTest:false,depthWrite:false,blending:T.NoBlending});
 }
 const blur=pass(`uniform sampler2D source; uniform vec2 stepUV; uniform bool extract;
 vec3 sampleLight(vec2 p){
  vec3 c=texture2D(source,p).rgb;
  if(!extract)return c;
  float peak=max(max(c.r,c.g),c.b);
  return c*(max(peak-1.22,0.)/max(peak,.001));
 }
 void main(){
  vec3 sum=sampleLight(coord)*.227;
  sum+=(sampleLight(coord+stepUV*1.385)+sampleLight(coord-stepUV*1.385))*.316;
  sum+=(sampleLight(coord+stepUV*3.231)+sampleLight(coord-stepUV*3.231))*.0705;
  gl_FragColor=vec4(sum,1.);
 }`,{source:{value:null},stepUV:{value:new T.Vector2()},extract:{value:true}});
 const composite=pass(`uniform sampler2D base,haze;
 void main(){
  vec4 surface=texture2D(base,coord);
  vec3 scattered=texture2D(haze,coord).rgb*.24;
  float halo=clamp(max(max(scattered.r,scattered.g),scattered.b),0.,.48);
  float alpha=surface.a+(1.-surface.a)*halo;
  vec3 straight=(surface.rgb+scattered)/max(alpha,.0001);
  gl_FragColor=vec4(straight,alpha);
  #include <colorspace_fragment>
  gl_FragColor.rgb*=alpha;
 }`,{base:{value:hdr.texture},haze:{value:vertical.texture}});
 return (scene,camera)=>{
  renderer.getDrawingBufferSize(size);
  if(hdr.width!==size.x||hdr.height!==size.y){
   hdr.setSize(size.x,size.y);
   horizontal.setSize(Math.max(1,Math.ceil(size.x/4)),Math.max(1,Math.ceil(size.y/4)));
   vertical.setSize(horizontal.width,horizontal.height);
  }
  renderer.setRenderTarget(hdr);renderer.render(scene,camera);
  quad.material=blur;blur.uniforms.extract.value=true;blur.uniforms.source.value=hdr.texture;
  blur.uniforms.stepUV.value.set(1/horizontal.width,0);
  renderer.setRenderTarget(horizontal);renderer.render(screen,lens);
  blur.uniforms.extract.value=false;blur.uniforms.source.value=horizontal.texture;
  blur.uniforms.stepUV.value.set(0,1/vertical.height);
  renderer.setRenderTarget(vertical);renderer.render(screen,lens);
  quad.material=composite;
  renderer.setRenderTarget(null);renderer.render(screen,lens);
 };
}
