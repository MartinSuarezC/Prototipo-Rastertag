# RasterTag — prototipo de aplicación web

RasterTag es un proyecto de monitoreo ganadero que explora herramientas para visualizar un rodeo, consultar la actividad de cada animal y definir cercas virtuales sobre un campo. Este repositorio contiene un prototipo interactivo de la aplicación, vinculado con el sitio web [rastertag.com](https://rastertag.com).

## Autoría

Soy **Martín Suárez**, creador y desarrollador de RasterTag. También creé y publiqué el sitio [rastertag.com](https://rastertag.com): me encargué de su desarrollo, de la adquisición del dominio y de su puesta en línea.

## Qué incluye el prototipo

- **Monitoreo del rodeo:** mapa del establecimiento, ubicación simulada de los animales, selección por caravana y avisos.
- **Actividad individual:** listado de animales, fichas y gráficos de distintas métricas y períodos.
- **Cercas virtuales:** creación y edición de áreas sobre el mapa, asignación de animales y duración configurable.
- **Interfaz adaptable:** vistas para escritorio y pantallas angostas.

Los animales, las posiciones, las métricas y los avisos son **datos simulados**. Las interacciones permiten recorrer y evaluar la experiencia del producto; el prototipo no está conectado a dispositivos ni a datos reales de un establecimiento.

## Ejecutar localmente

Requiere **Node.js 20.9 o superior**.

```bash
npm ci
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000) en el navegador. Para generar una versión estática en `out/`, ejecutá `npm run build`.

## Organización del repositorio

| Ubicación | Contenido |
| --- | --- |
| `app/` | Página principal, estilos globales y metadatos. |
| `features/prototype/` | Navegación, estado, tipos y datos de ejemplo del prototipo. |
| `features/prototype/herd/` | Monitoreo del rodeo. |
| `features/prototype/activity/` | Listado, fichas y gráficos de actividad. |
| `features/prototype/virtual-fence/` | Visualización y editor de cercas virtuales. |
| `features/prototype/shared/` | Mapa, íconos y recursos visuales compartidos. |

La [guía de las pantallas](features/prototype/README.md) indica dónde se configuran los datos de ejemplo y las principales interacciones.
