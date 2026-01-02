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
    "*.replit.dev",
    "*.repl.co",
    "8b584451-4ee6-4124-9466-49ecdcdd7f54-00-28nudcgosvoqu.spock.replit.dev",
    "redespro.linuxreigns.com",
  ],
}

export default nextConfig
