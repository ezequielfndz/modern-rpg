# Sitio de reseñas de juegos RPG: diseño

Fecha: 2026-11-29
Estado: borrador para aprobación

> Convención de este documento: lo que dijo Ezequiel va como decisión suya. Lo que propuse yo va marcado **[mi decisión]** y se puede cambiar.

## 1. Intención y por qué

Ezequiel quiere convertir su proyecto actual (BlogDeCafé, un generador de sitio estático) en un **sitio de nicho sobre juegos RPG**, su género favorito. El tema de café ya no le interesa.

El sitio cumple dos funciones:

1. **Pieza de portafolio de desarrollo.** Tiene que mostrar trabajo real: frontend cuidado, base de datos, autenticación, un CRUD completo, deploy en Vercel y documentación.
2. **Mostrar su hobby.** Además de lo técnico, que se note que es jugador y que tiene criterio.

Éxito: alguien que abra el sitio desde el portafolio entiende en un minuto que (a) hay opinión y pasión por los RPG, (b) funciona de verdad con usuarios y datos reales, y (c) el código y la documentación están ordenados.

## 2. Qué es el sitio

- **Reseñas de juegos RPG**, escritas por Ezequiel.
- **Reseñas y puntuaciones de visitantes** sobre el juego que están viendo.
- **Guías** (fase posterior).
- **Trivias** de RPG (fase posterior).
- **Perfiles de usuario** donde cada persona categoriza sus juegos favoritos (fase posterior, ya pedida por Ezequiel para "en un futuro").

## 3. Objetivos, no objetivos y antiobjetivos

**Objetivos**
- Sitio publicado en Vercel, con dominio de Vercel al inicio.
- Registro e inicio de sesión de usuarios.
- Un CRUD completo y visible (ver sección 6).
- Interfaz con identidad propia, construida con librerías de componentes React.
- Todo documentado: README, roadmap y registro de decisiones.

**No objetivos (por ahora)**
- App móvil nativa.
- Foros, chat, mensajes privados o seguimiento entre usuarios.
- Monetización o publicidad.
- Moderación avanzada con colas y reportes automáticos **[mi decisión]**.

**Antiobjetivos (aunque "funcione", sería un fracaso)**
- Que parezca una plantilla genérica de portafolio, o que mezcle las cinco librerías de UI sin criterio y quede inconsistente.
- Quedarse a medias: un sitio con muchas secciones vacías. Es preferible menos secciones, bien terminadas.
- Subir imágenes o contenido de terceros sin respetar derechos (ver sección 7).

## 4. Restricciones

- Stack ya manejado por Ezequiel: Next.js, Tailwind, Supabase, PostgreSQL, RLS, Git/GitHub, Vercel.
- Costo cero o casi cero: planes gratuitos de Vercel y Supabase.
- Idioma de la interfaz y del contenido: español.
- TypeScript: Ezequiel tiene conocimientos básicos. **[mi decisión]** usarlo, porque es el estándar de shadcn y de Next, y suma al portafolio.
- Accesibilidad básica (teclado, contraste, texto alternativo), como ya tenía el sitio de café.

## 5. Enfoques considerados

| | Enfoque | Qué implica | Resultado |
|---|---|---|---|
| **A** | **Next.js + Supabase + Tailwind/shadcn en Vercel** | Login y base de datos gestionados por Supabase; permisos con RLS; UI con librerías React | **Elegido por Ezequiel** |
| B | Mantener el generador estático y sumar funciones serverless | Reutiliza `build.js`, pero login y formularios van a mano y las librerías React casi no se usan | Descartado: va contra el motivo de elegir las librerías |
| C | Nuxt (Vue) + Supabase | El stack que mejor domina | Descartado: la mayoría de las librerías elegidas son React |

Del proyecto actual se reutilizan **ideas**, no código: filtros y búsqueda con la búsqueda en la URL, modo claro/oscuro, JSON-LD y sitemap para SEO, validación de formularios, botón de volver arriba, README orientado a tareas. El contenido de café se descarta.

## 6. Diseño

### 6.1 Roles y permisos (propuesta de Ezequiel, afinada)

- **Visitante sin cuenta:** lee reseñas y guías; juega trivias.
- **Usuario registrado:** escribe una reseña y una puntuación por juego, edita y borra solo lo suyo. Más adelante, perfil con juegos favoritos.
- **Admin (solo Ezequiel):** CRUD completo de juegos, guías y trivias; puede borrar cualquier reseña.

La regla se aplica en la base de datos con **RLS de Supabase**, no solo en la interfaz. **[mi decisión]** El rol admin se guarda en una tabla de perfiles, no en el navegador.

### 6.2 El CRUD que se ve

El CRUD "mostrable" es el **panel de administración** de Ezequiel (juegos, guías, trivias) más las reseñas de usuarios (cada uno crea, lee, edita y borra la suya). Así se ven las dos caras: la del administrador y la del usuario con permisos limitados.

### 6.3 Modelo de datos (boceto) **[mi decisión]**

