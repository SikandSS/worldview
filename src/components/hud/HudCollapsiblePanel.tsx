"use client";

import { useId, useState, type ReactNode } from "react";

/** Generic collapsible HUD panel (tracking uses dedicated HudTrackingPanel). */
type HudCollapsiblePanelProps = {
  title: string;
  subtitle?: string;
  align?: "left" | "right";
  defaultOpen?: boolean;
  summary?: string;
  children: ReactNode;
};

export function HudCollapsiblePanel({
  title,
  subtitle,
  align = "left",
  defaultOpen = false,
  summary,
  children,
}: HudCollapsiblePanelProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <section
      className={`hud-panel hud-collapsible ${align === "right" ? "hud-panel--right" : ""} ${open ? "hud-collapsible--open" : ""}`}
    >
      <button
        type="button"
        className="hud-collapsible__trigger"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="hud-collapsible__trigger-copy">
          {subtitle ? (
            <span className="hud-collapsible__kicker">{subtitle}</span>
          ) : null}
          <span className="hud-panel__title">{title}</span>
        </span>
        <span className="hud-collapsible__meta">
          {!open && summary ? (
            <span className="hud-collapsible__summary">{summary}</span>
          ) : null}
          <span className="hud-collapsible__chevron" aria-hidden />
        </span>
      </button>
      <div id={panelId} className="hud-collapsible__body" hidden={!open}>
        {children}
      </div>
    </section>
  );
}
