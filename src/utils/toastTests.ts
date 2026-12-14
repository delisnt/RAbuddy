import { commands } from "../bindings";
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
  return commands.testAchievement(achievements[0]);
}

export function sendTestGameStatus() {
  return commands.simulateGameStatus(TEST_GAME_STATUS);
}

export function sendTestGameCompleted() {
  return commands.simulateGameCompleted({
    ...TEST_GAME_STATUS,
    unlocked: TEST_GAME_STATUS.total,
  });
}
