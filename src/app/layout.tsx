import type { Metadata, Viewport } from "next";
import { Noto_Sans_TC } from "next/font/google";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import "./globals.css";

const noto = Noto_Sans_TC({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseOrigin = supabaseUrl && /^https:\/\//.test(supabaseUrl) ? new URL(supabaseUrl).origin : null;

export const metadata: Metadata = {
  title: { default: "小帳本", template: "%s｜小帳本" },
  description: "安全、簡單的私人雲端記帳工具",
  appleWebApp: { capable: true, title: "小帳本", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#e7ead6" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-Hant">
    {/* Open the TLS connection to Supabase while the app JavaScript is still loading. */}
    <head>{supabaseOrigin && <link rel="preconnect" href={supabaseOrigin} crossOrigin="" />}</head>
    <body className={noto.variable}>{children}<ServiceWorkerRegister /></body>
  </html>;
}
