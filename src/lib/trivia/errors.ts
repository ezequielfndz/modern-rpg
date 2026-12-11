// Los errores TR001 a TR006 los lanzan las funciones de la trivia (ver su migración).
const MESSAGES: Record<string, string> = {
  TR001: "Tenés que iniciar sesión para jugar.",
  TR002: "Ya jugaste las 3 partidas de hoy. Volvé mañana.",
  TR003: "Todavía no hay suficientes preguntas para ese modo.",
  TR004: "Esa partida no existe.",
  TR005: "Esa partida ya terminó.",
  TR006: "Esa pregunta todavía no salió o ya se respondió.",
  "22023": "Elegí una de las cuatro opciones.",
};

export const GENERIC_ERROR = "No se pudo completar la acción. Intentá de nuevo.";

export function triviaErrorMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code ?? "";
  return MESSAGES[code] ?? GENERIC_ERROR;
}

export function triviaErrorCode(error: unknown): string {
  return (error as { code?: string } | null)?.code ?? "";
}
