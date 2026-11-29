import { createBrowserClient } from "@supabase/ssr";

// Cliente para componentes del navegador (por ejemplo, los botones de inicio de sesión).
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
