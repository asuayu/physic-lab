const PI = Math.PI;
const TAU = PI * 2;
export const CONST = {
    mA: 0.1,
    mB: 0.5,
    L_AB: 0.5,
    L_FG: 0.5,
    L_BF: 1.75,
    R: 0.3,
    mu: 0.8,
    g: 10,
    aF: 8.0,
    T: 1.0,
    omega: TAU,
    v0Default: Math.sqrt(17),
};
CONST.L_CDE = PI * CONST.R;
CONST.L_BC = (CONST.L_BF - CONST.L_CDE) / 2;
CONST.L_EF = CONST.L_BC;
CONST.sB = CONST.L_AB;
CONST.sC = CONST.sB + CONST.L_BC;
CONST.sD = CONST.sC + CONST.L_CDE / 2;
CONST.sE = CONST.sC + CONST.L_CDE;
CONST.sF = CONST.sB + CONST.L_BF; // 2.25
CONST.sG = CONST.sF + CONST.L_FG; // 2.75

/** Convert arc length s in [0, 2.75] along U-track to 2D coordinates (meters) & unit tangent. */
export function trackPoint(s) {
    const sc = Math.max(0, Math.min(CONST.sG, s));
    const cx = CONST.sC;
    if (sc <= CONST.sC) {
        return { x: sc, y: -CONST.R, tx: 1, ty: 0, nx: 0, ny: 1, seg: sc <= CONST.sB ? "AB" : "BC" };
    }
    if (sc <= CONST.sE) {
        const phi = -PI / 2 + (sc - CONST.sC) / CONST.R;
        return {
            x: cx + CONST.R * Math.cos(phi),
            y: CONST.R * Math.sin(phi),
            tx: -Math.sin(phi),
            ty: Math.cos(phi),
            nx: -Math.cos(phi),
            ny: -Math.sin(phi),
            seg: "CDE",
        };
    }
    const dist = sc - CONST.sE;
    return {
        x: cx - dist,
        y: CONST.R,
        tx: -1,
        ty: 0,
        nx: 0,
        ny: -1,
        seg: sc <= CONST.sF ? "EF" : "FG",
    };
}

function beltForward(v0, vBelt) {
    const { L_AB, aF } = CONST;
    if (v0 > vBelt) {
        const xEq = (v0 * v0 - vBelt * vBelt) / (2 * aF);
        if (xEq >= L_AB) {
            const vB = Math.sqrt(Math.max(0, v0 * v0 - 2 * aF * L_AB));
            return { vB, tAB: (v0 - vB) / aF, tEq: Infinity, xEq, accel: -aF };
        }
        const t1 = (v0 - vBelt) / aF;
        return { vB: vBelt, tAB: t1 + (L_AB - xEq) / Math.max(1e-6, vBelt), tEq: t1, xEq, accel: -aF };
    }
    const xEq = (vBelt * vBelt - v0 * v0) / (2 * aF);
    if (xEq >= L_AB) {
        const vB = Math.sqrt(v0 * v0 + 2 * aF * L_AB);
        return { vB, tAB: (vB - v0) / aF, tEq: Infinity, xEq, accel: aF };
    }
    const t1 = (vBelt - v0) / aF;
    return { vB: vBelt, tAB: t1 + (L_AB - xEq) / Math.max(1e-6, vBelt), tEq: t1, xEq, accel: aF };
}

export function solveZhejiang2026({ v0 = CONST.v0Default, vBelt = 3.0 } = {}) {
    const { mA, mB, L_AB, L_BF, R, aF, omega } = CONST;
    const fwd = beltForward(v0, vBelt);
    const vB = fwd.vB;
    const tB1 = fwd.tAB;
    const tD1 = tB1 + (CONST.sD - CONST.sB) / Math.max(1e-6, vB);
    const tCol1 = tB1 + L_BF / Math.max(1e-6, vB);
    const nD = mA * vB * vB / R;

    const vA1 = -(mB - mA) / (mA + mB) * vB; // -2 m/s
    const vB1 = (2 * mA) / (mA + mB) * vB;   // +1 m/s
    const epMax = 0.5 * mB * vB1 * vB1;      // 0.25 J
    const ampB = vB1 / omega;

    const speedRet = Math.abs(vA1);
    const tB2 = tCol1 + L_BF / Math.max(1e-6, speedRet);
    const xStop = (speedRet * speedRet) / (2 * aF);
    const tStop = tB2 + speedRet / aF;

    let returned = false, tB3 = Infinity, vA2 = 0, tF2 = Infinity;
    let tCol2 = Infinity, uCol2 = 0, vBAtCol2 = 0, springState = "—", bDir = "—";
    if (vBelt > 1e-4 && xStop <= L_AB + 1e-9) {
        returned = true;
        const tAccel = Math.min(speedRet, vBelt) / aF;
        vA2 = Math.min(speedRet, vBelt);
        const xAccel = (vA2 * vA2) / (2 * aF);
        tB3 = tStop + tAccel + Math.max(0, xStop - xAccel) / Math.max(1e-6, vA2);
        tF2 = tB3 + L_BF / vA2;
        // Exact 2nd collision: u_a(tau) = vA2*(tau - tauF2) meets u_b(tau) = ampB*sin(omega*tau)
        const tauF2 = tF2 - tCol1;
        const f = (tau) => vA2 * (tau - tauF2) - ampB * Math.sin(omega * tau);
        let lo = tauF2, hi = tauF2 + 0.01;
        while (hi < tauF2 + 1.0 && f(lo) * f(hi) > 0) { lo = hi; hi += 0.01; }
        for (let i = 0; i < 40; i++) {
            const mid = 0.5 * (lo + hi);
            if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid;
        }
        const tauCol2 = 0.5 * (lo + hi);
        tCol2 = tCol1 + tauCol2;
        uCol2 = ampB * Math.sin(omega * tauCol2);
        vBAtCol2 = vB1 * Math.cos(omega * tauCol2); // >0 leftward (FG), <0 rightward (FE)
        springState = uCol2 > 1e-4 ? "压缩状态" : uCol2 < -1e-4 ? "伸长状态" : "原长";
        bDir = vBAtCol2 < -1e-4 ? "FE 方向（向右）" : vBAtCol2 > 1e-4 ? "FG 方向（向左）" : "瞬时静止";
    }
    const duration = returned ? tCol2 + 0.65 : tStop + 1.2;
    return {
        v0, vBelt, fwd, vB, nD, vA1, vB1, epMax, ampB, xStop, returned,
        tB1, tD1, tCol1, tB2, tStop, tB3, tF2, tCol2, vA2, uCol2, vBAtCol2,
        tauF2: returned ? tF2 - tCol1 : Infinity,
        tauCol2: returned ? tCol2 - tCol1 : Infinity,
        springState, bDir, duration,
    };
}

