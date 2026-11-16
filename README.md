# Prototipo de RasterTag

Aplicación independiente basada en el prototipo funcional de `landing-final`. Incluye el mapa del rodeo, selección de caravanas y avisos, fichas con gráficos por período y un editor de cercas virtuales. Todos los datos son simulados.

## Ejecutar

Requiere Node.js 20.9 o superior.

```bash
npm ci
npm run dev
```

Abrí `http://localhost:3000`. Para generar la versión estática en `out/`, ejecutá `npm run build`.

## Código

- `components/app-prototype/appPrototype.data.ts`: campo, animales, métricas y cerca de ejemplo.
- `components/app-prototype/useAppPrototype.ts`: estado compartido entre las vistas.
- `components/app-prototype/herd/`: monitoreo del rodeo.
- `components/app-prototype/activity/`: listado, fichas y gráficos.
- `components/app-prototype/virtual-fence/`: visualización y edición de cercas.
- `components/app-prototype/shared/FarmMap.tsx`: mapa SVG compartido.

La interfaz ocupa el espacio disponible en escritorio. En pantallas angostas, las pestañas usan nombres breves y el mapa, los contadores y las fichas se apilan para desplazarse por la página.
