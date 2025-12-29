/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: [
    "8b584451-4ee6-4124-9466-49ecdcdd7f54-00-28nudcgosvoqu.spock.replit.dev",
    "redespro.linuxreigns.com",
  ],
}

export default nextConfig
