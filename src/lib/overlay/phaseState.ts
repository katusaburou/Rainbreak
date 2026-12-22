import type { PhaseChanged } from '$lib/ipc';

// Rust（crates/core/src/phase.rs）の同名の定数と一致させる。
export const INCOMING_LEAD_SECS = 30;
export const CLEARING_SECS = 3;
/** 最終セットの雨上がり（虹のタイムライン）。 */
export const FINAL_CLEARING_SECS = 10;

/** overlay の演出を決めるフェーズの状態。残り秒が不明なら、フェーズの先頭から演出する。 */
export type PhaseState = Pick<PhaseChanged, 'phase' | 'last_set' | 'auto_paused'> & {
	remaining_secs?: number;
};

/** フェーズの長さ `total` のうち経過した秒数。 */
export function elapsedSecs(total: number, remaining: number = total): number {
	return Math.max(0, total - remaining);
}
