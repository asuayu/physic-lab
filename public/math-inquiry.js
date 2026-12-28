import {rad,add,sub,norm,distance,triangle,ellipse,left,right} from './math-geometry.js';

const get = id => document.getElementById(id);
const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d');
const optical = document.body.dataset.topic === 'ellipse';
const angle = get('angle'), hint = get('hint'), play = get('play');
const ink='#203e60', blue='#2165db', orange='#d86a13', green='#00846f', gray='#8296ad';
const origin=[0,0], start=[-1.35,1.1];
let follow=false, knot=start, t=+angle.value, scale, center, running=false, dragging=false;
let trace=[], frame, previous, elapsed, from;
const screen = ([x,y]) => [center[0]+scale*x,center[1]-scale*y];

function path(points,color,width=3,dash=[]) {
  ctx.beginPath();
  points.forEach((p,i)=>i?ctx.lineTo(...screen(p)):ctx.moveTo(...screen(p)));
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}
function circle(p,r,color) {
  ctx.beginPath();
  ctx.arc(...screen(p),r,0,2*Math.PI);
  ctx.fillStyle=color;
  ctx.fill();
}
function mark(p,label,color=ink,dx=0,dy=-26,r=7) {
  const [x,y]=screen(p);
  circle(p,r+3,'white');
  circle(p,r,color);
  ctx.font='bold 24px Arial';
  ctx.strokeStyle='white';
  ctx.lineWidth=6;
  ctx.strokeText(label,x+dx,y+dy);
  ctx.fillStyle=color;
  ctx.fillText(label,x+dx,y+dy);
}
function arrow(a,b,color) {
  const [x,y]=screen(b), [u,v]=screen(a);
  if(Math.hypot(x-u,y-v)<5) return;
  path([a,b],color,4);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(Math.atan2(y-v,x-u));
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.lineTo(-14,7);
  ctx.lineTo(-14,-7);
  ctx.fillStyle=color;
  ctx.fill();
  ctx.restore();
}
function report(rows,note) {
  get('readings').innerHTML=rows.map(([key,value])=>`<div>${key}<b>${value}</b></div>`).join('');
  get('note').textContent=note;
}
const fmt = n=>n.toFixed(3);
function drawKnot() {
  const {vertices,best,sum,h,w}=triangle(t);
  const [A,B,C]=vertices;
  scale=76;
  center=[400,280+h*scale/2];
  path([A,B,C,A],gray,3);
  path([A,origin],gray,2,[7,7]);
  const onVertex=vertices.findIndex(v=>distance(v,knot)<1e-7);
  let force=[0,0];
  for(const v of vertices){
    path([knot,v],blue,4);
    const d=distance(v,knot);
    if(d<1e-7) continue;
    const unit=add(origin,sub(v,knot),1/d);
    force=add(force,unit);
    arrow(knot,add(knot,unit,.72),orange);
  }
  if(onVertex<0) arrow(knot,add(knot,force,.72),green);
  if(hint.checked) mark(best,'Sₘᵢₙ',green,-48,0,9);
  mark(A,'A',ink,0,-25);
  mark(B,'B',ink,-21,22);
  mark(C,'C',ink,21,22);
  mark(knot,'P',blue,force[0]>0?-25:25,force[1]>0?18:-18,10);
  const rows=[['PA + PB + PC',fmt(sum(knot))],['合力 / mg',onVertex<0?fmt(norm(force)):'顶点处另判']];
  if(hint.checked) rows.push(['最小值',fmt(sum(best))],['最优点到底边',fmt(best[1])]);
  const atBest=distance(knot,best)<1e-6;
  if(atBest && t<120) rows.push(['三组夹角','均为 120°']);
  report(rows,atBest?(t>=120?'最优点与 A 重合。此时 PA 为零，不能再用三根绳的夹角判断。':'三力平衡。再增大顶角，观察最优点与 A 的距离。'):'先试着让距离和变小，再点击自动寻优。绿色箭头越短，合力越小。');
}
function drawEllipse() {
  const {p,foot,mirror,tangent}=ellipse(t);
  scale=hint.checked?24:46;
  center=hint.checked?[304,280]:[400,280];
  path([[-20,0],[24,0]],gray,1.6);
  path([[0,-15],[0,15]],gray,1.6);
  ctx.beginPath();
  ctx.ellipse(...center,5*scale,3*scale,0,0,2*Math.PI);
  ctx.fillStyle='#2165db0c';
  ctx.fill();
  ctx.strokeStyle=ink;
  ctx.lineWidth=3;
  ctx.stroke();
  path(trace,green,4);
  path([add(p,tangent,-5),add(p,tangent,5)],blue);
  arrow(left,add(left,sub(p,left),.56),orange);
  path([left,p,right],orange);
  arrow(p,add(p,sub(right,p),.56),orange);
  path([left,foot],green,3,[8,6]);
  path([origin,foot],green,2);
  if(hint.checked){
    path([foot,mirror,p],gray,3,[8,6]);
    mark(mirror,'Q',ink,18,-16);
  }
  const u=add(origin,tangent,13/scale/norm(tangent));
  const v=add(origin,sub(left,foot),13/scale/distance(left,foot));
  path([add(foot,u),add(add(foot,u),v),add(foot,v)],green,2);
  mark(origin,'O',ink,0,25,4);
  mark(left,'F₁',orange,0,27);
  mark(right,'F₂',orange,0,27);
  mark(p,'P',blue,20,-19,9);
  mark(foot,'H',green,-20,-19);
  const rows=[['F₁P + PF₂',fmt(distance(left,p)+distance(p,right))],['OH',fmt(norm(foot))],['H 坐标',foot.map(n=>(Math.abs(n)<.005?0:n).toFixed(2)).join(' , ')]];
  if(hint.checked) rows.push(['F₂Q',fmt(distance(right,mirror))]);
  report(rows,hint.checked?'Q 是 F₁ 关于切线的对称点。找一找三角形 F₁F₂Q 的两个中点。':'观察 OH 的长度。试着预测 H 的轨迹，再播放一周验证。');
}
function draw(){
  ctx.setTransform(2,0,0,2,0,0);
  ctx.lineJoin=ctx.lineCap='round';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillStyle='#fbfdff';
  ctx.fillRect(0,0,800,560);
  ctx.fillStyle='#dce6f1';
  for(let x=0;x<800;x+=25) for(let y=5;y<560;y+=25) ctx.fillRect(x,y,2,2);
  get('degrees').textContent=Math.round(t)+'°';
  if(optical) drawEllipse();
  else drawKnot();
}
function stop(){
  cancelAnimationFrame(frame);
  running=false;
  play.textContent=optical?'描绘一周':'自动寻优';
}
function setAngle(value){
  stop();
  angle.value=value;
  t=+angle.value;
  if(!optical){
    const {best,h}=triangle(t);
    knot=follow ? best : [knot[0],Math.max(h/2-3.2,Math.min(h/2+3.2,knot[1]))];
  }
  trace=[];
  draw();
}
function tick(now){
  elapsed+=Math.min(60,now-previous);
  previous=now;
  const fraction=Math.min(1,elapsed/(optical?10000:1800));
  if(optical){
    t=(from+360*fraction)%360;
    angle.value=Math.round(t);
    trace.push(ellipse(t).foot);
  }else{
    knot=add(from,sub(triangle(t).best,from),1-(1-fraction)**3);
  }
  draw();
  if(fraction===1){
    follow=!optical;
    stop();
  }
  else frame=requestAnimationFrame(tick);
}
play.onclick=()=>{
  if(running) return stop();
  if(!optical && distance(knot,triangle(t).best)<1e-6) knot=start;
  follow=false;
  from=optical?t:knot;
  trace=[];
  previous=performance.now();
  elapsed=0;
  running=true;
  play.textContent='暂停';
  frame=requestAnimationFrame(tick);
};
angle.oninput=()=>setAngle(angle.value);
document.querySelectorAll('[data-angle]').forEach(btn=>btn.onclick=()=>setAngle(btn.dataset.angle));
hint.onchange=draw;
get('reset').onclick=()=>{
  follow=false;
  knot=start;
  hint.checked=false;
  setAngle(angle.defaultValue);
};
function drag(event){
  const rect=canvas.getBoundingClientRect();
  const x=((event.clientX-rect.left)*800/rect.width-center[0])/scale;
  const y=(center[1]-(event.clientY-rect.top)*560/rect.height)/scale;
  if(optical){
    t=(Math.atan2(y/3,x/5)/rad+360)%360;
    angle.value=Math.round(t);
    const point=ellipse(t).foot;
    if(trace.length && distance(point,trace.at(-1))>1) trace=[];
    trace.push(point);
  }else{
    const {h,vertices}=triangle(t);
    knot=[Math.max(-4.7,Math.min(4.7,x)),Math.max(h/2-3.2,Math.min(h/2+3.2,y))];
    knot=vertices.find(v=>distance(v,knot)<.12)||knot;
  }
  draw();
}
canvas.onpointerdown=e=>{
  stop();
  canvas.setPointerCapture(e.pointerId);
  follow=false;
  dragging=true;
  if(optical) trace=[];
  drag(e);
};
canvas.onpointermove=e=>{if(dragging) drag(e)};
canvas.onlostpointercapture=()=>{dragging=false};
stop();
draw();
