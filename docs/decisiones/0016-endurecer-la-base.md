# 0016: Endurecer la base tras el Security Advisor

Fecha: 2026-12-10. Estado: aceptada.

## Contexto
El Security Advisor de Supabase marcó 1 error y 22 avisos. Migración: `20261210120000_hardening.sql`; pruebas: `supabase/tests/database/hardening.test.sql`.

## Qué se cerró
- **Funciones de trigger** (`handle_new_user`, `profiles_check_cosmetics`, `review_votes_check`, `thread_replies_*`, `threads_before_insert`, `user_badges_clear_cosmetics`) y la `rls_auto_enable` de la plataforma: sin EXECUTE para visitantes ni usuarios. Solo las usan los triggers, que no lo necesitan.
- **`award_badges()`**: ya no la llaman los visitantes, solo quien tiene sesión. Efecto: ver un perfil público sin sesión ya no reparte insignias; se reparten cuando alguien con sesión entra a `/semana`, `/perfil` o a un perfil. La función es repetible y nunca quita nada.
- **Bucket `covers`**: la política de lectura pública permitía listar todos los archivos. Se reemplazó por una de lectura solo para admin y para el dueño de su carpeta (hace falta para borrar o reemplazar). Las imágenes siguen viéndose por URL pública.

## Qué se deja a propósito
- **Vista `weekly_winners` (error «Security Definer View»).** Es la única forma pública de ver conteos de votos y solo muestra semanas cerradas; `review_votes` es de lectura propia. Con `security_invoker` nadie vería los ganadores.
- **`is_admin()` ejecutable por todos.** Las políticas de lectura la usan, incluida la de visitantes; sin EXECUTE esas lecturas fallarían. Solo devuelve si el usuario actual es admin.
- **`award_badges()` para usuarios con sesión.** Es idempotente y solo reparte lo ya ganado.
- **Protección contra contraseñas filtradas:** es una función de plan de pago; con el plan gratuito queda sin activar. El mínimo de 8 caracteres sigue vigente.

Cada aviso aceptado se puede marcar como ignorado en el panel del Advisor con una nota que apunte a este ADR.
