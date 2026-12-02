create table if not exists public.conservation_classes (
  class smallint primary key check (class between 1 and 4),
  label text not null,
  color text not null,
  description text not null,
  condition text not null,
  conduct text not null,
  updated_at timestamptz not null default now()
);

insert into public.conservation_classes
  (class, label, color, description, condition, conduct)
values
  (1, 'Íntegro / Em Conformidade', '#00B050', 'Íntegro / Em Conformidade',
   'Sem anomalias relevantes; parâmetros e acessórios dentro dos limites de projeto e da norma.',
   'Manter rotina regular de inspeção e manutenção preventiva.'),
  (2, 'Desgaste Controlado', '#BDD7EE', 'Desgaste Controlado',
   'Alterações leves ou degradação incipiente, com margem ampla frente aos limites críticos; sem risco imediato.',
   'Monitorar evolução, registrar tendências e acompanhar na próxima parada programada.'),
  (3, 'Atenção / Intervenção Programada', '#FFFF00', 'Atenção / Intervenção Programada',
   'Degradação relevante que exige ação antes de comprometer a segurança.',
   'Planejar reparo/substituição em parada programada, revisar intervalos e aprofundar a análise.'),
  (4, 'Crítico / Interdição ou Ação Imediata', '#FF0000', 'Crítico / Interdição ou Ação Imediata',
   'Dano severo ou falha em item que pode comprometer a segurança ou a condição operacional.',
   'Restringir prazo regulamentar até a próxima inspeção ou interditar, executar correção imediata ou reavaliação formal.')
on conflict (class) do update set
  label = excluded.label,
  color = excluded.color,
  description = excluded.description,
  condition = excluded.condition,
  conduct = excluded.conduct,
  updated_at = now();

alter table public.caldeiras
  add column if not exists local text,
  add column if not exists ano_fabricacao smallint;

create table if not exists public.caldeira_regioes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  caldeira_id uuid not null references public.caldeiras(id) on delete cascade,
  code text not null,
  name text not null,
  class smallint not null check (class between 1 and 4),
  measured_thickness numeric(10, 2),
  min_thickness numeric(10, 2),
  wear_rate numeric(10, 4),
  remaining_life_years numeric(10, 2),
  last_inspection_at timestamptz,
  notes text,
  conduct text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (caldeira_id, code)
);

create table if not exists public.user_table_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  view_key text not null,
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, view_key)
);

alter table public.conservation_classes enable row level security;
alter table public.caldeira_regioes enable row level security;
alter table public.user_table_preferences enable row level security;

drop policy if exists conservation_classes_authenticated_read on public.conservation_classes;
create policy conservation_classes_authenticated_read
on public.conservation_classes for select to authenticated
using (true);

drop policy if exists caldeira_regioes_owner on public.caldeira_regioes;
create policy caldeira_regioes_owner
on public.caldeira_regioes for all to authenticated
using (
  exists (
    select 1 from public.caldeiras c
    where c.id = caldeira_id and c.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.caldeiras c
    where c.id = caldeira_id and c.owner_id = auth.uid()
  )
);

drop policy if exists user_table_preferences_owner on public.user_table_preferences;
create policy user_table_preferences_owner
on public.user_table_preferences for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());
