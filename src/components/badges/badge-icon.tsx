// Íconos propios de las insignias: trazos simples que toman el color del texto (currentColor).
const PATHS: Record<string, React.ReactNode> = {
  // Pluma
  primera_resena: <path d="M20 4c-7 0-12 4-13 11l-2 5 5-2c7-1 10-6 10-14ZM9 15l6-6" />,
  // Libro abierto
  cronista: <path d="M3 5h7a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H3ZM21 5h-7a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h7Z" />,
  // Brújula
  cartografia: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5Z" />
    </>
  ),
  // Estrella de cuatro puntas
  cuatro_estrellas: <path d="m12 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" />,
  // Corona
  resena_semana: <path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 10H5ZM5 21h14" />,
  // Escudo con cruz
  leyenda_semanal: <path d="m12 3 8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6ZM12 8v7M8.5 11.5h7" />,
  // Bandera
  pionero: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  // Matraz
  beta_tester: <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8" />,
  // Globo de diálogo
  voz_comunidad: <path d="M4 5h16v11h-9l-4 4v-4H4ZM8 9h8M8 12.5h5" />,
};

export function BadgeIcon({ slug, className }: { slug: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ?? "size-5"}
    >
      {PATHS[slug] ?? <circle cx="12" cy="12" r="8" />}
    </svg>
  );
}
