// "Semana del 23 de noviembre" a partir del lunes (AAAA-MM-DD).
export function weekLabel(weekStart: string): string {
  const date = new Date(`${weekStart}T12:00:00Z`).toLocaleDateString("es-AR", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
  });
  return `Semana del ${date}`;
}
