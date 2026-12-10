-- Aplicada no Supabase em 2026-12-10. Depende de 20261210183000_current_user_role_compat.sql
-- (a função current_user_role()).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'historico-caldeiras',
  'historico-caldeiras',
  false,
  4194304,
  array['application/pdf']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.caldeira_documentos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  caldeira_id uuid not null references public.caldeiras(id) on delete cascade,
  nome text not null,
  caminho text not null unique,
  tamanho bigint not null check (tamanho > 0 and tamanho <= 4194304),
  criado_em timestamptz not null default now()
);
create index if not exists idx_caldeira_documentos_caldeira
  on public.caldeira_documentos(caldeira_id);

alter table public.caldeira_documentos enable row level security;

drop policy if exists caldeira_documentos_read
on public.caldeira_documentos;
create policy caldeira_documentos_read
on public.caldeira_documentos for select to authenticated
using (
  owner_id = auth.uid()
  or public.current_user_role() in ('ceo', 'dev')
);

drop policy if exists caldeira_documentos_insert
on public.caldeira_documentos;
create policy caldeira_documentos_insert
on public.caldeira_documentos for insert to authenticated
with check (
  owner_id = auth.uid()
  and exists (
    select 1
    from public.caldeiras c
    where c.id = caldeira_id and c.owner_id = auth.uid()
  )
);

drop policy if exists caldeira_documentos_delete
on public.caldeira_documentos;
create policy caldeira_documentos_delete
on public.caldeira_documentos for delete to authenticated
using (
  owner_id = auth.uid()
  or public.current_user_role() in ('ceo', 'dev')
);

drop policy if exists historico_caldeiras_read
on storage.objects;
create policy historico_caldeiras_read
on storage.objects for select to authenticated
using (
  bucket_id = 'historico-caldeiras'
  and (
    split_part(name, '/', 1) = auth.uid()::text
    or public.current_user_role() in ('ceo', 'dev')
  )
);

drop policy if exists historico_caldeiras_insert
on storage.objects;
create policy historico_caldeiras_insert
on storage.objects for insert to authenticated
with check (
  bucket_id = 'historico-caldeiras'
  and split_part(name, '/', 1) = auth.uid()::text
  and exists (
    select 1
    from public.caldeiras c
    where c.id::text = split_part(name, '/', 2)
      and c.owner_id = auth.uid()
  )
);

drop policy if exists historico_caldeiras_delete
on storage.objects;
create policy historico_caldeiras_delete
on storage.objects for delete to authenticated
using (
  bucket_id = 'historico-caldeiras'
  and split_part(name, '/', 1) = auth.uid()::text
);

notify pgrst, 'reload schema';
