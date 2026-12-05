# Dar y quitar insignias manuales

Las insignias manuales (hoy solo **Beta tester**) no las calcula el sitio: las das vos desde el **SQL Editor** de Supabase (proyecto Modern RPG). Desde el sitio nadie puede darse una, ni siquiera un administrador.

## Dar «Beta tester»
Reemplazá los usuarios (los que aparecen en `/u/<usuario>`):

```sql
insert into public.user_badges (user_id, badge_slug)
select id, 'beta_tester'
from public.profiles
where username in ('usuario1', 'usuario2')
on conflict do nothing;
```

La persona la ve en su perfil la próxima vez que lo abra, y desde `/perfil` puede destacarla y usar el fondo «Plano» que desbloquea.

## Quitarla
```sql
delete from public.user_badges
where badge_slug = 'beta_tester'
  and user_id = (select id from public.profiles where username = 'usuario1');
```
Si la tenía destacada o usaba su fondo, el perfil vuelve solo a «sin insignia» y al fondo estándar.

## Ver quiénes la tienen
```sql
select p.username, ub.earned_at
from public.user_badges ub
join public.profiles p on p.id = ub.user_id
where ub.badge_slug = 'beta_tester'
order by ub.earned_at;
```

Para sumar otra insignia manual más adelante: se agrega una fila en `badges` con `manual = true` (nombre, descripción, fondo opcional y un `sort` nuevo), se dibuja su ícono y se da con el mismo `insert`.
