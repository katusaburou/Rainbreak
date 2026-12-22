//! グローバルショートカット（Esc）。要件 §3.5 の「逃げ場を必ず残す」。
//!
//! 予兆／通り雨／雨上がり中だけ Esc を奪い、作業中はユーザーのエディタ等の
//! Esc を妨げないよう登録を解除する（実装計画 §3.3 の脚注）。

use rainbreak_core::Phase;
use tauri::{plugin::TauriPlugin, AppHandle, Manager, Wry};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Shortcut, ShortcutState};

use crate::{commands, state::AppState};

fn esc() -> Shortcut {
    Shortcut::new(None, Code::Escape)
}

/// Esc を奪うフェーズか。作業中とセット終了中（雨は降っていない）は奪わない。
fn captures_esc(phase: Phase) -> bool {
    !matches!(phase, Phase::Work | Phase::Finished)
}

/// Esc で休憩を切り上げるハンドラ付きのプラグインを作る。
pub fn plugin() -> TauriPlugin<Wry> {
    tauri_plugin_global_shortcut::Builder::new()
        .with_handler(|app, shortcut, event| {
            if event.state != ShortcutState::Pressed || shortcut != &esc() {
                return;
            }
            // [デッドロック回避] このハンドラはプラグインが内部の
            // shortcuts ミューテックスを保持したままメインスレッドで呼ぶ。
            // ここから同期的に do_skip → shortcuts::sync → unregister と
            // 進むと同じミューテックスを再取得して自己デッドロックし、
            // アプリ全体が固まる（休憩中の Esc で発生していた不具合）。
            // 仕事はすべて async ランタイムへ逃がし、ハンドラは即返す。
            let app = app.clone();
            tauri::async_runtime::spawn(async move {
                // 作業中・セット終了中は Esc を奪わない（sync が解除しているが二重防御）。
                let snap = app.state::<AppState>().timer.lock().unwrap().current();
                if snap.auto_pause_reason.is_none() && captures_esc(snap.phase) {
                    commands::do_skip(&app);
                }
            });
        })
        .build()
}

/// フェーズに応じて Esc の登録／解除を同期する。
pub fn sync(app: &AppHandle, phase: Phase) {
    let gs = app.global_shortcut();
    let shortcut = esc();
    if !captures_esc(phase) {
        let _ = gs.unregister(shortcut);
    } else if !gs.is_registered(shortcut) {
        let _ = gs.register(shortcut);
    }
}
