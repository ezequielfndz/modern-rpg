import { describe, expect, it } from "vitest";
import { BACKGROUND_IDS, BACKGROUNDS, DEFAULT_BACKGROUND, isBackgroundId } from "./backgrounds";

describe("fondos del perfil", () => {
  it("conoce los diez fondos, el estándar primero", () => {
    expect(BACKGROUND_IDS).toEqual([
      "pergamino",
      "brasas",
      "bosque",
      "mapa_estelar",
      "vitral",
      "corona",
      "aurora",
      "pergamino_dorado",
      "taberna",
      "plano",
    ]);
    expect(DEFAULT_BACKGROUND).toBe("pergamino");
  });

  it("cada fondo tiene nombre para mostrar", () => {
    for (const id of BACKGROUND_IDS) {
      expect(BACKGROUNDS[id].id).toBe(id);
      expect(BACKGROUNDS[id].label.length > 0).toBe(true);
    }
  });

  it("isBackgroundId solo acepta fondos conocidos", () => {
    expect(isBackgroundId("aurora")).toBe(true);
    expect(isBackgroundId("rojo")).toBe(false);
    expect(isBackgroundId(null)).toBe(false);
    expect(isBackgroundId(undefined)).toBe(false);
  });
});
