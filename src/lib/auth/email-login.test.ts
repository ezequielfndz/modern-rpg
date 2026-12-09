import { afterEach, describe, expect, it } from "vitest";
import { isEmailLoginEnabled } from "./email-login";

const original = process.env.NEXT_PUBLIC_EMAIL_LOGIN;

afterEach(() => {
  if (original === undefined) delete process.env.NEXT_PUBLIC_EMAIL_LOGIN;
  else process.env.NEXT_PUBLIC_EMAIL_LOGIN = original;
});

describe("isEmailLoginEnabled", () => {
  it("está apagado por defecto", () => {
    delete process.env.NEXT_PUBLIC_EMAIL_LOGIN;

    expect(isEmailLoginEnabled()).toBe(false);
  });

  it("se prende solo con NEXT_PUBLIC_EMAIL_LOGIN=1", () => {
    process.env.NEXT_PUBLIC_EMAIL_LOGIN = "1";
    expect(isEmailLoginEnabled()).toBe(true);

    process.env.NEXT_PUBLIC_EMAIL_LOGIN = "0";
    expect(isEmailLoginEnabled()).toBe(false);

    process.env.NEXT_PUBLIC_EMAIL_LOGIN = "true";
    expect(isEmailLoginEnabled()).toBe(false);
  });
});
