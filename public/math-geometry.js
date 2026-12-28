export const rad = Math.PI / 180;
export const add = ([x,y],[u,v],k=1) => [x+k*u,y+k*v];
export const sub = (a,b) => add(a,b,-1);
export const norm = v => Math.hypot(...v);
export const distance = (a,b) => norm(sub(a,b));
export function triangle(angle) {
  const w = 5*Math.sin(angle*rad/2), h = 5*Math.cos(angle*rad/2);
  const vertices = [[0,h],[-w,0],[w,0]];
  const best = [0, Math.min(h,w/Math.sqrt(3))];
  const sum = p => vertices.reduce((s,v)=>s+distance(v,p),0);
  return {vertices,best,sum,h,w};
}
export const left = [-4,0], right = [4,0];
export function ellipse(t) {
  const x = Math.cos(t*rad), y = Math.sin(t*rad);
  const p = [5*x,3*y], normal = [3*x,5*y];
  const foot = add(left,normal,(15+12*x)/norm(normal)**2);
  const mirror = add(foot,sub(foot,left));
  return {p,foot,mirror,tangent:[-5*y,3*x]};
}
