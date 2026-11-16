"use client";

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type WheelEvent,
} from "react";
import styles from "./FarmMap.module.css";
import { animals as initialAnimals, farm } from "../appPrototype.data";
import type { Animal, Fence, Point } from "../appPrototype.types";
import type { AnimalPositions } from "../useLiveAnimals";
import { centroid, formatHectares, polygonArea, toHectares, toPath } from "./geometry";

type Props = {
  /** Descripción accesible del mapa. */
  label: string;
  /** Rodeo visible en el mapa. */
  animals?: readonly Animal[];
  selectedId?: string | null;
  selectedAnimalIds?: readonly string[];
  /** Animales que se muestran, pero no se pueden elegir en este modo. */
  disabledAnimalIds?: readonly string[];
  /** Posiciones vivas de las caravanas. Si no se pasa, usa las coordenadas iniciales. */
  positions?: AnimalPositions;
  /** Si está, los animales se pueden elegir con el mouse o el dedo. */
  /** Al tocar un animal lo selecciona; al tocar el fondo del mapa recibe null. */
  onSelect?: (id: string | null) => void;
  fences?: readonly Fence[];
  /** En monitoreo las cercas funcionan como contexto y se dibujan más sutiles. */
  subtleFences?: boolean;
  /** Vértices de una cerca en edición. */
  draft?: readonly Point[];
  /** Si está, el mapa pasa a modo edición: clic o Enter agregan un vértice. */
  onAddPoint?: (point: Point) => void;
  onUndo?: () => void;
  dimAnimals?: boolean;
  describedBy?: string;
  children?: ReactNode;
};

const [W, H] = farm.viewBox;
/** Barra de escala: 500 m en unidades del mapa. */
const SCALE_M = 500;
const scaleUnits = SCALE_M / farm.metersPerUnit;
/** Vértices de las divisiones internas que no están sobre el perímetro (para marcarlos como relevados). */
const perimeterKeys = new Set(farm.perimeter.map((p) => p.join(",")));
const innerVertices = [...new Set(farm.paddocks.flatMap((p) => p.points.map((pt) => pt.join(","))))]
  .filter((k) => !perimeterKeys.has(k))
  .map((k) => k.split(",").map(Number) as unknown as Point);
/** Lados internos: cada lado de potrero que no pertenece al perímetro, sin repetir. */
const innerEdges = (() => {
  const seen = new Set<string>();
  const perimeterEdges = new Set(farm.perimeter.map((p, i) => [p, farm.perimeter[(i + 1) % farm.perimeter.length]].map((q) => q.join(",")).sort().join("|")));
  const edges: [Point, Point][] = [];
  farm.paddocks.forEach(({ points }) =>
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length];
      const key = [a, b].map((q) => q.join(",")).sort().join("|");
      if (seen.has(key) || perimeterEdges.has(key)) return;
      seen.add(key);
      edges.push([a, b]);
    }),
  );
  return edges;
})();
const paddockAreas = farm.paddocks.map((p) => formatHectares(toHectares(polygonArea(p.points), farm.metersPerUnit)));
const clampPoint = ([x, y]: Point): Point => [Math.round(Math.min(W - 10, Math.max(10, x))), Math.round(Math.min(H - 10, Math.max(10, y)))];
const clampZoom = (value: number) => Math.min(4, Math.max(1, value));
const clampZoomCenter = ([x, y]: Point, zoom: number): Point => {
  const halfWidth = W / zoom / 2;
  const halfHeight = H / zoom / 2;
  return [Math.min(W - halfWidth, Math.max(halfWidth, x)), Math.min(H - halfHeight, Math.max(halfHeight, y))];
};

