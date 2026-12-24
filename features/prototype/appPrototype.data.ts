// Datos del prototipo de la app. Todo es una vista de ejemplo: no son datos reales de un campo.
// Coordenadas en unidades del mapa (viewBox 1000 × 620).

import type { Animal, Farm, Fence, MetricDef, Period, Point, TabId } from "./appPrototype.types";

export const tabs: readonly { id: TabId; label: string; short: string }[] = [
  { id: "herd", label: "Monitoreo de rodeo", short: "Rodeo" },
  { id: "activity", label: "Actividad de cada animal", short: "Actividad" },
  { id: "fence", label: "Cerca virtual", short: "Cerca" },
];

export const initialTab: TabId = "herd";

// ——— Campo ———

export const farm: Farm = {
  name: "Mi campo",
  viewBox: [1000, 620],
  metersPerUnit: 3.6,
  // Alambrado perimetral, en sentido horario desde el noroeste.
  perimeter: [
    [70, 70], [330, 58], [640, 50], [905, 62], [945, 180], [952, 318], [925, 560],
    [640, 575], [470, 585], [320, 572], [110, 560], [78, 420], [52, 300], [60, 180],
  ],
  paddocks: [
    { id: "norte", name: "Potrero Norte", points: [[70, 70], [330, 58], [340, 300], [52, 300], [60, 180]], label: [84, 96] },
    { id: "monte", name: "Potrero Centro", points: [[330, 58], [640, 50], [648, 292], [340, 300]], label: [356, 252] },
    { id: "loma", name: "Lote Este", points: [[640, 50], [905, 62], [945, 180], [952, 318], [648, 292]], label: [664, 88] },
    { id: "bajo", name: "Potrero del Bajo", points: [[52, 300], [340, 300], [320, 572], [110, 560], [78, 420]], label: [76, 330] },
    { id: "sur", name: "Lote Sur", points: [[340, 300], [648, 292], [640, 575], [470, 585], [320, 572]], label: [356, 330] },
    { id: "molino", name: "Potrero Sureste", points: [[648, 292], [952, 318], [925, 560], [640, 575]], label: [664, 328] },
  ],
  waters: [
    { id: "aguada", name: "Aguada", d: "M578 106a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z", center: [590, 106], avoidRadius: [18, 18], label: [590, 138] },
    {
      id: "bajo",
      name: "Bajo",
      d: "M122 468C126 440 172 430 214 436C258 442 272 466 260 490C246 512 196 514 162 506C134 499 120 488 122 468Z",
      center: [192, 472],
      avoidRadius: [78, 46],
      label: [192, 530],
    },
  ],
  creeks: ["M124 480C104 492 86 504 62 516C30 532 -10 546 -120 566"],
  surroundings: {
    road: "M-400 612 L1400 598",
    roadLabel: [800, 596],
    parcels: ["M-400 40 L70 70", "M905 62 L1400 40", "M952 318 L1400 330", "M330 58 L320 -200", "M640 50 L650 -200", "M640 575 L630 900", "M320 572 L300 900"],
  },
};

// ——— Rodeo de ejemplo ———
// Es el rodeo completo de la demo: el mapa, el listado y los contadores usan esta misma lista.

