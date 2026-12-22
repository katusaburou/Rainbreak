// prefers-reduced-motion を自動で尊重するためのヘルパ（要件 §4）。
// 設定項目にはせず、OS の設定をそのまま反映する。

export function prefersReducedMotion(): boolean {
	if (typeof window === 'undefined' || !window.matchMedia) return false;
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
