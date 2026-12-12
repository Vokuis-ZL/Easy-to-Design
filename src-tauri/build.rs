fn main() {
    // The custom manifest is what makes this app DPI-aware; see that file's header for
    // the symptom it fixes. It replaces Tauri's default manifest wholesale, so it also
    // has to carry the Common Controls dependency Tauri's own manifest had.
    let windows = tauri_build::WindowsAttributes::new()
        .app_manifest(include_str!("windows-app-manifest.xml"));
    tauri_build::try_build(tauri_build::Attributes::new().windows_attributes(windows))
        .expect("failed to run tauri-build");
}