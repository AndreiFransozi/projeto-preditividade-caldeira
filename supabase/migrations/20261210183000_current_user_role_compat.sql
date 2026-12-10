-- Aplicada no Supabase em 2026-12-10.
-- Compatibilidade com código/migrações que usam current_user_role().
create or replace function public.current_user_role()
returns text language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = (select auth.uid()) $$;
revoke execute on function public.current_user_role() from public, anon;
grant execute on function public.current_user_role() to authenticated;
