"use client";

import { useId, useMemo, useState } from "react";
import styles from "./HerdMonitoring.module.css";
import ui from "../shared/ui.module.css";
import { FarmMap, MapLegend } from "../shared/FarmMap";
import { farm, formatLastReport, isReporting, paddockName } from "../appPrototype.data";
import type { AppPrototypeState } from "../useAppPrototype";

function elapsedLabel(now: number | null, updatedAt: number | null) {
  if (!now || !updatedAt) return "Conectando…";
  const seconds = Math.max(0, Math.floor((now - updatedAt) / 1_000));
  if (seconds < 5) return "Actualizado ahora";
  if (seconds < 60) return `Actualizado hace ${seconds} s`;
  return `Actualizado hace ${Math.floor(seconds / 60)} min`;
}

function countdownLabel(now: number | null, nextAt: number | null) {
  if (!now || !nextAt) return "";
  const seconds = Math.max(0, Math.ceil((nextAt - now) / 1_000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// Monitoreo de rodeo: el mapa del campo con los animales, contadores y avisos.
export function HerdMonitoring({ app }: { app: AppPrototypeState }) {
  const selectId = useId();
  const paddockFilterId = useId();
  const searchId = useId();
  const [paddockFilter, setPaddockFilter] = useState("");
  const [search, setSearch] = useState("");
  const { animals } = app;
  const filteredAnimals = useMemo(
    () => animals.filter((animal) => (
      (!paddockFilter || animal.paddockId === paddockFilter)
      && (!search.trim() || animal.id.includes(search.trim()))
    )),
    [animals, paddockFilter, search],
  );
  const selected = animals.find((animal) => animal.id === app.mapAnimalId) ?? null;
  const reporting = animals.filter((animal) => isReporting(animal.lastReportMin)).length;
  const withAlert = animals.filter((animal) => animal.alert);
  const occupied = new Set(animals.map((animal) => animal.paddockId)).size;
  const stats = [
    { label: "Animales", value: String(animals.length) },
    { label: "Reportando", value: String(reporting) },
    { label: "Con aviso", value: String(withAlert.length) },
    { label: "Potreros con hacienda", value: `${occupied} de ${farm.paddocks.length}` },
  ];
  const { positions, lastUpdatedAt, nextUpdateAt, now, updateNow } = app.liveAnimals;

  return (
    <div className={styles.view}>
      <div className={styles.mapColumn}>
        <FarmMap
          label={`Mapa del establecimiento ${farm.name}: ${farm.paddocks.length} potreros y ${animals.length} animales.`}
          animals={animals}
          selectedId={app.mapAnimalId}
          positions={positions}
          onSelect={app.setMapAnimalId}
          fences={app.fences}
          subtleFences
        />
        <MapLegend fence={app.fences.length > 0} />
      </div>

      <aside className={styles.aside} aria-label="Resumen del rodeo">
        <section className={styles.countdownCard} aria-live="polite">
          <span>Actualización en</span>
          <strong>{countdownLabel(now, nextUpdateAt) || "--:--"}</strong>
          <small>Las posiciones cambiarán automáticamente</small>
        </section>
        <dl className={styles.stats}>
          {stats.map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
        <section className={`${ui.card} ${styles.selection}`} aria-live="polite">
          <div className={styles.filterHead}>
            <span className={ui.label}>Buscar animal</span>
            <small>{filteredAnimals.length} de {animals.length}</small>
          </div>
          <label className={ui.label} htmlFor={paddockFilterId}>Lote</label>
          <select id={paddockFilterId} className={styles.select} value={paddockFilter} onChange={(event) => setPaddockFilter(event.target.value)}>
            <option value="">Todos los lotes</option>
            {farm.paddocks.map((paddock) => <option key={paddock.id} value={paddock.id}>{paddock.name}</option>)}
          </select>
          <label className={ui.label} htmlFor={searchId}>ID de caravana</label>
          <input
            id={searchId}
            className={styles.search}
            value={search}
            inputMode="numeric"
            placeholder="Escribí un ID…"
            onChange={(event) => setSearch(event.target.value.replace(/\D/g, ""))}
          />
          <label className={ui.label} htmlFor={selectId}>
            Animal seleccionado
          </label>
          <select
            id={selectId}
            className={styles.select}
            value={app.mapAnimalId ?? ""}
            onChange={(e) => app.setMapAnimalId(e.target.value || null)}
          >
            <option value="">Elegí una caravana…</option>
            {filteredAnimals.map((a) => (
              <option key={a.id} value={a.id}>
                {a.id} · {paddockName(a.paddockId)}
              </option>
            ))}
          </select>
          {!filteredAnimals.length && <p className={styles.noResults}>No encontramos animales con esos filtros.</p>}
          {selected ? (
            <>
              <p className={styles.animalId}>
                Caravana <strong className={ui.mono}>{selected.id}</strong>
              </p>
              <ul className={styles.facts}>
                <li>
                  {selected.category} · {paddockName(selected.paddockId)}
                </li>
                <li>Último reporte {formatLastReport(selected.lastReportMin)}</li>
              </ul>
              {selected.alert && <span className={ui.chipAlert}>{selected.alert.title}</span>}
              <button type="button" className={ui.button} onClick={() => app.openActivity(selected.id)}>
                Ver actividad
              </button>
            </>
          ) : (
            <p className={styles.hint}>Tocá un punto del mapa o elegí una caravana para ver su ID y abrir su actividad.</p>
          )}
        </section>

        <section className={styles.alerts} aria-label="Avisos">
          <h3 className={ui.label}>Avisos</h3>
          <ul>
            {withAlert.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  className={styles.alertButton}
                  aria-pressed={a.id === app.mapAnimalId}
                  data-acknowledged={app.acknowledgedAlertIds.has(a.id)}
                  onClick={() => {
                    app.acknowledgeAlert(a.id);
                    app.setMapAnimalId(a.id);
                  }}
                >
                  <span className={styles.alertDot} aria-hidden="true" />
                  <span>
                    <strong className={ui.mono}>{a.id}</strong> · {a.alert?.title}
                    <small>{paddockName(a.paddockId)}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.updatePanel} aria-label="Estado de actualización">
          <p className={styles.status} aria-live="polite">
            <span className={styles.live} aria-hidden="true" />
            <span>
              <strong>En vivo</strong>
              <small>{elapsedLabel(now, lastUpdatedAt)}</small>
            </span>
          </p>
          <button type="button" className={styles.refresh} onClick={updateNow} title="Simular una nueva actualización de posiciones">
            <span aria-hidden="true">↻</span> Actualizar ahora
          </button>
        </section>
      </aside>
    </div>
  );
}
