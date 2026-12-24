// The x axis follows B. For an electron starting along +y transversely,
// y = rho sin(phi), z = rho (1-cos(phi)). Lengths are in units of rho_A.
const el = id => document.getElementById(id);
const tau = 2 * Math.PI;
const tracks = [[1, '#135ec0'], [0.6, '#008475']];
const navy = '#193d58', gray = '#526f85';
const play = el('play'), slider = el('time'), angle = el('angle');
const stops = [...document.querySelectorAll('[data-step]')];
let phase = 0, playing = false, previous = 0;
const pitch = 4.4;
function position(f, rho) {
    const a = tau * f;
    return [pitch*f, rho*Math.sin(a), rho*(1-Math.cos(a))];
}
function camera([x,y,z], front) {
    const a = Number(angle.value)*Math.PI/180;
    if (front) return [200+131*y, 330-131*z];
    const scale = Math.min(122, 530/(pitch*Math.cos(a)+1.3*Math.sin(a)));
    return [330+scale*((x-pitch/2)*Math.cos(a)+y*Math.sin(a)), 330-scale*z];
}
function draw(front) {
    const canvas = el(front?'end':'space');
    const ctx = canvas.getContext('2d');
    ctx.setTransform(2,0,0,2,0,0);
    ctx.fillStyle = 'white';
    ctx.fillRect(0,0,canvas.width/2,400);
    const proj = p => camera(p,front);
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
    const start=proj([0,0,0]), finish=proj([pitch,0,0]);
    if (!front) {
        label(330,34,'空间轨迹  ·  沿磁场前进',navy,20);
        line([[35,330],[623,330]],gray,1.3,[6,6]);
        line([[605,324],[623,330],[605,336]],gray,2);
        label(631,320,'B');
        label(start[0]-8,357,'O′');label(finish[0]+8,357,'O');
        line([[start[0],376],[finish[0],376]],gray);
        for(const [x] of [start,finish]) line([[x,370],[x,382]],gray);
        label(330,367,'L = v∥ T',gray);
        const x=proj([phase*pitch,0,0])[0];
        if(phase>0 && phase<1) {
            const section=Array.from({length:121},(_,j)=>proj([phase*pitch,Math.sin(tau*j/120),1-Math.cos(tau*j/120)]));
            line(section,'#b6cbdc',1.3,[4,5]);
            for(const [r,color] of tracks) line([[x,330],proj(position(phase,r))],color+'8c',1.2,[4,4]);
        }
    } else {
        label(200,34,'端面投影  ·  垂直于磁场',navy,20);
        label(200,361,'轴心 O',gray);
        label(335,70,'⊙ B',gray);
    }
    const point = (f,r) => proj(position(f,r));
    for(const [r,color] of tracks) {
        const pts=Array.from({length:361},(_,j)=>point(j/360,r));
        line(pts,color+'42',2.5,[4,5]);
        if(front) {
            const center=[200,330-r*131];
            dot(center,color);
            line([center,point(phase,r)],color,1.3,[5,4]);
        }
        for(const f of [.25,.5,.75]) dot(point(f,r),color,2.7);
    }
    // Depth sorting keeps near strands in front at projected crossings.
    const parts=[];
    const a=Number(angle.value)*Math.PI/180;
    for(const [r,color] of tracks) {
        const end=phase*360;
        for(let j=0;j<end-1e-7;j+=30) {
            const last=Math.min(j+30,end);
            const mid=position((j+last)/720,r);
            const points=[];
            for(let k=j;k<last;k++)points.push(point(k/360,r));
            points.push(point(last/360,r));
            parts.push([mid[0]*Math.sin(a)-mid[1]*Math.cos(a),points,color]);
        }
    }
    if (!front) parts.sort((a,b)=>a[0]-b[0]);
    for(const [,points,color] of parts) {
        if(!front && points.length>6) line(points.slice(3,-3),'white',7);
        line(points,color,3.5);
    }
    dot(start,navy);dot(finish,navy);
    for(const [r,color] of tracks) {
        const p=point(phase,r);
        dot(p,'white',r*9+3);dot(p,color,r*9+1);
    }
    if(front) {
        label(36,206,'¾ T',gray,15);label(364,206,'¼ T',gray,15);
        label(200,60,'½ T',gray,15);
    } else if(phase===1) label(finish[0]+42,307,'聚焦',navy);
}
function render() {
    draw(false);draw(true);
    slider.value=Math.round(phase*360);
    el('angleOut').textContent=angle.value+'°';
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
angle.oninput=render;
render();
