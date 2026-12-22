// [dev プレビュー] Tauri 外では phase イベントが来ないため、
// ?phase=shower などのクエリでフェーズを手動再現できるようにする。
// ?phase=clearing&last=1 で最終セットの虹・余韻も確認できる。
import { dev } from '$app/environment';
import type { Ambience, ColorMode, Phase } from '$lib/ipc';
import type { PhaseState } from './phaseState';

const PHASES: readonly string[] = ['work', 'incoming', 'shower', 'clearing', 'finished'] satisfies Phase[];

export function isBrowserPreview(): boolean {
	return dev && !('__TAURI_INTERNALS__' in window);
}

export interface PreviewParams {
	ambience: Ambience;
	colorMode: ColorMode;
	/** 再現するフェーズ。指定が無い・不正なら null。 */
	state: PhaseState | null;
}

export function parsePreviewParams(search: string): PreviewParams {
	const params = new URLSearchParams(search);
	const phase = params.get('phase');
	const remaining = Number(params.get('remaining'));
	return {
		ambience: params.get('ambience') === 'autumn' ? 'autumn' : 'rain',
		colorMode: params.get('mode') === 'light' ? 'light' : 'dark',
		state:
			phase !== null && PHASES.includes(phase)
				? {
						phase: phase as Phase,
						last_set: params.get('last') === '1',
						auto_paused: false,
						remaining_secs: params.has('remaining') && Number.isFinite(remaining) ? remaining : undefined
					}
				: null
	};
}
