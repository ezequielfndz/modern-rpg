import type { Metadata } from "next";
import Link from "next/link";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";

export const metadata: Metadata = {
  title: "Términos del servicio | Modern RPG",
  description: "Las condiciones para usar Modern RPG: tu cuenta, lo que publicás, moderación y responsabilidades.",
};

const h2 = "mt-10 font-display text-2xl font-bold";
const p = "mt-3 leading-7";
const ul = "mt-3 flex list-disc flex-col gap-2 pl-6 leading-7";
const link = "text-primary underline underline-offset-4";

// Texto estático: no lee datos ni sesión.
export default function TermsPage() {
  return (
    <div className="relative mx-auto w-full max-w-6xl overflow-x-clip px-4 py-10">
      <ArcaneBackdrop className="top-24 -right-48 w-[52rem]" />
      <article className="max-w-prose">
        <h1 className="font-display text-3xl font-bold">Términos del servicio</h1>
        <p className={`${p} text-muted-foreground`}>
          Modern RPG es un sitio de reseñas de juegos hecho como proyecto personal, sin fines comerciales. Al usarlo
          aceptás estas condiciones. Última actualización: 9 de diciembre de 2026.
        </p>

        <h2 className={h2}>Tu cuenta</h2>
        <ul className={ul}>
          <li>Podés leer todo el sitio sin cuenta. Para reseñar, votar, proponer juegos, participar en las discusiones y sugerencias o reportar, entrás con GitHub, con Google o con tu email y una contraseña.</li>
          <li>Si te registrás con email, usá uno real y tuyo: tenés que confirmarlo para poder entrar. Elegí una contraseña que no uses en otros sitios y no la compartas.</li>
          <li>Sos responsable de lo que se haga con tu cuenta. Una persona, una cuenta.</li>
          <li>Podés dejar de usar el sitio cuando quieras y pedir que se borre tu cuenta (ver la <Link href="/privacidad" className={link}>política de privacidad</Link>).</li>
        </ul>

        <h2 className={h2}>Lo que publicás</h2>
        <ul className={ul}>
          <li>Lo que escribís o subís sigue siendo tuyo. Nos das permiso para mostrarlo en el sitio mientras esté publicado.</li>
          <li>Tenés que tener derecho a usar lo que publicás, en especial las portadas.</li>
          <li>Tus discusiones, sugerencias y respuestas son públicas: las puede leer cualquier persona, con o sin cuenta. No publiques datos personales tuyos ni de otras personas.</li>
          <li>Lo que escriben otras personas lo escriben ellas: el sitio no lo revisa antes de que se vea, pero podés reportarlo.</li>
          <li>Todo tiene que cumplir las <Link href="/reglas" className={link}>reglas de la comunidad</Link>.</li>
        </ul>

        <h2 className={h2}>Moderación</h2>
        <p className={p}>
          Podemos rechazar propuestas, quitar contenido, ocultar o cerrar discusiones y respuestas, y suspender cuentas que no cumplan las reglas o los términos.
          Las decisiones de moderación se toman con criterio y pueden cambiar a medida que crece la comunidad.
        </p>

        <h2 className={h2}>Sin garantías</h2>
        <p className={p}>
          El sitio se ofrece tal como está, puede tener errores o dejar de funcionar sin aviso, y las opiniones de
          reseñas, discusiones y respuestas son de quienes las escriben. No nos hacemos responsables por daños derivados de usar el
          sitio, salvo lo que la ley no permita excluir. Los nombres y portadas de los juegos pertenecen a sus
          respectivos dueños.
        </p>

        <h2 className={h2}>Cambios y ley aplicable</h2>
        <p className={p}>
          Podemos actualizar estos términos; la fecha de arriba indica la última versión. Se rigen por las leyes de la
          República Argentina.
        </p>

        <h2 className={h2}>Contacto</h2>
        <p className={p}>
          Para consultas, reportes o pedidos sobre tu cuenta, abrí una consulta en{" "}
          <a href="https://github.com/ezequielfndz/modern-rpg/issues" className={link} rel="noopener noreferrer">
            GitHub
          </a>
          .
        </p>
      </article>
    </div>
  );
}
