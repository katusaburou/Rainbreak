/** 休憩の風景（雨・紅葉）の描画に共通する操作。overlay ページがフェーズに応じて呼ぶ。 */
export interface Scenery {
	/** 演出の強さ（0..1）。予兆＝0→強、休憩＝1、雨上がり＝→0。 */
	setIntensity(value: number): void;
	/** キャンバス全体の不透明度の上限（0..1）と、その切替にかける時間。 */
	setMaxOpacity(value: number, fadeMs?: number): void;
	start(): void;
	stop(): void;
}
