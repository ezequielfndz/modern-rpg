import Link from "next/link";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { FeaturedReview } from "@/components/votes/featured-review";
import { Button } from "@/components/ui/button";

const SECCIONES: {
  titulo: string;
  texto: string;
  estado: "Disponible" | "Próximamente";
  href?: string;
  accion?: string;
}[] = [
  {
    titulo: "Reseñas",
    texto: "Mi opinión sobre cada RPG, con puntuación y portada.",
    estado: "Disponible",
    href: "/juegos",
    accion: "Ver las reseñas",
  },
  {
    titulo: "Tu opinión",
    texto: "Con tu cuenta de GitHub reseñás y puntuás los juegos que jugaste.",
    estado: "Disponible",
    href: "/login",
    accion: "Iniciar sesión",
  },
  {
    titulo: "Reseña de la semana",
    texto: "Cada semana la comunidad vota la mejor reseña y queda destacada.",
    estado: "Disponible",
    href: "/semana",
    accion: "Votar esta semana",
  },
];

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="hero-glow absolute inset-0" aria-hidden="true" />
        <ArcaneBackdrop className="top-1/2 right-[-10rem] w-[52rem] -translate-y-1/2" />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-20 sm:py-28">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">
            Reseñas de RPG
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-tight sm:text-6xl">
            Aventuras que valen la partida
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-muted-foreground">
            Reseñas honestas, guías y trivias para quienes disfrutan de un buen
            RPG, con la opinión de la comunidad.
          </p>
          <Link
            href="/juegos"
            className="mt-8 inline-flex h-11 items-center rounded-md bg-primary px-6 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Ver los juegos
          </Link>
        </div>
      </section>

      <section aria-labelledby="que-podes-hacer" className="mx-auto w-full max-w-6xl px-4 pb-16">
        <h2 id="que-podes-hacer" className="font-display text-2xl font-bold">
          Qué podés hacer
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-3">
          {SECCIONES.map((item) => (
            <li key={item.titulo} className="glass relative flex flex-col rounded-xl p-5">
              <h3 className="font-display text-lg font-semibold">{item.titulo}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{item.texto}</p>
              {item.href ? (
                <Link
                  href={item.href}
                  className="mt-4 text-sm font-medium text-primary outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:underline"
                >
                  {item.accion}
                </Link>
              ) : (
                <span className="mt-4 inline-block self-start rounded-md border border-dashed border-border px-2 py-0.5 text-xs text-muted-foreground">
                  {item.estado}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <Suspense fallback={null}>
        <FeaturedReview />
      </Suspense>

      <section aria-labelledby="falta-juego" className="mx-auto w-full max-w-6xl px-4 pb-8">
        <div className="glass flex flex-col gap-4 rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="max-w-xl">
            <h2 id="falta-juego" className="font-display text-2xl font-bold">
              ¿Falta tu juego favorito?
            </h2>
            <p className="mt-2 text-muted-foreground">
              Proponelo con su portada y datos básicos. Lo revisamos y, si cumple las reglas,
              queda publicado para que todos lo reseñen.
            </p>
          </div>
          <Button asChild size="lg" className="shrink-0">
            <Link href="/aportes/nuevo">Proponer un juego</Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="comunidad" className="mx-auto w-full max-w-6xl px-4 pb-8">
        <div className="glass flex flex-col gap-4 rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="max-w-xl">
            <h2 id="comunidad" className="font-display text-2xl font-bold">
              Conversá con la comunidad
            </h2>
            <p className="mt-2 text-muted-foreground">
              Hacé preguntas, compartí consejos y guías o debatí sobre tus juegos favoritos. Y si
              tenés una idea para mejorar el sitio, dejala en las sugerencias.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/discusiones">Ir a las discusiones</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/sugerencias">Ver las sugerencias</Link>
            </Button>
          </div>
        </div>
      </section>

      <section aria-labelledby="invitacion" className="mx-auto w-full max-w-6xl px-4 pb-8">
        <div className="glass relative overflow-hidden rounded-2xl p-8 sm:p-12">
          <div className="hero-glow absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="relative max-w-2xl">
            <h2 id="invitacion" className="font-display text-3xl font-bold">
              ¿Jugaste algo bueno últimamente?
            </h2>
            <p className="mt-3 text-muted-foreground">
              Entrá a la ficha de un juego, puntuálo y contá tu experiencia. Tu reseña queda
              junto a la mía.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/juegos">Explorar reseñas</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">Iniciar sesión</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
