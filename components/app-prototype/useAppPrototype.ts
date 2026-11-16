"use client";

import { useCallback, useEffect, useState } from "react";
import { animals as initialAnimals, defaultPeriod, initialFence, initialTab, metrics, referenceDate } from "./appPrototype.data";
import type { Animal, Fence, FenceDraft, MetricKey, Period, Point, TabId } from "./appPrototype.types";
import { findSafeAnimalPosition, paddockForPosition, useLiveAnimals } from "./useLiveAnimals";

const initialPeriods = Object.fromEntries(metrics.map((m) => [m.key, defaultPeriod])) as Record<MetricKey, Period>;

// Estado del prototipo, local a esta instancia. Vive arriba de las pestañas para que las
// selecciones, los períodos y la cerca se conserven al cambiar de vista.
export function useAppPrototype() {
  const [animals, setAnimals] = useState<Animal[]>(() => [...initialAnimals]);
  const [fences, setFences] = useState<Fence[]>(() => (initialFence ? [initialFence] : []));
  const liveAnimals = useLiveAnimals(animals, fences);
  const displayedAnimals = animals.map((animal) => {
    const position = liveAnimals.positions[animal.id] ?? animal.position;
    return { ...animal, position, paddockId: paddockForPosition(position) ?? animal.paddockId };
  });
  const [tab, setTab] = useState<TabId>(initialTab);
  /** Animal seleccionado en el mapa de monitoreo. */
  const [mapAnimalId, setMapAnimalId] = useState<string | null>(null);
  /** Animal con la ficha abierta en Actividad (null: listado). */
  const [detailAnimalId, setDetailAnimalId] = useState<string | null>(null);
  /** Período elegido para cada métrica. */
  const [periods, setPeriods] = useState(initialPeriods);
  const [draft, setDraft] = useState<FenceDraft | null>(null);

  // Una cerca con vigencia se elimina por sí sola al vencer. La cerca de ejemplo no vence.
  useEffect(() => {
    const expirations = fences.flatMap((fence) => (fence.expiresAt ? [fence.expiresAt] : []));
    if (!expirations.length) return undefined;
    const nextExpiration = Math.min(...expirations);
    const timeout = setTimeout(() => {
      setFences((current) => current.filter((fence) => !fence.expiresAt || fence.expiresAt > Date.now()));
    }, Math.max(0, nextExpiration - Date.now()) + 25);
    return () => clearTimeout(timeout);
  }, [fences]);

  const openActivity = useCallback((id: string) => {
    setDetailAnimalId(id);
    setTab("activity");
  }, []);

  const setPeriod = useCallback((key: MetricKey, period: Period) => setPeriods((p) => ({ ...p, [key]: period })), []);

  const addAnimal = useCallback((rawId: string, paddockId: string) => {
    const id = rawId.trim();
    if (!/^\d+$/.test(id)) return { ok: false as const, error: "Ingresá un ID de caravana numérico." };
    if (animals.some((animal) => animal.id === id)) return { ok: false as const, error: "Ya existe un animal con esa caravana." };
    const occupied = animals.map((animal) => liveAnimals.positions[animal.id] ?? animal.position);
    const position = findSafeAnimalPosition(paddockId, occupied);
    if (!position) return { ok: false as const, error: "No encontramos un lugar libre en ese lote. Probá con otro." };

    const animal: Animal = {
      id,
      category: "Vaca",
      paddockId,
      position,
      lastReportMin: 0,
      trackedSince: referenceDate,
      activityZero: true,
    };
    setAnimals((current) => [...current, animal]);
    return { ok: true as const };
  }, [animals, liveAnimals.positions]);

  const fenceActions = {
    start: () => setDraft({ step: 1, name: "", animalIds: [], points: [], durationMinutes: 30 }),
    toggleAnimal: (id: string) => setDraft((d) => {
      if (!d || d.step !== 1) return d;
      const animalIds = d.animalIds.includes(id) ? d.animalIds.filter((animalId) => animalId !== id) : [...d.animalIds, id];
      return { ...d, animalIds };
    }),
    nextStep: () => setDraft((d) => {
      if (!d) return d;
      if (d.step === 1 && d.animalIds.length > 0) return { ...d, step: 2 };
      if (d.step === 2 && d.name.trim()) return { ...d, step: 3 };
      return d;
    }),
    previousStep: () => setDraft((d) => (d && d.step > 1 ? { ...d, step: (d.step - 1) as 1 | 2 | 3 } : d)),
    rename: (name: string) => setDraft((d) => (d ? { ...d, name } : d)),
    setDuration: (durationMinutes: number) => setDraft((d) => (d ? { ...d, durationMinutes } : d)),
    addPoint: (point: Point) => setDraft((d) => (d ? { ...d, points: [...d.points, point] } : d)),
    undo: () => setDraft((d) => (d ? { ...d, points: d.points.slice(0, -1) } : d)),
    cancel: () => setDraft(null),
    save: () => {
      if (!draft) return;
      const createdAt = Date.now();
      setFences((current) => [...current, {
        id: `cerca-${createdAt}`,
        name: draft.name.trim(),
        points: draft.points,
        animalIds: draft.animalIds,
        durationMinutes: draft.durationMinutes,
        expiresAt: createdAt + draft.durationMinutes * 60_000,
      }]);
      setDraft(null);
    },
    remove: (id: string) => setFences((current) => current.filter((fence) => fence.id !== id)),
  };

  return {
    tab,
    setTab,
    mapAnimalId,
    setMapAnimalId,
    detailAnimalId,
    setDetailAnimalId,
    openActivity,
    periods,
    setPeriod,
    fences,
    draft,
    fenceActions,
    liveAnimals,
    animals: displayedAnimals,
    addAnimal,
  };
}

export type AppPrototypeState = ReturnType<typeof useAppPrototype>;
