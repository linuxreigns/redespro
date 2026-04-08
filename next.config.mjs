/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "redespro.app",
  ],
  // Use development mode for now - production build has issues with error pages
  // that require React providers. This is a known limitation in Next.js 16.
}

export default nextConfig
