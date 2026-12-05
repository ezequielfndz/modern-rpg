-- Insignias manuales: las da el administrador, no las calcula award_badges().
-- La primera es "Beta tester", para quienes entraron antes y ayudaron a probar el sitio.
alter table public.badges
  add column manual boolean not null default false;

insert into public.badges (slug, name, description, background, sort, manual) values
  ('beta_tester', 'Beta tester', 'Probaste Modern RPG antes que nadie y ayudaste a mejorarlo.', 'plano', 8, true);

-- Si una insignia se quita (por ejemplo una manual), el perfil deja de mostrarla y vuelve al fondo
-- estándar si ese fondo era el que desbloqueaba. Así nunca queda algo elegido que ya no es de la persona.
create function public.user_badges_clear_cosmetics()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
    set featured_badge = null
    where id = old.user_id and featured_badge = old.badge_slug;

  update public.profiles
    set background = 'pergamino'
    where id = old.user_id
      and background = (select b.background from public.badges b where b.slug = old.badge_slug);

  return old;
end;
$$;

create trigger user_badges_clear_cosmetics_after_delete
  after delete on public.user_badges
  for each row execute function public.user_badges_clear_cosmetics();
