import type { RegiaoCaldeira } from "@/lib/caldeira-dados";
import type { ClasseConservacao } from "@/lib/classes-conservacao";

export interface CaldeiraRegiaoRow {
  id: string;
  owner_id: string;
  caldeira_id: string;
  code: string;
  name: string;
  class: number;
  measured_thickness: number | string | null;
  min_thickness: number | string | null;
  wear_rate: number | string | null;
  remaining_life_years: number | string | null;
  last_inspection_at: string | null;
  notes: string | null;
  conduct: string | null;
}

export interface LeituraRow {
  id: string;
  caldeira_id: string;
  temperatura: number | string | null;
  pressao: number | string | null;
  nivel_agua: number | string | null;
  status: string | null;
  risco_falha: number | string | null;
  registrado_por: string | null;
  created_at: string;
}

function isClasseConservacao(value: number): value is ClasseConservacao {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

const numeroOuIndefinido = (valor: number | string | null) =>
  valor == null ? undefined : Number(valor);

export function mapRegiao(item: CaldeiraRegiaoRow): RegiaoCaldeira {
  const classe = Number(item.class);
  if (!isClasseConservacao(classe)) {
    throw new Error("A região contém uma classe de conservação inválida.");
  }

  return {
    id: item.id,
    codigo: item.code,
    nome: item.name,
    classe,
    espessuraAtualMm: numeroOuIndefinido(item.measured_thickness),
    espessuraMinimaMm: numeroOuIndefinido(item.min_thickness),
    taxaDesgasteMmAno: numeroOuIndefinido(item.wear_rate),
    vidaRemanescenteAnos: numeroOuIndefinido(item.remaining_life_years),
    ultimaInspecao: item.last_inspection_at ?? undefined,
    observacoes: item.notes ?? undefined,
    condutaTecnica: item.conduct ?? undefined,
  };
}

export function mapLeitura(item: LeituraRow) {
  return {
    id: item.id,
    caldeiraId: item.caldeira_id,
    temperatura: Number(item.temperatura ?? 0),
    pressao: Number(item.pressao ?? 0),
    nivelAgua: numeroOuIndefinido(item.nivel_agua),
    statusOperacional: item.status ?? undefined,
    riscoFalha: numeroOuIndefinido(item.risco_falha),
    registradoEm: item.created_at,
    registradoPor: item.registrado_por ?? undefined,
  };
}
