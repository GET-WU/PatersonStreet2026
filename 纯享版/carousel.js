import * as T from './vendor/three.module.js';
import {mesh,group,surface,texture} from './model-parts.js?v=11.1';

const turn = Math.PI * 2;
const gilt = '#dfa54c', brass = '#b87934', crimson = '#aa244b', wine = '#571e34';
const cream = '#ffedba', damson = '#402432', blue = '#255970';

// All the carvings are static relative to the carousel. Bake the local transforms
// and colours into one indexed mesh per finish, including the turned mouldings.
function sculpture(root) {
  const paint = surface(0xffffff,.34,.06);
  const metal = surface(0xffffff,.23,.79);
  const lamp = new T.MeshStandardMaterial({emissive:'#ffb65a',emissiveIntensity:1.65});
  const batches = new Map();
  const bead = new T.SphereGeometry(1,10,7);
  const pin = new T.CylinderGeometry(1,1,1,10);
  const normal = new T.Matrix3(), point = new T.Vector3(), tint = new T.Color();
  const shape = new T.Object3D();
  function add(parent,geometry,color,finish=paint) {
    if(!batches.has(finish))batches.set(finish,{positions:[],normals:[],colors:[],indices:[]});
    const {positions,normals,colors,indices} = batches.get(finish);
    const start = positions.length / 3;
    shape.updateMatrix();
    const transform = new T.Matrix4().multiplyMatrices(parent.matrixWorld,shape.matrix);
    normal.getNormalMatrix(transform);
    tint.set(color);
    const data = geometry.attributes;
    for(let i=0;i<data.position.count;i++) {
      point.fromBufferAttribute(data.position,i).applyMatrix4(transform);
      positions.push(point.x,point.y,point.z);
      point.fromBufferAttribute(data.normal,i).applyNormalMatrix(normal);
      normals.push(point.x,point.y,point.z);
      colors.push(tint.r,tint.g,tint.b);
    }
    for(const index of geometry.index.array)indices.push(start+index);
    shape.position.setScalar(0);
    shape.scale.setScalar(1);
    shape.rotation.set(0,0,0);
  }
  function oval(parent,color,x,y,z,w,h,d,angle=0,finish=paint) {
    shape.position.set(x,y,z);
    shape.scale.set(w,h,d);
    shape.rotation.z=angle;
    add(parent,bead,color,finish);
  }
  function post(parent,x,z,low,high,r,color=gilt) {
    shape.position.set(x,(low+high)/2,z);
    shape.scale.set(r,high-low,r);
    add(parent,pin,color,metal);
  }
  function lathe(color,profile,finish=paint) {
    add(root,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),64),color,finish);
  }
  function ring(y,r,thickness,color=gilt) {
    shape.position.y=y;
    shape.rotation.x=Math.PI/2;
    add(root,new T.TorusGeometry(r,thickness,6,72),color,metal);
  }
  function line(parent,color,r,points,finish=paint) {
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    add(parent,new T.TubeGeometry(path,points.length*2,r,5),color,finish);
  }
  function finish() {
    for(const [material,batch] of batches) {
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(batch.positions,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(batch.normals,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(batch.colors,3));
      geo.setIndex(batch.indices);
      material.vertexColors=true;
      mesh(root,geo,material);
    }
  }
  return {oval,post,lathe,ring,line,metal,lamp,finish};
}

