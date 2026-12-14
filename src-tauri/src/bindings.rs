//! Unico elenco dei comandi esposti al frontend.
//!
//! Da qui nascono sia l'`invoke_handler` di Tauri sia `src/bindings.ts`: i tipi
//! TypeScript non si scrivono più a mano. Per rigenerare il file basta
//! `cargo test` (il test in fondo a questo modulo lo riscrive); la CI verifica
//! che il file committato sia aggiornato.

use crate::commands;
use tauri_specta::{collect_commands, Builder};

/// Comandi invocabili dal frontend e tipi che ne derivano.
pub(crate) fn builder() -> Builder<tauri::Wry> {
    Builder::<tauri::Wry>::new().commands(collect_commands![
        commands::simulate_achievement,
        commands::test_achievement,
        commands::simulate_game_status,
        commands::simulate_game_completed,
        commands::save_credentials,
        commands::delete_credentials,
        commands::verify_credentials,
        commands::get_credentials,
        commands::get_user_stats,
        commands::open_ra_profile,
        commands::save_emulators,
        commands::get_emulators,
        commands::detect_emulators,
        commands::probe_emulator,
        commands::get_watcher_statuses,
        commands::get_achievement_history,
        commands::open_log_folder,
        commands::close_panel,
        commands::get_panel_auto_open,
        commands::set_panel_auto_open,
        commands::get_panel_shortcut,
        commands::set_panel_shortcut,
        commands::get_game_card,
        commands::get_notifications_muted,
        commands::set_notifications_muted
    ])
}

#[cfg(test)]
mod tests {
    use super::*;
    use specta_typescript::Typescript;

    /// Riscrive `src/bindings.ts`. La CI fallisce se il risultato differisce
    /// dal file committato, così non può restare indietro rispetto al backend.
    #[test]
    fn rigenera_i_tipi_del_frontend() {
        builder()
            .export(Typescript::default(), "../src/bindings.ts")
            .expect("export dei tipi TypeScript");
    }
}
