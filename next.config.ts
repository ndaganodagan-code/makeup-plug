import type { NextConfig } from "next";

// STATIC_EXPORT=1 builds a fully static demo (no server) e.g. for previews.
// Production on Vercel runs without it.
const isFile = process.env.NEXT_PUBLIC_FILE_MODE === "1";
const isStatic = process.env.STATIC_EXPORT === "1" || isFile;

const nextConfig: NextConfig = {
  // Server API routes are named route.api.ts so the static preview builds (no server) leave them out.
  pageExtensions: isStatic ? ["tsx", "ts"] : ["tsx", "ts", "api.ts"],
  ...(isStatic ? { output: "export" as const, trailingSlash: !isFile } : {}),
  ...(isFile ? { assetPrefix: "." } : {}),
  images: { unoptimized: true },
  poweredByHeader: false,
  ...(isStatic ? {} : { async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  } }),
};

export default nextConfig;
