import { expect, test } from "@playwright/test";

// Pruebas de humo de lo público. El inicio de sesión con GitHub no se automatiza
// (es un servicio externo): se prueba a mano con la lista del plan.

test("la portada carga y lleva a los juegos", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Ver los juegos" }).click();
  await expect(page).toHaveURL(/\/juegos$/);
  await expect(page.getByRole("heading", { name: "Juegos", level: 1 })).toBeVisible();
});

test("el buscador filtra y avisa si no hay resultados", async ({ page }) => {
  await page.goto("/juegos");
  await page.getByLabel("Buscar").fill("zzzz-no-existe");
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(page).toHaveURL(/q=zzzz-no-existe/);
  await expect(page.getByText(/No encontramos juegos|Todavía no hay juegos/)).toBeVisible();
});

test("el detalle de un juego muestra la sección de reseñas", async ({ page }) => {
  await page.goto("/juegos");
  const firstGame = page.locator("article a[href^='/juegos/']").first();
  test.skip((await firstGame.count()) === 0, "No hay juegos cargados todavía");

  await firstGame.click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Opiniones de la comunidad" })).toBeVisible();
  // Sin sesión se ofrece iniciar sesión para reseñar.
  await expect(page.getByRole("link", { name: "Iniciar sesión para reseñar" })).toBeVisible();
});

test("un juego que no existe muestra la página no encontrada", async ({ page }) => {
  await page.goto("/juegos/este-juego-no-existe");
  await expect(page.getByText(/no se encontr|not found|404/i).first()).toBeVisible();
});

test("el panel de administración pide iniciar sesión", async ({ page }) => {
  await page.goto("/admin/juegos");
  await expect(page).toHaveURL(/\/login/);
});

test("el sitemap lista las páginas públicas", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain("/juegos");
});

test("el footer ofrece enlaces de navegación y al código", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Juegos" })).toBeVisible();
  await expect(footer.getByRole("link", { name: "Código en GitHub" })).toHaveAttribute(
    "href",
    /github\.com\/ezequielfndz\/modern-rpg/,
  );
});

test("la portada invita a explorar las reseñas", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Explorar reseñas" }).click();
  await expect(page).toHaveURL(/\/juegos$/);
});

test("un perfil que no existe muestra la página no encontrada", async ({ page }) => {
  await page.goto("/u/usuario_que_no_existe");
  await expect(page.getByText(/no se encontr|not found|404/i).first()).toBeVisible();
});

test("un usuario con formato inválido muestra la página no encontrada", async ({ page }) => {
  await page.goto("/u/Mayusculas%20Raras");
  await expect(page.getByText(/no se encontr|not found|404/i).first()).toBeVisible();
});

test("la página de mi perfil pide iniciar sesión", async ({ page }) => {
  await page.goto("/perfil");
  await expect(page).toHaveURL(/\/login/);
});

test("mis aportes pide iniciar sesión", async ({ page }) => {
  await page.goto("/aportes");
  await expect(page).toHaveURL(/\/login/);
});

test("proponer un juego pide iniciar sesión", async ({ page }) => {
  await page.goto("/aportes/nuevo");
  await expect(page).toHaveURL(/\/login/);
});

test("editar una propuesta pide iniciar sesión", async ({ page }) => {
  await page.goto("/aportes/00000000-0000-4000-8000-000000000000/editar");
  await expect(page).toHaveURL(/\/login/);
});

test("la cola de propuestas del panel pide iniciar sesión", async ({ page }) => {
  await page.goto("/admin/propuestas");
  await expect(page).toHaveURL(/\/login/);
});

test("el panel de reportes pide iniciar sesión", async ({ page }) => {
  await page.goto("/admin/reportes");
  await expect(page).toHaveURL(/\/login/);
});

test("las reglas de la comunidad cargan con sus apartados", async ({ page }) => {
  await page.goto("/reglas");
  await expect(page.getByRole("heading", { name: "Reglas de la comunidad", level: 1 })).toBeVisible();
  for (const name of ["Portadas", "Reseñas y perfiles", "Propuestas de juegos", "Reseña de la semana", "Insignias y fondos", "Discusiones y sugerencias", "Reportes", "Qué pasa si no se cumplen"]) {
    await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
  }
});

