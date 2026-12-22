// Windows のリリースビルドで余分なコンソール窓を出さない。
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod config;
mod glue;
#[cfg(target_os = "macos")]
mod macos;
mod presence;
mod scheduler;
mod shortcuts;
mod state;
mod tray;
mod updater;
mod windows;

use std::sync::{atomic::AtomicBool, Mutex};

use rainbreak_core::Timer;
use tauri::Manager;

use crate::state::AppState;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(shortcuts::plugin())
        .invoke_handler(tauri::generate_handler![
            commands::skip_break,
            commands::pause,
            commands::resume,
            commands::get_config,
            commands::get_app_version,
            commands::update_config,
            commands::quit,
            commands::capture_screen,
        ])
        .on_window_event(|window, event| {
            // HUD のドラッグ移動・リサイズを記憶する（デバウンス保存は windows 側）。
            if window.label() == "hud" {
                match event {
                    tauri::WindowEvent::Moved(pos) => {
                        windows::on_hud_moved(window.app_handle(), *pos);
                    }
                    tauri::WindowEvent::Resized(size) => {
                        windows::on_hud_resized(window.app_handle(), *size);
                    }
                    _ => {}
                }
            }
        })
        .setup(|app| {
            let handle = app.handle();
            let cfg = config::load(handle);
            app.manage(AppState {
                timer: Mutex::new(Timer::new(cfg.cycle())),
                config: Mutex::new(cfg),
                auto_pause_rendered: AtomicBool::new(false),
            });

            windows::init(handle);
            tray::build(handle)?;

            // 起動時に作業フェーズの初期表示（HUD バー）を一度配信する。
            glue::update_timer(handle, |timer| timer.current());

            scheduler::spawn(handle.clone());
            updater::spawn_startup_check(handle);
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
