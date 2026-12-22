/** @type {import('next').NextConfig} */

function extractOrigin(rawUrl) {
  if (!rawUrl) return "";
  try {
    return new URL(rawUrl.trim()).origin;
  } catch {
    return "";
  }
}

function buildContentSecurityPolicy() {
  const isDev = process.env.NODE_ENV !== "production";
  const r2PublicOrigin = extractOrigin(process.env.NEXT_PUBLIC_R2_PUBLIC_URL);

  const extraPdfOrigins = (process.env.NEXT_PUBLIC_EXTRA_PDF_ORIGINS || "")
    .split(",")
    .map((item) => extractOrigin(item))
    .filter(Boolean);

  const connectSources = [
    "'self'",
    "https://*.r2.cloudflarestorage.com",
    "https://*.r2.dev",
    ...(r2PublicOrigin ? [r2PublicOrigin] : []),
    ...extraPdfOrigins,
  ];

  const imgSources = [
    "'self'",
    "data:",
    "blob:",
    "https://i.ytimg.com",
    "https://*.ytimg.com",
    ...(r2PublicOrigin ? [r2PublicOrigin] : []),
  ];

  const scriptSources = [
    "'self'",
    "'unsafe-inline'",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ];

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSources.join(" ")}`,
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    `img-src ${imgSources.join(" ")}`,
    "frame-src 'self' https://www.youtube-nocookie.com https://youtube-nocookie.com",
    `connect-src ${connectSources.join(" ")}`,
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  if (!isDev) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    // Prevents pdfjs-dist from bundling Node canvas module
    config.resolve.alias.canvas = false;
    return config;
  },
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    const securityHeaders = [
      { key: "Content-Security-Policy", value: buildContentSecurityPolicy() },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
      },
      ...(isProd
        ? [
            {
              key: "Strict-Transport-Security",
              value: "max-age=31536000; includeSubDomains",
            },
          ]
        : []),
    ];

    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/pdf.worker.min.mjs",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
