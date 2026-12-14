"use client";

import type { ReactNode } from "react";
import { useApp, type SheetName } from "./AppProvider";

interface Props {
  name: SheetName;
  bottom?: boolean;
  maxWidth?: string;
  center?: boolean;
  children: ReactNode;
}

/** Sheet/modal kaca cair (overlay + .sheet) — padanan `openSheet/closeSheet` v5.4.4. */
export function Overlay({ name, bottom, maxWidth, center, children }: Props) {
  const { sheets, closeSheet } = useApp();
  return (
    <div
      className={`overlay${bottom ? " bottom" : ""}${sheets[name] ? " open" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSheet(name);
      }}
      aria-hidden={!sheets[name]}
    >
      <div className="sheet liquid-glass" style={{ maxWidth, textAlign: center ? "center" : undefined }} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>
  );
}

export function SheetHead({ title, onClose, id, sub }: { title: string; onClose: () => void; id?: string; sub?: ReactNode }) {
  return (
    <div className="sheet-head">
      <div>
        <h3 className="sheet-title" id={id}>
          {title}
        </h3>
        {sub}
      </div>
      <button className="btn-icon" onClick={onClose} aria-label="Tutup">
        ✕
      </button>
    </div>
  );
}
