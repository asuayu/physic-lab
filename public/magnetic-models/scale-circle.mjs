const TOL = 1e-12;
const PI = Math.PI;
const PARTS = 200;
const MAIN = '#137B80';
const COMPARISONS = [{r:.30,color:'#87b7e8'},{r:.50,color:'#c3a1ea'},{r:.95,color:'#eead73'}];
const fixed = (x, n=3) => Number(x).toFixed(n);

/** Length unit |ab|, time unit m/(qB). */
export function scaleExit(r) {
  if (!Number.isFinite(r) || r <= 0) throw new RangeError('The radius ratio must be finite and positive');
  if (r === .5) return {theta: PI, x:1, y:0, edge:'b'};
  if (r < .5) return {theta: PI, x:2*r, y:0, edge:'ab'};
  // On the right/down ray, x + y = 1. After the top semicircle,
  // cos(theta) - sin(theta) increases strictly from -1 to 1.
  const theta = 7*PI/4 - Math.acos((1 - 1/r)/Math.SQRT2);
  const x = r*(1-Math.cos(theta));
  return {theta, x, y:1-x, edge:'bc'};
}

function particle(r, color, main=false) {
  const exit = scaleExit(r);
  const path = Array.from({length:PARTS+1},(_,i)=>{
    const t=exit.theta*i/PARTS;
    return i===PARTS ? {x:exit.x,y:exit.y,t} : {x:r*(1-Math.cos(t)),y:r*Math.sin(t),t};
  });
  return {path, color, main, circle:{x:r,y:0,r}};
}

export const scaleScene = {
  title:'放缩圆：定入射点、定方向、变速率',
  explanation:'正粒子从 a 垂直 ab 向上入射，磁场垂直纸面向外。r = mv/(qB)，ω = qB/m。速率越大，半径越大，角速度却不变。入射点和切线方向固定，所以圆心始终在 ab 所在直线上。',
  hint:'先让 r/ab 从 0.30 变到 0.50：它们都转半周，时间相等。再越过 0.50：出射边改成 bc，偏转角超过 180°，但任意有限半径都不到 270°。原题选 A、D。',
  controls:[{id:'r',label:'半径比 r/ab（随速率增大）',min:.18,max:1.35,step:.01,value:.70}],
  presets:[
    {label:'从 ab 出射',values:{r:.30}},
    {label:'恰好到 b',values:{r:.50}},
    {label:'从 bc 出射',values:{r:.95}},
  ],
  create(params={}) {
    const value=Number(params.r);
    const r=Number.isFinite(value)&&value>0 ? Math.min(1.35,Math.max(.18,value)) : .70;
    const exit=scaleExit(r);
    const comparisons=COMPARISONS.filter(p=>Math.abs(p.r-r)>TOL);
    const particles=[...comparisons.map(p=>particle(p.r,p.color)),particle(r,MAIN,true)];
    const lastTime=Math.max(exit.theta,...comparisons.map(p=>scaleExit(p.r).theta));
    // Keep a common framing so changing speed does not change the length scale.
    const x0=-.21, y0=-1.51, x1=2.93, y1=1.54;
    const cX=2.4;
    return {
      view:[x0,y0,x1,y1],
      fields:[{kind:'magnetic',points:[[x0,0],[1,0],[1-y0,y0],[x1,y0],[x1,y1],[x0,y1]],direction:1}],
      lines:[
        {points:[[x0,0],[1,0],[1-y0,y0]],kind:'boundary'},
        {points:[[0,.055],[0,.32]],kind:'arrow'},
        {points:[[0,0],[1.38,0]],kind:'guide'},
      ],
      labels:[
        {x:-.07,y:-.12,text:'a'},
        {x:1,y:.13,text:'b'},
        {x:cX+.08,y:1-cX+.10,text:'c'},
        {x:2.61,y:1.28,text:'B 向外'},
      ],
      particles,
      duration:lastTime+.28,
      metrics:[
        ['半径比 r/ab',fixed(r,2)],
        ['出射位置',exit.edge==='b' ? 'b（拐角）' : exit.edge+' 边'],
        ['偏转角',fixed(180*exit.theta/PI,1)+'°'],
        ['在场时间 t/(m/qB)',fixed(exit.theta)],
        ['出射坐标（以 ab 为单位）','('+fixed(exit.x,2)+', '+fixed(exit.y,2)+')'],
      ],
      status:exit.edge==='b'
        ? '临界轨迹正好到 b，偏转角为 180°。'
        : exit.edge==='ab'
          ? '出口在 ab，偏转角固定为 180°，与同类轨迹等时。'
          : '出口在 bc；偏转角介于 180° 和 270° 之间。',
    };
  },
};
