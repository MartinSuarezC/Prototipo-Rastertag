// Tipos del prototipo de la app. Todo representa una vista de ejemplo con datos simulados.

export type Point = readonly [x: number, y: number];

export type TabId = "herd" | "activity" | "fence";

export type Paddock = {
  id: string;
  name: string;
  /** Vértices del potrero en unidades del mapa. La superficie se calcula a partir de ellos. */
  points: readonly Point[];
  /** Dónde va el rótulo (esquina superior izquierda del texto). */
  label: Point;
  /** Nota corta opcional para información adicional del lote. */
  note?: string;
};

/** Cuerpo de agua: forma libre, centro visual y posición del rótulo. */
export type Water = { id: string; name: string; d: string; center: Point; avoidRadius: Point; label: Point };

export type Farm = {
  name: string;
  viewBox: readonly [width: number, height: number];
  /** Metros por unidad del mapa: convierte áreas del SVG en hectáreas. */
  metersPerUnit: number;
  perimeter: readonly Point[];
  paddocks: readonly Paddock[];
  waters: readonly Water[];
  /** Arroyos o cañadas (atributo d de un path). */
  creeks: readonly string[];
  /** Contexto fuera del campo: camino vecinal y lotes linderos. Puede salir del viewBox. */
  surroundings: { road: string; roadLabel: Point; parcels: readonly string[] };
};

export type AnimalAlert = {
  kind: "lowActivity" | "noGrazing";
  /** Texto corto del aviso. Describe un registro, nunca un diagnóstico. */
  title: string;
};

export type Animal = {
  /** Número de caravana: identificador estable que usan el mapa, el listado y los contadores. */
  id: string;
  category: "Vaca" | "Vaquillona";
  paddockId: string;
  position: Point;
  /** Minutos desde el último reporte. */
  lastReportMin: number;
  /** Fecha desde la que tiene registros (AAAA-MM-DD). */
  trackedSince: string;
  /** Los animales recién agregados todavía no tienen métricas de actividad. */
  activityZero?: boolean;
  alert?: AnimalAlert;
};

export type MetricKey = "rumination" | "grazing" | "walking" | "standing" | "lying";
export type Period = "day" | "week" | "month" | "year";

export type MetricDef = {
  key: MetricKey;
  label: string;
  /** "hours": tiempo por día (h y min); "km": distancia por día. */
  unit: "hours" | "km";
  /** Valor diario típico (horas o km). */
  base: number;
  /** Variación estacional a lo largo del año (fracción). */
  seasonal: number;
  /** Peso relativo de cada hora del día (24 valores) para la vista Día. */
  hourly: readonly number[];
  color: string;
  description: string;
};

export type Fence = {
  id: string;
  name: string;
  points: readonly Point[];
  animalIds: readonly string[];
  /** Si es true, los animales no seleccionados no pueden entrar. */
  exclusive: boolean;
  /** Minutos que permanece activa. null representa una cerca de ejemplo sin vencimiento. */
  durationMinutes: number | null;
  /** Marca de tiempo local en la que se elimina automáticamente. */
  expiresAt: number | null;
};

export type FenceStep = 1 | 2 | 3;
export type FenceDraft = {
  step: FenceStep;
  name: string;
  animalIds: readonly string[];
  points: readonly Point[];
  durationMinutes: number;
  exclusive: boolean;
};
