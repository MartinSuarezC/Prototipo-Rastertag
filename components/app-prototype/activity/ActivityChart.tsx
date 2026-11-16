"use client";

import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import styles from "./AnimalActivity.module.css";
import type { Series } from "./activitySeries";

/** Tope "redondo" para el eje, de la serie 1–1,2–1,5–2–2,5–3–4–5–6–8 × 10ⁿ. */
function niceMax(value: number) {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => s * power >= value) ?? 10;
  return step * power;
}

type Props = { series: Series; color: string; label: string };

// Gráfico de barras explorable: pasar el puntero o usar las flechas muestra el valor de cada barra.
export function ActivityChart({ series, color, label }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const { bars } = series;
  const max = niceMax(Math.max(...bars.map((b) => b.value)) * 1.05);
  const current = active === null ? null : bars[active];

  const onPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - rect.left) / rect.width) * bars.length);
    setActive(Math.min(bars.length - 1, Math.max(0, index)));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const last = bars.length - 1;
    const keys: Record<string, number> = {
      ArrowRight: active === null ? last : Math.min(last, active + 1),
      ArrowLeft: active === null ? last : Math.max(0, active - 1),
      Home: 0,
      End: last,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    setActive(keys[event.key]);
  };

  return (
    <div className={styles.chart} style={{ "--metric": color } as CSSProperties}>
      <p className={styles.readout} aria-live="polite">
        {current ? (
          <>
            <span>{current.detail}</span> <strong>{series.format(current.value)}</strong>
          </>
        ) : (
          <span className={styles.readoutHint}>Tocá una barra o usá las flechas para ver cada valor</span>
        )}
      </p>
      <div className={styles.plot}>
        <div className={styles.grid} aria-hidden="true">
          <span>{series.axis(max)}</span>
          <span>{series.axis(max / 2)}</span>
          <span>0</span>
        </div>
        <div
          className={styles.bars}
          role="group"
          tabIndex={0}
          aria-label={`${label}: ${bars.length} valores en ${series.barUnit}. ${series.summary}`}
          onPointerMove={onPointer}
          onPointerDown={onPointer}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
        >
          {series.average !== undefined && (
            <span className={styles.average} style={{ bottom: `${(series.average / max) * 100}%` }} aria-hidden="true">
              <span>Prom.</span>
            </span>
          )}
          {bars.map((bar, i) => (
            <span
              key={i}
              className={`${styles.bar}${i === active ? ` ${styles.barActive}` : ""}`}
              style={{ height: `${Math.max(1.5, (bar.value / max) * 100)}%` }}
              aria-hidden="true"
            />
          ))}
        </div>
        <div className={styles.axis} aria-hidden="true">
          {series.ticks.map((i) => (
            <span key={i} style={{ left: `${((i + 0.5) / bars.length) * 100}%` }}>
              {bars[i].label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
