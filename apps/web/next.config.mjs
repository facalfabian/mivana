/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@baby-food/config',
    '@baby-food/database-types',
    '@baby-food/design-tokens',
    '@baby-food/domain',
    '@baby-food/validation',
  ],
  experimental: {
    typedRoutes: false,
  },
};

export default nextConfig;
