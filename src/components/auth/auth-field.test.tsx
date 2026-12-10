import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AuthField } from "./auth-field";

const base = { id: "f1", label: "Email", value: "", onChange: () => {} };

describe("AuthField", () => {
  it("la etiqueta está asociada al campo", () => {
    const html = renderToStaticMarkup(<AuthField {...base} type="email" />);

    expect(html).toContain('for="f1"');
    expect(html).toContain('id="f1"');
    expect(html).toContain('type="email"');
    expect(html).toContain("Email");
  });

  it("sin error no marca el campo como inválido", () => {
    const html = renderToStaticMarkup(<AuthField {...base} />);

    // Ojo: las clases del Input también nombran "aria-invalid:"; se busca el atributo.
    expect(html).not.toMatch(/\saria-invalid="/);
    expect(html).not.toMatch(/\saria-describedby="/);
  });

  it("con error lo muestra junto al campo y lo enlaza con aria-describedby", () => {
    const html = renderToStaticMarkup(<AuthField {...base} error="Ingresá un email válido." />);

    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="f1-error"');
    expect(html).toContain('id="f1-error"');
    expect(html).toContain("Ingresá un email válido.");
  });

  it("la ayuda también se enlaza, y el error va primero", () => {
    const withHint = renderToStaticMarkup(<AuthField {...base} hint="Mínimo 8 caracteres." />);
    expect(withHint).toContain("Mínimo 8 caracteres.");
    expect(withHint).toContain('aria-describedby="f1-hint"');

    const both = renderToStaticMarkup(<AuthField {...base} hint="Ayuda." error="Error." />);
    expect(both).toContain('aria-describedby="f1-error f1-hint"');
  });

  it("marca los campos opcionales", () => {
    expect(renderToStaticMarkup(<AuthField {...base} label="Nombre" optional />)).toContain("(opcional)");
    expect(renderToStaticMarkup(<AuthField {...base} label="Nombre" />)).not.toContain("(opcional)");
  });

  it("pasa el autocompletado y el máximo", () => {
    const html = renderToStaticMarkup(<AuthField {...base} autoComplete="new-password" maxLength={72} />);

    expect(html).toContain('autoComplete="new-password"');
    expect(html).toContain('maxLength="72"');
  });

  it("la contraseña empieza oculta y tiene un botón para mostrarla", () => {
    const html = renderToStaticMarkup(<AuthField {...base} label="Contraseña" type="password" />);

    expect(html).toContain('type="password"');
    expect(html).toContain('aria-label="Mostrar contraseña"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('aria-controls="f1"');
    expect(html).toContain('<button type="button"');
  });

  it("los demás campos no llevan ese botón", () => {
    expect(renderToStaticMarkup(<AuthField {...base} type="email" />)).not.toContain("<button");
    expect(renderToStaticMarkup(<AuthField {...base} />)).not.toContain("<button");
  });
});
