import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const base = { "aria-hidden": true, focusable: "false" } as const;

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function MenuIcon(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 24 24" width="22" height="22" {...stroke} {...props}>
      <path d="M4 9h16M4 15h16" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 24 24" width="22" height="22" {...stroke} {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 20 20" width="16" height="16" {...stroke} {...props}>
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 20 20" width="18" height="18" {...stroke} strokeWidth={1.5} {...props}>
      <path d="M5.5 13.5V9a4.5 4.5 0 0 1 9 0v4.5l1.2 1.5H4.3l1.2-1.5zM8.5 17h3" />
    </svg>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 20 20" width="18" height="18" {...stroke} strokeWidth={1.5} {...props}>
      <path d="M10 3.5l7 12.5H3L10 3.5zM10 8.5v3M10 14h.01" />
    </svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 20 20" width="18" height="18" {...stroke} {...props}>
      <path d="M10 4v12M4 10h12" />
    </svg>
  );
}

export function MailIcon(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 20 20" width="18" height="18" {...stroke} strokeWidth={1.5} {...props}>
      <rect x="3" y="4.5" width="14" height="11" rx="2" />
      <path d="M3.5 6l6.5 5 6.5-5" />
    </svg>
  );
}

export function AtIcon(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 20 20" width="18" height="18" {...stroke} strokeWidth={1.5} {...props}>
      <circle cx="10" cy="10" r="3" />
      <path d="M13 10v1.2a2.3 2.3 0 0 0 4.6 0V10a7.6 7.6 0 1 0-3 6" />
    </svg>
  );
}

// Toque con el dedo: invitación a interactuar en pantallas táctiles.
export function TapIcon(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 20 20" width="16" height="16" {...stroke} strokeWidth={1.5} {...props}>
      <path d="M8 10.5V4.8a1.3 1.3 0 0 1 2.6 0v4.4l3.6.9a1.6 1.6 0 0 1 1.2 1.8l-.6 4.1H8.6L5.4 12.6a1.2 1.2 0 0 1 1.7-1.7L8 11.6" />
      <path d="M5.2 6.2a4 4 0 0 1 8.1-.3" />
    </svg>
  );
}

// Marca de Raster: grilla de 3x3 puntos que se aclara en diagonal, de verde bosque a lima.
// Única paleta del logo: la usan el header y el footer (el favicon, app/icon.svg, repite estos verdes).
const markShades = { dark: "var(--r-forest)", mid: "var(--r-leaf)", light: "var(--r-signal)" };
/** Color de cada punto, por filas: oscuro arriba a la izquierda, claro abajo a la derecha. */
export const markColors = [
  markShades.dark, markShades.dark, markShades.mid,
  markShades.dark, markShades.mid, markShades.light,
  markShades.mid, markShades.light, markShades.light,
];

export function RasterMark(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 20 20" width="20" height="20" {...props}>
      {markColors.map((color, i) => (
        <circle key={i} cx={3 + (i % 3) * 7} cy={3 + Math.floor(i / 3) * 7} r="2.6" fill={color} />
      ))}
    </svg>
  );
}
