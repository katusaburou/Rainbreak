export function clamp(v: number, lo: number, hi: number): number {
	return Math.min(hi, Math.max(lo, v));
}

export function lerp(a: number, b: number, t: number): number {
	return a + (b - a) * t;
}

/** 等比補間（a, b > 0）。レート系パラメータを体感が滑らかな倍率変化で動かす。 */
export function expLerp(a: number, b: number, t: number): number {
	return a * Math.pow(b / a, t);
}
