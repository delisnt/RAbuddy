import { invoke } from "@tauri-apps/api/core";
import { achievements } from "../mocks";
import { GameStatus } from "../types";

/**
 * Payload finti per i pulsanti di prova dei toast: usano i comandi del backend
 * che emettono gli stessi eventi del watcher, così il toast passa dalla coda
 * vera dell'overlay con le impostazioni salvate. `test_achievement` non tocca
 * lo storico, quindi una prova non compare negli achievement recenti.
 */
const TEST_GAME_STATUS: GameStatus = {
  game_id: 4033,
  game_title: "Gioco di prova",
  game_icon: "",
  unlocked: 12,
  total: 36,
  hardcore: false,
};

export function sendTestAchievement() {
  return invoke("test_achievement", { cheevo: achievements[0] });
}

export function sendTestGameStatus() {
  return invoke("simulate_game_status", { status: TEST_GAME_STATUS });
}

export function sendTestGameCompleted() {
  return invoke("simulate_game_completed", {
    status: { ...TEST_GAME_STATUS, unlocked: TEST_GAME_STATUS.total },
  });
}
