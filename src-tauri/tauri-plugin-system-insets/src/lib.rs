use tauri::{
    plugin::{Builder, TauriPlugin},
    Runtime,
};

/// Registers the native Android side of the plugin, which pads the WebView
/// by the system-bar insets (see `SystemInsetsPlugin.kt`). No-op elsewhere.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("system-insets")
        .setup(|_app, _api| {
            #[cfg(target_os = "android")]
            _api.register_android_plugin(
                "app.jksoftware.numericmethods.systeminsets",
                "SystemInsetsPlugin",
            )?;
            Ok(())
        })
        .build()
}
