alter table public.proprietarios
  add column if not exists outras_informacoes text not null default '';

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

alter table public.empresa_contatos enable row level security;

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

grant select, insert, update, delete on public.empresa_contatos to authenticated;

alter table public.inspecoes
  add column if not exists tipo_inspecao text not null default 'regular'
    check (tipo_inspecao in ('inicial', 'regular', 'extraordinaria', '25-anos')),
  add column if not exists outras_informacoes text not null default '';

create table if not exists public.inspecao_documentos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  inspecao_id uuid not null references public.inspecoes(id) on delete cascade,
  nome text not null,
  caminho text not null unique,
  tamanho bigint not null check (tamanho > 0 and tamanho <= 4194304),
  criado_em timestamptz not null default now()
);

create index if not exists idx_inspecao_documentos_inspecao
  on public.inspecao_documentos(inspecao_id);

alter table public.inspecao_documentos enable row level security;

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

grant select, insert, update, delete
  on public.inspecao_documentos to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documentos-inspecoes',
  'documentos-inspecoes',
  false,
  4194304,
  array['application/pdf']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists documentos_inspecoes_owner_read on storage.objects;
create policy documentos_inspecoes_owner_read on storage.objects
for select to authenticated
using (
  bucket_id = 'documentos-inspecoes'
  and split_part(name, '/', 1) = auth.uid()::text
);

drop policy if exists documentos_inspecoes_owner_insert on storage.objects;
create policy documentos_inspecoes_owner_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'documentos-inspecoes'
  and split_part(name, '/', 1) = auth.uid()::text
);

drop policy if exists documentos_inspecoes_owner_delete on storage.objects;
create policy documentos_inspecoes_owner_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'documentos-inspecoes'
  and split_part(name, '/', 1) = auth.uid()::text
);

