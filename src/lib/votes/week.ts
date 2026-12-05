// La semana de votación va de lunes a domingo en hora de Argentina (UTC-3 todo el año:
// el país no usa horario de verano). Tiene que dar lo mismo que public.week_start() en la base.
const TIME_ZONE = "America/Argentina/Buenos_Aires";
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Fecha (AAAA-MM-DD) del lunes de la semana a la que pertenece un instante.
export function weekStartOf(date: Date = new Date()): string {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, weekday: "short" }).format(date);
  const [year, month, dayOfMonth] = day.split("-").map(Number);
  const monday = new Date(Date.UTC(year, month - 1, dayOfMonth - WEEKDAYS.indexOf(weekday)));
  return monday.toISOString().slice(0, 10);
}

// Instante en que empieza esa semana (lunes 00:00 hora de Argentina), para filtrar por created_at.
export function weekStartInstant(weekStart: string): string {
  return `${weekStart}T00:00:00-03:00`;
}
