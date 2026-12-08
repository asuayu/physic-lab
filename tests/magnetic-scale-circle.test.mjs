import test from 'node:test';
import assert from 'node:assert/strict';
import {scaleScene, scaleExit} from '../public/magnetic-models/scale-circle.mjs';
const approx=(x,y,e=1e-10)=>assert.ok(Math.abs(x-y)<=e,`${x} is not near ${y}`);
test('exit on ab has identical half-turn time at distinct speeds; radius 1/2 reaches b',()=>{
  for(const r of [.18,.30,.49]) assert.deepEqual(scaleExit(r),{theta:Math.PI,x:2*r,y:0,edge:'ab'});
  assert.deepEqual(scaleExit(.50),{theta:Math.PI,x:1,y:0,edge:'b'});
});
test('bc exit is on the actual ray, and all prior orbit points are inside the magnetic field',()=>{
  let prev=Math.PI;
  for(const r of [.50001,.52,.70,1,1.35,2,10,1000]) {
    const {theta,x,y,edge}=scaleExit(r);
    assert.equal(edge,'bc');
    assert.ok(x>1&&y<0&&theta>prev&&theta<1.5*Math.PI);
    approx(x+y,1);
    approx((x-r)**2+y*y,r*r,2e-9);
    for(let i=1;i<200;i++){
      const a=theta*i/200;
      const px=r*(1-Math.cos(a)),py=r*Math.sin(a);
      assert.ok(px<=1?py>=0:px+py>=1);
    }
    prev=theta;
  }
  approx(scaleExit(1e8).theta,1.5*Math.PI,2e-8);
});
test('normalized trajectories begin together and the main one ends exactly at exit',()=>{
  for(const r of [.30,.50,.70,.95,1.35]){
    const scene=scaleScene.create({r});
    const {theta,x,y}=scaleExit(r);
    assert.equal(scene.particles.filter(p=>p.main).length,1);
    const main=scene.particles.find(p=>p.main);
    assert.deepEqual(main.circle,{x:r,y:0,r});
    assert.deepEqual(main.path[0],{x:0,y:0,t:0});
    assert.deepEqual(main.path.at(-1),{x,y,t:theta});
    for(const particle of scene.particles)assert.ok(scene.duration>particle.path.at(-1).t);
  }
});
