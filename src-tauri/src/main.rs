// Prevents an additional console window from appearing on Windows in release builds. Do not
// remove — this is the standard Tauri 2 scaffold guard, not specific to this project.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    flux_gallery_lib::run();
}
