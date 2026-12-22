import { captureScreen } from '$lib/ipc';

/** 画面キャプチャ（屈折元背景）の更新間隔。雨ガラス越しの像を実画面に追従させる。 */
const REFRESH_MS = 2500;
/** 連続でこの回数失敗したら、静止画背景のまま続行する。 */
const MAX_FAILURES = 3;

/**
 * 現在のディスプレイ表示を定期的に取り込み、雨ガラスの屈折元背景を差し替える（モードB）。
 * Tauri 外（ブラウザプレビュー）や旧バックエンドでは失敗するので、
 * 連続失敗でループを止めて静止画（モードA）のまま続行する。
 */
export class BackgroundCapture {
	private timer: ReturnType<typeof setInterval> | null = null;
	private inFlight = false;
	private failures = 0;

	constructor(
		/** 背景が必要な状態か。キャプチャの完了を待つ間に変わり得るので都度確認する。 */
		private isNeeded: () => boolean,
		private apply: (dataUrl: string) => Promise<void>
	) {}

	start(): void {
		if (this.timer || !this.isNeeded()) return;
		this.failures = 0;
		void this.refresh();
		this.timer = setInterval(() => void this.refresh(), REFRESH_MS);
	}

	stop(): void {
		if (this.timer) clearInterval(this.timer);
		this.timer = null;
	}

	private async refresh(): Promise<void> {
		if (this.inFlight || !this.isNeeded()) return;
		this.inFlight = true;
		try {
			const dataUrl = await captureScreen();
			if (!this.isNeeded()) return;
			await this.apply(dataUrl);
			this.failures = 0;
		} catch (e) {
			if (++this.failures >= MAX_FAILURES) {
				console.warn('rain: 画面キャプチャに失敗。静止画背景のまま続行します。', e);
				this.stop();
			}
		} finally {
			this.inFlight = false;
		}
	}
}
