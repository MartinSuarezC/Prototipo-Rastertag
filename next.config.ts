import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Exportación estática: `next build` genera el sitio en `out/`.
  output: "export",
  // Sin servidor no hay optimización de imágenes: next/image sirve los archivos tal cual.
  images: {
    unoptimized: true,
  },
  // Sin cacheComponents ni partialPrefetching (que lo requiere): Cache Components activa PPR, que no
  // funciona en modo export ("PPR cannot be enabled in export mode").
};

export default nextConfig;
