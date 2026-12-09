import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/next-path";
import { createClient } from "@/lib/supabase/server";

// Aquí llegan los enlaces de los mails (confirmar el registro y recuperar la contraseña).
// Se valida el token con Supabase en lugar de depender del navegador que pidió el mail, así el
// enlace funciona abierto desde otro dispositivo.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = safeNextPath(searchParams.get("next"));

  if (tokenHash && (type === "email" || type === "recovery")) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
      if (!error) {
        return NextResponse.redirect(new URL(type === "recovery" ? "/restablecer" : next, origin));
      }
    } catch {
      // Cae al aviso de enlace inválido.
    }
  }

  return NextResponse.redirect(new URL("/login?error=enlace", origin));
}
