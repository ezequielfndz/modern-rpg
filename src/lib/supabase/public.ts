import { createClient } from "@supabase/supabase-js";

// Cliente sin sesión ni cookies, para leer datos públicos (juegos). Las políticas RLS
// permiten leer la tabla games a cualquiera.
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
}
