"use client";

import { useEffect, useId, useRef, useState } from "react";
import styles from "./AnimalActivity.module.css";
import ui from "../shared/ui.module.css";
import { farm, metrics, paddockName } from "../appPrototype.data";
import type { Animal } from "../appPrototype.types";
import { dailyValue, formatMain, longDate, referenceDay } from "./activitySeries";

const shown = metrics.filter((m) => m.key === "rumination" || m.key === "walking");

// Listado de caravanas con un resumen del último día registrado.
export function AnimalList({
  animals,
  onOpen,
  onAdd,
}: {
  animals: readonly Animal[];
  onOpen: (id: string) => void;
  onAdd: (id: string, paddockId: string) => { ok: true } | { ok: false; error: string };
}) {
  const [adding, setAdding] = useState(false);
  const [paddockId, setPaddockId] = useState("");
  const [animalId, setAnimalId] = useState("");
  const [error, setError] = useState("");
  const paddockSelectId = useId();
  const animalInputId = useId();
  const errorId = useId();
  const paddockRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (adding) paddockRef.current?.focus({ preventScroll: true });
  }, [adding]);

  const closeForm = () => {
    setAdding(false);
    setPaddockId("");
    setAnimalId("");
    setError("");
  };

  return (
    <div className={styles.list}>
      <div className={styles.listHead}>
        <div>
          <h3>Animales del rodeo</h3>
          <p>
            {animals.length} caravanas · resumen del {longDate(referenceDay)}
          </p>
        </div>
        <button type="button" className={ui.button} onClick={() => setAdding(true)} aria-expanded={adding}>
          <span aria-hidden="true">＋</span> Agregar animal
        </button>
      </div>

      {adding && (
        <form
          className={styles.addAnimal}
          aria-label="Agregar animal al rodeo"
          onSubmit={(event) => {
            event.preventDefault();
            const result = onAdd(animalId, paddockId);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            closeForm();
          }}
        >
          <div className={styles.addIntro}>
            <strong>Nuevo animal</strong>
            <span>Primero elegí el lote; la posición se asignará automáticamente en un lugar libre.</span>
          </div>
          <label htmlFor={paddockSelectId}>
            Lote
            <select
              ref={paddockRef}
              id={paddockSelectId}
              value={paddockId}
              onChange={(event) => {
                setPaddockId(event.target.value);
                setError("");
              }}
              required
            >
              <option value="">Elegí un lote…</option>
              {farm.paddocks.map((paddock) => (
                <option key={paddock.id} value={paddock.id}>{paddock.name}</option>
              ))}
            </select>
          </label>
          <label htmlFor={animalInputId}>
            ID de caravana
            <input
              id={animalInputId}
              value={animalId}
              inputMode="numeric"
              autoComplete="off"
              placeholder="Por ejemplo: 1305"
              disabled={!paddockId}
              aria-describedby={error ? errorId : undefined}
              onChange={(event) => {
                setAnimalId(event.target.value.replace(/\D/g, ""));
                setError("");
              }}
              required
            />
          </label>
          <div className={styles.addActions}>
            <button type="button" className={ui.buttonGhost} onClick={closeForm}>Cancelar</button>
            <button type="submit" className={ui.button} disabled={!paddockId || !animalId}>Agregar al rodeo</button>
          </div>
          {error && <p id={errorId} className={styles.addError} role="alert">{error}</p>}
        </form>
      )}

      <ul>
        {animals.map((a) => (
          <li key={a.id}>
            <button type="button" className={styles.row} data-animal={a.id} onClick={() => onOpen(a.id)} aria-label={`Abrir la ficha de la caravana ${a.id}`}>
              <CowAvatar alert={Boolean(a.alert)} />
              <span className={styles.rowMain}>
                <strong className={ui.mono}>{a.id}</strong>
                <span>
                  {a.category} · {paddockName(a.paddockId)}
                </span>
              </span>
              <span className={styles.rowStats}>
                {shown.map((m) => (
                  <span key={m.key}>
                    <small>{m.label}</small>
                    {formatMain(m, dailyValue(a, m.key, 0))}
                  </span>
                ))}
              </span>
              {a.alert ? <span className={ui.chipAlert}>{a.alert.kind === "noGrazing" ? "Sin pastoreo" : "Actividad baja"}</span> : <span className={ui.chip}>Normal</span>}
              <span className={styles.chevron} aria-hidden="true">
                ›
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CowAvatar({ alert = false, large = false }: { alert?: boolean; large?: boolean }) {
  return (
    <span className={`${styles.avatar}${alert ? ` ${styles.avatarAlert}` : ""}${large ? ` ${styles.avatarLarge}` : ""}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 7 3 5.5M19 7l2-1.5M7 8.5C7 6.6 9.2 6 12 6s5 .6 5 2.5V13c0 2.8-2.2 5-5 5s-5-2.2-5-5Z" />
        <path d="M9.5 15.5h5M10 11h.01M14 11h.01" />
      </svg>
    </span>
  );
}
