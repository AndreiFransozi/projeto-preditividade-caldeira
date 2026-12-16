-- SafeLife AI - esquema principal do Supabase
-- Executar no SQL Editor do projeto Supabase.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.proprietarios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null,
  endereco text not null,
  cnpj text not null,
  outras_informacoes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, cnpj)
);

create table if not exists public.empresa_contatos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  proprietario_id uuid not null references public.proprietarios(id) on delete cascade,
  funcao text not null check (funcao in ('contratacao', 'operacao')),
  nome text not null,
  email text not null,
  telefone_fixo text not null default '',
  celular text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (proprietario_id, funcao)
);

create table if not exists public.responsaveis_caldeira (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  funcao text not null check (funcao in ('operacao', 'manutencao')),
  nome text not null,
  telefone text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.caldeiras (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  proprietario_id uuid references public.proprietarios(id) on delete set null,
  responsavel_id uuid references public.responsaveis_caldeira(id) on delete set null,

  descricao_curta text not null,
  numero_equipamento text not null,
  descricao_equipamento text not null,
  numero_posicao_operacional text not null,
  descricao_posicao text not null,
  categoria_nr13 text not null,
  data_inicio_operacao date not null,
  status text not null default 'em_operacao'
    check (status in ('em_montagem', 'em_operacao', 'fora_de_operacao')),

  fabricante_nome text not null,
  fabricante_modelo text not null,
  numero_serie text not null,
  numero_ordem_fabricacao text not null,
  forma_construtiva_fabricante text not null,
  vapor_gerado text not null,

  capacidade_geracao_vapor numeric(14, 4) not null check (capacidade_geracao_vapor >= 0),
  capacidade_queima_solidos numeric(14, 4) not null check (capacidade_queima_solidos >= 0),
  pmta numeric(14, 4) not null check (pmta >= 0),
  pressao_nominal_trabalho numeric(14, 4) not null check (pressao_nominal_trabalho >= 0),
  pressao_saida_vapor numeric(14, 4) not null check (pressao_saida_vapor >= 0),
  temperatura_vapor_processo numeric(14, 4) not null check (temperatura_vapor_processo >= 0),
  natureza_vapor_gerado text not null,
  superficie_aquecimento numeric(14, 4) not null check (superficie_aquecimento >= 0),
  forma_construtiva_dados_tecnicos text not null,

  proxima_inspecao date,
  expectativa_vida_anos numeric(8, 2),
  classe_conservacao smallint check (classe_conservacao between 1 and 4),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, numero_equipamento)
);

create table if not exists public.caldeira_combustiveis (
  id uuid primary key default gen_random_uuid(),
  caldeira_id uuid not null references public.caldeiras(id) on delete cascade,
  tipo text not null,
  tipo_codigo text,
  principal boolean not null default false,
  posicao smallint not null check (posicao between 1 and 3),
  created_at timestamptz not null default now(),
  unique (caldeira_id, posicao)
);

