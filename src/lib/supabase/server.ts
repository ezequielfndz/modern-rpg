import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Cliente para componentes de servidor, acciones y rutas. Se crea uno nuevo por petición:
// no guardarlo en una variable global.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Un componente de servidor no puede escribir cookies.
            // No pasa nada: el proxy se encarga de refrescar la sesión.
          }
        },
      },
    },
  );
}
