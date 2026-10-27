import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image (see Dockerfile).
  output: "standalone",
  outputFileTracingIncludes: {
    // PDFKit loads the standard fonts dynamically at runtime.
    "/api/invoices/\\[id\\]/pdf": ["./node_modules/pdfkit/js/standard-fonts/**/*", "./node_modules/pdfkit/js/data/*.afm"],
  },
  experimental: {
    serverActions: {
      // Room for the signature image upload (the action itself caps the file at 1 MB).
      bodySizeLimit: "2mb",
    },
  },
};

export default nextConfig;