// A continuous shallow saddle curve from the finial to the eaves. Raise the
// centre of each cloth gore slightly and finish the seam with brass piping.
function canopy(root,parts) {
  const profile=[[.055,1.45],[.14,1.32],[.33,1.195],[.6,1.07],[.92,.96],[1.17,.91]];
  const positions=[],colors=[],indices=[];
  const panels=16,steps=6;
  for(let i=0;i<panels;i++) {
    const rgb=new T.Color(i%2?'#f8d699':'#c92653');
    const a=turn*i/panels;
    const seam=profile.map(([r,y])=>[r*Math.sin(a),y+.007,r*Math.cos(a)]);
    parts.line(root,gilt,.011,seam,parts.metal);
    for(const [row,[r,y]] of profile.entries())for(let j=0;j<=steps;j++) {
      const k=positions.length/3,theta=a+turn*j/(panels*steps);
      const rise=Math.sin(Math.PI*j/steps)*r*.022;
      positions.push(r*Math.sin(theta),y+rise,r*Math.cos(theta));
      colors.push(rgb.r,rgb.g,rgb.b);
      if(row&&j)indices.push(k-steps-2,k-1,k,k-steps-2,k,k-steps-1);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  mesh(root,geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.52}));
}

function carving(h,parts,coat,mane,saddle) {
  const {oval,line,metal}=parts;
  // Haunch, barrel, chest, arched neck, cheek and muzzle.
  oval(h,coat,-.19,0,0,.145,.15,.106);
  oval(h,coat,-.022,-.002,0,.24,.119,.099);
  oval(h,coat,.147,.008,0,.117,.137,.097);
  oval(h,coat,.17,.138,0,.089,.183,.075,-.36);
  oval(h,coat,.238,.269,0,.102,.084,.066,-.15);
  oval(h,coat,.317,.224,0,.113,.054,.056,-.63);
  oval(h,mane,.371,.181,0,.05,.042,.05,-.5);
  for(const sign of [-1,1]){
    const z=.063*sign;
    oval(h,coat,.235,.353,z*.55,.022,.054,.017,-.28);
    oval(h,damson,.283,.281,z,.013,.012,.007);
    line(h,wine,.009,[[.234,.334,z*.74],[.245,.24,z*1.14],[.342,.176,z*.81],[.369,.218,z*.78]]);
    line(h,brass,.006,[[.341,.183,z*.9],[.251,.092,z*1.5],[.11,.107,z*1.65],[.024,.155,z]]);
    oval(h,gilt,.34,.181,z,.013,.013,.008,0,metal);
    // Offset the two pairs of joints for a suspended gallop.
    const reach=sign===1;
    const knee=reach?[.31,-.074,z]:[.29,-.124,z];
    const foot=reach?[.407,-.202,z]:[.199,-.208,z];
    oval(h,coat,.17,-.053,z,.068,.1,.049,.39);
    line(h,coat,.029,[[.159,-.052,z],knee,[knee[0]+.005,knee[1]-.027,z],foot]);
    const hock=reach?[-.285,-.16,z]:[-.35,-.117,z];
    const hoof=reach?[-.303,-.277,z]:[-.426,-.179,z];
    oval(h,coat,-.174,-.052,z,.096,.109,.055,-.34);
    line(h,coat,.031,[[-.139,-.056,z],[-.168,-.107,z],hock,hoof]);
    for(const [x,y] of [foot,hoof])oval(h,damson,x,y-.012,z,.038,.028,.031,x>0?-.3:.32);
    oval(h,saddle,-.032,.04,sign*.095,.113,.077,.019);
    oval(h,gilt,-.031,.012,sign*.115,.023,.022,.006,0,metal);
  }
  for(let i=0;i<6;i++)oval(h,mane,.188-i*.021,.309-i*.035,.005,.055,.056,.075,.1);
  for(let i=-1;i<=1;i++)line(h,mane,.027,[[-.24,.079,.02*i],[-.349,.022,.037*i],[-.405,-.088,.032*i],[-.472,-.082+.03*i,.02*i]]);
  oval(h,wine,-.027,.126,0,.136,.043,.115);
  oval(h,saddle,-.025,.151,0,.104,.035,.09);
}

