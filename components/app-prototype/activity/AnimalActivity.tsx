"use client";

import { useEffect, useRef } from "react";
import type { AppPrototypeState } from "../useAppPrototype";
import { AnimalDetail } from "./AnimalDetail";
import { AnimalList } from "./AnimalList";

// Actividad de cada animal: listado de caravanas y, al elegir una, su ficha.
export function AnimalActivity({ app }: { app: AppPrototypeState }) {
  const animal = app.animals.find((item) => item.id === app.detailAnimalId) ?? null;
  const listRef = useRef<HTMLDivElement>(null);
  const lastOpened = useRef<string | null>(null);

  // Al volver al listado, el foco queda en la fila del animal que estaba abierto.
  useEffect(() => {
    if (animal) {
      lastOpened.current = animal.id;
      return;
    }
    if (!lastOpened.current) return;
    listRef.current?.querySelector<HTMLElement>(`[data-animal="${lastOpened.current}"]`)?.focus({ preventScroll: true });
    lastOpened.current = null;
  }, [animal]);

  return animal ? (
    <AnimalDetail animal={animal} periods={app.periods} onPeriod={app.setPeriod} onBack={() => app.setDetailAnimalId(null)} />
  ) : (
    <div ref={listRef}>
      <AnimalList animals={app.animals} onOpen={app.setDetailAnimalId} onAdd={app.addAnimal} />
    </div>
  );
}
