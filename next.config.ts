import type { NextConfig } from "next";

// next/image solo acepta estos orígenes: las portadas (Supabase Storage) y los avatares de GitHub y de Google.
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      ...(supabaseHost
        ? [{ protocol: "https" as const, hostname: supabaseHost, pathname: "/storage/v1/object/public/covers/**" }]
        : []),
      // Avatares de GitHub, que se muestran en los perfiles.
      { protocol: "https" as const, hostname: "avatars.githubusercontent.com", pathname: "/u/**" },
      // Avatares de Google (cuentas que entran con Google).
      { protocol: "https" as const, hostname: "lh3.googleusercontent.com", pathname: "/a/**" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
