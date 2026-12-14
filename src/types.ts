/**
 * Tipi condivisi con il backend Rust.
 *
 * Quelli che attraversano davvero il confine (comandi ed eventi) arrivano da
 * `bindings.ts`, generato da `src-tauri/src/bindings.rs`: non vanno più scritti
 * a mano. Qui restano solo i tipi del frontend (impostazioni, forma dei form,
 * viste) e gli alias con i nomi usati dai componenti.
 */
import type {
  Achievement_Serialize,
  CredentialsInfo_Serialize,
  EmulatorConfig_Serialize,
  EmulatorProbe as BackendEmulatorProbe,
  GameStatus,
  UserStats_Serialize,
} from "./bindings";

export type {
  Completion,
  GameCard,
  GameStatus,
  MissingAchievement,
  WatcherStatus,
  WindowTarget,
} from "./bindings";

/** Achievement come lo manda il backend (evento `achievement-sent`). */
export type Achievement = Achievement_Serialize;

/** Statistiche del profilo RetroAchievements mostrate dalla Dashboard. */
export type UserStats = UserStats_Serialize;

/** Credenziali salvate: il frontend non riceve mai la API key. */
export type CredentialsInfo = CredentialsInfo_Serialize;

export type GameStatusToastProps = Pick<
  GameStatus,
  "game_id" | "game_title" | "game_icon" | "unlocked" | "total" | "hardcore"
> & {
  /** true quando il toast segnala il completamento del gioco. */
  completed?: boolean;
};

export type EmulatorKind = "retroarch" | "pcsx2" | "dolphin" | "custom";

export type WindowTargetKind = "windowTitle" | "processName";

/// Forma in cui il backend salva un emulatore: esattamente uno tra
/// `windowTitle` e `processName` (enum `WindowTarget` lato Rust).
export type EmulatorConfigJson = EmulatorConfig_Serialize;

/// Forma usata dal form: il bersaglio è esplicito e sempre valorizzato.
export type EmulatorConfig = {
  id: string;
  name: string;
  logPath: string;
  kind: EmulatorKind;
  targetKind: WindowTargetKind;
  targetValue: string;
};

export function emulatorFromJson(json: EmulatorConfigJson): EmulatorConfig {
  const processName = json.processName;
  const target =
    typeof processName === "string"
      ? { targetKind: "processName" as const, targetValue: processName }
      : { targetKind: "windowTitle" as const, targetValue: json.windowTitle ?? "" };

  return {
    id: json.id,
    name: json.name,
    logPath: json.logPath,
    kind: isEmulatorKind(json.kind) ? json.kind : "custom",
    ...target,
  };
}

/**
 * Il backend salva `kind` come stringa (accetta configurazioni scritte a mano):
 * il form invece lavora con i valori che sa mostrare, e uno sconosciuto diventa
 * "custom" invece di rompere la select.
 */
function isEmulatorKind(kind: string): kind is EmulatorKind {
  return (
    kind === "retroarch" ||
    kind === "pcsx2" ||
    kind === "dolphin" ||
    kind === "custom"
  );
}

export function emulatorToJson(emu: EmulatorConfig): EmulatorConfigJson {
  const { targetKind, targetValue, ...rest } = emu;
  return { ...rest, [targetKind]: targetValue } as EmulatorConfigJson;
}

/** Esito di "Prova aggancio"; l'errore è aggiunto dal frontend nell'invoke. */
export type EmulatorProbe = BackendEmulatorProbe & { error?: string };

export const EMULATOR_PRESETS: Pick<
  EmulatorConfig,
  "name" | "logPath" | "targetKind" | "targetValue" | "kind"
>[] = [
  {
    name: "RetroArch",
    logPath: "C:\\RetroArch-Win64\\logs\\retroarch.log",
    targetKind: "windowTitle",
    targetValue: "RetroArch",
    kind: "retroarch",
  },
  {
    name: "PCSX2",
    logPath: "C:\\Users\\%USERNAME%\\Documents\\PCSX2\\logs\\emuLog.txt",
    targetKind: "processName",
    targetValue: "pcsx2",
    kind: "pcsx2",
  },
  {
    name: "Dolphin",
    logPath:
      "C:\\Users\\%USERNAME%\\AppData\\Roaming\\Dolphin Emulator\\Logs\\dolphin.log",
    targetKind: "windowTitle",
    targetValue: "Dolphin",
    kind: "dolphin",
  },
];

export type ToastPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "top"
  | "bottom"
  | "left"
  | "right";
export type ToastStyleKind = "classic" | "ra" | "ps4" | "ps5" | "xbox360";

export type ToastSettings = {
  style: ToastStyleKind;
  position: ToastPosition;
  offsetX: number;
  offsetY: number;
  durationMs: number;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  fontSize: number;
  width: number;
  height: number;
};

export const DEFAULT_TOAST_SETTINGS: ToastSettings = {
  style: "classic",
  position: "top-left",
  offsetX: 8,
  offsetY: 8,
  durationMs: 3000,
  backgroundColor: "#000000",
  textColor: "#ffffff",
  accentColor: "#ffffff",
  fontSize: 14,
  width: 384,
  height: 64,
};

export type ToastItem =
  | { kind: "achievement"; toastId: string; data: Achievement }
  | { kind: "game-status"; toastId: string; data: GameStatus }
  | { kind: "game-completed"; toastId: string; data: GameStatus }
  | { kind: "notice"; toastId: string; data: { title: string; text: string } };

export type Achievements = {
  queue: ToastItem[];
  add: (item: ToastItem) => void;
  pop: () => void;
};

export type AchievementToastProps = Pick<
  Achievement,
  "title" | "description" | "points"
> & {
  /** Vuoto o assente: il toast usa l'icona generica. */
  badge?: string | null;
};
