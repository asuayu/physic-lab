import test from 'node:test';
import assert from 'node:assert/strict';
import {ellipse,triangle,left,right,distance,norm,sub} from '../public/math-geometry.js';
const near = (x,y)=>assert.ok(Math.abs(x-y)<1e-9);
test('Fermat point moves to A at 120 degrees',()=>{
  for(let a=40;a<=150;a++){
    const {best,sum,vertices}=triangle(a);
    assert.equal(distance(best,vertices[0])<1e-9,a>=120);
    for(let x=-5;x<=5;x+=.25) for(let y=0;y<=5;y+=.25)
      assert.ok(sum([x,y])+1e-9>=sum(best));
    if(a>=120) near(sum(best),10);
    else near(distance(vertices[1],best),2*best[1]);
  }
});
test('ellipse reflection and pedal circle including endpoints',()=>{
  for(let t=0;t<=360;t++){
    const {p,foot,mirror,tangent}=ellipse(t);
    near(distance(p,left)+distance(p,right),10);
    near(distance(right,mirror),10);
    near(distance(p,mirror)+distance(p,right),10);
    near(norm(foot),5);
    const [x,y]=sub(foot,left);
    near(x*tangent[0]+y*tangent[1],0);
    const [u,v]=sub(foot,p);
    near(u*tangent[1]-v*tangent[0],0);
  }
});