export const animals: readonly Animal[] = [
  { id: "1024", category: "Vaca", paddockId: "norte", position: [128, 160], lastReportMin: 4, trackedSince: "2024-03-12" },
  { id: "1031", category: "Vaca", paddockId: "norte", position: [205, 175], lastReportMin: 7, trackedSince: "2024-03-12" },
  { id: "1046", category: "Vaquillona", paddockId: "norte", position: [262, 112], lastReportMin: 3, trackedSince: "2025-05-02" },
  { id: "1052", category: "Vaca", paddockId: "norte", position: [165, 240], lastReportMin: 11, trackedSince: "2024-03-12" },
  { id: "1058", category: "Vaca", paddockId: "norte", position: [292, 222], lastReportMin: 6, trackedSince: "2024-08-20" },
  { id: "1063", category: "Vaca", paddockId: "monte", position: [420, 130], lastReportMin: 9, trackedSince: "2024-03-12" },
  { id: "1077", category: "Vaquillona", paddockId: "monte", position: [480, 190], lastReportMin: 5, trackedSince: "2025-05-02" },
  { id: "1081", category: "Vaca", paddockId: "monte", position: [620, 172], lastReportMin: 2, trackedSince: "2024-03-12" },
  { id: "1089", category: "Vaca", paddockId: "monte", position: [628, 262], lastReportMin: 8, trackedSince: "2024-08-20" },
  { id: "1102", category: "Vaca", paddockId: "bajo", position: [120, 392], lastReportMin: 6, trackedSince: "2024-03-12" },
  { id: "1115", category: "Vaca", paddockId: "bajo", position: [245, 356], lastReportMin: 4, trackedSince: "2024-03-12" },
  { id: "1123", category: "Vaquillona", paddockId: "bajo", position: [300, 440], lastReportMin: 12, trackedSince: "2025-05-02" },
  {
    id: "1130",
    category: "Vaca",
    paddockId: "bajo",
    position: [125, 535],
    lastReportMin: 8,
    trackedSince: "2024-03-12",
    alert: { kind: "lowActivity", title: "Actividad por debajo de su promedio" },
  },
  { id: "1142", category: "Vaca", paddockId: "bajo", position: [262, 540], lastReportMin: 5, trackedSince: "2024-08-20" },
  { id: "1150", category: "Vaca", paddockId: "bajo", position: [205, 398], lastReportMin: 3, trackedSince: "2024-03-12" },
  { id: "1167", category: "Vaca", paddockId: "sur", position: [430, 392], lastReportMin: 7, trackedSince: "2024-03-12" },
  { id: "1171", category: "Vaquillona", paddockId: "sur", position: [505, 425], lastReportMin: 2, trackedSince: "2025-05-02" },
  { id: "1188", category: "Vaca", paddockId: "sur", position: [592, 362], lastReportMin: 10, trackedSince: "2024-08-20" },
  { id: "1194", category: "Vaca", paddockId: "sur", position: [455, 522], lastReportMin: 4, trackedSince: "2024-03-12" },
  { id: "1203", category: "Vaca", paddockId: "sur", position: [575, 505], lastReportMin: 6, trackedSince: "2024-03-12" },
  { id: "1215", category: "Vaca", paddockId: "molino", position: [745, 385], lastReportMin: 5, trackedSince: "2024-08-20" },
  {
    id: "1226",
    category: "Vaca",
    paddockId: "molino",
    position: [822, 335],
    lastReportMin: 12,
    trackedSince: "2024-03-12",
  },
  { id: "1234", category: "Vaquillona", paddockId: "molino", position: [765, 452], lastReportMin: 3, trackedSince: "2025-05-02" },
  { id: "1248", category: "Vaca", paddockId: "molino", position: [885, 420], lastReportMin: 9, trackedSince: "2024-03-12" },
  // Animales adicionales para que el prototipo arranque con un rodeo más completo (48 en total).
  { id: "1301", category: "Vaca", paddockId: "norte", position: [100, 100], lastReportMin: 5, trackedSince: "2024-03-12" },
  { id: "1302", category: "Vaca", paddockId: "norte", position: [150, 120], lastReportMin: 8, trackedSince: "2024-08-20" },
  { id: "1303", category: "Vaca", paddockId: "norte", position: [230, 100], lastReportMin: 6, trackedSince: "2024-03-12" },
  { id: "1304", category: "Vaca", paddockId: "norte", position: [300, 150], lastReportMin: 4, trackedSince: "2024-08-20" },
  { id: "1305", category: "Vaca", paddockId: "monte", position: [360, 90], lastReportMin: 3, trackedSince: "2024-03-12" },
  { id: "1306", category: "Vaca", paddockId: "monte", position: [540, 90], lastReportMin: 7, trackedSince: "2024-08-20" },
  { id: "1307", category: "Vaca", paddockId: "monte", position: [385, 230], lastReportMin: 9, trackedSince: "2024-03-12" },
  { id: "1308", category: "Vaca", paddockId: "monte", position: [550, 230], lastReportMin: 4, trackedSince: "2024-08-20" },
  { id: "1309", category: "Vaca", paddockId: "loma", position: [690, 110], lastReportMin: 5, trackedSince: "2024-03-12" },
  { id: "1310", category: "Vaca", paddockId: "loma", position: [760, 95], lastReportMin: 8, trackedSince: "2024-08-20" },
  { id: "1311", category: "Vaca", paddockId: "loma", position: [830, 120], lastReportMin: 6, trackedSince: "2024-03-12" },
  { id: "1312", category: "Vaca", paddockId: "loma", position: [870, 220], lastReportMin: 3, trackedSince: "2024-08-20" },
  { id: "1313", category: "Vaca", paddockId: "bajo", position: [100, 340], lastReportMin: 7, trackedSince: "2024-03-12" },
  { id: "1314", category: "Vaca", paddockId: "bajo", position: [180, 340], lastReportMin: 5, trackedSince: "2024-08-20" },
  { id: "1315", category: "Vaca", paddockId: "bajo", position: [300, 370], lastReportMin: 10, trackedSince: "2024-03-12" },
  { id: "1316", category: "Vaca", paddockId: "bajo", position: [100, 460], lastReportMin: 4, trackedSince: "2024-08-20" },
  { id: "1317", category: "Vaca", paddockId: "sur", position: [365, 335], lastReportMin: 6, trackedSince: "2024-03-12" },
  { id: "1318", category: "Vaca", paddockId: "sur", position: [540, 330], lastReportMin: 8, trackedSince: "2024-08-20" },
  { id: "1319", category: "Vaca", paddockId: "sur", position: [375, 470], lastReportMin: 5, trackedSince: "2024-03-12" },
  { id: "1320", category: "Vaca", paddockId: "sur", position: [520, 560], lastReportMin: 3, trackedSince: "2024-08-20" },
  { id: "1321", category: "Vaca", paddockId: "molino", position: [700, 330], lastReportMin: 7, trackedSince: "2024-03-12" },
  { id: "1322", category: "Vaca", paddockId: "molino", position: [900, 350], lastReportMin: 4, trackedSince: "2024-08-20" },
  { id: "1323", category: "Vaca", paddockId: "molino", position: [680, 480], lastReportMin: 6, trackedSince: "2024-03-12" },
  {
    id: "1324",
    category: "Vaca",
    paddockId: "molino",
    position: [840, 520],
    lastReportMin: 9,
    trackedSince: "2024-08-20",
    alert: { kind: "noGrazing", title: "No comió en las últimas 6 h" },
  },
];

