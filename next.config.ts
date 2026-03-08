import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
    resolveAlias: {
      canvas: './src/lib/canvas-mock.ts',
    },
  },
};

export default nextConfig;
