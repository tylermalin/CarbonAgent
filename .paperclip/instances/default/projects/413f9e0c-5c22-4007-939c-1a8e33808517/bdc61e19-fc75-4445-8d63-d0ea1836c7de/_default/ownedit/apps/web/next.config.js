/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@ownedit/types"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.ownedit.io",
      },
    ],
  },
};

module.exports = nextConfig;
