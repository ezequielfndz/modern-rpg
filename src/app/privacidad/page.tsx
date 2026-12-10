import type { Metadata } from "next";
import Link from "next/link";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";

export const metadata: Metadata = {
  title: "Política de privacidad | Modern RPG",
  description: "Qué datos guarda Modern RPG, para qué los usa, con quién los comparte y cómo pedir que se borren.",
};

const h2 = "mt-10 font-display text-2xl font-bold";
const p = "mt-3 leading-7";
const ul = "mt-3 flex list-disc flex-col gap-2 pl-6 leading-7";
const link = "text-primary underline underline-offset-4";

// Texto estático: no lee datos ni sesión.
export default function PrivacyPage() {
  return (
    <div className="relative mx-auto w-full max-w-6xl overflow-x-clip px-4 py-10">
      <ArcaneBackdrop className="top-24 -right-48 w-[52rem]" />
      <article className="max-w-prose">
        <h1 className="font-display text-3xl font-bold">Política de privacidad</h1>
        <p className={`${p} text-muted-foreground`}>
          Modern RPG es un proyecto personal, sin fines comerciales, de Ezequiel (ezequielfndz en GitHub). Acá
          contamos qué datos guarda y qué hace con ellos. Última actualización: 9 de diciembre de 2026.
        </p>

        <h2 className={h2}>Qué datos guardamos</h2>
        <p className={p}>
          Para entrar usás tu cuenta de GitHub o de Google, o creás una con tu email y una contraseña. De GitHub o
          Google recibimos solo tu email, tu nombre y tu foto de perfil. Si te registrás con email, guardamos ese
          email, el nombre que quieras ponerle a tu perfil (es opcional), la fecha en que aceptaste los términos y tu
          contraseña, que se guarda cifrada: ni nosotros ni nadie del sitio puede leerla. Además guardamos lo que vos
          publicás en el sitio:
        </p>
        <ul className={ul}>
          <li>Tu usuario, descripción y personajes favoritos, si los completás.</li>
          <li>Tus reseñas, puntuaciones y juegos favoritos.</li>
          <li>Tus discusiones, sugerencias y respuestas.</li>
          <li>Los juegos y portadas que proponés, y los reportes que enviás.</li>
          <li>Tu voto semanal por la reseña de la semana.</li>
        </ul>
        <p className={p}>
          Son públicos tu nombre, usuario, foto, descripción, personajes favoritos, reseñas, discusiones, sugerencias y
          respuestas, y los ve cualquier persona, con o sin cuenta. Tu email no se muestra a nadie. Tus votos son privados: solo vos ves el tuyo, y cuando la semana cierra se publica la cantidad de
          votos de la reseña ganadora, no quién votó.
        </p>

        <h2 className={h2}>Para qué los usamos</h2>
        <ul className={ul}>
          <li>Para que puedas iniciar sesión y mantener tu sesión abierta.</li>
          <li>Para enviarte los mails de confirmación de tu cuenta y de recuperación de contraseña. No te enviamos otros mails.</li>
          <li>Para mostrar tu perfil y tus reseñas en el sitio.</li>
          <li>Para moderar el contenido según las <Link href="/reglas" className={link}>reglas de la comunidad</Link>.</li>
        </ul>
        <p className={p}>
          No mostramos publicidad, no vendemos datos ni los usamos para otra cosa. Usamos solo las cookies necesarias
          para mantener tu sesión y recordar si preferís el tema claro u oscuro.
        </p>

        <h2 className={h2}>Con quién los compartimos</h2>
        <p className={p}>Con los servicios que hacen funcionar el sitio, que los tratan para darnos ese servicio:</p>
        <ul className={ul}>
          <li>Supabase: base de datos, autenticación y almacenamiento de portadas.</li>
          <li>Vercel: alojamiento del sitio.</li>
          <li>Brevo: envío de los mails de confirmación y de recuperación de contraseña.</li>
          <li>Google y GitHub: el inicio de sesión.</li>
        </ul>

        <h2 className={h2}>Tus derechos</h2>
        <ul className={ul}>
          <li>Si olvidás tu contraseña, podés elegir una nueva desde la pantalla de inicio de sesión.</li>
          <li>
            Podés cambiar tu nombre, usuario y descripción en{" "}
            <Link href="/perfil" className={link}>
              tu perfil
            </Link>{" "}
            y borrar tus reseñas cuando quieras.
          </li>
          <li>
            Podés pedir que se borre tu cuenta y todos tus datos, o que te mostremos qué datos guardamos, abriendo una
            consulta en{" "}
            <a href="https://github.com/ezequielfndz/modern-rpg/issues" className={link} rel="noopener noreferrer">
              GitHub
            </a>
            . Lo hacemos a mano, así que puede demorar unos días.
          
            Si se borra tu cuenta, se borran también tus reseñas, discusiones, sugerencias y respuestas.
          </li>
          <li>
            Tenés derecho de acceso, rectificación y supresión de tus datos personales (Ley 25.326 de Protección de
            los Datos Personales, de Argentina).
          </li>
        </ul>

        <h2 className={h2}>Datos de Google</h2>
        <p className={p}>
          Si entrás con Google, solo pedimos tu email, nombre y foto de perfil. No accedemos a tu correo, contactos,
          archivos ni a otros datos de tu cuenta. El uso que hace Modern RPG de la información recibida de las API de
          Google cumple la Política de Datos de Usuario de los Servicios de las API de Google, incluidos los requisitos
          de Uso Limitado.
        </p>

        <h2 className={h2}>Cambios</h2>
        <p className={p}>
          Si esta política cambia, actualizamos la fecha de arriba. Mirá también los{" "}
          <Link href="/terminos" className={link}>
            términos del servicio
          </Link>
          .
        </p>
      </article>
    </div>
  );
}
