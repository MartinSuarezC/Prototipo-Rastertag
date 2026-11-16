// Series simuladas de actividad. Son deterministas: el mismo animal, métrica y fecha siempre dan
// el mismo valor (en el servidor y en el navegador), pero cambian entre animales, días y períodos.

import { metrics, referenceDate } from "../appPrototype.data";
import type { Animal, MetricDef, MetricKey, Period } from "../appPrototype.types";

const DAY = 86_400_000;
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MONTHS_LONG = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const WEEKDAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const WEEKDAYS_LONG = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const refTime = Date.parse(`${referenceDate}T00:00:00Z`);
const dateAt = (offset: number) => new Date(refTime - offset * DAY);
const metricByKey = Object.fromEntries(metrics.map((m) => [m.key, m])) as Record<MetricKey, MetricDef>;

// ——— Azar estable ———

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Número entre 0 y 1 que depende solo de la semilla (mulberry32 de un paso). */
function rand(seed: string) {
  let t = (hash(seed) + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const noise = (seed: string) => rand(seed) * 2 - 1;

// ——— Valores ———

type Measured = Exclude<MetricKey, "lying">;

/** Valor diario "crudo" (horas o km) de una métrica medida, `offset` días antes de la fecha de referencia. */
function rawDaily(animal: Animal, key: Measured, offset: number) {
  if (animal.activityZero) return 0;
  const def = metricByKey[key];
  const date = dateAt(offset);
  const dayNumber = Math.floor(date.getTime() / DAY);
  const dayOfYear = (date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 1)) / DAY;
  // Más pastoreo y caminata hacia la primavera del hemisferio sur.
  const season = 1 + def.seasonal * Math.sin((2 * Math.PI * (dayOfYear - 230)) / 365);
  const individual = 0.88 + rand(`${animal.id}:${key}:factor`) * 0.24;
  const variation = 1 + noise(`${animal.id}:${key}:${dayNumber}`) * 0.08 + noise(`${animal.id}:${key}:w${Math.floor(dayNumber / 7)}`) * 0.05;
  let value = def.base * individual * season * variation;
  if (animal.alert?.kind === "lowActivity" && offset <= 1 && (key === "grazing" || key === "walking")) value *= 0.62;
  if (animal.alert?.kind === "noGrazing" && key === "grazing") value *= 0.05;
  return value;
}

/** Distribución por hora del día de referencia, en minutos (tiempo) o metros (distancia). */
export function hourlyValues(animal: Animal, key: MetricKey): number[] {
  if (animal.activityZero) return Array(24).fill(0);
  if (key === "lying") return hourlyValues(animal, "standing").map((standing) => 60 - standing);
  const def = metricByKey[key];
  const target = rawDaily(animal, key, 0) * (def.unit === "km" ? 1000 : 60);
  const weights = def.hourly.map((w, h) => w * (1 + noise(`${animal.id}:${key}:h${h}`) * 0.18));
  const total = weights.reduce((s, w) => s + w, 0);
  // Una hora nunca tiene más de 60 minutos.
  return weights.map((w) => Math.min(def.unit === "km" ? Infinity : 58, (w / total) * target));
}

/** Valor diario (horas o km). El día de referencia coincide con la suma de su vista por hora. */
export function dailyValue(animal: Animal, key: MetricKey, offset: number): number {
  if (animal.activityZero) return 0;
  if (key === "lying") return 24 - dailyValue(animal, "standing", offset);
  if (offset === 0) {
    const sum = hourlyValues(animal, key).reduce((s, v) => s + v, 0);
    return metricByKey[key].unit === "km" ? sum / 1000 : sum / 60;
  }
  return rawDaily(animal, key, offset);
}

// ——— Formato ———

export function formatHours(hours: number) {
  const total = Math.round(hours * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`;
}

export const formatKm = (km: number) => `${km.toFixed(1).replace(".", ",")} km`;

/** Formatea un valor en la unidad principal de la métrica (h o km). */
export const formatMain = (def: MetricDef, value: number) => (def.unit === "km" ? formatKm(value) : formatHours(value));

/** Formatea un valor por hora (min o m). */
export const formatHourly = (def: MetricDef, value: number) =>
  def.unit === "km" ? `${Math.round(value / 10) * 10} m` : `${Math.round(value)} min`;

const shortDate = (d: Date) => `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
const dayMonth = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
export const longDate = (d: Date) => `${WEEKDAYS_LONG[d.getUTCDay()]} ${d.getUTCDate()} de ${MONTHS_LONG[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
export const referenceDay = dateAt(0);

export function formatSince(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${MONTHS_LONG[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
}

// ——— Series por período ———

export type Bar = { label: string; detail: string; value: number };

export type Series = {
  bars: Bar[];
  /** Índices de las barras que llevan etiqueta en el eje. */
  ticks: number[];
  /** Formatea el valor de una barra. */
  format: (value: number) => string;
  /** Formato corto para el eje. */
  axis: (value: number) => string;
  /** Unidad de las barras, para el eje y la descripción accesible. */
  barUnit: string;
  headline: string;
  headlineCaption: string;
  range: string;
  /** Promedio a dibujar como referencia (no en Día). */
  average?: number;
  summary: string;
};

const mean = (values: number[]) => values.reduce((s, v) => s + v, 0) / values.length;

function extremes(bars: Bar[]) {
  let peak = bars[0];
  let low = bars[0];
  bars.forEach((bar) => {
    if (bar.value > peak.value) peak = bar;
    if (bar.value < low.value) low = bar;
  });
  return { peak, low };
}

export function buildSeries(animal: Animal, def: MetricDef, period: Period): Series {
  const main = (v: number) => formatMain(def, v);
  const shortAxis = (v: number) => `${String(Math.round(v * 10) / 10).replace(".", ",")} ${def.unit === "km" ? "km" : "h"}`;
  const perDay = def.unit === "km" ? "km por día" : "horas por día";

  if (period === "day") {
    const values = hourlyValues(animal, def.key);
    const bars = values.map((value, h) => ({
      label: String(h).padStart(2, "0"),
      detail: `${String(h).padStart(2, "0")}:00 a ${String(h + 1).padStart(2, "0")}:00`,
      value,
    }));
    const { peak } = extremes(bars);
    return {
      bars,
      ticks: [0, 6, 12, 18, 23],
      format: (v) => formatHourly(def, v),
      axis: (v) => formatHourly(def, v),
      barUnit: def.unit === "km" ? "metros por hora" : "minutos por hora",
      headline: main(dailyValue(animal, def.key, 0)),
      headlineCaption: "Total del día",
      range: longDate(dateAt(0)),
      summary: `Mayor registro de ${peak.detail} h (${formatHourly(def, peak.value)}).`,
    };
  }

  if (period === "week" || period === "month") {
    const days = period === "week" ? 7 : 30;
    const bars = Array.from({ length: days }, (_, i) => {
      const offset = days - 1 - i;
      const d = dateAt(offset);
      return { label: period === "week" ? WEEKDAYS[d.getUTCDay()] : String(d.getUTCDate()), detail: shortDate(d), value: dailyValue(animal, def.key, offset) };
    });
    const average = mean(bars.map((b) => b.value));
    const { peak, low } = extremes(bars);
    return {
      bars,
      ticks: period === "week" ? [0, 1, 2, 3, 4, 5, 6] : [0, 7, 14, 21, 29],
      format: main,
      axis: shortAxis,
      barUnit: perDay,
      headline: main(average),
      headlineCaption: "Promedio diario",
      range: `${dayMonth(dateAt(days - 1))} – ${dayMonth(dateAt(0))} ${dateAt(0).getUTCFullYear()}`,
      average,
      summary: `Máximo: ${peak.detail} (${main(peak.value)}). Mínimo: ${low.detail} (${main(low.value)}).`,
    };
  }

  // Año: los 12 meses completos que terminan antes de la fecha de referencia; cada barra es el promedio diario del mes.
  const ref = dateAt(0);
  const bars = Array.from({ length: 12 }, (_, i) => {
    const month = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth() - 12 + i, 1));
    const next = Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1);
    const values: number[] = [];
    for (let t = month.getTime(); t < next; t += DAY) values.push(dailyValue(animal, def.key, Math.round((refTime - t) / DAY)));
    return {
      label: MONTHS[month.getUTCMonth()],
      detail: `${MONTHS_LONG[month.getUTCMonth()]} ${month.getUTCFullYear()}`,
      value: mean(values),
    };
  });
  const average = mean(bars.map((b) => b.value));
  const { peak, low } = extremes(bars);
  return {
    bars,
    ticks: bars.map((_, i) => i),
    format: main,
    axis: shortAxis,
    barUnit: `${perDay}, promedio mensual`,
    headline: main(average),
    headlineCaption: "Promedio diario del año",
    range: `${bars[0].detail} – ${bars[11].detail}`,
    average,
    summary: `Mes más alto: ${peak.detail} (${main(peak.value)} por día). Más bajo: ${low.detail} (${main(low.value)}).`,
  };
}
