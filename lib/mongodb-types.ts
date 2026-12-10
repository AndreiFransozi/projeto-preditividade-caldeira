import type { Binary, Document } from "mongodb";

export interface HistoricoDocumentoDocument {
  id: string;
  nome: string;
  tipo: "application/pdf";
  tamanho: number;
  criado_em: string;
  conteudo: Binary;
}

export interface CombustivelDocument {
  tipo: string;
  tipo_codigo?: string | null;
  principal: boolean;
  posicao: number;
}

export interface CaldeiraDocument extends Document {
  id: string;
  owner_id: string;
  proprietario_id?: string | null;
  responsavel_id?: string | null;
  descricao_curta: string;
  numero_equipamento: string;
  descricao_equipamento: string;
  numero_posicao_operacional: string;
  descricao_posicao: string;
  categoria_nr13: string;
  data_inicio_operacao: string;
  fabricante_nome: string;
  fabricante_modelo: string;
  numero_serie: string;
  numero_ordem_fabricacao: string;
  forma_construtiva_fabricante: string;
  vapor_gerado: string;
  capacidade_geracao_vapor: number;
  capacidade_queima_solidos: number;
  pmta: number;
  pressao_nominal_trabalho: number;
  pressao_saida_vapor: number;
  temperatura_vapor_processo: number;
  natureza_vapor_gerado: string;
  superficie_aquecimento: number;
  forma_construtiva_dados_tecnicos: string;
  combustiveis: CombustivelDocument[];
  proxima_inspecao?: string | null;
  expectativa_vida_anos?: number | null;
  classe_conservacao?: number | null;
  local?: string | null;
  ano_fabricacao?: number | null;
  historico_documentos?: HistoricoDocumentoDocument[];
  created_at: string;
  updated_at: string;
}

export interface CaldeiraRegiaoDocument extends Document {
  id: string;
  owner_id: string;
  caldeira_id: string;
  code: string;
  name: string;
  class: number;
  measured_thickness?: number | null;
  min_thickness?: number | null;
  wear_rate?: number | null;
  remaining_life_years?: number | null;
  last_inspection_at?: string | null;
  notes?: string | null;
  conduct?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CaldeiraLogDocument extends Document {
  id: string;
  owner_id: string;
  caldeira_id: string;
  temperatura: number;
  pressao: number;
  nivel_agua?: number;
  status_operacional?: "normal" | "atencao" | "alarme" | "desligada";
  risco_falha?: number;
  registrado_por: string;
  registrado_em: string;
}

export interface UserTablePreferenceDocument extends Document {
  user_id: string;
  view_key: string;
  config: Record<string, unknown>;
  updated_at: string;
}
