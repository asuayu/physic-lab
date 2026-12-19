import test from "node:test";
import assert from "node:assert/strict";
import { CONST, solveZhejiang2026, sampleState, trackPoint } from "../public/exercise/zj2026-physics.mjs";

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, `${a} should be near ${b}`);

test("Part (1) stationary belt matches exact Zhejiang 2026 Q16 answers", () => {
    const sol = solveZhejiang2026({ v0: CONST.v0Default, vBelt: 0 });
    near(sol.vB, 3.0);
    near(sol.nD, 3.0);
    near(sol.vA1, -2.0);
    near(sol.vB1, 1.0);
    near(sol.epMax, 0.25);
    assert.equal(sol.returned, false);
    near(sol.xStop, 0.25);
    const atD = sampleState(sol, sol.tD1);
    near(atD.nArc, 3.0, 1e-5);
    const atMaxEp = sampleState(sol, sol.tCol1 + 0.25);
    near(atMaxEp.ep, 0.25, 1e-5);
});

test("Part (2) v'=3 m/s returns in 2.25 s and collides with b compressed moving toward FE", () => {
    const sol = solveZhejiang2026({ v0: CONST.v0Default, vBelt: 3.0 });
    near(sol.vB, 3.0);
    assert.equal(sol.returned, true);
    near(sol.xStop, 0.25);
    near(sol.tauF2, 2.25);
    assert.ok(sol.tauCol2 > 2.25 && sol.tauCol2 < 2.5);
    assert.ok(sol.uCol2 > 0.1, "spring must be compressed at 2nd collision");
    assert.ok(sol.vBAtCol2 < 0, "block b must move in FE direction (rightward)");
    assert.equal(sol.springState, "压缩状态");
    assert.match(sol.bDir, /FE/);
    for (let i = 0; i <= 50; i++) {
        const s = sampleState(sol, sol.duration * i / 50);
        assert.ok([s.sA, s.vA, s.uB, s.vB, s.ep, s.pA.x, s.pA.y].every(Number.isFinite));
    }
    const pD = trackPoint(CONST.sD);
    near(pD.y, 0, 1e-6);
    near(pD.nx, -1, 1e-6);
});
