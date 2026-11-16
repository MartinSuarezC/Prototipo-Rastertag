"use client";

import { useRef, type KeyboardEvent } from "react";
import styles from "./AppPrototype.module.css";
import { tabs } from "./appPrototype.data";
import type { TabId } from "./appPrototype.types";

type Props = { active: TabId; onChange: (tab: TabId) => void; idBase: string };

export const tabId = (base: string, id: TabId) => `${base}-tab-${id}`;
export const panelId = (base: string, id: TabId) => `${base}-panel-${id}`;

// Pestañas de la app simulada (no son enlaces de la landing). Flechas, Inicio y Fin mueven el foco y activan.
export function PrototypeNavigation({ active, onChange, idBase }: Props) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const next =
      event.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : null;
    if (next === null) return;
    event.preventDefault();
    onChange(tabs[next].id);
    refs.current[next]?.focus({ preventScroll: true });
  };

  return (
    <div className={styles.tabs} role="tablist" aria-label="Secciones de la app">
      {tabs.map((tab, i) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={tabId(idBase, tab.id)}
            aria-label={tab.label}
            aria-selected={selected}
            aria-controls={panelId(idBase, tab.id)}
            tabIndex={selected ? 0 : -1}
            className={styles.tab}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            <span className={styles.tabLong}>{tab.label}</span>
            <span className={styles.tabShort}>{tab.short}</span>
          </button>
        );
      })}
    </div>
  );
}
