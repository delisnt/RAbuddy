import type { ReactNode } from "react";

const TONES = {
  danger: { dot: "bg-danger", text: "text-danger" },
  success: { dot: "bg-bar", text: "text-bar" },
} as const;

type StatusMessageProps = {
  tone?: keyof typeof TONES;
  role?: "status" | "alert";
  children: ReactNode;
};

/** Riga di stato con pallino colorato: errori, avvisi e conferme. */
function StatusMessage({ tone = "danger", role, children }: StatusMessageProps) {
  const colors = TONES[tone];
  return (
    <span
      role={role}
      className={`flex items-center gap-2 text-sm ${colors.text}`}
    >
      <span className={`status-dot ${colors.dot}`} />
      {children}
    </span>
  );
}

export default StatusMessage;