create or replace function public.salvar_empresa(p_dados jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_owner uuid := auth.uid();
  v_proprietario uuid;
begin
  if v_owner is null then
    raise exception 'Autenticação obrigatória.';
  end if;

  insert into public.proprietarios (
    owner_id, nome, endereco, cnpj, outras_informacoes
  )
  values (
    v_owner,
    p_dados #>> '{proprietario,nome}',
    p_dados #>> '{proprietario,endereco}',
    p_dados #>> '{proprietario,cnpj}',
    coalesce(p_dados #>> '{proprietario,outrasInformacoes}', '')
  )
  on conflict (owner_id, cnpj) do update set
    nome = excluded.nome,
    endereco = excluded.endereco,
    outras_informacoes = excluded.outras_informacoes,
    updated_at = now()
  returning id into v_proprietario;

  insert into public.empresa_contatos (
    owner_id, proprietario_id, funcao, nome, email, telefone_fixo, celular
  )
  values
    (
      v_owner,
      v_proprietario,
      'contratacao',
      p_dados #>> '{responsavelContratacao,nome}',
      p_dados #>> '{responsavelContratacao,email}',
      coalesce(p_dados #>> '{responsavelContratacao,telefoneFixo}', ''),
      p_dados #>> '{responsavelContratacao,celular}'
    ),
    (
      v_owner,
      v_proprietario,
      'operacao',
      p_dados #>> '{responsavelOperacao,nome}',
      p_dados #>> '{responsavelOperacao,email}',
      coalesce(p_dados #>> '{responsavelOperacao,telefoneFixo}', ''),
      p_dados #>> '{responsavelOperacao,celular}'
    )
  on conflict (proprietario_id, funcao) do update set
    nome = excluded.nome,
    email = excluded.email,
    telefone_fixo = excluded.telefone_fixo,
    celular = excluded.celular,
    updated_at = now();

  return v_proprietario;
end;
$$;

revoke all on function public.salvar_empresa(jsonb) from public, anon;
grant execute on function public.salvar_empresa(jsonb) to authenticated;

create or replace function public.salvar_inspecao(
  p_inspecao_id uuid,
  p_dados jsonb,
  p_documentos jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_owner uuid := auth.uid();
  v_dados jsonb := p_dados -> 'inspecao';
  v_caldeira_id uuid;
  v_regiao_id uuid;
  v_regiao jsonb;
  v_sub_regiao record;
  v_secao jsonb;
  v_inspetor jsonb;
  v_documento jsonb;
  v_inspetor_id uuid;
  v_codigo text;
  v_nome text;
  v_caracterizacao jsonb;
begin
  if v_owner is null then
    raise exception 'Autenticação obrigatória.';
  end if;
  if v_dados ->> 'tipoCaldeira' <> 'aquatubular' then
    raise exception 'O MVP aceita apenas caldeiras aquatubulares.';
  end if;

  v_caldeira_id := (v_dados ->> 'caldeiraId')::uuid;
  if not exists (
    select 1
    from public.caldeiras c
    where c.id = v_caldeira_id and c.owner_id = v_owner
  ) then
    raise exception 'Caldeira não encontrada para este usuário.';
  end if;

  insert into public.inspecoes (
    id,
    caldeira_id,
    owner_id,
    tipo_caldeira,
    tipo_inspecao,
    empresa_inspecao,
    outras_informacoes,
    responsavel_tecnico,
    numero_crea_plh,
    uf_crea,
    data_inspecao,
    numero_art,
    parede_frontal_tubos,
    parede_traseira_tubos,
    parede_lateral_esquerda_tubos,
    parede_lateral_direita_tubos
  )
  values (
    p_inspecao_id,
    v_caldeira_id,
    v_owner,
    'aquatubular',
    v_dados ->> 'tipoInspecao',
    v_dados ->> 'empresaInspecao',
    coalesce(v_dados ->> 'outrasInformacoes', ''),
    v_dados ->> 'responsavelTecnico',
    v_dados ->> 'numeroCreaPlh',
    v_dados ->> 'ufCrea',
    to_date(v_dados ->> 'dataInspecao', 'DD/MM/YYYY'),
    v_dados ->> 'numeroArt',
    nullif(v_dados #>> '{quantidadeTubos,paredeFrontal}', ''),
    nullif(v_dados #>> '{quantidadeTubos,paredeTraseira}', ''),
    nullif(v_dados #>> '{quantidadeTubos,paredeLateralEsquerda}', ''),
    nullif(v_dados #>> '{quantidadeTubos,paredeLateralDireita}', '')
  );

  for v_inspetor in
    select value from jsonb_array_elements(v_dados -> 'inspetores')
  loop
    insert into public.inspetores (owner_id, nome, qualificacao)
    values (
      v_owner,
      v_inspetor ->> 'nome',
      v_inspetor ->> 'qualificacao'
    )
    returning id into v_inspetor_id;

    insert into public.inspecao_inspetores (inspecao_id, inspetor_id)
    values (p_inspecao_id, v_inspetor_id);
  end loop;

  for v_regiao in
    select value from jsonb_array_elements(v_dados -> 'regioesAquatubulares')
  loop
    insert into public.inspecao_regioes (
      inspecao_id, tipo_regiao, codigo, nome, personalizada
    )
    values (
      p_inspecao_id,
      'aquatubular',
      v_regiao ->> 'id',
      v_regiao ->> 'nome',
      coalesce((v_regiao ->> 'personalizada')::boolean, false)
    )
    returning id into v_regiao_id;

    for v_sub_regiao in
      select key, value from jsonb_each(v_regiao -> 'subRegioes')
    loop
      v_codigo := case v_sub_regiao.key
        when 'coletoresInferiores' then 'coletores-inferiores'
        when 'coletoresSuperiores' then 'coletores-superiores'
        else 'tubos'
      end;
      v_nome := v_codigo;
      v_caracterizacao := v_sub_regiao.value -> 'caracterizacao';

      insert into public.inspecao_subregioes (
        regiao_id,
        codigo,
        nome,
        material,
        temperatura_calculo,
        tensao_maxima_admissivel,
        pressao_calculo,
        diametro_externo,
        espessura_minima_calculada,
        espessura_minima_recomendada,
        espessura_nominal,
        data_inicio_operacao
      )
      values (
        v_regiao_id,
        v_codigo,
        v_nome,
        nullif(v_caracterizacao ->> 'material', ''),
        nullif(replace(v_caracterizacao ->> 'temperaturaCalculo', ',', '.'), '')::numeric,
        nullif(replace(v_caracterizacao ->> 'tensaoMaximaAdmissivel', ',', '.'), '')::numeric,
        nullif(replace(v_caracterizacao ->> 'pressaoCalculo', ',', '.'), '')::numeric,
        nullif(replace(v_caracterizacao ->> 'diametroExterno', ',', '.'), '')::numeric,
        nullif(replace(v_caracterizacao ->> 'espessuraMinimaCalculada', ',', '.'), '')::numeric,
        nullif(replace(v_caracterizacao ->> 'espessuraMinimaRecomendada', ',', '.'), '')::numeric,
        nullif(replace(v_caracterizacao ->> 'espessuraNominal', ',', '.'), '')::numeric,
        case
          when nullif(v_caracterizacao ->> 'dataInicioOperacao', '') is null
            then null
          else to_date(v_caracterizacao ->> 'dataInicioOperacao', 'DD/MM/YYYY')
        end
      );
    end loop;

    for v_secao in
      select value from jsonb_array_elements(v_regiao -> 'outrasSecoes')
    loop
      insert into public.inspecao_secoes (
        regiao_id, codigo, nome, texto, personalizada
      )
      values (
        v_regiao_id,
        v_secao ->> 'id',
        v_secao ->> 'nome',
        coalesce(v_secao ->> 'texto', ''),
        coalesce((v_secao ->> 'personalizada')::boolean, false)
      );
    end loop;
  end loop;

  for v_documento in
    select value from jsonb_array_elements(coalesce(p_documentos, '[]'::jsonb))
  loop
    if split_part(v_documento ->> 'caminho', '/', 1) <> v_owner::text
      or split_part(v_documento ->> 'caminho', '/', 2) <> p_inspecao_id::text then
      raise exception 'Caminho de documento inválido.';
    end if;

    insert into public.inspecao_documentos (
      owner_id, inspecao_id, nome, caminho, tamanho
    )
    values (
      v_owner,
      p_inspecao_id,
      v_documento ->> 'nome',
      v_documento ->> 'caminho',
      (v_documento ->> 'tamanho')::bigint
    );
  end loop;

  return p_inspecao_id;
end;
$$;

revoke all on function public.salvar_inspecao(uuid, jsonb, jsonb)
  from public, anon;
grant execute on function public.salvar_inspecao(uuid, jsonb, jsonb)
  to authenticated;

notify pgrst, 'reload schema';
