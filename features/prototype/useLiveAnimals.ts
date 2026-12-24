"use client";

import { useCallback, useEffect, useState } from "react";
import { farm } from "./appPrototype.data";
import type { Animal, Fence, Point } from "./appPrototype.types";
import { centroid, pointInPolygon } from "./shared/geometry";

export type AnimalPositions = Record<string, Point>;

const MIN_UPDATE_MS = 60_000;
const MAX_UPDATE_MS = 120_000;
const EDGE_MARGIN = 14;
const FENCE_EDGE_MARGIN = 12;
const ANIMAL_SPACING = 34;

function distanceToSegment(point: Point, start: Point, end: Point) {
  const [x, y] = point;
  const [x1, y1] = start;
  const [x2, y2] = end;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lengthSquared)) : 0;
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}

function staysInside(point: Point, boundary: readonly Point[]) {
  return pointInPolygon(point, boundary) && boundary.every((start, index) => distanceToSegment(point, start, boundary[(index + 1) % boundary.length]) >= EDGE_MARGIN);
}

/** Lote correspondiente a una coordenada actual del animal. */
export function paddockForPosition(point: Point) {
  return farm.paddocks.find((paddock) => pointInPolygon(point, paddock.points))?.id ?? null;
}

function staysOutOfWater([x, y]: Point) {
  return farm.waters.every(({ center: [cx, cy], avoidRadius: [rx, ry] }) => {
    const safeX = rx + EDGE_MARGIN;
    const safeY = ry + EDGE_MARGIN;
    return ((x - cx) / safeX) ** 2 + ((y - cy) / safeY) ** 2 > 1;
  });
}

