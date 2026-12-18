import test from "node:test";
import assert from "node:assert/strict";
import { straightBoundaryExit, straightBoundaryScene, stripFieldExit, stripFieldScene, circularFieldExit, circularFieldScene } from "../public/magnetic-models/boundary-models.mjs";
import { squareFieldExit, squareFieldScene, triangleFieldExit, triangleFieldScene } from "../public/magnetic-models/polygon-models.mjs";
import { traceSingleFocus, singleFocusScene, traceSingleDiverge, singleDivergeScene } from "../public/magnetic-models/single-focus-diverge.mjs";
import { traceRingConfinement, ringConfinementScene, coverageMetrics, magneticCoverageScene } from "../public/magnetic-models/confinement-coverage.mjs";

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, `${a} should be near ${b}`);

test("straight, strip, and circular boundaries obey textbook analytical laws", () => {
    const minor = straightBoundaryExit(Math.PI / 6, 1);
    const major = straightBoundaryExit(Math.PI / 6, -1);
    near(minor.sweep + major.sweep, 2 * Math.PI);
    near(minor.chord, 2 * Math.sin(Math.PI / 6));
    near(major.chord, 2 * Math.sin(Math.PI / 6));

    assert.equal(stripFieldExit(0.6, 0).edge, "left");
    assert.equal(stripFieldExit(1.0, 0).tangent, true);
    assert.equal(stripFieldExit(1.5, 0).edge, "right");
    near(stripFieldExit(2.0, 0).sweep, Math.PI / 6);

    for (const r of [0.5, 1, Math.sqrt(3)]) {
        const c = circularFieldExit(r, 0);
        near(Math.tan(c.sweep / 2), 1 / r);
        near(c.xExit * c.vxOut + c.yExit * c.vyOut, 1, 1e-5); // radial exit
    }
});

test("square and equilateral triangle boundaries hit exact critical vertices", () => {
    assert.equal(squareFieldExit(0.2, 0.5).edge, "AD");
    near(squareFieldExit(0.2, 0.5).sweep, Math.PI);
    assert.equal(squareFieldExit(0.25, 0.5).edge, "D");
    assert.equal(squareFieldExit(1.25, 0.5).edge, "C");
    assert.equal(squareFieldExit(1.6, 0.5).edge, "BC");

    near(triangleFieldExit(0.3, 0).sweep, 2 * Math.PI / 3);
    assert.equal(triangleFieldExit(1 / Math.sqrt(3), 0).edge, "C");
    near(triangleFieldExit(Math.sqrt(3), 0).sweep, Math.PI / 6);
});

test("pure single-field focus, diverge, ring confinement, and coverage are exact", () => {
    for (const y0 of [-0.7, -0.3, 0, 0.4, 0.8]) {
        const f = traceSingleFocus(y0, 1);
        near(f.exit.x, 0, 1e-6);
        near(f.exit.y, 1, 1e-6);
    }
    for (const deg of [35, 60, 90, 120, 145]) {
        const d = traceSingleDiverge(deg * Math.PI / 180, 1);
        near(d.vxOut, 1, 1e-6);
        near(d.vyOut, 0, 1e-6);
    }
    const crit = traceRingConfinement(0.375, 0.5, 3);
    assert.equal(crit.confined, true);
    assert.equal(crit.tangent, true);
    assert.equal(traceRingConfinement(0.48, 0.5, 1).confined, false);
    near(coverageMetrics(0, 180).area, 1.5 * Math.PI);
    near(coverageMetrics(1, 90).rMinCircle, Math.SQRT1_2);
});

test("all 9 new single-field scenes satisfy renderer path monotonicity contract", () => {
    const scenes = [straightBoundaryScene, stripFieldScene, circularFieldScene, squareFieldScene,
        triangleFieldScene, singleFocusScene, singleDivergeScene, ringConfinementScene, magneticCoverageScene];
    for (const scene of scenes) {
        const fig = scene.create();
        assert.ok(fig.particles.length >= 1 && Number.isFinite(fig.duration));
        for (const p of fig.particles) {
            p.path.forEach((pt, i) => {
                assert.ok([pt.x, pt.y, pt.t].every(Number.isFinite));
                if (i > 0) assert.ok(pt.t >= p.path[i - 1].t);
            });
        }
    }
});
