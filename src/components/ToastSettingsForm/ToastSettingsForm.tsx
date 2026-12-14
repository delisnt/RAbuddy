import { useState, useEffect } from "react";
import { ToastSettings, DEFAULT_TOAST_SETTINGS } from "../../types";
import { TOAST_LIMITS } from "../../constants/toastLimits";
import { TOAST_STYLE_COLORS } from "../../constants/toastThemes";
import {
  saveToastSettings,
  clampToastSettings,
  normalizeToastSettings,
} from "../../utils/toastSettings";
import { load } from "@tauri-apps/plugin-store";
import { listen } from "@tauri-apps/api/event";
import ToastPreview from "../ToastPreview/ToastPreview.tsx";
import StatusMessage from "../StatusMessage/StatusMessage.tsx";

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 rounded border border-ink-600 bg-ink-950 px-3 py-2">
      <span className="text-[13px] text-fg-muted">{label}</span>
      <span className="flex min-w-0 items-center justify-between gap-2">
        <span className="truncate font-mono text-[11px] text-fg-muted">
          {value}
        </span>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-9 shrink-0 cursor-pointer rounded border border-ink-600 bg-ink-950 p-0.5 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border-0"
        />
      </span>
    </label>
  );
}

function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  display,
  minLabel,
  maxLabel,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  display: string;
  minLabel: string;
  maxLabel: string;
  onChange: (value: number) => void;
}) {
  const percent = Math.min(
    100,
    Math.max(0, ((value - min) / (max - min)) * 100),
  );

  return (
    <label className="flex flex-col gap-1.5">
      <span className="flex items-baseline justify-between gap-2">
        <span className="label">{label}</span>
        <span className="font-mono text-[11px] text-gold">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="slider"
        style={{
          background: `linear-gradient(to right, rgb(var(--gold)) ${percent}%, rgb(var(--ink-800)) ${percent}%)`,
        }}
      />
      <span className="flex justify-between font-mono text-[10px] text-fg-faint">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </span>
    </label>
  );
}

type ToastSettingsFormProps = {
  /** Dentro un contenitore che ha già bordo e padding (pannello di gioco). */
  embedded?: boolean;
};

