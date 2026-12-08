import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K, potential, cut } from '../public/potential-lab/model.mjs';
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9);
test('signed superposition and inverse distance', () => {
    near(potential(-1.2, 1, [2, 0]), 2 * K);
    near(potential(-1.2, 2, [2, 0]), K);
    near(potential(0, 0, [3, -3]), 0);
    near(potential(0, 0, [3, 3]), 5 * K);
});
test('only an occupied source is singular', () => {
    assert.ok(Number.isNaN(potential(-1.2, 0, [1, 0])));
    near(potential(-1.2, 0, [0, 0]), 0);
});
test('slice arc length, both singularities, and reversed endpoints', () => {
    const a = { x: -3, y: 0 }, b = { x: 3, y: 0 };
    const f = cut(a, b, [2, -2]);
    near(f.L, 6); near(f.breaks[0], 1.8); near(f.breaks[1], 4.2); near(f.volts(3), 0);
    near(cut(b, a, [2, -2]).volts(2), f.volts(4));
});
test('parallel displaced slice is continuous; identical endpoints have zero length', () => {
    const a = { x: -3, y: 1 }, b = { x: 3, y: 1 };
    assert.deepEqual(cut(a, b, [2, -2]).breaks, []);
    near(cut(a, a, [2, -2]).L, 0);
});
