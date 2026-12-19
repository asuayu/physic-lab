import test from "node:test";
import assert from "node:assert/strict";
import { translateExit, translateScene } from "../public/magnetic-models/translate-circle.mjs";

const close = (a, b, tol = 1e-10) => assert.ok(Math.abs(a-b) < tol, `${a} ≠ ${b}`);
const L = Math.SQRT2;

test("critical path touches BC at 45° and only exits AC at 90°", () => {
    const out = translateExit(1);
    assert.equal(out.edge, "AC");
    close(out.t, Math.PI / 2);
    close(out.x, 1);
    close(out.y, 0);
    close(out.touch.t, Math.PI / 4);
    close(out.touch.x + out.touch.y, L);
    const signedDistance = (t) => Math.sin(t) + Math.cos(t) - L;
    assert.ok(signedDistance(out.touch.t - 0.001) < 0);
    assert.ok(signedDistance(out.touch.t + 0.001) < 0);
    assert.equal(translateExit(1-1e-10).edge, "AC");
    assert.equal(translateExit(1+1e-10).edge, "BC");
});

test("first exit lies on the correct side, is outward, and has no earlier escape", () => {
    for (const direction of [1, -1]) {
        for (let k=1; k<140; k++) {
            const h=k/100, out=translateExit(h,direction);
            const point = (t) => [Math.sin(t), h + direction * (Math.cos(t)-1)];
            const inside = ([x,y]) => x>=-1e-12 && y>=-1e-12 && x+y<=L+1e-12;
            for (let i=0; i<200; i++) assert.ok(inside(point(out.t * i/200)));
            assert.ok(inside([out.x,out.y]));
            assert.ok(!inside(point(out.t+0.001)));
            close(out.edge === "AC" ? out.y : out.x+out.y, out.edge === "AC" ? 0 : L);
            assert.ok(out.t <= Math.PI/2+1e-12);
        }
    }
});

test("reverse-direction maximum and midpoint result disagree with distractors", () => {
    assert.ok(translateExit(0,-1).t < Math.PI/2);
    assert.ok(translateExit(0,-1).t > translateExit(0.01,-1).t);
    close(translateExit(L/2).x, Math.sqrt(Math.SQRT2-0.5));
});

test("renderer contract: finite ordered synchronized samples, exact highlighted touch", () => {
    for(const params of [{}, {entryHeight:0}, {entryHeight:1.14}, {entryHeight:0.02,fieldDirection:-1}]) {
        const scene = translateScene.create(params), main = scene.particles.find(p=>p.main);
        assert.ok(scene.particles.length>=5 && main.circle.r===1);
        assert.ok(Number.isFinite(scene.duration));
        for(const particle of scene.particles){
            assert.equal(particle.path[0].t,0);
            assert.ok(particle.path.at(-1).t <= scene.duration);
            particle.path.forEach((p,i)=> {
                assert.ok([p.x,p.y,p.t].every(Number.isFinite));
                if(i>0) assert.ok(p.t > particle.path[i-1].t);
            });
        }
        if(!Object.keys(params).length) assert.ok(main.path.some(p=>p.t === Math.PI / 4));
    }
});

test("translating entry height keeps the triangular magnetic field scale strictly constant", () => {
    const base = translateScene.create({ entryHeight: 0.2, fieldDirection: 1 }).view;
    const baseW = base[2] - base[0], baseH = base[3] - base[1];
    for (const fieldDirection of [1, -1]) {
        const ref = translateScene.create({ entryHeight: 0, fieldDirection }).view;
        close(ref[2] - ref[0], baseW);
        close(ref[3] - ref[1], baseH);
        for (const entryHeight of [0, 0.35, 0.7, 1.0, 1.41]) {
            assert.deepEqual(translateScene.create({ entryHeight, fieldDirection }).view, ref);
        }
    }
});
