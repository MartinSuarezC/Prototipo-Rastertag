# Pantallas de RasterTag

Se renderizan desde `app/page.tsx` y ocupan la pantalla completa. Todo el estado y la interacción viven acá. Los datos son simulados.

| Qué editar | Dónde |
| --- | --- |
| Pestañas y pestaña inicial | `appPrototype.data.ts` → `tabs`, `initialTab` |
| Campo: perímetro, potreros y aguadas | `appPrototype.data.ts` → `farm` (la superficie en ha se calcula de cada polígono con `metersPerUnit`) |
| Animales: caravana, potrero, posición, último reporte, avisos | `appPrototype.data.ts` → `animals` (mapa, listado y contadores leen esta misma lista) |
| Métricas: nombre, unidad, valor típico, estacionalidad, perfil por hora, color | `appPrototype.data.ts` → `metrics` |
| Períodos y período inicial; fecha de referencia | `appPrototype.data.ts` → `periods`, `defaultPeriod`, `referenceDate` |
| Cómo se generan las series (días, semanas, meses, año) | `activity/activitySeries.ts` |
| Cerca de ejemplo, arrancar con o sin cerca, reglas de validación | `appPrototype.data.ts` → `exampleFence`, `startWithFence`, `fenceRules` |
| Tipos | `appPrototype.types.ts` |
| Estado compartido entre pestañas | `useAppPrototype.ts` |

Vistas: `herd/` (monitoreo), `activity/` (listado, ficha y gráficos), `virtual-fence/` (cerca y editor). El mapa compartido está en `shared/FarmMap.tsx`; botones y tarjetas comunes en `shared/ui.module.css`.
