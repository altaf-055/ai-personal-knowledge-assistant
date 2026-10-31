import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Mark binary Node.js libraries as server-only externals so Turbopack/
  // webpack does not attempt to bundle them for the browser edge runtime.
  serverExternalPackages: ["pdf-parse", "mammoth"],
  experimental: {
    // Increase middleware client request body limit from default 10MB to 35MB
    // to support 25 MiB file uploads with multipart/form-data overhead.
    middlewareClientMaxBodySize: "35mb",
    serverActions: {
      bodySizeLimit: "35mb",
    },
  },
  async redirects() {
    return [
      {
        source: "/knowledge-graph",
        destination: "/knowledge-bases",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
