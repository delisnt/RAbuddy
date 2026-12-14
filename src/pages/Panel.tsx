import {
  useCallback,
  useEffect,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { GameCard } from "../types";
import { formatShortcut } from "../utils/shortcut";
import { completionPercent, formatSessionDuration } from "../utils/session";
import {
  sendTestAchievement,
  sendTestGameCompleted,
  sendTestGameStatus,
} from "../utils/toastTests";
import ToastSettingsForm from "../components/ToastSettingsForm/ToastSettingsForm";
import StatusMessage from "../components/StatusMessage/StatusMessage";

/**
 * Pannello di gioco: la finestra è trasparente e copre l'emulatore, quindi si
 * vede il velo scuro con la scheda al centro. La scheda "Partita" mostra
 * progresso, obiettivi mancanti e sessione; la scheda "Toast" regola l'aspetto
 * delle notifiche e manda toast di prova veri all'overlay.
 */

const PANEL_TABS = [
  { id: "game", label: "Partita" },
  { id: "toast", label: "Toast" },
] as const;

type PanelTab = (typeof PANEL_TABS)[number]["id"];

function Panel() {
  const [card, setCard] = useState<GameCard | null>(null);
  const [shortcut, setShortcut] = useState("F10");
  const [muted, setMuted] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [tab, setTab] = useState<PanelTab>("game");
  const [error, setError] = useState<string | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const refreshCard = useCallback(() => {
    void invoke<GameCard | null>("get_game_card")
      .then((value) => setCard(value ?? null))
      .catch((err) => console.error("Lettura scheda gioco fallita:", err));
  }, []);

  // Il pannello nasce all'avvio dell'app, nascosto: la scheda si rilegge
  // dal backend a ogni evento che la cambia e a ogni apertura.
  useEffect(() => {
    refreshCard();
    const subscriptions = [
      listen("game-loaded", refreshCard),
      listen("game-unloaded", () => {
        setCard(null);
        setMuted(false);
      }),
      listen("game-progress-updated", refreshCard),
      listen("achievement-sent", refreshCard),
      listen<boolean>("notifications-muted", (event) =>
        setMuted(event.payload),
      ),
      listen<boolean>("panel-visibility", (event) => {
        if (!event.payload) return;
        setTestError(null);
        refreshCard();
        setNow(Date.now());
        void invoke<string>("get_panel_shortcut")
          .then(setShortcut)
          .catch(() => {});
        void invoke<boolean>("get_notifications_muted")
          .then(setMuted)
          .catch(() => {});
      }),
    ];
    return () => {
      for (const subscription of subscriptions) {
        void subscription.then((unlisten) => unlisten());
      }
    };
  }, [refreshCard]);

  // La durata avanza mentre il pannello è aperto con un gioco in corso.
  useEffect(() => {
    if (!card) return;
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [card]);

  // Esc chiude e restituisce il focus all'emulatore (lo fa il backend).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        void invoke("close_panel");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleMuted = () => {
    setError(null);
    invoke("set_notifications_muted", { muted: !muted })
      .then(() => setMuted(!muted))
      .catch((err) => {
        console.error("Modifica notifiche fallita:", err);
        setError("Impossibile cambiare le notifiche.");
      });
  };

  const runTest = (send: () => Promise<unknown>) => {
    setTestError(null);
    send().catch((err) => {
      console.error("Invio del toast di prova fallito:", err);
      setTestError("Invio del toast di prova non riuscito.");
    });
  };

  const selectTab = (next: PanelTab) => {
    setTab(next);
    setTestError(null);
  };

  // Le frecce spostano la scheda attiva e il focus, come una tablist nativa.
  const onTabKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const current = PANEL_TABS.findIndex((option) => option.id === tab);
    let next: number;
    if (event.key === "ArrowRight") {
      next = (current + 1) % PANEL_TABS.length;
    } else if (event.key === "ArrowLeft") {
      next = (current - 1 + PANEL_TABS.length) % PANEL_TABS.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = PANEL_TABS.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const id = PANEL_TABS[next].id;
    selectTab(id);
    document.getElementById(`panel-tab-${id}`)?.focus();
  };

  const status = card?.status;
  const percent = status ? completionPercent(status.unlocked, status.total) : 0;
  const sessionSeconds = card ? now / 1000 - card.started_at : 0;

  return (
    <div
      className="flex h-screen w-screen items-center justify-center bg-black/60 p-8"
      onClick={() => void invoke("close_panel")}
    >
      <section
        role="dialog"
        aria-label="Pannello di gioco"
        className="flex max-h-full w-full max-w-2xl flex-col gap-4 rounded border border-ink-600 bg-ink-950 p-6 text-fg shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center gap-4">
          {status?.game_icon && (
            <img
              src={status.game_icon}
              alt=""
              className="h-14 w-14 shrink-0 rounded ring-1 ring-ink-600"
            />
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold">
              {status?.game_title ?? "Nessun gioco in corso"}
            </h1>
            {status && (
              <p className="text-sm text-fg-muted">
                {status.hardcore ? "Hardcore · " : ""}
                {status.total > 0
                  ? `${status.unlocked}/${status.total} obiettivi sbloccati`
                  : "Obiettivi non disponibili"}
              </p>
            )}
          </div>
        </header>

        <div
          role="tablist"
          aria-label="Sezioni del pannello"
          onKeyDown={onTabKeyDown}
          className="flex w-fit gap-1 rounded border border-ink-600 bg-ink-950 p-0.5"
        >
          {PANEL_TABS.map((option) => {
            const active = tab === option.id;
            return (
              <button
                key={option.id}
                id={`panel-tab-${option.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`panel-content-${option.id}`}
                tabIndex={active ? 0 : -1}
                onClick={() => selectTab(option.id)}
                className={`rounded px-2.5 py-1 text-[11px] transition-colors ${
                  active
                    ? "bg-ink-800 text-gold"
                    : "text-fg-muted hover:text-fg"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id="panel-content-game"
          aria-labelledby="panel-tab-game"
          className="flex min-h-0 flex-col gap-4"
          style={{ display: tab === "game" ? undefined : "none" }}
        >
          {status && status.total > 0 && (
            <div
              role="progressbar"
              aria-label="Obiettivi sbloccati"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="h-2 overflow-hidden rounded-full bg-ink-800"
            >
              <div
                className="h-full rounded-full bg-bar transition-[width]"
                style={{ width: `${percent}%` }}
              />
            </div>
          )}

          {card && (
            <p className="text-sm text-fg-muted">
              Sessione: {formatSessionDuration(sessionSeconds)} ·{" "}
              {card.session_unlocks === 1
                ? "1 sblocco"
                : `${card.session_unlocks} sblocchi`}
            </p>
          )}

          {card && status && status.total > 0 && (
            <div className="flex min-h-0 flex-col gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                Da sbloccare ({card.missing.length})
              </h2>
              {card.missing.length === 0 ? (
                <p className="text-sm">Tutti gli obiettivi sono sbloccati.</p>
              ) : (
                <ul className="flex min-h-0 flex-col gap-2 overflow-y-auto pr-1">
                  {card.missing.map((item) => (
                    <li key={item.id} className="flex items-center gap-3">
                      {item.badge ? (
                        <img
                          src={item.badge}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded opacity-70 grayscale"
                        />
                      ) : (
                        <span className="h-10 w-10 shrink-0 rounded bg-ink-800" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {item.title}
                        </span>
                        <span className="block truncate text-xs text-fg-muted">
                          {item.description}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-fg-muted">
                        {item.points} pt
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div
          role="tabpanel"
          id="panel-content-toast"
          aria-labelledby="panel-tab-toast"
          className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pr-1"
          style={{ display: tab === "toast" ? undefined : "none" }}
        >
          <ToastSettingsForm embedded />

          <section className="flex flex-col gap-3 border-t border-ink-700/70 pt-4">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                Prova sul gioco
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                I toast compaiono nell&apos;overlay sopra l&apos;emulatore con
                le impostazioni salvate.
              </p>
            </div>

            {muted && (
              <p className="flex items-center gap-2 rounded border border-gold/30 bg-gold/10 px-3 py-2 text-xs text-gold">
                <span className="status-dot bg-gold" />
                Notifiche silenziate: riattivale qui sotto per vedere i test.
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => runTest(sendTestAchievement)}
                className="btn-secondary"
              >
                Prova achievement
              </button>
              <button
                type="button"
                onClick={() => runTest(sendTestGameStatus)}
                className="btn-secondary"
              >
                Prova stato gioco
              </button>
              <button
                type="button"
                onClick={() => runTest(sendTestGameCompleted)}
                className="btn-secondary"
              >
                Prova completamento
              </button>
            </div>

            {testError && <StatusMessage>{testError}</StatusMessage>}
          </section>
        </div>

        <footer className="flex items-center justify-between gap-4">
          <p className="text-xs text-fg-muted">
            Premi Esc o {formatShortcut(shortcut)} per tornare al gioco.
          </p>
          {card && (
            <button
              type="button"
              className="btn-secondary shrink-0"
              aria-pressed={muted}
              onClick={toggleMuted}
            >
              {muted ? "Riattiva notifiche" : "Silenzia notifiche"}
            </button>
          )}
        </footer>

        {error && <StatusMessage>{error}</StatusMessage>}
      </section>
    </div>
  );
}

export default Panel;
