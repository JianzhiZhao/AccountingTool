import type { NextConfig } from "next";

const sqliteDevelopment = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DATA_BACKEND !== "supabase";
const supabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project") && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== "your-anon-key",
);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Resolved at the edge from config: opening "/" never invokes a server function.
  async redirects() {
    return [{ source: "/", destination: sqliteDevelopment || supabaseConfigured ? "/app" : "/setup", permanent: false }];
  },
  async headers() {
    return [{
      source: "/sw.js",
      headers: [
        { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        // The browser must always check for a new worker so deployments roll out.
        { key: "Cache-Control", value: "no-cache, max-age=0, must-revalidate" },
        { key: "Service-Worker-Allowed", value: "/" },
      ],
    }];
  },
};

export default nextConfig;
