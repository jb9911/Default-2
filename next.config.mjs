/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['pdf-parse'],
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      // pdf-parse uses fs which needs to be excluded from client bundles
      config.externals = [...(config.externals || []), 'canvas', 'jsdom']
    }
    return config
  },
}

export default nextConfig
