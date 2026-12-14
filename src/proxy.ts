import { createServerClient } from "@supabase/ssr";
import type { CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { isSqliteDevelopment } from "@/lib/backend";
import { authFetch } from "@/lib/supabase/auth-recovery";

export async function proxy(request: NextRequest) {
  if (isSqliteDevelopment()) return NextResponse.next({ request });
  const config = getSupabaseConfig();
  if (!config) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.url, config.anonKey, {
    global: { fetch: authFetch },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet: { name: string; value: string; options: CookieOptions }[]) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // Only refresh cookies here; database access is protected by RLS.
  await supabase.auth.getSession();
  return response;
}

// /app/* is a static shell: the browser client restores and refreshes the session
// itself, so app pages never wait for a server function before they can render.
export const config = { matcher: ["/update-password"] };
