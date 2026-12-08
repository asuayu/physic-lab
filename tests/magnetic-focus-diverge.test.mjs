import test from 'node:test';
import assert from 'node:assert/strict';
import {focusScene, divergeScene, traceMagneticLens} from '../public/magnetic-models/focus-diverge.mjs';

const near = (a, b, epsilon=1e-8) => assert.ok(Math.abs(a - b) < epsilon, `${a} should be near ${b}`);
const radius = ({x,y}) => Math.hypot(x,y);
const timeMonotonic = p => {
    p.path.forEach(({x,y,t}, i) => {
        assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(t));
        if (i) assert.ok(t > p.path[i-1].t);
    });
};

test('reference particles follow both fields, turn at PQ, and exit B at the same A′', () => {
    for (let deg=15; deg<=165; ++deg) {
        const theta = deg * Math.PI / 180;
        const particle = traceMagneticLens(theta);
        const {firstExit, electricEntry, electricTurn, electricExit, returnEntry, finalExit} = particle.events;
        assert.equal(particle.outcome, 'return');
        near(firstExit.t, theta);
        near(firstExit.x, Math.sin(theta));
        near(firstExit.y, -Math.cos(theta));
        near(radius(firstExit),1);
        near(electricEntry.x,1);
        near(electricTurn.x,3);
        near(electricExit.x,1);
        near(electricExit.t - electricEntry.t,8);
        near(returnEntry.y,firstExit.y);
        near(radius(returnEntry),1);
        near(finalExit.x,0);
        near(finalExit.y,1);
        near(particle.magneticTime,Math.PI);
        near(finalExit.t,Math.PI + 8 + 2 * (1 - Math.sin(theta)));
        timeMonotonic(particle);
    }
});

test('changing only positive charge-to-mass ratio changes magnetic exit and electric fate', () => {
    for (let i=50; i<=150; ++i) {
        const k = i / 100;
        const p = traceMagneticLens(Math.PI / 2, k);
        const {firstExit, electricEntry, electricExit, returnEntry, finalExit} = p.events;
        near(radius(firstExit),1);
        near(firstExit.x,2*k/(1+k*k));
        near(firstExit.y,(1-k*k)/(1+k*k));
        near(firstExit.t,2*Math.atan(k)/k);
        near(p.circle.r,1/k);
        near(electricEntry.x,1);
        assert.ok(electricExit.x >= 1-1e-8 && electricExit.x <= 3+1e-8);
        assert.ok(Math.abs(electricExit.y)<=1+1e-8);
        if (p.outcome === 'right') near(electricExit.x,3);
        if (p.outcome === 'top') near(electricExit.y,1);
        if (p.outcome === 'bottom') near(electricExit.y,-1);
        if (returnEntry) near(radius(returnEntry),1);
        if (finalExit) near(radius(finalExit),1);
        timeMonotonic(p);
    }
    assert.equal(traceMagneticLens(Math.PI/2,.65).outcome,'top');
    assert.equal(traceMagneticLens(Math.PI/2,.8).outcome,'right');
    assert.equal(traceMagneticLens(Math.PI/2,1.35).outcome,'bottom');
    const changedReturn = traceMagneticLens(Math.PI/2,1.01).events.finalExit;
    assert.ok(changedReturn && changedReturn.x > 1e-4);
});

test('comparison defaults have reference beam, and zero spread has one representative trajectory', () => {
    for (const scene of [focusScene,divergeScene]) {
        const figure = scene.create();
        assert.equal(figure.particles.length,5);
        assert.equal(figure.particles.filter(x=>x.main).length,1);
        assert.ok(figure.duration > Math.max(...figure.particles.map(p=>p.path.at(-1).t)));
        assert.equal(figure.fields.length,2);
    }
    assert.equal(focusScene.create({focusSpread:0}).particles.length,1);
    assert.equal(divergeScene.create({chargeSpread:0}).particles.length,1);
    const focus = focusScene.create();
    assert.ok(focus.particles.filter(x=>x.main)[0].events.finalExit.t < focus.particles[0].events.finalExit.t);
});
