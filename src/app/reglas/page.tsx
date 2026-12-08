import type { Metadata } from "next";
import Link from "next/link";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";

export const metadata: Metadata = {
  title: "Reglas de la comunidad | Modern RPG",
  description:
    "Qué se puede publicar en Modern RPG: portadas, reseñas, propuestas de juegos, votos, discusiones, sugerencias y reportes.",
};

const h2 = "mt-10 font-display text-2xl font-bold";
const p = "mt-3 leading-7";
const ul = "mt-3 flex list-disc flex-col gap-2 pl-6 leading-7";

// Texto estático: no lee datos ni sesión.
export default function RulesPage() {
  return (
    <div className="relative mx-auto w-full max-w-6xl overflow-x-clip px-4 py-10">
      <ArcaneBackdrop className="top-24 -right-48 w-[52rem]" />
      <article className="max-w-prose">
        <h1 className="font-display text-3xl font-bold">Reglas de la comunidad</h1>
        <p className={`${p} text-muted-foreground`}>
          Modern RPG es un sitio chico y hecho con cariño. Las reglas son pocas y se aplican con criterio: la idea es
          que opinar de juegos sea un buen rato para todas las personas.
        </p>

        <h2 className={h2}>Portadas</h2>
        <p className={p}>Cada portada que se sube la revisa un administrador antes de que se vea en el sitio. No se aceptan:</p>
        <ul className={ul}>
          <li>Imágenes ilegales.</li>
          <li>Imágenes sexualizadas o de tono subido.</li>
          <li>Imágenes que no tenés derecho a usar. Subí la portada oficial del juego o una propia, y confirmá en el formulario que podés usarla.</li>
        </ul>
        <p className={p}>Formatos JPG, PNG o WebP, de hasta 5 MB.</p>

        <h2 className={h2}>Reseñas y perfiles</h2>
        <ul className={ul}>
          <li>Opiná del juego, no ataques a otras personas. Se puede disentir con respeto.</li>
          <li>Nada de spam, publicidad ni enlaces que no vengan al caso.</li>
          <li>No publiques datos personales tuyos ni de otras personas.</li>
          <li>No te hagas pasar por el sitio ni por otra persona; algunos nombres de usuario están reservados por eso.</li>
        </ul>

        <h2 className={h2}>Propuestas de juegos</h2>
        <p className={p}>
          Cualquier persona con sesión puede{" "}
          <Link href="/aportes/nuevo" className="text-primary underline underline-offset-4">
            proponer un juego
          </Link>
          , y puede tener varias propuestas a la vez.
        </p>
        <ul className={ul}>
          <li>Todo juego queda en revisión hasta que un administrador lo aprueba.</li>
          <li>Si se rechaza, vas a ver el motivo en «Mis aportes». Podés corregirlo y reenviarlo.</li>
          <li>Si el juego ya está en el sitio, no hace falta proponerlo de nuevo.</li>
          <li>Un juego propuesto puede aparecer sin reseña del editor; eso es normal.</li>
        </ul>

        <h2 className={h2}>Reseña de la semana</h2>
        <p className={p}>
          Cada semana, de lunes a domingo (hora de Argentina), la comunidad vota la mejor reseña escrita en esa
          semana. Podés ver las que compiten en{" "}
          <Link href="/semana" className="text-primary underline underline-offset-4">
            la página de la semana
          </Link>
          .
        </p>
        <ul className={ul}>
          <li>Hace falta sesión. Tenés un voto por semana y es definitivo: no se puede cambiar ni quitar.</li>
          <li>No podés votar tu propia reseña.</li>
          <li>Los votos se muestran cuando la semana cierra. Gana la reseña con más votos; si hay empate, la más antigua.</li>
          <li>Si la reseña ganadora se borra o se retira por no cumplir las reglas, pasa a ganar la siguiente más votada.</li>
          <li>
            Armar cuentas de más o ponerse de acuerdo para inflar los votos no está permitido y puede terminar en la
            suspensión de las cuentas.
          </li>
        </ul>

        <h2 className={h2}>Insignias y fondos</h2>
        <p className={p}>
          Las insignias son un reconocimiento: no dan ninguna ventaja ni más peso en las votaciones. Se ven en tu
          perfil, con una descripción al pasar el cursor, y cada una desbloquea un fondo para la cabecera.
        </p>
        <ul className={ul}>
          <li>Se ganan solas al cumplir lo que pide cada una, y todas se ven en tu perfil como ganadas o bloqueadas.</li>
          <li>Una insignia ganada se conserva aunque después borres la reseña con la que la conseguiste.</li>
          <li>
            Podés elegir cuál se muestra al lado de tu nombre y qué fondo usar desde{" "}
            <Link href="/perfil" className="text-primary underline underline-offset-4">
              tu perfil
            </Link>
            . Solo se puede elegir lo que ya desbloqueaste.
          </li>
          <li>
            Algunas, como «Beta tester», las entrega el equipo a mano. Si una se entregó por error o se consiguió con
            cuentas falsas o votos arreglados, se puede quitar.
          </li>
        </ul>

        <h2 className={h2}>Discusiones y sugerencias</h2>
        <p className={p}>
          Además de reseñar, podés participar en las{" "}
          <Link href="/discusiones" className="text-primary underline underline-offset-4">
            discusiones
          </Link>{" "}
          y dejar tus ideas en las{" "}
          <Link href="/sugerencias" className="text-primary underline underline-offset-4">
            sugerencias
          </Link>
          . Hace falta sesión para publicar y responder; leer es libre.
        </p>
        <ul className={ul}>
          <li>
            <span className="font-medium">De qué se habla:</span> de videojuegos y del sitio. Preguntas, guías y
            consejos, y debates. Las sugerencias son para ideas de mejora del sitio: una idea por sugerencia, y cada
            una pasa por los estados Pendiente, En estudio, Hecha o Descartada. Descartada no quiere decir que fuera una
            mala idea, solo que no entra por ahora.
          </li>
          <li>
            <span className="font-medium">Spoilers:</span> si contás algo de la trama, tildá «Contiene spoilers». El
            texto queda tapado hasta que alguien pida verlo. El título nunca lleva spoilers, porque siempre se ve.
          </li>
          <li>
            <span className="font-medium">Spam:</span> nada de publicidad, de repetir el mismo mensaje ni de abrir
            hilos de relleno. Para cuidar el sitio hay un tope por día: hasta 3 hilos y 20 respuestas por persona.
          </li>
          <li>
            <span className="font-medium">Sin enlaces:</span> todo se muestra como texto plano y los enlaces no se pueden
            clickear, así que no hace falta ponerlos. Nombrá el juego o la fuente y listo.
          </li>
          <li>
            <span className="font-medium">Qué se oculta:</span> se oculta lo que ataca a otras personas, el spam, los
            datos personales, los spoilers sin marcar y todo lo ilegal o sexual. Un contenido oculto deja de verse para
            el resto, pero no se pierde: se puede volver a mostrar si fue un error. También se pueden cerrar hilos: se
            siguen leyendo, pero ya no admiten respuestas.
          </li>
          <li>Podés borrar lo que escribiste cuando quieras.</li>
          <li>No hay mensajes privados: todo se conversa a la vista, lo que también ayuda a cuidar la comunidad.</li>
        </ul>

        <h2 className={h2}>Reportes</h2>
        <p className={p}>
          Si ves un juego, una reseña, un hilo o una respuesta que no cumple estas reglas, usá el botón «Reportar».
          Elegí un motivo (ilegal, sexual o inapropiado, spam, derechos de autor u otro) y, si querés, sumá un detalle.
          Un administrador lo revisa. Cada persona puede reportar cada contenido una vez.
        </p>

        <h2 className={h2}>Qué pasa si no se cumplen</h2>
        <p className={p}>
          Se rechaza o se quita el contenido. Si se repite o es grave, se puede suspender el acceso a la cuenta. Estas
          reglas pueden cambiar a medida que crece la comunidad.
        </p>
      </article>
    </div>
  );
}
