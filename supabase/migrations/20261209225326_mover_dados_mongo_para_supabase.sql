-- Aplicada no Supabase em 2026-12-09. Substitui as coleções do MongoDB.

-- Papéis de usuário (usados por lib/auth/roles.ts, middleware e /admin)
alter table public.profiles
  add column if not exists role text not null default 'profissional'
    check (role in ('ceo','dev','profissional')),
  add column if not exists company_name text;

update public.profiles set company_name = company where company_name is null;

create or replace function public.is_elevated()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('ceo','dev')
  );
$$;

create or replace function public.set_user_role(target_user_id uuid, target_role text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_elevated() then
    raise exception 'Apenas CEO ou desenvolvedor pode alterar níveis de acesso.';
  end if;
  if target_role not in ('ceo','dev','profissional') then
    raise exception 'Nível de acesso inválido.';
  end if;
  update public.profiles set role = target_role, updated_at = now() where id = target_user_id;
end;
$$;

revoke execute on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;
grant execute on function public.is_elevated() to authenticated;

-- O usuário não pode trocar o próprio papel pelo update direto
create or replace function public.proteger_role()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.role is distinct from old.role and not public.is_elevated()
     and current_setting('role', true) = 'authenticated' then
    new.role := old.role;
  end if;
  return new;
end;
$$;
drop trigger if exists proteger_role on public.profiles;
create trigger proteger_role before update on public.profiles
  for each row execute function public.proteger_role();

create policy profiles_select_elevated on public.profiles
  for select to authenticated using (public.is_elevated());

-- Caldeiras: campos extras que existiam no Mongo + leitura por CEO/dev
alter table public.caldeiras
  add column if not exists local text,
  add column if not exists ano_fabricacao integer;

create policy caldeiras_select_elevated on public.caldeiras
  for select to authenticated using (public.is_elevated());

-- Regiões da caldeira (antes: coleção caldeira_regioes)
create table if not exists public.caldeira_regioes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  caldeira_id uuid not null references public.caldeiras(id) on delete cascade,
  code text not null,
  name text not null,
  class smallint not null check (class between 1 and 4),
  measured_thickness numeric,
  min_thickness numeric,
  wear_rate numeric,
  remaining_life_years numeric,
  last_inspection_at date,
  notes text,
  conduct text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (caldeira_id, code)
);
create index if not exists idx_caldeira_regioes_owner on public.caldeira_regioes(owner_id);
alter table public.caldeira_regioes enable row level security;
create policy caldeira_regioes_owner on public.caldeira_regioes
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy caldeira_regioes_select_elevated on public.caldeira_regioes
  for select to authenticated using (public.is_elevated());
create trigger set_caldeira_regioes_updated_at before update on public.caldeira_regioes
  for each row execute function public.set_updated_at();

-- Leituras (antes: coleção caldeira_logs) -> tabela leituras existente
alter table public.leituras
  add column if not exists owner_id uuid references auth.users(id) on delete cascade,
  add column if not exists registrado_por uuid references auth.users(id),
  add column if not exists risco_falha numeric;
alter table public.leituras drop constraint if exists leituras_status_check;
alter table public.leituras add constraint leituras_status_check
  check (status in ('normal','atencao','alarme','desligada'));
create index if not exists idx_leituras_caldeira_data on public.leituras(caldeira_id, created_at desc);
create policy leituras_select_elevated on public.leituras
  for select to authenticated using (public.is_elevated());

-- Preferências de tabela (antes: coleção user_table_preferences)
create table if not exists public.user_table_preferences (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  view_key text not null,
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, view_key)
);
alter table public.user_table_preferences enable row level security;
create policy user_table_preferences_owner on public.user_table_preferences
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Funções internas não podem ser chamadas pela API
revoke execute on function public.proteger_role() from public, anon, authenticated;
revoke execute on function public.is_elevated() from public, anon;
