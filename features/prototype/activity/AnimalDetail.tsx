"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import styles from "./AnimalActivity.module.css";
import ui from "../shared/ui.module.css";
import { formatLastReport, metrics, paddockName, periods as periodOptions } from "../appPrototype.data";
import type { Animal, MetricDef, MetricKey, Period } from "../appPrototype.types";
import { ActivityChart } from "./ActivityChart";
import { CowAvatar } from "./AnimalList";
import { buildSeries, formatSince } from "./activitySeries";

type Props = {
  animal: Animal;
  periods: Record<MetricKey, Period>;
  onPeriod: (key: MetricKey, period: Period) => void;
  onBack: () => void;
};

// Ficha de un animal: resumen de sus registros y las cinco categorías de monitoreo.
export function AnimalDetail({ animal, periods, onPeriod, onBack }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [animal.id]);

  return (
    <div className={styles.detail}>
      <div className={styles.detailBar}>
        <button type="button" className={ui.buttonQuiet} onClick={onBack}>
          <span aria-hidden="true">‹</span> Volver al listado
        </button>
      </div>

      <header className={styles.profile}>
        <CowAvatar alert={Boolean(animal.alert)} large />
        <div>
          <p className={ui.label}>Caravana</p>
          <h3 ref={headingRef} tabIndex={-1} className={`${styles.bigId} ${ui.mono}`}>
            {animal.id}
          </h3>
          {animal.alert && <span className={ui.chipAlert}>{animal.alert.title}</span>}
        </div>
        <dl className={styles.facts}>
          <div>
            <dt>Categoría</dt>
            <dd>{animal.category}</dd>
          </div>
          <div>
            <dt>Potrero</dt>
            <dd>{paddockName(animal.paddockId)}</dd>
          </div>
          <div>
            <dt>Último reporte</dt>
            <dd>{formatLastReport(animal.lastReportMin)}</dd>
          </div>
          <div>
            <dt>Con registros desde</dt>
            <dd>{formatSince(animal.trackedSince)}</dd>
          </div>
        </dl>
      </header>

      <p className={styles.overlap}>
        Las categorías se registran en paralelo y no se suman entre sí: la rumiación puede ocurrir de pie o acostada. De pie y Acostado
        completan juntas las 24 horas.
      </p>

      <div className={styles.cards}>
        {metrics.map((m) => (
          <MetricCard key={m.key} animal={animal} metric={m} period={periods[m.key]} onPeriod={(p) => onPeriod(m.key, p)} />
        ))}
      </div>
    </div>
  );
}

function MetricCard({ animal, metric, period, onPeriod }: { animal: Animal; metric: MetricDef; period: Period; onPeriod: (p: Period) => void }) {
  const titleId = useId();
  const series = useMemo(() => buildSeries(animal, metric, period), [animal, metric, period]);

  return (
    <section className={`${ui.card} ${styles.metric}`} aria-labelledby={titleId}>
      <div className={styles.metricHead}>
        <h4 id={titleId}>
          <span className={styles.metricDot} style={{ background: metric.color }} aria-hidden="true" />
          {metric.label}
        </h4>
        <div className={styles.periods} role="group" aria-label={`Período de ${metric.label}`}>
          {periodOptions.map((p) => (
            <button key={p.key} type="button" aria-pressed={p.key === period} onClick={() => onPeriod(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <p className={styles.headline}>
        <strong>{series.headline}</strong>
        <span>
          {series.headlineCaption} · {series.range}
        </span>
      </p>

      <ActivityChart key={period} series={series} color={metric.color} label={`${metric.label}, ${series.range}`} />

      <p className={styles.metricSummary}>{series.summary}</p>
      <p className={styles.metricNote}>{metric.description}</p>
    </section>
  );
}
