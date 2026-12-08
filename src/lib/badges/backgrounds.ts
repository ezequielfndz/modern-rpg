// Los fondos viven en el código; la base solo guarda el identificador y qué insignia lo desbloquea.
export const BACKGROUNDS = {
  pergamino: { id: "pergamino", label: "Pergamino" },
  brasas: { id: "brasas", label: "Brasas" },
  bosque: { id: "bosque", label: "Bosque" },
  mapa_estelar: { id: "mapa_estelar", label: "Mapa estelar" },
  vitral: { id: "vitral", label: "Vitral" },
  corona: { id: "corona", label: "Corona" },
  aurora: { id: "aurora", label: "Aurora" },
  pergamino_dorado: { id: "pergamino_dorado", label: "Pergamino dorado" },
  taberna: { id: "taberna", label: "Taberna" },
  plano: { id: "plano", label: "Plano" },
} as const;

export type BackgroundId = keyof typeof BACKGROUNDS;

export const BACKGROUND_IDS = Object.keys(BACKGROUNDS) as BackgroundId[];

export const DEFAULT_BACKGROUND: BackgroundId = "pergamino";

export function isBackgroundId(value: unknown): value is BackgroundId {
  return typeof value === "string" && Object.hasOwn(BACKGROUNDS, value);
}