test("el pie enlaza a las reglas y el sitemap las lista", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Reglas de la comunidad" })).toHaveAttribute(
    "href",
    "/reglas",
  );

  const sitemap = await request.get("/sitemap.xml");
  expect(await sitemap.text()).toContain("/reglas");
});

test("las discusiones cargan y se pueden filtrar por categoría", async ({ page }) => {
  await page.goto("/discusiones");
  await expect(page.getByRole("heading", { name: "Discusiones", level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Preguntas" }).click();
  await expect(page).toHaveURL(/categoria=pregunta/);
  await expect(page.getByRole("link", { name: "Preguntas" })).toHaveAttribute("aria-current", "page");
});

test("abrir una discusión sin sesión lleva a iniciar sesión y vuelve ahí", async ({ page }) => {
  await page.goto("/discusiones");
  await page.getByRole("link", { name: "Nueva discusión" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fdiscusiones%2Fnuevo/);
});

test("las sugerencias cargan y se pueden filtrar por estado", async ({ page }) => {
  await page.goto("/sugerencias");
  await expect(page.getByRole("heading", { name: "Sugerencias", level: 1 })).toBeVisible();
  const estados = page.getByRole("navigation", { name: "Estados" });
  await estados.getByRole("link", { name: "En estudio" }).click();
  await expect(page).toHaveURL(/estado=en_estudio/);
  await expect(estados.getByRole("link", { name: "En estudio" })).toHaveAttribute("aria-current", "page");
});

test("enviar una sugerencia sin sesión lleva a iniciar sesión y vuelve ahí", async ({ page }) => {
  await page.goto("/sugerencias");
  await page.getByRole("link", { name: "Nueva sugerencia" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fsugerencias%2Fnuevo/);
});

test("de las discusiones se llega a las sugerencias y de vuelta", async ({ page }) => {
  await page.goto("/discusiones");
  await page.getByRole("link", { name: "Ver las sugerencias" }).click();
  await expect(page).toHaveURL(/\/sugerencias$/);
  await page.getByRole("link", { name: "Ver las discusiones" }).click();
  await expect(page).toHaveURL(/\/discusiones$/);
});

test("un hilo que no existe da 404", async ({ page }) => {
  await page.goto("/discusiones/00000000-0000-4000-8000-000000000000");
  await expect(page.getByText(/no se encontr|not found|404/i).first()).toBeVisible();
  await page.goto("/discusiones/no-es-un-id");
  await expect(page.getByText(/no se encontr|not found|404/i).first()).toBeVisible();
});

test("mi perfil pide iniciar sesión y vuelve ahí", async ({ page }) => {
  await page.goto("/mi-perfil");
  await expect(page).toHaveURL(/\/login\?next=%2Fmi-perfil/);
});

test.describe("pantalla chica (375 px)", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  for (const ruta of ["/", "/juegos", "/reglas", "/login", "/privacidad", "/terminos", "/discusiones", "/sugerencias"]) {
    test(`${ruta} no se desborda a lo ancho`, async ({ page }) => {
      await page.goto(ruta);
      const sobra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sobra).toBeLessThanOrEqual(0);
    });
  }

  test("la cabecera mantiene logo y selector de tema visibles", async ({ page }) => {
    await page.goto("/");
    const cabecera = page.getByRole("banner");
    await expect(cabecera.getByRole("link", { name: "Modern RPG" })).toBeVisible();
    await expect(cabecera.getByRole("button", { name: /tema|claro|oscuro/i })).toBeVisible();
    await expect(cabecera.getByRole("link", { name: "Comunidad" })).toBeVisible();
  });
});

test("la cabecera ofrece Comunidad y lleva a las discusiones", async ({ page }) => {
  await page.goto("/");
  const cabecera = page.getByRole("banner");
  await expect(cabecera.getByRole("link", { name: "Comunidad" })).toHaveAttribute("href", "/discusiones");
  await cabecera.getByRole("link", { name: "Comunidad" }).click();
  await expect(page).toHaveURL(/\/discusiones$/);
  await expect(page.getByRole("heading", { name: "Discusiones", level: 1 })).toBeVisible();
});

test("la portada invita a conversar con la comunidad", async ({ page }) => {
  await page.goto("/");
  const banda = page.getByRole("region", { name: "Conversá con la comunidad" });
  await expect(banda).toBeVisible();
  await expect(banda.getByRole("link", { name: "Ir a las discusiones" })).toHaveAttribute("href", "/discusiones");
  await expect(banda.getByRole("link", { name: "Ver las sugerencias" })).toHaveAttribute("href", "/sugerencias");
});

test("el pie enlaza a discusiones y sugerencias, y el sitemap las lista", async ({ page, request }) => {
  await page.goto("/");
  const pie = page.getByRole("contentinfo");
  await expect(pie.getByRole("link", { name: "Discusiones" })).toHaveAttribute("href", "/discusiones");
  await expect(pie.getByRole("link", { name: "Sugerencias" })).toHaveAttribute("href", "/sugerencias");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/discusiones");
  expect(sitemap).toContain("/sugerencias");
  expect(sitemap).not.toContain("/nuevo");
});

test("las listas de discusiones y sugerencias se pueden indexar", async ({ page }) => {
  for (const ruta of ["/discusiones", "/sugerencias"]) {
    await page.goto(ruta);
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  }
});

test("reglas, privacidad y términos hablan de lo que se publica en las discusiones", async ({ page }) => {
  await page.goto("/reglas");
  await expect(page.getByText("mensajes privados").first()).toBeVisible();
  await page.goto("/privacidad");
  await expect(page.getByText(/discusiones, sugerencias y respuestas/i).first()).toBeVisible();
  await page.goto("/terminos");
  await expect(page.getByText(/discusiones, sugerencias y respuestas/i).first()).toBeVisible();
});

test("la página de la semana carga con sus dos apartados", async ({ page }) => {
  await page.goto("/semana");
  await expect(page.getByRole("heading", { name: "Reseña de la semana", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Esta semana", level: 2 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ganadoras anteriores", level: 2 })).toBeVisible();
});

test("el sitemap lista la página de la semana", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(await sitemap.text()).toContain("/semana");
});

test("la portada invita a proponer un juego", async ({ page }) => {
  await page.goto("/");
  const banda = page.getByRole("region", { name: "¿Falta tu juego favorito?" });
  await expect(banda).toBeVisible();
  await expect(banda.getByRole("link", { name: "Proponer un juego" })).toHaveAttribute("href", "/aportes/nuevo");
});

test("la portada tiene el apartado de la reseña de la semana", async ({ page }) => {
  await page.goto("/");
  const apartado = page.getByRole("region", { name: "Reseña de la semana" });
  await expect(apartado).toBeVisible();
  await expect(apartado.getByRole("link", { name: /votar esta semana/i })).toHaveAttribute("href", "/semana");
});

test("la tarjeta de la portada y el pie llevan a la página de la semana", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Votar esta semana" }).first()).toHaveAttribute("href", "/semana");
  await expect(
    page.getByRole("navigation", { name: "Pie de página" }).getByRole("link", { name: "Reseña de la semana" }),
  ).toHaveAttribute("href", "/semana");
});

test("la pantalla de acceso ofrece GitHub", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Continuar con GitHub" })).toBeVisible();
});

test("la política de privacidad carga con sus apartados", async ({ page }) => {
  await page.goto("/privacidad");
  await expect(page.getByRole("heading", { name: "Política de privacidad", level: 1 })).toBeVisible();
  for (const name of [
    "Qué datos guardamos",
    "Para qué los usamos",
    "Con quién los compartimos",
    "Tus derechos",
    "Datos de Google",
  ]) {
    await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
  }
});

test("los términos del servicio cargan con sus apartados", async ({ page }) => {
  await page.goto("/terminos");
  await expect(page.getByRole("heading", { name: "Términos del servicio", level: 1 })).toBeVisible();
  for (const name of ["Tu cuenta", "Lo que publicás", "Moderación", "Sin garantías", "Contacto"]) {
    await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
  }
});

test("el pie enlaza a privacidad y términos, y el sitemap los lista", async ({ page, request }) => {
  await page.goto("/");
  const pie = page.getByRole("contentinfo");
  await expect(pie.getByRole("link", { name: "Política de privacidad" })).toHaveAttribute("href", "/privacidad");
  await expect(pie.getByRole("link", { name: "Términos del servicio" })).toHaveAttribute("href", "/terminos");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/privacidad");
  expect(sitemap).toContain("/terminos");
});
