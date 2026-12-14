import { useEffect } from "react";
import { commands } from "../bindings";
import { listen } from "@tauri-apps/api/event";
import { useStore } from "../store/store";

/**
 * Tiene allineato il flag "notifiche silenziate" dell'overlay con il backend:
 * lo cambia il pannello (un'altra finestra) e lo azzera la fine del gioco.
 */
export function useNotificationsMuted() {
  const setMuted = useStore((state) => state.setMuted);

  useEffect(() => {
    // Valore iniziale: l'overlay può essere nato dopo che è stato impostato.
    void commands.getNotificationsMuted()
      .then(setMuted)
      .catch(() => {});

    const unlistenPromise = listen<boolean>("notifications-muted", (event) =>
      setMuted(event.payload),
    );
    return () => {
      void unlistenPromise.then((unlisten) => unlisten());
    };
  }, [setMuted]);
}
