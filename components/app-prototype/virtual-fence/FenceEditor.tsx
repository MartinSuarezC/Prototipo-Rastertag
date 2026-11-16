"use client";

import { useEffect, useId, useRef } from "react";
import styles from "./VirtualFence.module.css";
import ui from "../shared/ui.module.css";
import { FarmMap } from "../shared/FarmMap";
import { farm, fenceRules, paddockName } from "../appPrototype.data";
import type { Animal, Fence, FenceDraft } from "../appPrototype.types";
import type { AnimalPositions } from "../useLiveAnimals";
import type { AppPrototypeState } from "../useAppPrototype";
import { formatHectares, isSimplePolygon, polygonArea, toHectares } from "../shared/geometry";

type Props = {
  draft: FenceDraft;
  actions: AppPrototypeState["fenceActions"];
  positions: AnimalPositions;
  animals: readonly Animal[];
  fences: readonly Fence[];
};

function problem({ name, points }: FenceDraft, hectares: number) {
  if (points.length < fenceRules.minPoints) return `Marcá al menos ${fenceRules.minPoints} vértices en el mapa.`;
  if (!isSimplePolygon(points)) return "Los lados se cruzan: deshacé el último punto y probá otro lugar.";
  if (hectares < fenceRules.minHectares) return `La zona es muy chica: el mínimo global es ${formatHectares(fenceRules.minHectares)}.`;
  if (!name.trim()) return "Falta el nombre de la cerca.";
  return null;
}