create table if not exists public.inspecoes (
  id uuid primary key default gen_random_uuid(),
  caldeira_id uuid not null references public.caldeiras(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo_caldeira text not null check (tipo_caldeira in ('aquatubular', 'flamotubular', 'mista')),
  tipo_inspecao text not null default 'regular'
    check (tipo_inspecao in ('inicial', 'regular', 'extraordinaria', '25-anos')),
  empresa_inspecao text not null,
  outras_informacoes text not null default '',
  responsavel_tecnico text not null,
  numero_crea_plh text not null,
  uf_crea text not null,
  data_inspecao date not null,
  numero_art text not null,
  parede_frontal_tubos text,
  parede_traseira_tubos text,
  parede_lateral_esquerda_tubos text,
  parede_lateral_direita_tubos text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inspetores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null,
  qualificacao text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.inspecao_inspetores (
  inspecao_id uuid not null references public.inspecoes(id) on delete cascade,
  inspetor_id uuid not null references public.inspetores(id) on delete cascade,
  primary key (inspecao_id, inspetor_id)
);

create table if not exists public.inspecao_regioes (
  id uuid primary key default gen_random_uuid(),
  inspecao_id uuid not null references public.inspecoes(id) on delete cascade,
  tipo_regiao text not null check (tipo_regiao in ('flamotubular', 'aquatubular')),
  codigo text not null,
  nome text not null,
  personalizada boolean not null default false,
  tipo_camara text check (tipo_camara in ('liso', 'corrugado')),
  material text,
  temperatura_calculo numeric(14, 4),
  tensao_maxima_admissivel numeric(14, 4),
  pressao_calculo numeric(14, 4),
  diametro_externo numeric(14, 4),
  espessura_minima_calculada numeric(14, 4),
  espessura_minima_recomendada numeric(14, 4),
  espessura_nominal numeric(14, 4),
  data_inicio_operacao date,
  classe_conservacao smallint check (classe_conservacao between 1 and 4),
  criticidade numeric(6, 2),
  espessura_atual_mm numeric(14, 4),
  espessura_minima_mm numeric(14, 4),
  vida_remanescente_anos numeric(8, 2),
  conduta_tecnica text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (inspecao_id, tipo_regiao, codigo)
);

create table if not exists public.inspecao_subregioes (
  id uuid primary key default gen_random_uuid(),
  regiao_id uuid not null references public.inspecao_regioes(id) on delete cascade,
  codigo text not null,
  nome text not null,
  material text,
  temperatura_calculo numeric(14, 4),
  tensao_maxima_admissivel numeric(14, 4),
  pressao_calculo numeric(14, 4),
  diametro_externo numeric(14, 4),
  espessura_minima_calculada numeric(14, 4),
  espessura_minima_recomendada numeric(14, 4),
  espessura_nominal numeric(14, 4),
  data_inicio_operacao date,
  created_at timestamptz not null default now(),
  unique (regiao_id, codigo)
);

create table if not exists public.inspecao_secoes (
  id uuid primary key default gen_random_uuid(),
  regiao_id uuid not null references public.inspecao_regioes(id) on delete cascade,
  codigo text not null,
  nome text not null,
  texto text not null default '',
  personalizada boolean not null default false,
  created_at timestamptz not null default now(),
  unique (regiao_id, codigo)
);

create table if not exists public.inspecao_documentos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  inspecao_id uuid not null references public.inspecoes(id) on delete cascade,
  nome text not null,
  caminho text not null unique,
  tamanho bigint not null check (tamanho > 0 and tamanho <= 4194304),
  criado_em timestamptz not null default now()
);

create index if not exists idx_caldeiras_owner on public.caldeiras(owner_id);
create index if not exists idx_inspecoes_caldeira on public.inspecoes(caldeira_id);
create index if not exists idx_inspecoes_owner on public.inspecoes(owner_id);
create index if not exists idx_inspecao_regioes_inspecao on public.inspecao_regioes(inspecao_id);
create index if not exists idx_inspecao_subregioes_regiao on public.inspecao_subregioes(regiao_id);
create index if not exists idx_inspecao_documentos_inspecao on public.inspecao_documentos(inspecao_id);

drop trigger if exists set_proprietarios_updated_at on public.proprietarios;
create trigger set_proprietarios_updated_at
before update on public.proprietarios
for each row execute function public.set_updated_at();

drop trigger if exists set_responsaveis_updated_at on public.responsaveis_caldeira;
create trigger set_responsaveis_updated_at
before update on public.responsaveis_caldeira
for each row execute function public.set_updated_at();

drop trigger if exists set_caldeiras_updated_at on public.caldeiras;
create trigger set_caldeiras_updated_at
before update on public.caldeiras
for each row execute function public.set_updated_at();

drop trigger if exists set_inspecoes_updated_at on public.inspecoes;
create trigger set_inspecoes_updated_at
before update on public.inspecoes
for each row execute function public.set_updated_at();

drop trigger if exists set_regioes_updated_at on public.inspecao_regioes;
create trigger set_regioes_updated_at
before update on public.inspecao_regioes
for each row execute function public.set_updated_at();

alter table public.proprietarios enable row level security;
alter table public.empresa_contatos enable row level security;
alter table public.responsaveis_caldeira enable row level security;
alter table public.caldeiras enable row level security;
alter table public.caldeira_combustiveis enable row level security;
alter table public.inspecoes enable row level security;
alter table public.inspetores enable row level security;
alter table public.inspecao_inspetores enable row level security;
alter table public.inspecao_regioes enable row level security;
alter table public.inspecao_subregioes enable row level security;
alter table public.inspecao_secoes enable row level security;
alter table public.inspecao_documentos enable row level security;

drop policy if exists proprietarios_owner on public.proprietarios;
create policy proprietarios_owner on public.proprietarios
for all to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists empresa_contatos_owner on public.empresa_contatos;
create policy empresa_contatos_owner on public.empresa_contatos
for all to authenticated
using (owner_id = auth.uid())
with check (
  owner_id = auth.uid()
  and exists (
    select 1
    from public.proprietarios p
    where p.id = proprietario_id and p.owner_id = auth.uid()
  )
);

drop policy if exists responsaveis_owner on public.responsaveis_caldeira;
create policy responsaveis_owner on public.responsaveis_caldeira
for all to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists caldeiras_owner on public.caldeiras;
create policy caldeiras_owner on public.caldeiras
for all to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists caldeira_combustiveis_owner on public.caldeira_combustiveis;
create policy caldeira_combustiveis_owner on public.caldeira_combustiveis
for all to authenticated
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

drop policy if exists inspecoes_owner on public.inspecoes;
create policy inspecoes_owner on public.inspecoes
for all to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists inspetores_owner on public.inspetores;
create policy inspetores_owner on public.inspetores
for all to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists inspecao_inspetores_owner on public.inspecao_inspetores;
create policy inspecao_inspetores_owner on public.inspecao_inspetores
for all to authenticated
using (
  exists (
    select 1
    from public.inspecoes i
    where i.id = inspecao_id and i.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.inspecoes i
    where i.id = inspecao_id and i.owner_id = auth.uid()
  )
);

drop policy if exists inspecao_regioes_owner on public.inspecao_regioes;
create policy inspecao_regioes_owner on public.inspecao_regioes
for all to authenticated
using (
  exists (
    select 1
    from public.inspecoes i
    where i.id = inspecao_id and i.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.inspecoes i
    where i.id = inspecao_id and i.owner_id = auth.uid()
  )
);

drop policy if exists inspecao_subregioes_owner on public.inspecao_subregioes;
create policy inspecao_subregioes_owner on public.inspecao_subregioes
for all to authenticated
using (
  exists (
    select 1
    from public.inspecao_regioes r
    join public.inspecoes i on i.id = r.inspecao_id
    where r.id = regiao_id and i.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.inspecao_regioes r
    join public.inspecoes i on i.id = r.inspecao_id
    where r.id = regiao_id and i.owner_id = auth.uid()
  )
);

drop policy if exists inspecao_secoes_owner on public.inspecao_secoes;
create policy inspecao_secoes_owner on public.inspecao_secoes
for all to authenticated
using (
  exists (
    select 1
    from public.inspecao_regioes r
    join public.inspecoes i on i.id = r.inspecao_id
    where r.id = regiao_id and i.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.inspecao_regioes r
    join public.inspecoes i on i.id = r.inspecao_id
    where r.id = regiao_id and i.owner_id = auth.uid()
  )
);

drop policy if exists inspecao_documentos_owner on public.inspecao_documentos;
create policy inspecao_documentos_owner on public.inspecao_documentos
for all to authenticated
using (owner_id = auth.uid())
with check (
  owner_id = auth.uid()
  and exists (
    select 1
    from public.inspecoes i
    where i.id = inspecao_id and i.owner_id = auth.uid()
  )
);

grant select, insert, update, delete on public.empresa_contatos to authenticated;
grant select, insert, update, delete on public.inspecao_documentos to authenticated;
