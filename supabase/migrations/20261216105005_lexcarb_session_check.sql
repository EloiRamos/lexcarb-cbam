create schema lexcarb_private;
revoke all on schema lexcarb_private from public, anon, authenticated;
grant usage on schema lexcarb_private to service_role;

create function lexcarb_private.session_is_live(p_session_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.sessions s
    where s.id = p_session_id
      and s.user_id = p_user_id
      and (s.not_after is null or s.not_after > pg_catalog.now())
  );
$$;

revoke all on function lexcarb_private.session_is_live(uuid, uuid)
  from public, anon, authenticated, service_role;
grant execute on function lexcarb_private.session_is_live(uuid, uuid) to service_role;

create function public.lexcarb_session_is_live(p_session_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select lexcarb_private.session_is_live(p_session_id, p_user_id);
$$;

revoke all on function public.lexcarb_session_is_live(uuid, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.lexcarb_session_is_live(uuid, uuid) to service_role;
