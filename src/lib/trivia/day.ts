// El día de la trivia (para el tope de 3 partidas) es el día argentino: UTC-3 todo el año.
const TIME_ZONE = "America/Argentina/Buenos_Aires";

// Instante en que empezó hoy (00:00 hora de Argentina), para filtrar por started_at.
export function todayStartInstant(date: Date = new Date()): string {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
  return `${day}T00:00:00-03:00`;
}
