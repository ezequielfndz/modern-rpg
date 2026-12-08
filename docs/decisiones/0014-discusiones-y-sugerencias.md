# 0014: Discusiones y sugerencias

Fecha: 2026-12-08. Estado: aceptada.

## Contexto
Lo central de Modern RPG son las reseñas, pero la comunidad también necesita un lugar donde preguntar, compartir consejos y guías, debatir y proponer mejoras del sitio. Había que sumarlo sin cargar la moderación: una sola persona administra el sitio.

## Decisiones
- **Una sola tabla de hilos para dos usos.** `threads` guarda discusiones y sugerencias (`kind`), y `thread_replies` las respuestas. El detalle siempre vive en `/discusiones/<id>`. Una restricción (`threads_kind_shape`) fija la forma de cada tipo: la discusión lleva categoría (General, Preguntas, Guías y consejos) y puede apuntar a un juego publicado; la sugerencia no lleva ni categoría ni juego y tiene un estado.
- **Los estados de una sugerencia son Pendiente, En estudio, Hecha y Descartada.** Entra siempre como Pendiente (lo fuerza la base) y solo la administración lo cambia, desde la lista. Se muestra con texto y símbolo, no solo con color.
- **Los topes viven en la base, no en la interfaz:** hasta 3 hilos y 20 respuestas por persona cada 24 horas (`TH001` y `TH002`). También `TH003` (hilo cerrado, oculto o inexistente) y `TH004` (juego no publicado). Un trigger no se puede saltear desde el cliente y la interfaz solo traduce el código a un mensaje claro.
- **Moderar es reversible.** Ocultar y cerrar son columnas (`hidden`, `closed`), no borrados. Un hilo oculto da «no encontrado» al público y sus respuestas desaparecen con él; una respuesta oculta desaparece y deja de contar. Solo la administración puede cambiar esas columnas (RLS más permisos por columna); quien escribió puede borrar lo suyo. No hay confirmación para ocultar o cerrar, sí para borrar.
- **Los reportes ya existentes cubren hilos y respuestas.** `target_type` suma `thread` y `reply`, y `reports_check_target()` evita reportar lo que no se ve. Moderar se hace desde el mismo panel `/admin/reportes` y desde la página del hilo.
- **Spoilers: cortesía, no secreto.** Quien publica tilda «Contiene spoilers» y el texto queda tapado (fuera del DOM y de los lectores de pantalla) hasta que alguien lo pide. El título nunca los lleva. Aun así el texto viaja en la respuesta del servidor: es para que nadie se lleve un spoiler sin querer, no para guardarlo.
- **Texto plano, sin enlaces clickeables y sin mensajes privados.** Menos superficie de spam y menos que moderar: todo se conversa a la vista.
- **Insignia «Voz de la comunidad» y fondo «Taberna».** Se gana con una discusión visible propia y cinco respuestas visibles en discusiones visibles *de otras personas*. No cuentan las sugerencias, lo oculto ni responderse a uno mismo (con el tope de 20 respuestas por día, alguien podría ganarla hablando solo en una tarde). Como el resto de las insignias, se guarda y no se pierde si después se oculta el hilo.
- **Indexación:** las listas `/discusiones` y `/sugerencias` se pueden indexar y están en el sitemap; los hilos y los formularios siguen con `noindex`.

## Qué se descartó
- **Mensajes privados:** duplican la moderación (hay que revisar lo que nadie ve) y no hacían falta para el objetivo.
- **Foro por juego creado automáticamente:** una discusión puede apuntar a un juego y se ve en su ficha; no hacen falta secciones aparte.
- **Respuestas anidadas, «me gusta» y formato enriquecido:** más interfaz y más cosas que revisar; se pueden sumar si hace falta.
- **Topes en la aplicación:** se podían saltear llamando a la API directamente.
- **Avisos por email:** se evalúan junto con el registro por email.

## Cómo se verifica
- pgTAP (`npx supabase test db`): `rls_threads.test.sql` (lectura, creación, topes, cierre, ocultar, borrar y estados), `rls_reports_threads.test.sql` (reportar hilos y respuestas) y `rls_badge_voz.test.sql` (la regla de la insignia, repetible y sin quitar nada).
- Vitest: `src/lib/threads` (esquemas, consultas, acciones, moderación y estado), los componentes de `src/components/threads`, las páginas de reglas, privacidad y términos, y el contraste del fondo Taberna.
- e2e: listas con filtros, abrir una discusión sin sesión, hilo inexistente, invitaciones en la cabecera, la portada y el pie, y 375 px sin desborde.
- Prueba manual con dos cuentas (administradora y normal): publicar, responder, spoilers, borrar, reportar, ocultar, cerrar y cambiar el estado de una sugerencia.
