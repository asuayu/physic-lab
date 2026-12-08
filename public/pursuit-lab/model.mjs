export const initialGap = 10;
export const acceleration = 1;
export const leadSpeed = 2;
export const endTime = 7.5;

export function motion(t) {
    const xA = acceleration * t * t / 2;
    const dB = leadSpeed * t;
    const xB = initialGap + dB;
    const signedGap = xB - xA;
    return { xA, dB, xB, vA: acceleration * t, vB: leadSpeed, signedGap, distance: Math.abs(signedGap) };
}

const equalTime = leadSpeed / acceleration;
const meetTime = (leadSpeed + Math.sqrt(leadSpeed ** 2 + 2 * acceleration * initialGap)) / acceleration;
export const events = Object.freeze({ equalTime, meetTime, meetX: motion(meetTime).xA });
