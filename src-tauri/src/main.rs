// Release builds must not flash a console window behind the app.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

/// Assert Per-Monitor-V2 DPI awareness before any window exists.
///
/// The manifest (`windows-app-manifest.xml`) already declares it and it is embedded
/// in the binary, but declaring it here as well makes the contract explicit and
/// immune to the manifest being dropped or overridden by a bundler. `main` is the
/// only point guaranteed to run before Tauri creates the first HWND.
///
/// WebView2 derives its CSS viewport from the host's DPI awareness, so getting this
/// wrong scales the whole UI: on a 150% display the webview would lay out against
/// physical pixels and every element would render 1.5x too large.
///
/// Declared by hand rather than pulling in `windows-sys` for one call. Note this is a
/// no-op (returns ERROR_ACCESS_DENIED) when the manifest already set awareness,
/// which is the expected case and not an error.
#[cfg(windows)]
fn assert_dpi_awareness() {
    use std::ffi::c_void;
    extern "system" {
        fn SetProcessDpiAwarenessContext(value: *mut c_void) -> i32;
    }
    /// DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2
    const PER_MONITOR_AWARE_V2: *mut c_void = -4isize as *mut c_void;
    // SAFETY: one Win32 call with a constant documented context value, before any
    // window exists. Failure is non-fatal (the OS or manifest already chose a mode).
    unsafe {
        SetProcessDpiAwarenessContext(PER_MONITOR_AWARE_V2);
    }
}

#[cfg(not(windows))]
fn assert_dpi_awareness() {}

fn main() {
    assert_dpi_awareness();
    easy_to_design_lib::run()
}