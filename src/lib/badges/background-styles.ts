import type { CSSProperties } from "react";
import type { BackgroundId } from "./backgrounds";

// Cómo se dibuja cada fondo de perfil. Son decoraciones suaves sobre la tarjeta (nunca más de un 18 % de
// color por capa) para que el texto se lea igual. maxShare es el peor caso: lo más que se suman las capas
// en un mismo punto. La prueba comprueba 4,5:1 con ese valor.
const soft = (color: string, percent: number) => `color-mix(in oklab, ${color} ${percent}%, transparent)`;

type Style = { tints: string[]; image: string | null; maxShare: number };

export const BACKGROUND_STYLES: Record<BackgroundId, Style> = {
  pergamino: { tints: [], image: null, maxShare: 0 },
  plano: { tints: [], image: null, maxShare: 0 },
  brasas: {
    tints: ["#e0642a"],
    maxShare: 18,
    image: `radial-gradient(ellipse 80% 70% at 50% 120%, ${soft("#e0642a", 18)}, transparent 70%)`,
  },
  bosque: {
    tints: ["#3f8f5a"],
    maxShare: 24,
    image: `linear-gradient(180deg, ${soft("#3f8f5a", 16)}, transparent 75%), repeating-linear-gradient(90deg, ${soft("#3f8f5a", 8)} 0 2px, transparent 2px 22px)`,
  },
  mapa_estelar: {
    tints: ["#4a6fd0"],
    maxShare: 18,
    image: `radial-gradient(${soft("#4a6fd0", 10)} 1px, transparent 1.5px), linear-gradient(160deg, ${soft("#4a6fd0", 8)}, transparent 70%)`,
  },
  vitral: {
    tints: ["#a04ad0", "#d04a6a"],
    maxShare: 16,
    image: `conic-gradient(from 200deg at 90% 0%, ${soft("#a04ad0", 16)}, transparent 22%, ${soft("#d04a6a", 14)} 45%, transparent 70%)`,
  },
  corona: {
    tints: ["#e0b030"],
    maxShare: 18,
    image: `radial-gradient(ellipse 70% 80% at 50% -20%, ${soft("#e0b030", 18)}, transparent 65%)`,
  },
  aurora: {
    tints: ["#30c0a0", "#8050d0"],
    maxShare: 16,
    image: `linear-gradient(120deg, ${soft("#30c0a0", 16)}, transparent 45%, ${soft("#8050d0", 14)} 100%)`,
  },
  // Luz de farol arriba a la izquierda y vetas finas de madera. maxShare: 14 de la luz + 4 de las vetas.
  taberna: {
    tints: ["#e0a43a", "#8a5a2b"],
    maxShare: 18,
    image: `radial-gradient(ellipse 60% 70% at 12% 0%, ${soft("#e0a43a", 14)}, transparent 70%), repeating-linear-gradient(0deg, ${soft("#8a5a2b", 4)} 0 2px, transparent 2px 24px)`,
  },
  pergamino_dorado: {
    tints: ["#d9a441"],
    maxShare: 18,
    image: `linear-gradient(135deg, ${soft("#d9a441", 18)}, transparent 60%)`,
  },
};

// Estilo en línea para la cabecera del perfil; undefined si el fondo no decora nada.
// Con "tints" vacíos o sin imagen (pergamino y plano) el perfil queda con la tarjeta de siempre.
export function backgroundStyle(id: BackgroundId): CSSProperties | undefined {
  const image = BACKGROUND_STYLES[id].image;
  return image ? { backgroundImage: image } : undefined;
}
