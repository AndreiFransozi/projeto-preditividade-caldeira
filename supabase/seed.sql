-- Execute após autenticar um usuário e substitua o owner_id abaixo pelo UUID do cliente.
-- Os dados visuais de demonstração já estão disponíveis em lib/caldeira-dados.ts.

/*
with usuario as (
  select '<UUID_DO_USUARIO>'::uuid as owner_id
)
insert into public.caldeiras (
  owner_id, descricao_curta, numero_equipamento, descricao_equipamento,
  numero_posicao_operacional, descricao_posicao, categoria_nr13,
  data_inicio_operacao, fabricante_nome, fabricante_modelo, numero_serie,
  numero_ordem_fabricacao, forma_construtiva_fabricante, vapor_gerado,
  capacidade_geracao_vapor, capacidade_queima_solidos, pmta,
  pressao_nominal_trabalho, pressao_saida_vapor, temperatura_vapor_processo,
  natureza_vapor_gerado, superficie_aquecimento,
  forma_construtiva_dados_tecnicos, proxima_inspecao,
  expectativa_vida_anos, classe_conservacao
)
select
  owner_id, 'Caldeira CR-3', 'CR-3', 'Caldeira de demonstração',
  'CR-3', 'Sala de caldeiras', 'A', '2015-01-15',
  'Andritz', 'Modelo CR-3', 'SERIE-CR3', 'OF-CR3',
  'Aquatubular', 'Superaquecido', 180000, 100, 86,
  72, 68, 480, 'Superaquecido', 2500,
  'Aquatubular', '2027-02-20', 13.4, 2
from usuario;
*/
