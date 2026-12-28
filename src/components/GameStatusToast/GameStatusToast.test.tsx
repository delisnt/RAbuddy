import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import GameStatusToast from "./GameStatusToast";
import { DEFAULT_TOAST_SETTINGS, ToastStyleKind } from "../../types";

afterEach(cleanup);

const game = {
  game_id: 4033,
  game_title: "Chrono Trigger",
  game_icon: "https://example.test/icon.png",
  unlocked: 12,
  total: 40,
  hardcore: false,
};

function settings(style: ToastStyleKind) {
  return { ...DEFAULT_TOAST_SETTINGS, style };
}

describe("GameStatusToast", () => {
  it("mostra titolo e progresso nel layout classico", () => {
    render(
      <GameStatusToast
        {...game}
        settings={settings("classic")}
        disableEntryAnimation
      />,
    );

    expect(screen.getByText("Chrono Trigger")).toBeInTheDocument();
    expect(
      screen.getByText("12/40 obiettivi sbloccati"),
    ).toBeInTheDocument();
    expect(screen.getByAltText("Chrono Trigger")).toBeInTheDocument();
  });

  it("usa le etichette di progresso PS4", () => {
    render(
      <GameStatusToast
        {...game}
        settings={settings("ps4")}
        disableEntryAnimation
      />,
    );

    expect(screen.getByText("Progresso gioco")).toBeInTheDocument();
    expect(screen.getByText("12/40 trofei")).toBeInTheDocument();
  });

  it("usa l'etichetta di progresso RetroAchievements", () => {
    render(
      <GameStatusToast
        {...game}
        settings={settings("ra")}
        disableEntryAnimation
      />,
    );

    expect(screen.getByText("Progresso gioco")).toBeInTheDocument();
    expect(screen.getByText("12/40 obiettivi")).toBeInTheDocument();
  });

  it("mostra il completamento nel layout classico", () => {
    render(
      <GameStatusToast
        {...game}
        unlocked={40}
        total={40}
        completed
        settings={settings("classic")}
        disableEntryAnimation
      />,
    );

    expect(
      screen.getByText("Chrono Trigger completato!"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Tutti gli obiettivi sbloccati (40/40)"),
    ).toBeInTheDocument();
  });

  it("mostra il completamento con l'etichetta PS5", () => {
    render(
      <GameStatusToast
        {...game}
        unlocked={40}
        total={40}
        completed
        settings={settings("ps5")}
        disableEntryAnimation
      />,
    );

    expect(screen.getByText("Gioco completato")).toBeInTheDocument();
    expect(
      screen.getByText("Tutti gli obiettivi sbloccati"),
    ).toBeInTheDocument();
  });

  it("mostra il platino e il riflesso quando il gioco è completato", () => {
    const { container } = render(
      <GameStatusToast
        {...game}
        unlocked={40}
        total={40}
        completed
        settings={settings("classic")}
        disableEntryAnimation
      />,
    );

    // Icona del gioco + platino sovrapposto.
    expect(container.querySelectorAll("img")).toHaveLength(2);
    expect(container.querySelector(".toast-platinum")).not.toBeNull();
    expect(container.querySelector(".toast-shine")).not.toBeNull();
  });

  it("non mostra il platino sul semplice progresso", () => {
    const { container } = render(
      <GameStatusToast
        {...game}
        settings={settings("classic")}
        disableEntryAnimation
      />,
    );

    expect(container.querySelector(".toast-platinum")).toBeNull();
    expect(container.querySelector(".toast-shine")).toBeNull();
  });

  it("mostra il platino anche senza icona del gioco", () => {
    const { container } = render(
      <GameStatusToast
        {...game}
        game_icon=""
        unlocked={40}
        total={40}
        completed
        settings={settings("classic")}
        disableEntryAnimation
      />,
    );

    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(container.querySelector(".toast-platinum")).not.toBeNull();
  });

  it("mostra il badge hardcore", () => {
    render(
      <GameStatusToast
        {...game}
        hardcore
        settings={settings("classic")}
        disableEntryAnimation
      />,
    );

    expect(screen.getByText("Hardcore")).toBeInTheDocument();
  });

  it("non renderizza l'icona se manca", () => {
    const { container } = render(
      <GameStatusToast
        {...game}
        game_icon=""
        settings={settings("classic")}
        disableEntryAnimation
      />,
    );

    expect(container.querySelector("img")).toBeNull();
  });

  it("anima badge, cascata, hardcore e completamento", () => {
    const { container } = render(
      <GameStatusToast
        {...game}
        unlocked={40}
        total={40}
        hardcore
        completed
        settings={settings("ps5")}
        entryDelay={0.07}
      />,
    );

    const toast = container.firstElementChild as HTMLElement;
    expect(toast).not.toHaveClass("toast-static");
    expect(toast).toHaveAttribute("data-toast-style", "ps5");
    expect(toast.style.getPropertyValue("--toast-entry-delay")).toBe("0.07s");
    expect(toast.style.getPropertyValue("--toast-pop-duration")).toBe("0.55s");
    expect(toast.querySelector(".toast-pop")).not.toBeNull();
    expect(toast.querySelector(".toast-card")).not.toBeNull();
    // Etichetta, titolo e sottotitolo.
    expect(toast.querySelectorAll(".toast-reveal")).toHaveLength(3);
    expect(toast.querySelector(".toast-complete-glow")).not.toBeNull();
    expect(toast.querySelector(".toast-hardcore-pulse")).not.toBeNull();
  });

  it("ferma le animazioni interne nelle anteprime statiche", () => {
    const { container } = render(
      <GameStatusToast
        {...game}
        hardcore
        settings={settings("classic")}
        disableEntryAnimation
      />,
    );

    expect(container.firstElementChild).toHaveClass("toast-static");
    expect(container.querySelector(".toast-hardcore-pulse")).not.toBeNull();
  });
});
