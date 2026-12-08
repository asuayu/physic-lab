export const K = 8.9875517923; // V·m/nC
export const SOURCES = Object.freeze([{ x: -1.2, y: 0 }, { x: 1.2, y: 0 }].map(Object.freeze));
export const LIMIT = 60;
export function potential(x, y, qs) {
    let v = 0;
    for (let i = 0; i < SOURCES.length; i++) {
        if (qs[i] === 0) continue;
        const p = SOURCES[i], r = Math.hypot(x - p.x, y - p.y);
        if (r < 1e-10) return NaN;
        v += K * qs[i] / r;
    }
    return v;
}
export function cut(a, b, qs) {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
    const position = (s) => L ? { x: a.x + s * dx / L, y: a.y + s * dy / L } : a;
    const breaks = SOURCES.flatMap((p, i) => {
        if (qs[i] === 0 || !L) return [];
        const s = ((p.x - a.x) * dx + (p.y - a.y) * dy) / L;
        const h = ((p.x - a.x) * dy - (p.y - a.y) * dx) / L;
        return Math.abs(h) < 1e-9 && s >= -1e-9 && s <= L + 1e-9 ? [Math.max(0, Math.min(s, L))] : [];
    }).sort((x, y) => x - y);
    return { L, breaks, volts(s) { const p = position(s); return potential(p.x, p.y, qs); } };
}