// El mapa del establecimiento, compartido por las tres vistas. SVG liviano, sin servicios externos.
export function FarmMap({ label, animals = initialAnimals, selectedId, selectedAnimalIds, disabledAnimalIds, positions, onSelect, fences = [], subtleFences = false, draft, onAddPoint, onUndo, dimAnimals, describedBy, children }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const titleId = useId();
  const uid = titleId.replace(/:/g, "");
  const editing = Boolean(onAddPoint);
  const [cursor, setCursor] = useState<Point>([W / 2, H / 2]);
  const [keyboard, setKeyboard] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [zoomCenter, setZoomCenter] = useState<Point>([W / 2, H / 2]);
  const [dragging, setDragging] = useState(false);
  const [hoveredAnimalId, setHoveredAnimalId] = useState<string | null>(null);
  const zoomRef = useRef(1);
  const zoomCenterRef = useRef<Point>([W / 2, H / 2]);
  const dragRef = useRef<{ pointerId: number; start: Point; center: Point; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const selectedAnimal = selectedId ? animals.find((animal) => animal.id === selectedId) : undefined;
  const selectedPosition = selectedAnimal ? positions?.[selectedAnimal.id] ?? selectedAnimal.position : null;
  const visibleWidth = W / zoom;
  const visibleHeight = H / zoom;
  const [centerX, centerY] = clampZoomCenter(zoomCenter, zoom);
  const viewBox = `${centerX - visibleWidth / 2} ${centerY - visibleHeight / 2} ${visibleWidth} ${visibleHeight}`;

  const applyView = (nextZoom: number, nextCenter: Point) => {
    const safeZoom = clampZoom(nextZoom);
    const safeCenter = safeZoom === 1 ? ([W / 2, H / 2] as Point) : clampZoomCenter(nextCenter, safeZoom);
    zoomRef.current = safeZoom;
    zoomCenterRef.current = safeCenter;
    setZoom(safeZoom);
    setZoomCenter(safeCenter);
  };

  const zoomIn = () => {
    const current = zoomRef.current;
    applyView(current + 0.5, current === 1 && selectedPosition ? selectedPosition : zoomCenterRef.current);
  };

  const zoomOut = () => {
    applyView(zoomRef.current - 0.5, zoomCenterRef.current);
  };

  const resetZoom = () => {
    applyView(1, [W / 2, H / 2]);
  };

  const screenToMap = (clientX: number, clientY: number): Point | null => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return null;
    const p = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    return [p.x, p.y];
  };

  const toMap = (event: MouseEvent): Point | null => {
    const point = screenToMap(event.clientX, event.clientY);
    return point ? clampPoint(point) : null;
  };

  const onClick = (event: MouseEvent) => {
    if (suppressClickRef.current) return;
    if (onAddPoint) {
      const point = toMap(event);
      if (point) onAddPoint(point);
      setKeyboard(false);
      return;
    }
    onSelect?.(null);
  };

  const onWheel = (event: WheelEvent<SVGSVGElement>) => {
    const currentZoom = zoomRef.current;
    const nextZoom = clampZoom(currentZoom * (event.deltaY < 0 ? 1.22 : 1 / 1.22));
    if (nextZoom === currentZoom) return;
    event.preventDefault();
    const focus = screenToMap(event.clientX, event.clientY);
    if (!focus) return;

    const currentCenter = clampZoomCenter(zoomCenterRef.current, currentZoom);
    const currentWidth = W / currentZoom;
    const currentHeight = H / currentZoom;
    const ratioX = (focus[0] - (currentCenter[0] - currentWidth / 2)) / currentWidth;
    const ratioY = (focus[1] - (currentCenter[1] - currentHeight / 2)) / currentHeight;
    const nextWidth = W / nextZoom;
    const nextHeight = H / nextZoom;
    applyView(nextZoom, [focus[0] + (0.5 - ratioX) * nextWidth, focus[1] + (0.5 - ratioY) * nextHeight]);
  };

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (editing || zoomRef.current === 1 || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      start: [event.clientX, event.clientY],
      center: zoomCenterRef.current,
      moved: false,
    };
    setDragging(true);
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - drag.start[0];
    const dy = event.clientY - drag.start[1];
    if (Math.hypot(dx, dy) > 3) drag.moved = true;
    applyView(zoomRef.current, [
      drag.center[0] - dx * (W / zoomRef.current / rect.width),
      drag.center[1] - dy * (H / zoomRef.current / rect.height),
    ]);
  };

  const finishDrag = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    suppressClickRef.current = drag.moved;
    dragRef.current = null;
    setDragging(false);
    if (suppressClickRef.current) window.setTimeout(() => (suppressClickRef.current = false), 0);
  };

  // Teclado en modo edición: flechas mueven la mira, Enter o espacio agregan el punto, Retroceso lo quita.
  const onKeyDown = (event: KeyboardEvent) => {
    if (!onAddPoint) return;
    const step = event.shiftKey ? 40 : 12;
    const moves: Record<string, Point> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      setKeyboard(true);
      setCursor(([x, y]) => clampPoint([x + move[0], y + move[1]]));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setKeyboard(true);
      onAddPoint(cursor);
    } else if (event.key === "Backspace" && onUndo) {
      event.preventDefault();
      onUndo();
    }
  };

  const draftPoints = draft ?? [];

  return (
    <div className={`${styles.map}${editing ? ` ${styles.editing}` : ""}${zoom > 1 && !editing ? ` ${styles.pannable}` : ""}${dragging ? ` ${styles.dragging}` : ""}`}>
      <svg
        ref={svgRef}
        viewBox={viewBox}
        role={editing ? "application" : "img"}
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        tabIndex={editing ? 0 : undefined}
        onClick={editing || onSelect ? onClick : undefined}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onKeyDown={editing ? onKeyDown : undefined}
        onFocus={editing ? () => setKeyboard(true) : undefined}
        onBlur={editing ? () => setKeyboard(false) : undefined}
      >
        <title id={titleId}>{label}</title>
        <defs>
          <pattern id={`${uid}-grain`} width="9" height="9" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r=".9" className={styles.grain} />
            <circle cx="6.5" cy="6" r=".7" className={styles.grain} />
          </pattern>
          {farm.waters.map((water) => (
            <clipPath key={water.id} id={`${uid}-water-${water.id}`}>
              <path d={water.d} />
            </clipPath>
          ))}
        </defs>

        {/* Alrededores: se extienden fuera del viewBox, así el mapa nunca queda con bandas vacías. */}
        <rect x={-W} y={-H} width={W * 3} height={H * 3} className={styles.ground} />
        <g aria-hidden="true">
          {farm.surroundings.parcels.map((d) => (
            <path key={d} d={d} className={styles.parcel} />
          ))}
          <path d={farm.surroundings.road} className={styles.road} />
          <text x={farm.surroundings.roadLabel[0]} y={farm.surroundings.roadLabel[1]} className={styles.roadLabel}>
            Camino vecinal
          </text>
        </g>

        {farm.paddocks.map((p, i) => (
          <path key={p.id} d={toPath(p.points)} className={styles[`pasture${i % 3}`]} />
        ))}
        <path d={toPath(farm.perimeter)} fill={`url(#${uid}-grain)`} />
        {farm.creeks.map((d) => (
          <g key={d}>
            <path d={d} className={styles.creek} />
            <path d={d} className={styles.creekFlow} aria-hidden="true" />
          </g>
        ))}
        {farm.waters.map((w) => (
          <path key={w.id} d={w.d} className={styles.water} />
        ))}
        {farm.waters.map((w) => {
          const [cx, cy] = w.center;
          return (
            <g key={`${w.id}-motion`} clipPath={`url(#${uid}-water-${w.id})`} className={styles.waterMotion} aria-hidden="true">
              <circle cx={cx} cy={cy} r="7" className={styles.rippleOne} />
            </g>
          );
        })}

        {innerEdges.map(([a, b], i) => (
          <path key={i} d={`M${a.join(",")}L${b.join(",")}`} className={styles.division} />
        ))}
        <path d={toPath(farm.perimeter)} className={styles.perimeterCasing} />
        <path d={toPath(farm.perimeter)} className={styles.perimeter} />
        <g aria-hidden="true">
          {farm.perimeter.map(([x, y]) => (
            <rect key={`${x},${y}`} x={x - 3.5} y={y - 3.5} width="7" height="7" className={styles.corner} />
          ))}
          {innerVertices.map(([x, y]) => (
            <circle key={`${x},${y}`} cx={x} cy={y} r="3.5" className={styles.joint} />
          ))}
        </g>

        {farm.waters.map((w) => (
          <text key={w.id} x={w.label[0]} y={w.label[1]} textAnchor="middle" className={styles.waterLabel}>
            {w.name}
          </text>
        ))}
        {farm.paddocks.map((p, i) => (
          <text key={p.id} x={p.label[0]} y={p.label[1]} className={styles.name}>
            {p.name}
            <tspan x={p.label[0]} dy="1.25em" className={styles.area}>
              {paddockAreas[i]}
              {p.note ? ` · ${p.note}` : ""}
            </tspan>
          </text>
        ))}

        {fences.map((fence) => <FenceShape key={fence.id} fence={fence} subtle={subtleFences} />)}

        <g className={dimAnimals ? styles.dim : undefined}>
          {animals.map((a) => {
            const [x, y] = positions?.[a.id] ?? a.position;
            const selected = a.id === selectedId || selectedAnimalIds?.includes(a.id);
            const unavailable = disabledAnimalIds?.includes(a.id);
            return (
              <g
                key={a.id}
                className={`${styles.animal}${a.alert ? ` ${styles.alert}` : ""}${selected ? ` ${styles.selected}` : ""}${onSelect ? ` ${styles.pickable}` : ""}${unavailable ? ` ${styles.unavailable}` : ""}`}
                style={{ transform: `translate(${x}px, ${y}px)` }}
                aria-label={`Caravana ${a.id}${unavailable ? ", ya asignada a otra cerca virtual" : ""}`}
                onMouseEnter={() => setHoveredAnimalId(a.id)}
                onMouseLeave={() => setHoveredAnimalId(null)}
                onClick={onSelect ? (event) => {
                  event.stopPropagation();
                  if (unavailable) return;
                  if (suppressClickRef.current) {
                    return;
                  }
                  onSelect(a.id);
                } : undefined}
              >
                {hoveredAnimalId === a.id && !selected && (
                  <g className={styles.hoverTag} aria-hidden="true">
                    <rect x="-31" y="-43" width="62" height="21" rx="5" />
                    <text x="0" y="-28" textAnchor="middle">{a.id}</text>
                  </g>
                )}
                <circle cx="0" cy="0" r="22" className={styles.hit} />
                {selected && <circle cx="0" cy="0" r="17" className={styles.selectRing} />}
                <g className={styles.cowMarker} transform="translate(-12 -12)" aria-hidden="true">
                  <circle cx="12" cy="12" r="11" className={styles.cowMarkerBg} />
                  <g className={styles.cowGlyph} transform="translate(4.5 4.5) scale(.625)">
                    <path d="M5 7 3 5.5M19 7l2-1.5M7 8.5C7 6.6 9.2 6 12 6s5 .6 5 2.5V13c0 2.8-2.2 5-5 5s-5-2.2-5-5Z" />
                    <path d="M9.5 15.5h5M10 11h.01M14 11h.01" />
                  </g>
                </g>
                {selected && (
                  <text x="0" y="-26" textAnchor="middle" className={styles.tag}>
                    {a.id}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        <g className={styles.compass} aria-hidden="true">
          <path d={`M${W - 34},14 l8,22 l-8,-6 l-8,6Z`} />
          <text x={W - 34} y={52} textAnchor="middle">
            N
          </text>
        </g>
        <g className={styles.scale} aria-hidden="true">
          <path d={`M40,30 v6 H${40 + scaleUnits} v-6 M${40 + scaleUnits / 2},33 v3`} />
          <text x={40} y={24}>
            0
          </text>
          <text x={40 + scaleUnits} y={24} textAnchor="end">
            {SCALE_M} m
          </text>
        </g>

        {editing && <DraftShape points={draftPoints} />}
        {editing && keyboard && (
          <g className={styles.cursor} aria-hidden="true">
            <path d={`M${cursor[0] - 16},${cursor[1]} H${cursor[0] + 16} M${cursor[0]},${cursor[1] - 16} V${cursor[1] + 16}`} />
            <circle cx={cursor[0]} cy={cursor[1]} r="6" />
          </g>
        )}
      </svg>
      <div className={styles.zoomControls} role="group" aria-label="Zoom del campo">
        <button type="button" onClick={zoomOut} disabled={zoom === 1} aria-label="Alejar el campo">
          −
        </button>
        <button type="button" className={styles.zoomReset} onClick={resetZoom} disabled={zoom === 1}>
          {zoom === 1 ? "100%" : "Vista completa"}
        </button>
        <button type="button" onClick={zoomIn} disabled={zoom === 4} aria-label="Acercar el campo">
          +
        </button>
      </div>
      {children}
    </div>
  );
}

function FenceShape({ fence, subtle }: { fence: Fence; subtle?: boolean }) {
  const [cx, cy] = centroid(fence.points);
  return (
    <g className={`${styles.fence}${subtle ? ` ${styles.fenceSubtle}` : ""}`}>
      <path d={toPath(fence.points)} />
      <text x={cx} y={cy} textAnchor="middle" className={styles.fenceLabel}>
        {fence.name}
        <tspan x={cx} dy="1.3em" className={styles.fenceNote}>
          {fence.exclusive ? "Cerca excluyente" : "Cerca virtual"}
        </tspan>
      </text>
    </g>
  );
}

function DraftShape({ points }: { points: readonly Point[] }) {
  if (!points.length) return null;
  const closedPreview = points.length >= 3;
  return (
    <g className={styles.draft}>
      {closedPreview && <path d={toPath(points)} className={styles.draftFill} />}
      <path d={toPath(points, false)} className={styles.draftLine} />
      {closedPreview && <path d={`M${points[points.length - 1].join(",")}L${points[0].join(",")}`} className={styles.draftClose} />}
      {points.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 0 ? 9 : 6} className={i === points.length - 1 ? styles.vertexLast : styles.vertex} />
      ))}
    </g>
  );
}

/** Referencias del mapa. */
export function MapLegend({ fence = false }: { fence?: boolean }) {
  return (
    <ul className={styles.legend} aria-label="Referencias del mapa">
      <li>
        <span className={`${styles.swatch} ${styles.swPerimeter}`} /> Alambrado perimetral
      </li>
      <li>
        <span className={`${styles.swatch} ${styles.swDivision}`} /> División de lote
      </li>
      <li>
        <span className={`${styles.swatch} ${styles.swWater}`} /> Agua
      </li>
      <li>
        <span className={`${styles.swatch} ${styles.swAnimal}`} /> Animal
      </li>
      <li>
        <span className={`${styles.swatch} ${styles.swAlert}`} /> Con aviso
      </li>
      {fence && (
        <li>
          <span className={`${styles.swatch} ${styles.swFence}`} /> Cerca virtual
        </li>
      )}
    </ul>
  );
}
