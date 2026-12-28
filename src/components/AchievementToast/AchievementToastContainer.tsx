import { motion, useReducedMotion } from "framer-motion";
import { useStore } from "../../store/store";
import { ToastSettings, ToastStyleKind } from "../../types";
import {
  resolveToastColors,
  TOAST_MOTION,
} from "../../constants/toastThemes";

type AchievementToastContainerProps = {
  children: React.ReactNode;
  settings?: ToastSettings;
  disableEntryAnimation?: boolean; // true per anteprime statiche (es. Impostazioni)
  /** Ritardo di ingresso in secondi, per scaglionare arrivi simultanei. */
  entryDelay?: number;
  /** Usato da AnimatePresence (popLayout) per misurare la card in uscita. */
  ref?: React.Ref<HTMLDivElement>;
};

type Bezier = [number, number, number, number];
type CardEase = Bezier | ((t: number) => number);

const EASE_SOFT: Bezier = [0.2, 0.8, 0.3, 1];
const EASE_OUT: Bezier = [0.22, 1, 0.36, 1];
const EASE_BOUNCE: Bezier = [0.34, 1.56, 0.64, 1];

/** Easing a scatti, come `steps(n, end)` del CSS. */
function stepsEase(steps: number) {
  return (t: number) => Math.min(1, Math.floor(t * steps) / steps);
}

/** Direzione unitaria del lato da cui entra il toast. */
function getSlideVector(position: ToastSettings["position"]) {
  switch (position) {
    case "top-left":
    case "bottom-left":
    case "left":
      return { x: -1, y: 0 };
    case "top-right":
    case "bottom-right":
    case "right":
      return { x: 1, y: 0 };
    case "top":
      return { x: 0, y: -1 };
    case "bottom":
      return { x: 0, y: 1 };
    default:
      return { x: -1, y: 0 };
  }
}

type CardFrame = {
  initial: Record<string, number | string>;
  animate: Record<string, number | string>;
  exit: Record<string, number | string>;
  ease: CardEase;
};

/**
 * Il pop della card cambia coreografia per stile: classic sale, RA scatta a
 * step, PS4 scivola inclinata dal lato della posizione, PS5 emerge dalla
 * sfocatura, Xbox 360 arriva dal lato con rimbalzo.
 */
function getCardFrame(
  style: ToastStyleKind,
  direction: { x: number; y: number },
): CardFrame {
  switch (style) {
    case "ra":
      return {
        initial: { opacity: 0, y: -10, scaleY: 0.88 },
        animate: { opacity: 1, y: 0, scaleY: 1 },
        exit: { opacity: 0, y: -10, scaleY: 0.88 },
        ease: stepsEase(4),
      };
    case "ps4":
      return {
        initial: {
          opacity: 0,
          x: direction.x * -56,
          y: direction.y * -56,
          rotate: direction.x * -1.5,
          scale: 0.98,
        },
        animate: { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 },
        exit: {
          opacity: 0,
          x: direction.x * -56,
          y: direction.y * -56,
          rotate: direction.x * -1.5,
          scale: 0.98,
        },
        ease: EASE_OUT,
      };
    case "ps5":
      return {
        initial: { opacity: 0, y: 10, scale: 0.94, filter: "blur(6px)" },
        animate: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
        exit: { opacity: 0, y: 10, scale: 0.94, filter: "blur(6px)" },
        ease: EASE_OUT,
      };
    case "xbox360":
      return {
        initial: {
          opacity: 0,
          x: direction.x * -64,
          y: direction.y * -64,
          scale: 0.9,
        },
        animate: { opacity: 1, x: 0, y: 0, scale: 1 },
        exit: {
          opacity: 0,
          x: direction.x * -64,
          y: direction.y * -64,
          scale: 0.9,
        },
        ease: EASE_BOUNCE,
      };
    case "classic":
    default:
      return {
        initial: { opacity: 0, y: 6, scale: 0.96 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 6, scale: 0.96 },
        ease: EASE_SOFT,
      };
  }
}

function AchievementToastContainer({
  children,
  settings: overrideSettings,
  disableEntryAnimation = false,
  entryDelay = 0,
  ref,
}: AchievementToastContainerProps) {
  const storeSettings = useStore((state) => state.settings);
  const settings = overrideSettings ?? storeSettings;
  const reduceMotion = useReducedMotion();

  // Spazio e badge derivano da altezza e font scelti, così i temi console non
  // restano a misure fisse. I testi usano em e seguono fontSize da soli.
  const pad = Math.round(
    Math.min(Math.max(settings.height * 0.14, 6), settings.fontSize * 0.85),
  );
  const badge = Math.max(
    20,
    Math.round(
      Math.min(
        settings.height - pad * 2,
        settings.fontSize * 3.1,
      ),
    ),
  );

  const colors = resolveToastColors(settings);
  const motionSpec = TOAST_MOTION[settings.style] ?? TOAST_MOTION.classic;
  const delay = reduceMotion ? 0 : entryDelay;
  const direction = getSlideVector(settings.position);
  const card = getCardFrame(settings.style, direction);

  const style = {
    width: settings.width,
    height: settings.height,
    fontSize: settings.fontSize,
    "--toast-pad": `${pad}px`,
    "--toast-badge": `${badge}px`,
    "--toast-bg": colors.backgroundColor,
    "--toast-text": colors.textColor,
    "--toast-accent": colors.accentColor,
    // Attese e scatto interno leggono queste variabili dalle animazioni CSS:
    // così seguono lo scaglionamento della coda e la firma dello stile.
    "--toast-entry-delay": `${delay}s`,
    "--toast-pop-duration": `${motionSpec.popDuration}s`,
  } as React.CSSProperties;

  const initial = disableEntryAnimation
    ? false
    : reduceMotion
      ? { opacity: 0 }
      : card.initial;

  const animate = reduceMotion ? { opacity: 1 } : card.animate;

  // All'uscita la card ripercorre al contrario il suo pop, con l'easeOut.
  const exit = reduceMotion
    ? { opacity: 0, transition: { duration: 0.15 } }
    : {
        ...card.exit,
        transition: {
          duration: motionSpec.exitDuration,
          ease: "easeOut" as const,
        },
      };

  return (
    <motion.div
      ref={ref}
      layout={!reduceMotion}
      data-toast-style={settings.style}
      // Anteprime statiche (Impostazioni, pannello): fermi anche i pop interni.
      className={disableEntryAnimation ? "toast-static" : undefined}
      initial={initial}
      animate={animate}
      exit={exit}
      transition={{
        duration: reduceMotion ? 0.15 : motionSpec.duration,
        ease: reduceMotion ? "easeOut" : card.ease,
        delay,
      }}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export default AchievementToastContainer;
