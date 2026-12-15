use agent::EngineHealth;

#[tauri::command]
fn engine_health() -> EngineHealth {
    agent::check_health()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![engine_health])
        .run(tauri::generate_context!())
        .expect("fatal failure running Tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn health_command_returns_ok() {
        let h = engine_health();
        assert_eq!(h.status, "ok");
    }
}
