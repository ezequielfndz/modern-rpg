// Fondo decorativo propio: un círculo arcano (anillos, marcas, estrella de doce puntas y
// puntitos) dibujado con código. No usa imágenes de terceros, así que no tiene licencia
// que cumplir. Toma el color del tema (ámbar) y se ve apagado para no competir con el texto.

const CENTER = 400;

function polar(radius: number, degrees: number): [number, number] {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return [CENTER + radius * Math.cos(radians), CENTER + radius * Math.sin(radians)];
}

const star = Array.from({ length: 24 }, (_, i) => polar(i % 2 === 0 ? 250 : 140, i * 15))
  .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
  .join(" ");

const ticks = Array.from({ length: 72 }, (_, i) => {
  const long = i % 6 === 0;
  const [x1, y1] = polar(318, i * 5);
  const [x2, y2] = polar(long ? 342 : 332, i * 5);
  return { x1, y1, x2, y2, long };
});

const dots = [
  [120, 150], [690, 90], [740, 300], [90, 560], [660, 700], [300, 760], [560, 40], [40, 330],
];

export function ArcaneBackdrop({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 800 800"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none absolute -z-10 text-primary/45 dark:text-primary/30 motion-safe:animate-[spin_240s_linear_infinite] ${className}`}
      style={{
        maskImage: "radial-gradient(closest-side, black 45%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(closest-side, black 45%, transparent 100%)",
      }}
    >
      <circle cx={CENTER} cy={CENTER} r="360" strokeWidth="1.5" />
      <circle cx={CENTER} cy={CENTER} r="300" strokeWidth="1" strokeDasharray="4 10" />
      <circle cx={CENTER} cy={CENTER} r="200" strokeWidth="1.5" />
      <circle cx={CENTER} cy={CENTER} r="90" strokeWidth="1" />
      <polygon points={star} strokeWidth="1.5" strokeLinejoin="round" />
      {ticks.map((t, i) => (
        <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} strokeWidth={t.long ? 2 : 1} />
      ))}
      {dots.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="currentColor" stroke="none" />
      ))}
    </svg>
  );
}