export function carousel() {
  const root=new T.Group(),parts=sculpture(root);
  const {lathe,ring,oval,post,line,metal,lamp}=parts;
  lathe(wine,[[0,-.89],[1.03,-.89],[1.11,-.86],[1.11,-.81],[1.065,-.777],[1.065,-.66],[1.04,-.63],[0,-.63]]);
  lathe(crimson,[[1.066,-.778],[1.077,-.757],[1.077,-.672],[1.065,-.66]]);
  ring(-.837,1.111,.016);ring(-.777,1.075,.014);ring(-.652,1.062,.019);
  const wood=texture(384,384,(ctx,w,h)=>{
    ctx.translate(w/2,h/2);
    for(let i=0;i<48;i++){
      ctx.rotate(turn/48);
      ctx.fillStyle=['#c3854f','#ba7944','#cc955b','#d19a65'][i%4];
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,w/2,0,turn/48+.003);ctx.fill();
      ctx.strokeStyle='#84502e';ctx.lineWidth=.6;ctx.stroke();
    }
    const shade=ctx.createRadialGradient(0,0,30,0,0,w/2);
    shade.addColorStop(0,'#2b0c17b0');shade.addColorStop(.67,'#44161a52');shade.addColorStop(1,'#25070e08');
    ctx.fillStyle=shade;ctx.fillRect(-w/2,-h/2,w,h);
  });
  const floor=mesh(root,new T.CircleGeometry(1.046,64),new T.MeshStandardMaterial({map:wood,roughness:.48}),0,-.628,0);
  floor.rotation.x=-Math.PI/2;
  lathe(crimson,[[.365,-.63],[.365,-.53],[.298,-.49],[.248,-.41],[.248,.49],[.35,.58],[.35,.72]]);
  for(const y of [-.56,-.411,.49,.63])ring(y,Math.abs(y)>.5?.355:.254,.02);
  lathe(wine,[[0,.701],[1.09,.701],[1.142,.749],[1.15,.891],[1.17,.91]]);
  ring(.712,1.098,.018);ring(.898,1.159,.023);
  canopy(root,parts);
  lathe(gilt,[[.079,1.382],[.104,1.425],[.071,1.47],[.034,1.512],[.026,1.622]],metal);
  oval(root,gilt,0,1.622,0,.079,.10,.079,0,metal);
  const pivot=group(root);
  for(let i=0;i<16;i++){
    pivot.rotation.y=turn*i/16;
    pivot.updateMatrixWorld();
    oval(pivot,crimson,0,.755,1.103,.225,.115,.043);
    oval(pivot,gilt,0,.774,1.14,.099,.081,.022,0,metal);
    oval(pivot,blue,0,.774,1.159,.075,.063,.014,0,metal);
    oval(pivot,cream,0,.775,1.175,.026,.032,.016,0,lamp);
    line(pivot,gilt,.011,[[-.214,.746,1.097],[-.101,.68,1.136],[0,.655,1.15],[.101,.68,1.136],[.214,.746,1.097]],metal);
    oval(pivot,cream,.204,.812,1.125,.021,.024,.022,0,lamp);
    oval(pivot,gilt,0,-.718,1.078,.042,.024,.013,0,metal);
    if(i%2===0){
      post(pivot,0,.248,-.4,.48,.026);
      oval(pivot,gilt,0,.042,.25,.082,.348,.021,0,metal);
      oval(pivot,'#b8d5da',0,.042,.261,.064,.31,.024,0,metal);
    }
  }
  for(let i=0;i<5;i++){
    const angle=turn*i/5-.51;
    pivot.rotation.y=angle;pivot.updateMatrixWorld();
    post(pivot,0,.779,-.624,.705,.019);
    for(const y of [-.565,.606])oval(pivot,gilt,0,y,.779,.046,.057,.046,0,metal);
    const mount=group(pivot,0,-.042+.119*Math.cos(angle*2),.779);
    mount.rotation.z=.11*Math.sin(angle);
    mount.updateMatrixWorld();
    carving(mount,parts,['#fff4dc','#c57944','#fff1d2','#895037','#ffebc3'][i],
      i%2?'#39212a':'#b96733',i%2?crimson:blue);
    pivot.remove(mount);
  }
  root.remove(pivot);
  parts.finish();
  return root;
}
