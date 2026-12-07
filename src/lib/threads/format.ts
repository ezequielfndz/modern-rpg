const dateFormat = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  day: "numeric",
  month: "long",
  year: "numeric",
});

// «5 de diciembre de 2026», con el día de Argentina.
export function formatThreadDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function replyCountLabel(count: number): string {
  if (count === 0) return "Sin respuestas";
  return count === 1 ? "1 respuesta" : `${count} respuestas`;
}