- `profiles`: id (= usuario de Supabase), nombre visible, avatar, rol.
- `games`: título, slug, estudio, año de salida, plataformas, géneros, imagen de portada, reseña de Ezequiel, puntuación de Ezequiel.
- `reviews`: id, game_id, user_id, puntuación, texto, fechas. Una por usuario y juego.
- `guides`: título, slug, game_id, contenido, estado (borrador/publicada).
- `trivias`, `trivia_questions`, `trivia_options`, `trivia_attempts`: trivias con preguntas, opciones y resultados.
- `favorites`: user_id, game_id, categoría (fase 6).

### 6.4 UI

- **Base:** shadcn/ui con Tailwind. **[mi decisión]**
- **Animación y bloques:** una o dos de las librerías (Animate UI y Forge UI son las que mejor encajan por apoyarse en shadcn). Uiverse para detalles sueltos. Vengeance UI se evalúa pieza por pieza. UI Lora queda descartada por estar orientada a React Native. **[mi decisión]** Antes de instalar nada, se revisa cada librería en su sitio.
- **Identidad visual:** tema oscuro por defecto, con estética de RPG, a definir en la fase 1. La identidad (paleta, tipografía, logo) la elige Ezequiel viendo opciones.

## 7. Riesgos y puntos delicados

- **Imágenes de portada de juegos:** son material con derechos. **[mi decisión]** Usar una API pública de datos de videojuegos (por ejemplo RAWG o IGDB, a verificar condiciones y atribución) o imágenes propias de Ezequiel (capturas suyas); decidirlo en la fase 2.
- **Contenido generado por usuarios:** hace falta validar y limpiar el texto (evitar HTML malicioso) y que el admin pueda borrar cualquier cosa.
- **Spam de registro:** el acceso principal es con GitHub y Google (ver sección 10), que reduce las cuentas falsas; más los límites propios de Supabase. Nada más complejo por ahora.

## 8. Roadmap por fases **[mi decisión]**

Cada fase termina con algo publicado y funcionando.

0. **Base y documentación:** repositorio nuevo, README, `ROADMAP.md`, registro de decisiones, proyecto en Supabase y en Vercel.
1. **Esqueleto y estilo:** Next.js + Tailwind + shadcn, identidad visual, layout, modo oscuro. **Primer deploy en Vercel** con una portada.
2. **Juegos y panel admin:** tabla `games`, páginas públicas de juego, login de admin, CRUD de juegos. Decidir fuente de imágenes.
3. **Cuentas y reseñas de usuarios:** registro, login, reseñas y puntuaciones con RLS, promedio por juego.
4. **Guías:** CRUD de guías y páginas públicas.
5. **Trivias:** trivias jugables y resultados.
6. **Perfiles y favoritos:** perfil público, juegos favoritos por categoría.
7. **Pulido final:** SEO, accesibilidad, rendimiento, README final y entrada en el portafolio.

## 9. Documentación del proyecto

- `README.md`: qué es, cómo correrlo, stack, capturas.
- `docs/ROADMAP.md`: estado de cada fase.
- `docs/decisiones/`: una nota breve por decisión técnica importante (por qué Next, por qué RLS, qué librerías se usaron y cuáles no).
- `docs/superpowers/specs/`: este documento y los de futuras fases.

## 10. Decisiones tomadas tras la revisión del diseño **[mi decisión]**

Un revisor externo leyó este documento y señaló cinco puntos. Los resolví así:

1. **Alcance del plan.** El primer plan de construcción cubre en detalle las **fases 0 a 3** (base, estilo, juegos con panel admin, y cuentas con reseñas), que es lo que sostiene el objetivo de portafolio. Las fases 4 a 7 quedan en el roadmap y cada una recibe su propio diseño corto cuando llegue su turno (por ejemplo, las reglas de puntaje de las trivias y las categorías de favoritos se definen entonces).
2. **Dónde vive el proyecto.** Se crea un **repositorio nuevo**, con proyecto propio en Vercel, y se traen a él este documento y la carpeta `docs/`. El repo de BlogDeCafé se deja como está, sin tocarlo. Ezequiel elige el nombre del repo.
3. **Contenido real.** Ezequiel escribe sus propias reseñas. Mientras tanto, el plan incluye datos de ejemplo **claramente marcados como provisorios**. Los juegos se cargan a mano desde el panel admin (con portada que sube Ezequiel a Supabase Storage). Importar desde una API de videojuegos queda como mejora opcional, después de revisar sus condiciones y la atribución.
4. **Comentarios.** Quedan **fuera** de las fases 0 a 3. La interacción pedida es reseñar y puntuar. Los comentarios se evalúan más adelante, si hace falta, y entrarían solo sobre reseñas de usuarios.
5. **Inicio de sesión.** Acceso con **GitHub y Google** desde el comienzo. Email y contraseña se agregan solo cuando haya un servicio de correo propio configurado, porque el envío integrado de Supabase tiene límites muy bajos y haría fallar registros reales. No se configura correo con dominio propio en esta etapa.

## 11. Qué queda para quien construya

- Nombre y marca del sitio.
- Paleta, tipografía y logo.
- Selección concreta de componentes de cada librería.
- Esquema SQL definitivo y políticas RLS exactas.
- Estructura de carpetas y de rutas de Next.
- Textos de interfaz.
