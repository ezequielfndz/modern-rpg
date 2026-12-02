# Modern RPG: giro a comunidad (fases 4 a 10)

Fecha: 2026-11-30. Estado: aprobado por Ezequiel el 2026-12-01. Continúa el [diseño original](2026-11-29-rpg-resenas-design.md); donde se contradicen, manda este documento.

## 1. Intención

Modern RPG nació como un sitio donde Ezequiel reseña juegos RPG y los visitantes opinan. Las ideas que Ezequiel sumó (30/11) lo convierten en una **comunidad**: cualquiera con cuenta aporta juegos y reseñas, la comunidad elige cada semana la mejor reseña, y cada persona tiene un perfil que puede personalizar. El motivo sigue siendo el de siempre: que el sitio mueva a la gente a hablar de RPG y que en el portafolio se vea tanto el trabajo técnico como su hobby.

## 2. Qué no cambia
- Las reseñas de Ezequiel siguen siendo la **reseña del editor** de cada juego: ancla del sitio y de su hobby (decisión de Ezequiel).
- Stack, identidad "Grimorio", RLS como regla de seguridad, método (tests primero, todo documentado).
- Las trivias se **posponen** (Ezequiel quiere pensar sus reglas de puntos); las guías salen del camino por ahora.

## 3. Objetivos, no objetivos y anti-objetivos
**Objetivos**
- Que cualquier persona con cuenta pueda aportar contenido sin que el sitio se llene de basura.
- Una competencia semanal simple y justa que dé una razón para volver cada semana.
- Perfiles con identidad y recompensas cosméticas.

**No objetivos (por ahora)**
- Mensajería privada, seguidores, notificaciones por correo.
- Premios con valor económico.
- Importar catálogos de una API de videojuegos.

**Anti-objetivos (sería un fracaso aunque funcione)**
- Contenido con derechos de autor, ofensivo o spam publicado bajo el dominio sin que nadie lo pueda revisar ni reportar.
- Una competencia que se gana con cuentas falsas.
- Un sitio vacío: la comunidad empieza con pocas personas, así que debe verse bien con poco contenido.

## 4. Decisiones ya tomadas por Ezequiel
1. Los usuarios con cuenta pueden subir juegos y portadas.
2. **Una ganadora global por semana**: compite con todas las reseñas de esa semana y la ganadora queda fija como la mejor (reseña destacada).
3. Las reglas serán flexibles, no estrictas.
4. Habrá discusiones y sugerencias.
5. Perfil sencillo pero personalizable; las ganadoras reciben recompensas (insignias, fondos).
6. La puntuación se muestra solo como número (sin "/10"); el perfil lista las reseñas propias y cada reseña propia tiene un botón "Editar reseña". (Ya hecho en la Tarea 10.)
7. Posibles secciones extra en la reseña (fotos, personajes, secretos): en estudio, no comprometidas.
8. (2026-12-02) Una persona puede tener varias propuestas de juego a la vez. Todo juego y toda portada pasa por aprobación de Ezequiel o de otro admin a cargo. Las portadas no pueden ser ilegales, sexualizadas ni de tono subido; las reglas completas se acuerdan antes de abrir la fase 5.
9. (2026-12-02) Si se rechaza un aporte, se le muestra a la persona el motivo.

## 5. Mis decisiones (marcadas para que las revises)
- **Moderación primero.** Todo juego que proponga un usuario queda **pendiente** hasta que Ezequiel lo apruebe en el panel. Hay un botón "Reportar" en juegos y reseñas, y una página de reglas de la comunidad. Motivo: derechos de las portadas, duplicados y spam.
- **Portadas de usuarios:** solo imágenes JPG, PNG o WebP de hasta 5 MB, subidas a una carpeta propia de cada persona; al proponer el juego se confirma que se tiene derecho a usarla. Ezequiel puede reemplazarla o rechazarla.
- **Semana = lunes a domingo**, en hora de Argentina (America/Argentina/Buenos_Aires).
- **Reglas de votación:** hace falta sesión; un voto por persona y por semana; no se puede votar la propia reseña; solo compiten las reseñas escritas esa semana. Opcional, a decidir luego: una antigüedad mínima de cuenta.
- **Desempate:** gana la reseña más antigua. **Sin votos** no hay ganadora esa semana.
- **Cierre de la semana sin tareas programadas:** la primera visita después del domingo dispara el cierre de forma segura y repetible (si ya está cerrado, no hace nada). Así no hay dependencia de cron en el plan gratuito.
- **Reseña destacada:** la ganadora de la última semana cerrada se muestra en la portada y queda marcada como destacada en la página de su juego.
- **Recompensas cosméticas:** el catálogo de insignias y fondos lo define Ezequiel; ganar una semana otorga una insignia; los fondos se desbloquean por logros.

## 6. Enfoques considerados para la competencia
- **A. Cierre manual por el admin.** Simple, pero depende de que Ezequiel se acuerde cada semana.
- **B. Tarea programada (cron).** Automática, pero el plan gratuito limita la frecuencia y agrega una pieza más que puede fallar sin que se note.
- **C. Cierre al visitar (elegido).** Se resuelve solo, es repetible y no necesita infraestructura extra. Costo: la primera visita de la semana hace un trabajo chico extra.

## 7. Hoja de ruta
- **Fase 3 (cierre):** datos de ejemplo, pruebas de humo, botón "Editar reseña", puntuación como número. (Tarea 10.)
- **Fase 4: perfiles.** Perfil público (`/u/...`) con nombre editable, descripción y la lista de reseñas propias con enlace a cada juego; favoritos por categoría (las categorías se definen en esta fase).
- **Fase 5: aportes de la comunidad.** Proponer juegos y portadas, panel de moderación (aprobar, rechazar, editar), reportes y página de reglas.
- **Fase 6: reseña de la semana.** Votos, cierre semanal, reseña destacada en la portada.
- **Fase 7: insignias y personalización.** Catálogo, asignación al ganar, fondos y marcos en el perfil.
- **Fase 8: discusiones y sugerencias.** Hilos con moderación y reportes.
- **Fase 9: trivias.** Más adelante, cuando Ezequiel defina las reglas de puntos.
- **Fase 10: pulido final.** SEO, accesibilidad, rendimiento, README final, entrada en el portafolio.

## 8. Cambios previstos en los datos (a detallar en cada fase)
- `profiles`: descripción, fondo e insignia elegidos.
- `games`: estado (`pending`, `published`, `rejected`), quién lo propuso y cuándo; la lectura pública solo ve `published`.
- Nuevas tablas: `review_votes` (una por persona y semana), `weekly_winners` (una fila por semana), `reports`, `badges` y `user_badges`, y en la fase 8 `threads` y `posts`.
- Almacenamiento: las portadas de usuarios van a una carpeta por persona, con permisos que solo dejan escribir en la propia.

## 9. Riesgos
- **Carga de moderación** sobre una sola persona. Mitigación: aprobar antes de publicar, reportes, y pocas superficies de contenido libre al principio.
- **Votos falsos.** Mitigación: sesión con GitHub, un voto por semana, no votar lo propio; antigüedad mínima si hace falta.
- **Derechos de las imágenes.** Mitigación: aprobación previa, declaración al subir, posibilidad de retirar.
- **Alcance.** Son siete fases; cada una termina con algo publicado y se reevalúa al terminar.

## 10. Lo que queda para quien construya
Nombres exactos de tablas y columnas, textos de las reglas de la comunidad, diseño visual del perfil y de las insignias, y los límites de longitud de cada campo nuevo.
