import { describe, expect, it } from "vitest";
import { fieldErrors, loginSchema, recoverSchema, registerSchema, resetSchema } from "./schemas";

const valid = { name: "Ana Gómez", email: "ana@example.com", password: "12345678", acceptTerms: true };

describe("registerSchema", () => {
  it("acepta un registro completo", () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it("recorta el email y lo pasa a minúsculas", () => {
    const result = registerSchema.safeParse({ ...valid, email: "  Ana@Example.COM " });

    expect(result.success && result.data.email).toBe("ana@example.com");
  });

  it("rechaza un email inválido", () => {
    expect(registerSchema.safeParse({ ...valid, email: "ana@" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, email: "" }).success).toBe(false);
  });

  it("la contraseña va de 8 a 72 caracteres", () => {
    expect(registerSchema.safeParse({ ...valid, password: "1234567" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, password: "12345678" }).success).toBe(true);
    expect(registerSchema.safeParse({ ...valid, password: "a".repeat(72) }).success).toBe(true);
    expect(registerSchema.safeParse({ ...valid, password: "a".repeat(73) }).success).toBe(false);
  });

  it("rechaza una contraseña de solo espacios", () => {
    expect(registerSchema.safeParse({ ...valid, password: "        " }).success).toBe(false);
  });

  it("no recorta la contraseña", () => {
    const result = registerSchema.safeParse({ ...valid, password: " 12345678 " });

    expect(result.success && result.data.password).toBe(" 12345678 ");
  });

  it("el nombre es opcional: ausente o vacío queda sin nombre", () => {
    const missing = registerSchema.safeParse({ ...valid, name: undefined });
    const empty = registerSchema.safeParse({ ...valid, name: "   " });

    expect(missing.success && missing.data.name).toBe(undefined);
    expect(empty.success && empty.data.name).toBe(undefined);
  });

  it("el nombre, si se completa, tiene de 2 a 40 caracteres y se recorta", () => {
    expect(registerSchema.safeParse({ ...valid, name: "A" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, name: "a".repeat(41) }).success).toBe(false);
    const ok = registerSchema.safeParse({ ...valid, name: "  Ana  " });
    expect(ok.success && ok.data.name).toBe("Ana");
  });

  it("exige aceptar los términos", () => {
    expect(registerSchema.safeParse({ ...valid, acceptTerms: false }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, acceptTerms: undefined }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("normaliza el email y pide la contraseña, sin exigir un largo mínimo", () => {
    const ok = loginSchema.safeParse({ email: " Ana@Example.com", password: "x" });

    expect(ok.success && ok.data.email).toBe("ana@example.com");
    expect(loginSchema.safeParse({ email: "ana@example.com", password: "" }).success).toBe(false);
  });
});

describe("recoverSchema", () => {
  it("solo pide un email válido", () => {
    expect(recoverSchema.safeParse({ email: "ana@example.com" }).success).toBe(true);
    expect(recoverSchema.safeParse({ email: "ana" }).success).toBe(false);
  });
});

describe("resetSchema", () => {
  it("acepta contraseñas iguales de largo válido", () => {
    expect(resetSchema.safeParse({ password: "12345678", confirm: "12345678" }).success).toBe(true);
  });

  it("si no coinciden, el error queda en el campo de confirmación", () => {
    const result = resetSchema.safeParse({ password: "12345678", confirm: "87654321" });

    expect(result.success).toBe(false);
    expect(!result.success && result.error.issues[0].path).toEqual(["confirm"]);
  });

  it("aplica las mismas reglas de largo", () => {
    expect(resetSchema.safeParse({ password: "1234567", confirm: "1234567" }).success).toBe(false);
  });
});

describe("fieldErrors", () => {
  it("devuelve el primer mensaje de cada campo, en español", () => {
    const result = registerSchema.safeParse({ ...valid, email: "x", password: "1", acceptTerms: false });

    expect(result.success).toBe(false);
    const errors = !result.success ? fieldErrors(result.error) : {};
    expect(errors.email).toBe("Ingresá un email válido.");
    expect(errors.password).toBe("La contraseña debe tener al menos 8 caracteres.");
    expect(errors.acceptTerms).toBe("Tenés que aceptar los términos para registrarte.");
    expect(errors.name).toBe(undefined);
  });

  it("los demás mensajes también están en español", () => {
    const long = registerSchema.safeParse({ ...valid, password: "a".repeat(73), name: "A" });
    const errors = !long.success ? fieldErrors(long.error) : {};
    expect(errors.password).toBe("La contraseña puede tener hasta 72 caracteres.");
    expect(errors.name).toBe("El nombre debe tener entre 2 y 40 caracteres.");

    const blank = registerSchema.safeParse({ ...valid, password: "        " });
    expect(!blank.success && fieldErrors(blank.error).password).toBe("La contraseña no puede ser solo espacios.");

    const reset = resetSchema.safeParse({ password: "12345678", confirm: "1" });
    expect(!reset.success && fieldErrors(reset.error).confirm).toBe("Las contraseñas no coinciden.");

    const login = loginSchema.safeParse({ email: "a@b.co", password: "" });
    expect(!login.success && fieldErrors(login.error).password).toBe("Ingresá tu contraseña.");
  });
});