function ToastSettingsForm({ embedded = false }: ToastSettingsFormProps) {
  const [settings, setSettings] = useState<ToastSettings>(
    DEFAULT_TOAST_SETTINGS,
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const store = await load("settings.json", { autoSave: false });
        const saved = await store.get<ToastSettings>("toastSettings");
        if (saved) setSettings(normalizeToastSettings(saved));
      } catch (err) {
        console.error("Caricamento impostazioni toast fallito:", err);
        setError("Impossibile caricare le impostazioni salvate.");
      }
    })();
  }, []);

  // La conferma di salvataggio sparisce da sola dopo qualche secondo.
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [saved]);

  // Le altre finestre (Impostazioni e pannello) salvano sullo stesso file:
  // allinearsi all'evento evita che un form aperto riscriva valori vecchi.
  useEffect(() => {
    const unlistenPromise = listen<ToastSettings>(
      "toast-settings-updated",
      (event) => setSettings(normalizeToastSettings(event.payload)),
    );
    return () => {
      void unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  const mutateSettings = (
    mutate: (prev: ToastSettings) => ToastSettings,
  ) => {
    setSaved(false);
    setSettings(mutate);
  };

  const update = <K extends keyof ToastSettings>(
    key: K,
    value: ToastSettings[K],
  ) => mutateSettings((prev) => ({ ...prev, [key]: value }));

  // Cambiare stile riporta i colori della tavolozza dello stile scelto:
  // le vecchie tinte (es. classico bianco/nero) non hanno senso su PS5.
  const applyStyle = (style: ToastSettings["style"]) => {
    mutateSettings((prev) => ({
      ...prev,
      style,
      ...TOAST_STYLE_COLORS[style],
    }));
  };

  const resetColors = () => {
    mutateSettings((prev) => ({ ...prev, ...TOAST_STYLE_COLORS[prev.style] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clamped = clampToastSettings(settings);
    setSettings(clamped); // riflette subito eventuali correzioni nel form
    try {
      await saveToastSettings(clamped);
      setSaved(true);
    } catch (err) {
      console.error("Salvataggio impostazioni toast fallito:", err);
      setSaved(false);
      setError("Salvataggio non riuscito. Riprova.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div
        className={
          embedded
            ? "sticky top-0 z-10 rounded border border-ink-700 bg-ink-850 px-3 pb-3 pt-3"
            : "sticky top-0 z-10 -mx-4 -mt-1 border-b border-ink-700/70 bg-ink-850 px-4 pb-3 pt-1 md:-mx-5 md:px-5"
        }
      >
        <ToastPreview settings={settings} />
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="label">Stile toast</span>
        <select
          value={settings.style}
          onChange={(e) => applyStyle(e.target.value as ToastSettings["style"])}
          className="field"
        >
          <option value="classic">Classico</option>
          <option value="ra">RetroAchievements</option>
          <option value="ps4">PlayStation 4</option>
          <option value="ps5">PlayStation 5</option>
          <option value="xbox360">Xbox 360</option>
        </select>
      </label>

      <div className="flex flex-col gap-3 border-t border-ink-700/70 pt-5">
        <div>
          <h3 className="font-display text-sm font-normal text-accent">Colori</h3>
          <p className="mt-1 text-xs leading-relaxed text-fg-muted">
            L'accento colora la barra laterale, l'etichetta o i punti secondo
            lo stile.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <ColorField
            label="Sfondo"
            value={settings.backgroundColor}
            onChange={(value) => update("backgroundColor", value)}
          />
          <ColorField
            label="Testo"
            value={settings.textColor}
            onChange={(value) => update("textColor", value)}
          />
          <ColorField
            label="Accento"
            value={settings.accentColor}
            onChange={(value) => update("accentColor", value)}
          />
        </div>

        <button
          type="button"
          onClick={resetColors}
          className="btn-ghost w-fit px-0 text-xs hover:bg-transparent"
        >
          Ripristina i colori dello stile
        </button>
      </div>

      <div className="flex flex-col gap-3 border-t border-ink-700/70 pt-5">
        <h3 className="font-display text-sm font-normal text-accent">
          Posizione e dimensioni
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="label">Posizione</span>
            <select
              value={settings.position}
              onChange={(e) =>
                update("position", e.target.value as ToastSettings["position"])
              }
              className="field"
            >
              <option value="top-left">In alto a sinistra</option>
              <option value="top-right">In alto a destra</option>
              <option value="bottom-left">In basso a sinistra</option>
              <option value="bottom-right">In basso a destra</option>
              <option value="top">In alto (centro)</option>
              <option value="bottom">In basso (centro)</option>
              <option value="left">A sinistra (centro)</option>
              <option value="right">A destra (centro)</option>
            </select>
          </label>

          <RangeField
            label="Durata"
            value={settings.durationMs}
            min={TOAST_LIMITS.durationMs.min}
            max={TOAST_LIMITS.durationMs.max}
            step={250}
            display={`${(settings.durationMs / 1000)
              .toFixed(2)
              .replace(".", ",")} s`}
            minLabel="1 s"
            maxLabel="10 s"
            onChange={(value) => update("durationMs", value)}
          />

          <RangeField
            label="Dimensione font"
            value={settings.fontSize}
            min={TOAST_LIMITS.fontSize.min}
            max={TOAST_LIMITS.fontSize.max}
            display={`${settings.fontSize} px`}
            minLabel="10 px"
            maxLabel="32 px"
            onChange={(value) => update("fontSize", value)}
          />

          <RangeField
            label="Larghezza toast"
            value={settings.width}
            min={TOAST_LIMITS.width.min}
            max={TOAST_LIMITS.width.max}
            step={2}
            display={`${settings.width} px`}
            minLabel="200 px"
            maxLabel="600 px"
            onChange={(value) => update("width", value)}
          />

          <RangeField
            label="Altezza toast"
            value={settings.height}
            min={TOAST_LIMITS.height.min}
            max={TOAST_LIMITS.height.max}
            step={2}
            display={`${settings.height} px`}
            minLabel="40 px"
            maxLabel="160 px"
            onChange={(value) => update("height", value)}
          />

          <RangeField
            label="Offset orizzontale"
            value={settings.offsetX}
            min={TOAST_LIMITS.offsetX.min}
            max={TOAST_LIMITS.offsetX.max}
            step={2}
            display={`${settings.offsetX} px`}
            minLabel="0 px"
            maxLabel="200 px"
            onChange={(value) => update("offsetX", value)}
          />

          <RangeField
            label="Offset verticale"
            value={settings.offsetY}
            min={TOAST_LIMITS.offsetY.min}
            max={TOAST_LIMITS.offsetY.max}
            step={2}
            display={`${settings.offsetY} px`}
            minLabel="0 px"
            maxLabel="200 px"
            onChange={(value) => update("offsetY", value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-ink-700/70 pt-4">
        <button type="submit" className="btn-primary">
          Salva
        </button>
        {saved && !error && (
          <StatusMessage tone="success" role="status">
            Impostazioni salvate.
          </StatusMessage>
        )}
        {error && <StatusMessage>{error}</StatusMessage>}
      </div>
    </form>
  );
}

export default ToastSettingsForm;
