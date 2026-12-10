import { expect, test, type Page } from "@playwright/test";

// El ingreso con email aparece solo con NEXT_PUBLIC_EMAIL_LOGIN=1 (ver docs/guias/registro-con-email.md).
// Estas pruebas detectan solo si está prendido: con la variable apagada comprueban que todo
// queda oculto; prendida, recorren los formularios. No se envía ningún mail real.

async function emailLoginEnabled(page: Page) {
  const response = await page.goto("/registro");
  return response?.status() !== 404;
}

test("el aviso de un enlace vencido aparece en el login", async ({ page }) => {
  await page.goto("/login?error=enlace");
  await expect(page.getByText("Ese enlace venció o ya se usó. Pedí uno nuevo.")).toBeVisible();
});

test("con el ingreso por email apagado no hay formulario ni páginas", async ({ page }) => {
  test.skip(await emailLoginEnabled(page), "El ingreso por email está prendido en este servidor.");

  for (const ruta of ["/registro", "/recuperar", "/restablecer"]) {
    const response = await page.goto(ruta);
    expect(response?.status()).toBe(404);
  }
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Iniciar sesión", level: 1 })).toBeVisible();
  await expect(page.getByText("o con tu email")).toHaveCount(0);
});

test("el login suma el formulario de email bajo los botones de proveedores", async ({ page }) => {
  test.skip(!(await emailLoginEnabled(page)), "El ingreso por email está apagado en este servidor.");

  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Continuar con GitHub" })).toBeVisible();
  await expect(page.getByText("o con tu email")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Contraseña", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Olvidé mi contraseña" })).toHaveAttribute("href", "/recuperar");
  await expect(page.getByRole("link", { name: "Registrate" })).toHaveAttribute("href", "/registro");
});

test("el ingreso valida los campos antes de enviar", async ({ page }) => {
  test.skip(!(await emailLoginEnabled(page)), "El ingreso por email está apagado en este servidor.");

  await page.goto("/login");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText("Ingresá un email válido.")).toBeVisible();
  await expect(page.getByText("Ingresá tu contraseña.")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("el registro valida los campos y no avanza con datos malos", async ({ page }) => {
  test.skip(!(await emailLoginEnabled(page)), "El ingreso por email está apagado en este servidor.");

  await page.goto("/registro");
  await expect(page.getByRole("heading", { name: "Crear cuenta", level: 1 })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await expect(page.getByText("Ingresá un email válido.")).toBeVisible();
  await expect(page.getByText("La contraseña debe tener al menos 8 caracteres.")).toBeVisible();
  await expect(page.getByText("Tenés que aceptar los términos para registrarte.")).toBeVisible();

  await page.getByLabel("Email").fill("ana@example.com");
  await page.getByLabel("Contraseña", { exact: true }).fill("1234");
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await expect(page.getByText("Ingresá un email válido.")).toHaveCount(0);
  await expect(page.getByText("La contraseña debe tener al menos 8 caracteres.")).toBeVisible();
  await expect(page.getByText("Revisá tu correo")).toHaveCount(0);
});

test("la contraseña se puede mostrar y ocultar", async ({ page }) => {
  test.skip(!(await emailLoginEnabled(page)), "El ingreso por email está apagado en este servidor.");

  await page.goto("/registro");
  const field = page.getByLabel("Contraseña", { exact: true });
  await expect(field).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Mostrar contraseña" }).click();
  await expect(field).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Ocultar contraseña" }).click();
  await expect(field).toHaveAttribute("type", "password");
});

test("recuperar la contraseña valida el email", async ({ page }) => {
  test.skip(!(await emailLoginEnabled(page)), "El ingreso por email está apagado en este servidor.");

  await page.goto("/recuperar");
  await expect(page.getByRole("heading", { name: "Recuperar contraseña", level: 1 })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.getByRole("button", { name: "Enviar enlace" }).click();
  await expect(page.getByText("Ingresá un email válido.")).toBeVisible();
  await page.getByRole("link", { name: "Volver a iniciar sesión" }).click();
  await expect(page).toHaveURL(/\/login/);
});

test("restablecer sin un enlace válido avisa que venció y ofrece pedir otro", async ({ page }) => {
  test.skip(!(await emailLoginEnabled(page)), "El ingreso por email está apagado en este servidor.");

  await page.goto("/restablecer");
  await expect(page.getByRole("heading", { name: "Elegí una contraseña nueva", level: 1 })).toBeVisible();
  await expect(page.getByText("El enlace venció")).toBeVisible();
  await page.getByRole("link", { name: "Pedir un enlace nuevo" }).click();
  await expect(page).toHaveURL(/\/recuperar$/);
});

test("las pantallas nuevas no se desbordan en el celular", async ({ page }) => {
  test.skip(!(await emailLoginEnabled(page)), "El ingreso por email está apagado en este servidor.");

  await page.setViewportSize({ width: 375, height: 800 });
  for (const ruta of ["/login", "/registro", "/recuperar", "/restablecer"]) {
    await page.goto(ruta);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${ruta} se desborda en 375 px`).toBe(false);
  }
});
