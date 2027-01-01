#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[allow(unused_mut)]
    let mut builder = tauri::Builder::default()
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_system_insets::init());

    #[cfg(desktop)]
    {
        let window_state = tauri_plugin_window_state::Builder::default();
        // Windows draws its own title bar: a saved `decorated: true` from an older
        // version must not bring the native one back.
        #[cfg(windows)]
        let window_state = window_state.with_state_flags(
            tauri_plugin_window_state::StateFlags::all()
                - tauri_plugin_window_state::StateFlags::DECORATIONS,
        );

        builder = builder
            .plugin(window_state.build())
            .plugin(tauri_plugin_updater::Builder::new().build());
    }

    builder
        .run(tauri::generate_context!())
        .expect("error while running Numeric Methods");
}
