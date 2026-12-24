// The x axis follows B. For an electron starting along +y transversely,
// y = rho sin(phi), z = rho (1-cos(phi)). Lengths are in units of rho_A.
const el = id => document.getElementById(id);
const tau = 2 * Math.PI;
const tracks = [[1, '#135ec0'], [0.6, '#008475']];
const navy = '#193d58', gray = '#526f85';
const play = el('play'), slider = el('time');
const stops = [...document.querySelectorAll('[data-step]')];
let phase = 0, playing = false, previous = 0;
const pitch = 4.4;
function position(f, rho) {
    const a = tau * f;
    return [pitch*f, rho*Math.sin(a), rho*(1-Math.cos(a))];
}
import * as THREE from '../vendor/three/three.module.min.js';

const canvas = el('space');
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-3.6,3.6,2.18,-2.18,.1,60);
const group = new THREE.Group();
scene.add(group);
const gl = canvas.getContext('webgl2',{antialias:true,alpha:false});
const renderer = gl ? new THREE.WebGLRenderer({canvas,context:gl,antialias:true}) : null;
renderer?.setSize(1320,800,false);
renderer?.setClearColor(0xffffff);
canvas.dataset.renderer = gl ? 'webgl2' : 'canvas';
scene.add(new THREE.HemisphereLight(0xffffff,0xd6ebfd,2.1));
const sun = new THREE.DirectionalLight(0xffffff,2.2);
sun.position.set(-3,6,5);
scene.add(sun);
const V = (x,y,z)=>new THREE.Vector3(x-pitch/2,z,-y);
const xyz = (f,r)=>V(...position(f,r));
const axis = f=>xyz(f,0);
const orange='#cf570c';
function ball(radius,color) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius,22,16),
        new THREE.MeshStandardMaterial({color,roughness:.32}));
    group.add(mesh);
    return mesh;
}
function wire(points,color,dash=false) {
    const mat=dash ? new THREE.LineDashedMaterial({color,dashSize:.07,gapSize:.045}) : new THREE.LineBasicMaterial({color});
    const mesh=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),mat);
    mesh.computeLineDistances();
    mesh.frustumCulled=false;
    group.add(mesh);
    return mesh;
}
const ring = Array.from({length:129},(_,i)=>V(0,Math.sin(i*tau/128),1-Math.cos(i*tau/128)));
// A's transverse circle at the two ends and a moving cross-section.
const plane=wire(ring,'#6789ab');
const guides=new THREE.Group();
group.add(guides);
for(const x of [0,pitch]){
    const rim=wire(ring,'#b9cedf');
    rim.position.x=x;
    guides.add(rim);
}
for(const i of [0,32,64,96]){
    const p=ring[i];
    guides.add(wire([p,p.clone().add(new THREE.Vector3(pitch,0,0))],'#acbfd1',true));
}
const cursor=ball(.066,orange);
const endpoints=[axis(0),axis(1)];
for(const p of endpoints)ball(.05,navy).position.copy(p);
const arrow=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),axis(-.07),pitch*1.17,navy,.18,.11);
group.add(arrow);
const segments=360, sides=10;
const models=tracks.map(([r,color])=>{
    class Helix extends THREE.Curve {
        getPoint(t){return xyz(t,r);}
    }
    const path=new Helix();
    const tube=new THREE.Mesh(new THREE.TubeGeometry(path,segments,.026,sides,false),
        new THREE.MeshStandardMaterial({color,roughness:.45}));
    group.add(tube);
    const guide=wire(path.getPoints(360),r===1?'#93b9ea':'#89cfc3',true);
    const projection=wire([axis(0),axis(0)],orange);
    return {r,color,tube,guide,projection,particle:ball(.094,color)};
});
const tags=['O′','O','B'].map(text=>{
    const tag=document.createElement('span');
    tag.textContent=text;
    tag.style.cssText='position:absolute;font:italic 600 clamp(13px,1.6vw,20px) Cambria,serif;pointer-events:none;transform:translate(-50%,0)';
    canvas.parentElement.append(tag);
    return tag;
});
let yaw=42, roll=-52;
function project(p) {
    const v=p.clone().applyMatrix4(group.matrixWorld).project(camera);
    return [330*(1+v.x),200*(1-v.y)];
}
// The same 3D camera is used by the software fallback on devices without WebGL.
function fallback() {
    const ctx=canvas.getContext('2d');
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,660,400);
    function line(points,c,width,dash=[]){
        ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=width;ctx.setLineDash(dash);
        points.forEach((p,i)=>i?ctx.lineTo(...project(p)):ctx.moveTo(...project(p)));
        ctx.stroke();
    }
    function dot(p,c,r){
        ctx.fillStyle=c;ctx.beginPath();ctx.arc(...project(p),r,0,tau);ctx.fill();
    }
    line([axis(-.07),axis(1.1)],navy,1.4);
    if(phase>0&&phase<1)line(ring.map(p=>p.clone().add(new THREE.Vector3(phase*pitch,0,0))),'#92aebe',1.2);
    for(const {r,color} of models){
        const pts=Array.from({length:361},(_,i)=>xyz(i/360,r));
        line(pts,color+'65',2,[4,4]);
        line(pts.slice(0,Math.ceil(phase*360)).concat([xyz(phase,r)]),color,4);
        line([axis(phase),xyz(phase,r)],orange,1.2);
        dot(xyz(phase,r),color,8);
    }
    dot(axis(phase),orange,5);
}
function space() {
    const a=yaw*Math.PI/180;
    group.rotation.x=roll*Math.PI/180;
    group.updateMatrixWorld();
    const center=new THREE.Vector3(0,1,0).applyMatrix4(group.matrixWorld);
    camera.position.copy(center).add(new THREE.Vector3(10*Math.sin(a),0,10*Math.cos(a)));
    camera.lookAt(center);
    camera.updateMatrixWorld();
    guides.visible=Math.abs(Math.cos(a))>.15 && Math.abs(yaw)>0.1;
    cursor.position.copy(axis(phase));
    plane.position.x=phase*pitch;
    for(const {r,particle,tube,projection,guide} of models) {
        particle.position.copy(xyz(phase,r));
        const n=Math.round(phase*segments);
        tube.geometry.setDrawRange(0,n*sides*6);
        guide.geometry.setDrawRange(n,segments+1-n);
        const buf=projection.geometry.attributes.position;
        const p=particle.position;
        buf.setXYZ(0,p.x,0,0);buf.setXYZ(1,p.x,p.y,p.z);buf.needsUpdate=true;
    }
    plane.visible=phase>0&&phase<1;
    if(renderer)renderer.render(scene,camera);
    else fallback();
    const flat=Math.abs(Math.cos(a))<.15;
    [axis(0),axis(1),axis(1.13)].forEach((p,i)=>{
        const [x,y]=project(p);
        tags[i].style.left=(100*x/660)+'%';
        tags[i].style.top=(100*(y+8)/400)+'%';
        tags[i].hidden=flat && i!==1;
        tags[i].textContent=flat?'O′ / O':['O′','O','B'][i];
    });
    el('progress').style.width=phase*100+'%';
    el('distance').textContent='x = '+phase.toFixed(2)+' L';
}
const views={oblique:[42,-52],side:[0,0],along:[90,0]};
function rotate(y,r) {
    yaw=y%360;roll=r%360;
    for(const [key,[a,b]] of Object.entries(views))el(key).setAttribute('aria-pressed',String(yaw===a&&roll===b));
    space();
}
for(const [key,v] of Object.entries(views))el(key).onclick=()=>rotate(...v);
let drag=null;
canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,roll};
};
canvas.onpointermove=e=>{
    if(drag?.id===e.pointerId)rotate(drag.yaw+(e.clientX-drag.x)*.45,drag.roll+(e.clientY-drag.y)*.45);
};
canvas.onlostpointercapture=()=>{drag=null;};
canvas.ondblclick=()=>rotate(...views.oblique);
canvas.onkeydown=e=>{
    const move={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowDown:[0,5],ArrowUp:[0,-5]}[e.key];
    if(move){e.preventDefault();rotate(yaw+move[0],roll+move[1]);}
};
function drawEnd() {
    const canvas=el('end');
    const proj=([,y,z])=>[200+131*y,330-131*z];
    const ctx = canvas.getContext('2d');
    ctx.setTransform(2,0,0,2,0,0);
    ctx.fillStyle = 'white';
    ctx.fillRect(0,0,canvas.width/2,400);
    function line(points, color, width=1.4, dash=[]) {
        ctx.beginPath();
        points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
        ctx.strokeStyle=color; ctx.lineWidth=width; ctx.setLineDash(dash);
        ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
    }
    function label(x,y,s,color=navy,size=17) {
        ctx.font='600 '+size+'px "Microsoft YaHei", sans-serif';
        ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(s,x,y);
    }
    function dot([x,y],color,r=4) {
        ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
    }
    label(200,34,'端面投影  ·  垂直于磁场',navy,20);
    label(200,361,'轴心 O',gray);label(335,70,'⊙ B',gray);
    const point=(f,r)=>proj(position(f,r));
    for(const [r,color] of tracks) {
        const pts=Array.from({length:361},(_,j)=>point(j/360,r));
        line(pts,color+'55',2.5,[4,5]);
        line(pts.slice(0,Math.ceil(phase*360)).concat([point(phase,r)]),color,3.5);
        const center=[200,330-r*131];
        dot(center,color);
        line([center,point(phase,r)],color,1.3,[5,4]);
        for(const f of [.25,.5,.75])dot(point(f,r),color,2.7);
        dot(point(phase,r),'white',r*9+3);dot(point(phase,r),color,r*9+1);
    }
    label(36,206,'¾ T',gray,15);label(364,206,'¼ T',gray,15);
    label(200,60,'½ T',gray,15);
}
function render() {
    space();drawEnd();
    slider.value=Math.round(phase*360);

    el('phase').textContent='t = '+phase.toFixed(2)+' T　·　'+Math.round(phase*360)+'°';
    el('note').textContent=phase===1?'一整圈 · 两电子同时回到轴线，在 O 点聚焦':
        phase===0?'出发 · 两电子在同一点，横向速度之比为 5 ∶ 3':
        Math.abs(phase-.5)<.001?'半圈 · 离轴距离达到最大值，分别为 2ρ 和 1.2ρ':
        '两电子转角相同，横向位移大小之比保持为 5 ∶ 3';
    play.textContent=playing?'暂停':phase===1?'重播':'播放';
    stops.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.step===phase*360)));
}
function seek(deg) {playing=false;phase=deg/360;render();}
function frame(now) {
    if(!playing)return;
    phase=Math.min(1,phase+Math.min(80,now-previous)/8500);
    previous=now;
    if(phase===1)playing=false;
    render();
    if(playing)pending=requestAnimationFrame(frame);
}
let pending;
play.onclick=()=>{
    if(playing){playing=false;render();return;}
    if(phase===1)phase=0;
    playing=true;previous=performance.now();render();
    cancelAnimationFrame(pending);
    pending=requestAnimationFrame(frame);
};
stops.forEach(b=>b.onclick=()=>seek(+b.dataset.step));
slider.oninput=()=>seek(+slider.value);
el('again').onclick=()=>seek(0);
rotate(...views.oblique);
render();
