"use client";

import { useEffect, useRef } from "react";
import styles from "./VirtualFence.module.css";
import ui from "../shared/ui.module.css";
import { FarmMap, MapLegend } from "../shared/FarmMap";
import { farm } from "../appPrototype.data";
import type { Animal, Fence, Point } from "../appPrototype.types";
import type { AppPrototypeState } from "../useAppPrototype";
import { formatHectares, pointInPolygon, polygonArea, toHectares } from "../shared/geometry";
import { FenceEditor } from "./FenceEditor";

const describe = (fence: Fence, positions: Record<string, Point>, animals: readonly Animal[]) => ({
  hectares: formatHectares(toHectares(polygonArea(fence.points), farm.metersPerUnit)),
  inside: animals.filter((a) => pointInPolygon(positions[a.id] ?? a.position, fence.points)).length,
});

// Cerca virtual: muestra la cerca existente, el estado vacío o el editor para crear una.
export function VirtualFence({ app }: { app: AppPrototypeState }) {
  const { fences, draft, fenceActions } = app;
  const asideRef = useRef<HTMLElement>(null);
  const wasEditing = useRef(false);

  // Al guardar o cancelar, el foco vuelve al resumen de la cerca.
  useEffect(() => {
    if (draft) {
      wasEditing.current = true;
      return;
    }
    if (!wasEditing.current) return;
    wasEditing.current = false;
    asideRef.current?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true });
  }, [draft]);

  if (draft) return <FenceEditor draft={draft} actions={fenceActions} positions={app.liveAnimals.positions} animals={app.animals} fences={fences} />;

  return (
    <div className={styles.view}>
      <div className={styles.mapColumn}>
        <FarmMap
          label={`Mapa de ${farm.name} con ${fences.length} cerca${fences.length === 1 ? "" : "s"} virtual${fences.length === 1 ? "" : "es"}.`}
          animals={app.animals}
          fences={fences}
          positions={app.liveAnimals.positions}
        />
        <MapLegend fence={fences.length > 0} />
      </div>

      <aside ref={asideRef} className={styles.aside} aria-label="Cerca virtual">
        <section className={`${ui.card} ${styles.createPanel}`}>
          <div>
            <span className={ui.chip}>Cercas virtuales</span>
            <h3>{fences.length ? `${fences.length} cerca${fences.length === 1 ? "" : "s"} activa${fences.length === 1 ? "" : "s"}` : "Sin cercas creadas"}</h3>
          </div>
          <p className={styles.note}>Cada cerca puede afectar a un grupo distinto de animales.</p>
          <button type="button" className={ui.button} onClick={fenceActions.start}>
            ＋ Crear nueva cerca
          </button>
        </section>
        {fences.map((fence) => (
          <FenceSummary key={fence.id} fence={fence} positions={app.liveAnimals.positions} animals={app.animals} now={app.liveAnimals.now} onRemove={() => fenceActions.remove(fence.id)} />
        ))}
      </aside>
    </div>
  );
}

function fenceLifetime(fence: Fence, now: number | null) {
  if (!fence.expiresAt) return "Sin vencimiento";
  const remainingSeconds = Math.max(0, Math.ceil((fence.expiresAt - (now ?? Date.now())) / 1_000));
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  return `Vence en ${minutes}:${String(seconds).padStart(2, "0")}`;
}

function FenceSummary({ fence, positions, animals, now, onRemove }: { fence: Fence; positions: Record<string, Point>; animals: readonly Animal[]; now: number | null; onRemove: () => void }) {
  const { hectares, inside } = describe(fence, positions, animals);
  return (
    <section className={`${ui.card} ${styles.summary}`}>
      <span className={ui.chip}>Cerca activa</span>
      <h3 tabIndex={-1}>{fence.name}</h3>
      <dl className={styles.facts}>
        <div>
          <dt>Superficie aproximada</dt>
          <dd>{hectares}</dd>
        </div>
        <div>
          <dt>Vértices</dt>
          <dd>{fence.points.length}</dd>
        </div>
        <div>
          <dt>Animales dentro</dt>
          <dd>
            {inside} de {animals.length}
          </dd>
        </div>
        <div>
          <dt>Vigencia</dt>
          <dd aria-live="polite">{fenceLifetime(fence, now)}</dd>
        </div>
        <div>
          <dt>Acceso</dt>
          <dd>{fence.exclusive ? "Excluyente" : "No excluyente"}</dd>
        </div>
      </dl>
      <div className={styles.affected}>
        <span className={ui.label}>Animales afectados</span>
        <p>{fence.animalIds.length ? fence.animalIds.join(" · ") : "Ninguno"}</p>
      </div>
      <p className={styles.note}>{fence.exclusive ? "Las vacas no seleccionadas se mantienen fuera de esta zona." : "Solo guía a los animales seleccionados; el resto puede atravesarla."}</p>
      <button type="button" className={ui.buttonGhost} onClick={onRemove}>
        Eliminar cerca
      </button>
    </section>
  );
}