/** Busca un punto válido dentro de un lote para incorporar un animal al rodeo. */
export function findSafeAnimalPosition(paddockId: string, occupied: readonly Point[]): Point | null {
  const paddock = farm.paddocks.find((item) => item.id === paddockId);
  if (!paddock) return null;

  const xs = paddock.points.map(([x]) => x);
  const ys = paddock.points.map(([, y]) => y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  for (let attempt = 0; attempt < 600; attempt += 1) {
    const candidate: Point = [
      Math.round(minX + Math.random() * (maxX - minX)),
      Math.round(minY + Math.random() * (maxY - minY)),
    ];
    if (
      staysInside(candidate, paddock.points)
      && staysOutOfWater(candidate)
      && occupied.every((point) => Math.hypot(candidate[0] - point[0], candidate[1] - point[1]) >= ANIMAL_SPACING)
    ) return candidate;
  }

  return null;
}

function waterSafePath(start: Point, end: Point) {
  return [0.25, 0.5, 0.75, 1].every((progress) =>
    staysOutOfWater([
      start[0] + (end[0] - start[0]) * progress,
      start[1] + (end[1] - start[1]) * progress,
    ]),
  );
}

type Movement = { start: Point; end: Point };

function staysApartDuringMove(start: Point, end: Point, occupied: readonly Movement[]) {
  return [0.25, 0.5, 0.75, 1].every((progress) => {
    const x = start[0] + (end[0] - start[0]) * progress;
    const y = start[1] + (end[1] - start[1]) * progress;
    return occupied.every((other) => {
      const otherX = other.start[0] + (other.end[0] - other.start[0]) * progress;
      const otherY = other.start[1] + (other.end[1] - other.start[1]) * progress;
      return Math.hypot(x - otherX, y - otherY) >= ANIMAL_SPACING;
    });
  });
}

function staysOutOfExclusiveFences(start: Point, end: Point, blockedFences: readonly Fence[]) {
  return blockedFences.every((fence) => {
    const startsInside = pointInPolygon(start, fence.points);
    if (startsInside) return true;
    return [0.2, 0.4, 0.6, 0.8, 1].every((progress) => {
      const point: Point = [
        start[0] + (end[0] - start[0]) * progress,
        start[1] + (end[1] - start[1]) * progress,
      ];
      return !pointInPolygon(point, fence.points);
    });
  });
}

function staysAwayFromFenceBoundary(point: Point, fence: Fence) {
  return pointInPolygon(point, fence.points)
    && fence.points.every((edgeStart, index) => distanceToSegment(point, edgeStart, fence.points[(index + 1) % fence.points.length]) >= FENCE_EDGE_MARGIN);
}

function staysWithinAssignedFence(start: Point, end: Point, fence: Fence) {
  return [0.1, 0.25, 0.5, 0.75].every((progress) => {
    const point: Point = [
      start[0] + (end[0] - start[0]) * progress,
      start[1] + (end[1] - start[1]) * progress,
    ];
    return pointInPolygon(point, fence.points);
  }) && staysAwayFromFenceBoundary(end, fence);
}

function randomPointInsideFence(fence: Fence): Point | null {
  const xs = fence.points.map(([x]) => x);
  const ys = fence.points.map(([, y]) => y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  for (let attempt = 0; attempt < 100; attempt += 1) {
    const point: Point = [
      Math.round(minX + Math.random() * (maxX - minX)),
      Math.round(minY + Math.random() * (maxY - minY)),
    ];
    if (staysInside(point, farm.perimeter) && staysOutOfWater(point) && staysAwayFromFenceBoundary(point, fence)) return point;
  }
  return null;
}

function validCandidate(
  current: Point,
  candidate: Point,
  occupied: readonly Movement[],
  blockedFences: readonly Fence[],
  assignedFence: Fence | null,
) {
  return (
    staysInside(candidate, farm.perimeter)
    && waterSafePath(current, candidate)
    && staysApartDuringMove(current, candidate, occupied)
    && staysOutOfExclusiveFences(current, candidate, blockedFences)
    && (!assignedFence || staysWithinAssignedFence(current, candidate, assignedFence))
  );
}

function nextPosition(
  current: Point,
  target: Point | null,
  occupied: readonly Movement[],
  blockedFences: readonly Fence[],
  assignedFence: Fence | null,
  movementScale = 1,
): Point {
  if (target) {
    const targetAngle = Math.atan2(target[1] - current[1], target[0] - current[0]);
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const angle = targetAngle + (Math.random() - 0.5) * (attempt < 12 ? 0.75 : 1.8);
      const distance = (14 + Math.random() * 18) * movementScale;
      const candidate: Point = [
        Math.round(current[0] + Math.cos(angle) * distance),
        Math.round(current[1] + Math.sin(angle) * distance),
      ];
      if (validCandidate(current, candidate, occupied, blockedFences, assignedFence)) return candidate;
    }
  }

  for (let attempt = 0; attempt < 32; attempt += 1) {
    const angle = Math.random() * Math.PI * 2;
    const distance = (7 + Math.random() * 18) * movementScale;
    const candidate: Point = [
      Math.round(current[0] + Math.cos(angle) * distance),
      Math.round(current[1] + Math.sin(angle) * distance),
    ];
    if (validCandidate(current, candidate, occupied, blockedFences, assignedFence)) return candidate;
  }

  return current;
}

function escapeTarget(current: Point, fence: Fence): Point {
  const [cx, cy] = centroid(fence.points);
  let dx = current[0] - cx;
  let dy = current[1] - cy;
  const length = Math.hypot(dx, dy);
  if (length < 0.001) {
    const angle = Math.random() * Math.PI * 2;
    dx = Math.cos(angle);
    dy = Math.sin(angle);
  } else {
    dx /= length;
    dy /= length;
  }
  return [current[0] + dx * 180, current[1] + dy * 180];
}

const randomUpdateDelay = () => MIN_UPDATE_MS + Math.round(Math.random() * (MAX_UPDATE_MS - MIN_UPDATE_MS));

export function useLiveAnimals(animals: readonly Animal[], fences: readonly Fence[], onUpdate?: () => void) {
  const [positions, setPositions] = useState<AnimalPositions>(() =>
    Object.fromEntries(animals.map((animal) => [animal.id, animal.position])) as AnimalPositions,
  );
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  const [nextUpdateAt, setNextUpdateAt] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);

  const updateNow = useCallback(() => {
    setPositions((current) => {
      const next: AnimalPositions = {};
      animals.forEach((animal) => {
        const occupied = animals
          .filter((other) => other.id !== animal.id)
          .map((other) => {
            const start = current[other.id] ?? other.position;
            return { start, end: next[other.id] ?? start };
          });
        const position = current[animal.id] ?? animal.position;
        const assignedFence = [...fences].reverse().find((fence) => fence.animalIds.includes(animal.id));
        const blockedFences = fences.filter((fence) => fence.exclusive && !fence.animalIds.includes(animal.id));
        const containingFence = blockedFences.find((fence) => pointInPolygon(position, fence.points));
        const isInsideAssignedFence = Boolean(assignedFence && pointInPolygon(position, assignedFence.points));
        const roamingTarget = isInsideAssignedFence && assignedFence ? randomPointInsideFence(assignedFence) : null;
        // Dentro de la cerca cada actualización apunta a un punto interno distinto, no al centro.
        // El centro solo se usa como orientación temporal para que un animal que quedó afuera vuelva a entrar.
        const target = containingFence
          ? escapeTarget(position, containingFence)
          : isInsideAssignedFence
            ? roamingTarget
            : assignedFence
              ? centroid(assignedFence.points)
              : null;
        const movementScale = animal.alert?.kind === "lowActivity" ? 0.38 : 1;
        next[animal.id] = nextPosition(position, target, occupied, blockedFences, isInsideAssignedFence ? assignedFence ?? null : null, movementScale);
      });
      return next;
    });
    const timestamp = Date.now();
    setLastUpdatedAt(timestamp);
    setNow(timestamp);
    onUpdate?.();
  }, [animals, fences, onUpdate]);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const mountedAt = Date.now();
    const schedule = () => {
      const delay = randomUpdateDelay();
      setNextUpdateAt(Date.now() + delay);
      timeout = setTimeout(() => {
        updateNow();
        schedule();
      }, delay);
    };
    const kickoff: ReturnType<typeof setTimeout> = setTimeout(() => {
      setLastUpdatedAt(mountedAt);
      setNow(mountedAt);
      schedule();
    }, 0);

    const clock = setInterval(() => setNow(Date.now()), 1_000);
    return () => {
      clearTimeout(kickoff);
      clearTimeout(timeout);
      clearInterval(clock);
    };
  }, [updateNow]);

  return { positions, lastUpdatedAt, nextUpdateAt, now, updateNow };
}
