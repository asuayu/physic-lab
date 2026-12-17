import * as T from "../vendor/three/three.module.min.js";
export function createScene(host) {
 const r=new T.WebGLRenderer({antialias:true,powerPreference:"low-power"});
 r.setPixelRatio(Math.min(devicePixelRatio||1,1.75)); r.setClearColor(0x0d2036);
 const scene=new T.Scene(), camera=new T.OrthographicCamera(-19,19,6,-6,.1,130);
 camera.position.set(15,24,31); camera.lookAt(15,0,0);
 scene.add(new T.HemisphereLight(0xe1f5ff,0x506075,2.1));
 const sun=new T.DirectionalLight(0xfff5dc,2.5); sun.position.set(10,17,5); scene.add(sun);
 const m=(color,roughness=.65)=>new T.MeshStandardMaterial({color,roughness});
 function box(parent,w,h,d,x,y,z,mat){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
  mesh.position.set(x,y,z); parent.add(mesh); return mesh;
 }
 const stripe=m(0x9cb5ca), curb=m(0x31536a), rim=m(0xaac0d0,.3), tire=m(0x0d1421), glass=m(0x305467,.24), lamp=m(0xffeed9), red=m(0xfe735e);
 box(scene,37.5,.28,9,15,-.23,0,m(0x162b41));
 box(scene,36,.12,6.9,15,-.05,0,m(0x243c50));
 for(const z of [-3.43,3.43])box(scene,36,.04,.08,15,.038,z,stripe);
 for(let x=-2;x<=32;x+=2)box(scene,.9,.025,.045,x,.036,0,stripe);
 for(let x=0;x<=30;x++)box(scene,.045,.04,x%5===0?.50:.21,x,.04,4,x%5===0?stripe:curb);
 function car(color,lane){
  const car=new T.Group(), paint=m(color,.28), wheels=[];
  box(car,2.48,.22,1.12,0,.24,0,tire);
  box(car,2.52,.40,1.15,0,.49,0,paint);
  box(car,1.13,.37,.89,-.17,.82,0,glass);
  box(car,1.04,.09,.88,-.2,1.04,0,paint);
  box(car,.16,.09,1.10,1.2,.32,0,rim);
  for(const z of [-.39,.39]){
   box(car,.04,.13,.23,1.28,.56,z,lamp);
   box(car,.04,.13,.21,-1.28,.56,z,red);
  }
  for(const x of [-.78,.78])for(const z of [-.60,.60]){
   const hub=new T.Group();
   for(const [radius,depth,mat] of [[.265,.21,tire],[.145,.225,rim]]){
    const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,depth,16),mat); mesh.rotation.x=Math.PI/2;hub.add(mesh);
   }
   box(hub,.04,.23,.235,0,0,0,tire);hub.position.set(x,.27,z);car.add(hub);wheels.push(hub);
  }
  car.position.z=lane;scene.add(car);
  const marker=new T.Mesh(new T.ConeGeometry(.22,.42,16),new T.MeshBasicMaterial({color}));
  marker.rotation.z=Math.PI;marker.position.set(0,1.6,0);car.add(marker);return {car,wheels};
 }
 const a=car(0x35bffd,1.52),b=car(0xffb950,-1.52);
 const ring=new T.Mesh(new T.TorusGeometry(.37,.075,8,32),new T.MeshBasicMaterial({color:0xfad568}));
 ring.rotation.x=-Math.PI/2;scene.add(ring);
 r.domElement.setAttribute("aria-hidden","true");host.append(r.domElement);
 let ready=false;
 function draw(){if(ready&&!host.hidden)r.render(scene,camera);}
 function resize(){
  if(host.hidden)return;
  const {width,height}=host.getBoundingClientRect();if(!width||!height)return;
  const hh=Math.max(5,19/(width/height));
  camera.left=-hh*width/height;camera.right=-camera.left;camera.top=hh;camera.bottom=-hh;camera.updateProjectionMatrix();
  r.setSize(width,height,false);draw();
 }
 new ResizeObserver(resize).observe(host);
 return {resize, update(s,meetX,hasMet){
  a.car.position.x=s.xA;b.car.position.x=s.xB;
  a.wheels.forEach(w=>{w.rotation.z=-s.xA/.265;});b.wheels.forEach(w=>{w.rotation.z=-s.dB/.265;});
  ring.position.set(meetX,.09,0);ring.visible=hasMet;ready=true;draw();
 }};
}
