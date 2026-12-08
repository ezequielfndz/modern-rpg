import { describe, expect, it } from "vitest";
import { BACKGROUND_IDS } from "./backgrounds";
import { BACKGROUND_STYLES, backgroundStyle } from "./background-styles";

// Colores del tema (los mismos de globals.css): [card, background, foreground, muted-foreground, primary].
const THEMES = {
  oscuro: { card: "#1a1612", bg: "#0f0d0b", texts: ["#efe6d2", "#b9ac94", "#e0a43a"] },
  claro: { card: "#fffaf0", bg: "#f7f0e1", texts: ["#2b2116", "#5f5340", "#8a5200"] },
};

function rgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}
function mix(a: [number, number, number], b: [number, number, number], aShare: number): [number, number, number] {
  return a.map((v, i) => v * aShare + b[i] * (1 - aShare)) as [number, number, number];
}
function luminance([r, g, b]: [number, number, number]): number {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a: [number, number, number], b: [number, number, number]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("estilos de los fondos del perfil", () => {
  it("hay un estilo para cada fondo", () => {
    for (const id of BACKGROUND_IDS) expect(id in BACKGROUND_STYLES).toBe(true);
  });

  it("el estándar y el plano no agregan decoración", () => {
    expect(backgroundStyle("pergamino")).toBeUndefined();
    expect(backgroundStyle("plano")).toBeUndefined();
  });

  it("los demás fondos agregan una imagen de fondo", () => {
    for (const id of BACKGROUND_IDS.filter((i) => i !== "pergamino" && i !== "plano")) {
      expect(typeof backgroundStyle(id)?.backgroundImage).toBe("string");
    }
  });

  it("el texto se lee (4,5:1 como mínimo) con el peor caso de cada fondo, en claro y en oscuro", () => {
    // Peor caso: el máximo que se suman las capas de cada fondo (maxShare) sobre la tarjeta.
    for (const id of BACKGROUND_IDS) {
      for (const tint of BACKGROUND_STYLES[id].tints) {
        for (const [name, t] of Object.entries(THEMES)) {
          const bases = [rgb(t.card), mix(rgb(t.card), rgb(t.bg), 0.58)];
          for (const base of bases) {
            const surface = mix(rgb(tint), base, BACKGROUND_STYLES[id].maxShare / 100);
            for (const text of t.texts) {
              const ratio = contrast(rgb(text), surface);
              if (ratio < 4.5) throw new Error(`${id} (${tint}) en tema ${name}: ${text} da ${ratio.toFixed(2)}:1`);
            }
          }
        }
      }
    }
    expect(true).toBe(true);
  });

  it("la Taberna dibuja una luz cálida y vetas de madera, con dos tonos", () => {
    const style = BACKGROUND_STYLES.taberna;

    expect(style.tints).toHaveLength(2);
    expect(typeof backgroundStyle("taberna")?.backgroundImage).toBe("string");
    expect(backgroundStyle("taberna")?.backgroundImage).toContain("repeating-linear-gradient");
    expect(style.maxShare).toBeLessThanOrEqual(24);
  });
});
