import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isSqliteDevelopment } from "@/lib/backend";

// The app shell is prerendered and served from the CDN, so opening the app never
// waits for a cold serverless function or a server-side Supabase round trip.
// The browser restores the session itself (SessionRecovery), and every row is
// still protected by Row Level Security.
export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  if (!isSqliteDevelopment() && !isSupabaseConfigured()) redirect("/setup");
  return <AppShell>{children}</AppShell>;
}
