import Link from "next/link";
import { Button } from "@/components/ui/button";

// Se muestra al abrir /restablecer sin un enlace de recuperación válido.
export function LinkExpiredNotice() {
  return (
    <div role="alert" className="glass flex flex-col gap-3 rounded-xl p-6">
      <h2 className="font-display text-xl font-bold">El enlace venció</h2>
      <p>Los enlaces de recuperación sirven una sola vez y por poco tiempo. Pedí uno nuevo para elegir tu contraseña.</p>
      <div>
        <Button asChild>
          <Link href="/recuperar">Pedir un enlace nuevo</Link>
        </Button>
      </div>
    </div>
  );
}
