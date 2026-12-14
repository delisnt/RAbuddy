import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_TOAST_SETTINGS } from "../../types";
import { TOAST_STYLE_COLORS } from "../../constants/toastThemes";

const { listeners, store } = vi.hoisted(() => ({
  listeners: new Map<string, (event: { payload: unknown }) => void>(),
  store: { get: vi.fn(() => null), set: vi.fn(), save: vi.fn() },
}));

vi.mock("@tauri-apps/plugin-store", () => ({
  load: vi.fn(() => Promise.resolve(store)),
}));
vi.mock("@tauri-apps/api/event", () => ({
  listen: vi.fn(
    (event: string, handler: (event: { payload: unknown }) => void) => {
      listeners.set(event, handler);
      return Promise.resolve(() => listeners.delete(event));
    },
  ),
  emit: vi.fn(() => Promise.resolve()),
}));

import ToastSettingsForm from "./ToastSettingsForm";

beforeEach(() => {
  store.get.mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  listeners.clear();
  store.get.mockClear();
  store.set.mockClear();
  store.save.mockClear();
});

describe("ToastSettingsForm", () => {
  it("non ha più la tendina Preset: resta solo lo stile", async () => {
    render(<ToastSettingsForm />);

    expect(await screen.findByText("Stile toast")).toBeInTheDocument();
    expect(screen.queryByText("Preset")).not.toBeInTheDocument();
  });

  it("cambiare stile riporta i colori della sua tavolozza", async () => {
    render(<ToastSettingsForm />);

    const style = await screen.findByRole("combobox", { name: /stile toast/i });
    const background = screen.getByLabelText(/Sfondo/);
    expect(background).toHaveValue(TOAST_STYLE_COLORS.classic.backgroundColor);

    fireEvent.change(style, { target: { value: "ps5" } });

    expect(background).toHaveValue(TOAST_STYLE_COLORS.ps5.backgroundColor);
    expect(screen.getByLabelText(/Testo/)).toHaveValue(
      TOAST_STYLE_COLORS.ps5.textColor,
    );
  });

  it("si allinea alle impostazioni salvate da un'altra finestra", async () => {
    render(<ToastSettingsForm />);

    await screen.findByText("Stile toast");
    const background = screen.getByLabelText(/Sfondo/);

    act(() =>
      listeners.get("toast-settings-updated")?.({
        payload: {
          ...DEFAULT_TOAST_SETTINGS,
          style: "ra",
          ...TOAST_STYLE_COLORS.ra,
        },
      }),
    );

    expect(background).toHaveValue(TOAST_STYLE_COLORS.ra.backgroundColor);
  });
});
