import { describe, expect, it } from "vitest";
import { authErrorMessage, isSessionMissing, isUnconfirmed, loginErrorMessage } from "./errors";

const GENERIC = "No pudimos completar la acción. Probá de nuevo.";
const MAIL = "No pudimos enviar el mail ahora. Probá de nuevo en un rato.";
const RATE = "Hiciste muchos intentos. Esperá un rato y probá de nuevo.";

describe("authErrorMessage", () => {
  it("al ingresar, credenciales inválidas dan un único mensaje", () => {
    expect(authErrorMessage({ code: "invalid_credentials", message: "Invalid login credentials" }, "login")).toBe(
      "Email o contraseña incorrectos.",
    );
  });

  it("email sin confirmar", () => {
    expect(authErrorMessage({ code: "email_not_confirmed" }, "login")).toBe("Todavía no confirmaste tu email.");
  });

  it("los límites de mails y de pedidos dan el mismo aviso, también por estado 429", () => {
    expect(authErrorMessage({ code: "over_email_send_rate_limit" }, "register")).toBe(RATE);
    expect(authErrorMessage({ code: "over_request_rate_limit" }, "login")).toBe(RATE);
    expect(authErrorMessage({ status: 429, message: "x" }, "recover")).toBe(RATE);
  });

  it("contraseña débil", () => {
    expect(authErrorMessage({ code: "weak_password" }, "register")).toBe(
      "La contraseña es muy débil. Probá con una más larga.",
    );
  });

  it("al restablecer, repetir la contraseña anterior tiene su aviso", () => {
    expect(authErrorMessage({ code: "same_password" }, "reset")).toBe("Elegí una contraseña distinta a la anterior.");
  });

  it("un enlace vencido o sin sesión pide pedir otro", () => {
    expect(authErrorMessage({ code: "otp_expired" }, "reset")).toBe("El enlace venció. Pedí uno nuevo.");
    expect(authErrorMessage({ code: "session_not_found" }, "reset")).toBe("El enlace venció. Pedí uno nuevo.");
  });

  it("la sesión de recuperación que falta (AuthSessionMissingError) también pide pedir otro enlace", () => {
    expect(authErrorMessage({ name: "AuthSessionMissingError", message: "Auth session missing!" }, "reset")).toBe(
      "El enlace venció. Pedí uno nuevo.",
    );
  });

  it("si Supabase no puede enviar el mail (por ejemplo, el correo propio está mal configurado), lo dice", () => {
    expect(authErrorMessage({ code: "unexpected_failure", message: "Error sending confirmation email" }, "register")).toBe(MAIL);
    expect(authErrorMessage({ code: "unexpected_failure", message: "Error sending recovery email" }, "recover")).toBe(MAIL);
    expect(authErrorMessage({ status: 500, message: "Error sending confirmation email" }, "register")).toBe(MAIL);
  });

  it("otras fallas inesperadas siguen con el mensaje genérico", () => {
    expect(authErrorMessage({ code: "unexpected_failure", message: "Database error saving new user" }, "register")).toBe(GENERIC);
    expect(authErrorMessage({ status: 500 }, "register")).toBe(GENERIC);
  });

  it("lo desconocido o ausente da el mensaje genérico, sin mostrar el texto de Supabase", () => {
    expect(authErrorMessage(null, "login")).toBe(GENERIC);
    expect(authErrorMessage(undefined, "register")).toBe(GENERIC);
    expect(authErrorMessage({ code: "algo_raro", message: "Database error saving new user" }, "register")).toBe(GENERIC);
  });

  it("invalid_credentials solo tiene sentido al ingresar", () => {
    expect(authErrorMessage({ code: "invalid_credentials" }, "register")).toBe(GENERIC);
  });
});

describe("isUnconfirmed", () => {
  it("detecta el email sin confirmar", () => {
    expect(isUnconfirmed({ code: "email_not_confirmed" })).toBe(true);
    expect(isUnconfirmed({ code: "invalid_credentials" })).toBe(false);
    expect(isUnconfirmed(null)).toBe(false);
  });
});

describe("isSessionMissing", () => {
  it("detecta la sesión que falta, por código o por nombre", () => {
    expect(isSessionMissing({ name: "AuthSessionMissingError" })).toBe(true);
    expect(isSessionMissing({ code: "session_not_found" })).toBe(true);
    expect(isSessionMissing({ code: "weak_password" })).toBe(false);
    expect(isSessionMissing(null)).toBe(false);
  });
});

describe("loginErrorMessage", () => {
  it("sin error no hay mensaje", () => {
    expect(loginErrorMessage(undefined)).toBe(null);
    expect(loginErrorMessage("")).toBe(null);
  });

  it("el enlace de un mail vencido tiene su texto", () => {
    expect(loginErrorMessage("enlace")).toBe("Ese enlace venció o ya se usó. Pedí uno nuevo.");
  });

  it("cualquier otro error conserva el mensaje de siempre", () => {
    expect(loginErrorMessage("auth")).toBe("No se pudo completar el inicio de sesión. Intenta de nuevo.");
    expect(loginErrorMessage(["enlace", "auth"])).toBe("Ese enlace venció o ya se usó. Pedí uno nuevo.");
  });
});
