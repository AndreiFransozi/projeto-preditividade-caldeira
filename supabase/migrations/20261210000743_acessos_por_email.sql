-- Aplicada no Supabase em 2026-12-10.
-- Equipe SafeLife: o papel (ceo/dev) é definido por e-mail na tabela acessos_por_email,
-- editada só pelo painel do Supabase (Table Editor).

create table if not exists public.acessos_por_email (
  email text primary key check (email = lower(trim(email))),
  role text not null check (role in ('ceo','dev','profissional')),
  observacao text,
  created_at timestamptz not null default now()
);
alter table public.acessos_por_email enable row level security;
-- Sem políticas: só dá para editar pelo painel do Supabase (ou SQL), nunca pelo site.

-- Aplica o papel aos perfis existentes quando a tabela muda
create or replace function public.sincronizar_acesso_por_email()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op in ('UPDATE','DELETE') then
    update public.profiles p set role = 'profissional', updated_at = now()
    from auth.users u
    where u.id = p.id and lower(u.email) = old.email;
  end if;
  if tg_op in ('INSERT','UPDATE') then
    update public.profiles p set role = new.role, updated_at = now()
    from auth.users u
    where u.id = p.id and lower(u.email) = new.email;
  end if;
  return null;
end;
$$;
revoke execute on function public.sincronizar_acesso_por_email() from public, anon, authenticated;

drop trigger if exists sincronizar_acesso_por_email on public.acessos_por_email;
create trigger sincronizar_acesso_por_email
  after insert or update or delete on public.acessos_por_email
  for each row execute function public.sincronizar_acesso_por_email();

-- Novos cadastros já entram com o papel configurado
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, phone, company, company_name, position, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email,
    new.raw_user_meta_data ->> 'phone',
    new.raw_user_meta_data ->> 'company',
    coalesce(new.raw_user_meta_data ->> 'company_name', new.raw_user_meta_data ->> 'company'),
    new.raw_user_meta_data ->> 'position',
    coalesce(
      (select a.role from public.acessos_por_email a where a.email = lower(new.email)),
      'profissional'
    )
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

insert into public.acessos_por_email (email, role, observacao)
values ('andreifransozi14@gmail.com', 'dev', 'Desenvolvedor do projeto')
on conflict (email) do update set role = excluded.role;