// ——— Actividad ———

/** Último día completo con registros: la vista Día lo muestra y Semana/Mes terminan en él. */
export const referenceDate = "2026-11-01";

export const periods: readonly { key: Period; label: string }[] = [
  { key: "day", label: "Día" },
  { key: "week", label: "Semana" },
  { key: "month", label: "Mes" },
  { key: "year", label: "Año" },
];

export const defaultPeriod: Period = "week";

export const metrics: readonly MetricDef[] = [
  {
    key: "rumination",
    label: "Rumiación",
    unit: "hours",
    base: 7.6,
    seasonal: 0.05,
    hourly: [9, 9, 9, 8, 7, 5, 3, 3, 4, 5, 6, 6, 7, 7, 6, 5, 4, 3, 4, 6, 8, 9, 9, 9],
    color: "#2f6b4f",
    description: "Tiempo rumiando. Puede ocurrir de pie o acostada.",
  },
  {
    key: "grazing",
    label: "Pastoreo",
    unit: "hours",
    base: 8.2,
    seasonal: 0.12,
    hourly: [1, 1, 1, 1, 2, 6, 9, 10, 8, 6, 4, 3, 3, 4, 5, 7, 9, 10, 8, 4, 2, 1, 1, 1],
    color: "#6f9a24",
    description: "Tiempo comiendo pasto en el potrero.",
  },
  {
    key: "walking",
    label: "Caminado",
    unit: "km",
    base: 3.4,
    seasonal: 0.15,
    hourly: [1, 1, 1, 1, 2, 5, 8, 9, 7, 5, 4, 3, 3, 4, 5, 6, 8, 9, 7, 3, 2, 1, 1, 1],
    color: "#b07a2c",
    description: "Distancia recorrida estimada a partir de las posiciones.",
  },
  {
    key: "standing",
    label: "De pie",
    unit: "hours",
    base: 12.6,
    seasonal: 0.06,
    hourly: [3, 3, 3, 3, 4, 6, 8, 9, 9, 8, 7, 6, 6, 6, 7, 8, 9, 9, 8, 6, 4, 3, 3, 3],
    color: "#4d7c95",
    description: "Tiempo en postura de pie.",
  },
  {
    key: "lying",
    label: "Acostado",
    unit: "hours",
    // Se calcula como el complemento de "De pie": entre las dos posturas suman 24 h.
    base: 11.4,
    seasonal: 0.06,
    hourly: [7, 7, 7, 7, 6, 4, 2, 1, 1, 2, 3, 4, 4, 4, 3, 2, 1, 1, 2, 4, 6, 7, 7, 7],
    color: "#86689a",
    description: "Tiempo en postura acostada. Junto con De pie completa las 24 h.",
  },
];

// ——— Cerca virtual ———

const exampleFence: Fence = {
  id: "franja-sur",
  name: "Franja de pastoreo",
  points: [[318, 372], [548, 352], [612, 450], [520, 560], [338, 532]],
  animalIds: ["1167", "1171", "1188"],
  exclusive: false,
  durationMinutes: null,
  expiresAt: null,
};

/** true: la demo arranca con una cerca de ejemplo. false: arranca vacía para probar la creación. */
export const startWithFence = false;

export const initialFence: Fence | null = startWithFence ? exampleFence : null;

function areaInMapUnits(points: readonly Point[]) {
  let sum = 0;
  points.forEach(([x1, y1], index) => {
    const [x2, y2] = points[(index + 1) % points.length];
    sum += x1 * y2 - x2 * y1;
  });
  return Math.abs(sum) / 2;
}

/**
 * Mínimo único para todas las cercas: un cuarto del Potrero Norte (≈ 21 ha).
 * No depende del lote ni se acumula al cruzar una división de lote.
 */
export const fenceMinimumHectares = (
  areaInMapUnits(farm.paddocks[0].points) * farm.metersPerUnit ** 2 / 10_000
) / 4;

/** Validación del editor de cercas. */
export const fenceRules = { minPoints: 3, minHectares: fenceMinimumHectares, maxPoints: 16 };

// ——— Ayudas de lectura ———

export const paddockName = (id: string) => farm.paddocks.find((p) => p.id === id)?.name ?? id;
export const findAnimal = (id: string | null) => animals.find((a) => a.id === id) ?? null;

export function formatLastReport(minutes: number) {
  if (minutes < 60) return `hace ${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `hace ${h} h ${m} min` : `hace ${h} h`;
}

/** Un animal se considera "reportando" si su último dato tiene menos de una hora. */
export const isReporting = (minutes: number) => minutes < 60;
