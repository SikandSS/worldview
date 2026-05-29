import type { ReactNode } from "react";

type HudPanelProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  align?: "left" | "right";
};

export function HudPanel({
  title,
  subtitle,
  children,
  className = "",
  align = "left",
}: HudPanelProps) {
  return (
    <section
      className={`hud-panel ${align === "right" ? "hud-panel--right" : ""} ${className}`}
    >
      <header className="hud-panel__header">
        <span className="hud-panel__title">{title}</span>
        {subtitle ? (
          <span className="hud-panel__subtitle">{subtitle}</span>
        ) : null}
      </header>
      <div className="hud-panel__body">{children}</div>
    </section>
  );
}