// Flujo secuencial: animales afectados → nombre → perímetro.
export function FenceEditor({ draft, actions, positions, animals, fences }: Props) {
  const nameId = useId();
  const durationId = useId();
  const exclusiveId = useId();
  const helpId = useId();
  const statusId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const hectares = draft.points.length >= 3 ? toHectares(polygonArea(draft.points), farm.metersPerUnit) : 0;
  const issue = problem(draft, hectares);
  const full = draft.points.length >= fenceRules.maxPoints;
  const selectedAnimals = animals.filter((animal) => draft.animalIds.includes(animal.id));
  const assignedAnimalIds = new Set(fences.flatMap((fence) => fence.animalIds));

  useEffect(() => {
    if (draft.step === 2) nameRef.current?.focus({ preventScroll: true });
  }, [draft.step]);

  const stepTitle = draft.step === 1 ? "Elegí los animales" : draft.step === 2 ? "Nombrá la cerca" : "Marcá el perímetro";

  return (
    <div className={styles.view}>
      <div className={styles.mapColumn}>
        <p className={styles.mode}>Paso {draft.step} de 3 · {stepTitle}</p>
        <FarmMap
          label={`Mapa de ${farm.name} para crear una cerca virtual.`}
          animals={animals}
          selectedAnimalIds={draft.animalIds}
          disabledAnimalIds={[...assignedAnimalIds]}
          fences={fences}
          positions={positions}
          onSelect={draft.step === 1 ? (id) => {
            if (id && !assignedAnimalIds.has(id)) actions.toggleAnimal(id);
          } : undefined}
          draft={draft.step === 3 ? draft.points : undefined}
          onAddPoint={draft.step === 3 && !full ? actions.addPoint : undefined}
          onUndo={draft.step === 3 ? actions.undo : undefined}
          dimAnimals={draft.step === 3}
          describedBy={helpId}
        />
      </div>

      <form
        className={`${ui.card} ${styles.editor}`}
        aria-label="Crear cerca virtual"
        onSubmit={(event) => {
          event.preventDefault();
          if (draft.step === 1 && draft.animalIds.length) actions.nextStep();
          else if (draft.step === 2 && draft.name.trim()) actions.nextStep();
          else if (draft.step === 3 && !issue) actions.save();
        }}
      >
        <div className={styles.stepHead}>
          <span className={ui.chip}>Paso {draft.step} de 3</span>
          <h3>{stepTitle}</h3>
        </div>

        {draft.step === 1 && (
          <>
            <p id={helpId} className={styles.help}>Seleccioná los animales desde la lista o pinchá sus puntos en el mapa. Los que ya pertenecen a otra cerca no se pueden elegir.</p>
            <div className={styles.animalPicker}>
              {animals.map((animal) => {
                const assigned = assignedAnimalIds.has(animal.id);
                return (
                <label key={animal.id} className={`${styles.animalOption}${assigned ? ` ${styles.animalUnavailable}` : ""}`}>
                  <input type="checkbox" checked={draft.animalIds.includes(animal.id)} disabled={assigned} onChange={() => actions.toggleAnimal(animal.id)} />
                  <span><strong>{animal.id}</strong><small>{animal.category} · {paddockName(animal.paddockId)}{assigned ? " · En otra cerca" : ""}</small></span>
                </label>
                );
              })}
            </div>
            <p className={draft.animalIds.length ? styles.ready : styles.issue} aria-live="polite">
              {draft.animalIds.length ? `${draft.animalIds.length} animal${draft.animalIds.length === 1 ? " seleccionado" : "es seleccionados"}.` : "Seleccioná al menos un animal para continuar."}
            </p>
          </>
        )}

        {draft.step === 2 && (
          <>
            <label className={ui.label} htmlFor={nameId}>Nombre de la cerca</label>
            <input ref={nameRef} id={nameId} className={styles.input} value={draft.name} maxLength={40} placeholder="Por ejemplo: Rotación de otoño" autoComplete="off" onChange={(event) => actions.rename(event.target.value)} />
            <label className={ui.label} htmlFor={durationId}>Tiempo de vida</label>
            <select id={durationId} className={styles.input} value={draft.durationMinutes} onChange={(event) => actions.setDuration(Number(event.target.value))}>
              <option value={15}>15 minutos</option>
              <option value={30}>30 minutos</option>
              <option value={60}>1 hora</option>
              <option value={120}>2 horas</option>
            </select>
            <label className={styles.exclusiveOption} htmlFor={exclusiveId}>
              <input id={exclusiveId} type="checkbox" checked={draft.exclusive} onChange={(event) => actions.setExclusive(event.target.checked)} />
              <span>
                <strong>Cerca excluyente</strong>
                <small>Las vacas no seleccionadas no pueden entrar y salen si ya están dentro.</small>
              </span>
            </label>
            <div className={styles.selectedSummary}>
              <span className={ui.label}>Animales afectados</span>
              <p>{selectedAnimals.map((animal) => animal.id).join(" · ")}</p>
            </div>
            <p id={helpId} className={styles.help}>En el próximo paso vas a marcar el perímetro de la cerca sobre el mapa.</p>
          </>
        )}

        {draft.step === 3 && (
          <>
            <p id={helpId} className={styles.help}>Tocá el mapa para marcar cada vértice. La cerca se guarda cuando el perímetro forma una zona válida.</p>
            <dl className={styles.facts}>
              <div><dt>Animales</dt><dd>{draft.animalIds.length}</dd></div>
              <div><dt>Vértices</dt><dd>{draft.points.length}{full ? " (máximo)" : ""}</dd></div>
              <div><dt>Superficie</dt><dd>{hectares ? formatHectares(hectares) : "—"}</dd></div>
              <div><dt>Vigencia</dt><dd>{draft.durationMinutes} min</dd></div>
              <div><dt>Acceso</dt><dd>{draft.exclusive ? "Excluyente" : "No excluyente"}</dd></div>
            </dl>
            <p id={statusId} className={issue ? styles.issue : styles.ready} aria-live="polite">{issue ?? "Lista para guardar."}</p>
          </>
        )}

        <div className={styles.actions}>
          {draft.step > 1 && <button type="button" className={ui.buttonGhost} onClick={actions.previousStep}>‹ Atrás</button>}
          <button type="button" className={ui.buttonGhost} onClick={actions.cancel}>Cancelar</button>
          {draft.step === 3 && <button type="button" className={ui.buttonGhost} onClick={actions.undo} disabled={!draft.points.length}>Deshacer punto</button>}
          {draft.step < 3 ? (
            <button type="submit" className={ui.button} disabled={draft.step === 1 ? !draft.animalIds.length : !draft.name.trim()}>Continuar</button>
          ) : (
            <button type="submit" className={ui.button} disabled={Boolean(issue)} aria-describedby={statusId}>Guardar cerca</button>
          )}
        </div>
      </form>
    </div>
  );
}
