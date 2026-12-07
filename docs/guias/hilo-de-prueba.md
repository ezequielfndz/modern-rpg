# Crear un hilo de prueba (solo hasta que exista el formulario)

En el **SQL Editor** de Supabase (local con `npx supabase start`, o el proyecto Modern RPG). Reemplazá `tu_usuario`:

```sql
insert into public.threads (author_id, kind, category, title, body, spoiler)
select id, 'discusion', 'guia', 'Guía para empezar', 'Un texto de prueba con más de diez caracteres.', false
from public.profiles where username = 'tu_usuario';

insert into public.thread_replies (thread_id, author_id, body, spoiler)
select t.id, p.id, 'Una respuesta con spoilers.', true
from public.threads t, public.profiles p
where t.title = 'Guía para empezar' and p.username = 'tu_usuario';
```

Para borrarlo: `delete from public.threads where title = 'Guía para empezar';`
