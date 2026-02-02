/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    // Only use localhost fallback in development. In production, leave unset so
    // lib/api.ts uses Vercel rewrites (empty string) or the explicit Fly URL.
    NEXT_PUBLIC_API_URL:
      process.env.NODE_ENV === 'development'
        ? (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001')
        : process.env.NEXT_PUBLIC_API_URL,
  },
}

module.exports = nextConfig






