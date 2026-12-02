import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [new URL('https://d1bugkm91hs7l7.cloudfront.net/**')],
  },
}

export default nextConfig