/** Sample instantaneous kinematic state of blocks a and b at time t (seconds). */
export function sampleState(sol, tRaw) {
    const t = Math.max(0, Math.min(sol.duration, tRaw));
    const { L_AB, sB, sF, aF, omega, mA, mB, R } = CONST;
    let sA = 0, vA = sol.v0, phase = "AB 传送带减速";

    if (t <= sol.tB1) {
        const { tEq, xEq, accel } = sol.fwd;
        if (t <= tEq) {
            sA = sol.v0 * t + 0.5 * accel * t * t;
            vA = sol.v0 + accel * t;
        } else {
            sA = xEq + sol.vBelt * (t - tEq);
            vA = sol.vBelt;
            phase = "AB 与传送带共速";
        }
    } else if (t <= sol.tCol1) {
        sA = sB + sol.vB * (t - sol.tB1);
        vA = sol.vB;
        phase = sA < CONST.sC ? "BC 匀速滑行" : sA <= CONST.sE ? "CDE 圆弧运动" : "EF 匀速逼近 b";
    } else if (t <= sol.tB2) {
        sA = sF + sol.vA1 * (t - sol.tCol1);
        vA = sol.vA1;
        phase = "碰撞反弹返回 B";
    } else if (t <= sol.tStop) {
        const dt = t - sol.tB2;
        sA = sB + sol.vA1 * dt + 0.5 * aF * dt * dt;
        vA = sol.vA1 + aF * dt;
        phase = sol.vBelt > 0 ? "传送带减速折返" : "静传送带减速停住";
    } else if (!sol.returned) {
        sA = Math.max(0, sB - sol.xStop);
        vA = 0;
        phase = "a 静止于传送带";
    } else if (t <= sol.tB3) {
        const dt = t - sol.tStop;
        const tAcc = sol.vA2 / aF;
        if (dt <= tAcc) {
            sA = (sB - sol.xStop) + 0.5 * aF * dt * dt;
            vA = aF * dt;
        } else {
            sA = (sB - sol.xStop) + 0.5 * aF * tAcc * tAcc + sol.vA2 * (dt - tAcc);
            vA = sol.vA2;
        }
        phase = "传送带向右加速回 B";
    } else if (t <= sol.tCol2) {
        sA = sB + sol.vA2 * (t - sol.tB3);
        vA = sol.vA2;
        phase = t < sol.tF2 ? "二次冲向 F 点" : "越过 F 追及 b";
    } else {
        // Elastic rebound after 2nd collision
        const vA2Out = ((mA - mB) * sol.vA2 + 2 * mB * sol.vBAtCol2) / (mA + mB);
        sA = Math.max(sB, sF + sol.uCol2 + vA2Out * (t - sol.tCol2));
        vA = vA2Out;
        phase = "二次碰撞后反弹";
    }

    let uB = 0, vB = 0;
    if (t >= sol.tCol1) {
        const tau = t - sol.tCol1;
        if (t <= sol.tCol2 || !sol.returned) {
            uB = sol.ampB * Math.sin(omega * tau);
            vB = sol.vB1 * Math.cos(omega * tau);
        } else {
            const vB2Out = (2 * mA * sol.vA2 + (mB - mA) * sol.vBAtCol2) / (mA + mB);
            const dt2 = t - sol.tCol2;
            uB = sol.uCol2 * Math.cos(omega * dt2) + (vB2Out / omega) * Math.sin(omega * dt2);
            vB = -sol.uCol2 * omega * Math.sin(omega * dt2) + vB2Out * Math.cos(omega * dt2);
        }
    }
    const ep = 0.5 * mB * omega * omega * uB * uB;
    const pA = trackPoint(sA);
    const pB = trackPoint(sF + uB);
    const nArc = pA.seg === "CDE" ? (mA * vA * vA / R) : 0;
    return { t, sA, vA, uB, vB, ep, pA, pB, nArc, phase, tau: Math.max(0, t - sol.tCol1) };
}
