import test from "node:test";
import assert from "node:assert/strict";
import { endTime, events, motion } from "../public/pursuit-lab/model.mjs";

test("initial positions and velocities match the classroom problem", () => {
    assert.deepEqual(motion(0), { xA: 0, dB: 0, xB: 10, vA: 0, vB: 2, signedGap: 10, distance: 10 });
});
test("gap increases then decreases at equal velocity (t=2 s)", () => {
    assert.equal(events.equalTime, 2);
    assert.equal(motion(2).vA, motion(2).vB);
    assert.equal(motion(2).distance, 12);
    assert.ok(motion(1.99).distance < 12);
    assert.ok(motion(2.01).distance < 12);
});
test("meeting position and time are analytic, then A overtakes B", () => {
    assert.ok(Math.abs(events.meetTime - (2 + Math.sqrt(24))) < 1e-12);
    const meet = motion(events.meetTime);
    assert.ok(Math.abs(meet.signedGap) < 1e-12);
    assert.ok(Math.abs(events.meetX - 23.79795897113271) < 1e-12);
    assert.ok(motion(endTime).signedGap < 0);
    assert.equal(motion(endTime).distance, -motion(endTime).signedGap);
    assert.ok(motion(endTime).xA < 30);
});
