// The desktop entry point (src/main.rs) and the mobile entry point (the
// `tauri::mobile_entry_point` attribute below, invoked by the generated Android/iOS app shells)
// both call into this one `run()` — the standard Tauri 2 dual-entry-point pattern so one crate
// serves all three platforms without duplicating setup.
//
// Plugin registration mirrors the four PhotoSource implementations in
// src/photo-source/{tauriDesktopSource,tauriAndroidSource,tauriIosSource}.ts:
// - fs + dialog: desktop channel, official first-party plugins (A2/A3, tech-plan.md).
// - sql: all three Tauri sub-channels, the shared metadata cache (A4).
// - android-mediastore / ios-photos: platform-gated, never compiled into the other targets.

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_sql::Builder::default().build());

    #[cfg(target_os = "android")]
    let builder = builder.plugin(tauri_plugin_android_mediastore::init());

    #[cfg(target_os = "ios")]
    let builder = builder.plugin(tauri_plugin_ios_photos::init());

    builder
        .run(tauri::generate_context!())
        .expect("error while running the Flux Gallery Tauri application");
}
