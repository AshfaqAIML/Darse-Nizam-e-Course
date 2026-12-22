/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    // Prevents pdfjs-dist (added in Prompt 5) from bundling Node canvas module
    config.resolve.alias.canvas = false;
    return config;
  },
};

export default nextConfig;
