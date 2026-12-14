import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: "小帳本",
    short_name: "小帳本",
    description: "安全、簡單的私人雲端記帳工具",
    lang: "zh-Hant",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#e7ead6",
    theme_color: "#e7ead6",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
