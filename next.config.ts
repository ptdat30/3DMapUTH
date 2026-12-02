import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false,
  compress: true,
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    agentUpgrade: 'security',
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    const immutableCache = [
      {
        key: 'Cache-Control',
        value: 'public, max-age=31536000, immutable',
      },
    ];
    return [
      { source: '/models/:path*', headers: immutableCache },
      { source: '/brand/:path*', headers: immutableCache },
      { source: '/images/:path*', headers: immutableCache },
      { source: '/toaa/:path*', headers: immutableCache },
      { source: '/toab/:path*', headers: immutableCache },
      { source: '/toac/:path*', headers: immutableCache },
      { source: '/toad/:path*', headers: immutableCache },
      { source: '/toae/:path*', headers: immutableCache },
      { source: '/toaf/:path*', headers: immutableCache },
    ];
  },
};

export default nextConfig;
