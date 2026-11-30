import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";

export type CurrentUser = {
  id: string;
  email: string | null;
  role: "user" | "admin";
};

// Devuelve a la persona con sesión iniciada, o null si no hay. Las claims del token
// dicen quién es; el rol sale de la tabla profiles (nunca del navegador).
// Lee cookies, así que hay que usarla dentro de un <Suspense> (cacheComponents).
export async function getCurrentUser(): Promise<CurrentUser | null> {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (error || !claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", claims.sub)
    .single();

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    role: profile?.role === "admin" ? "admin" : "user",
  };
}

// Para páginas y acciones de administración: sin sesión va a /login, y si no es admin
// responde 404 para no revelar que la ruta existe. Cada acción de servidor debe llamarla
// ella misma: el proxy no cubre las acciones.
export async function requireAdmin(): Promise<CurrentUser & { role: "admin" }> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") notFound();
  return { ...user, role: "admin" };
}
