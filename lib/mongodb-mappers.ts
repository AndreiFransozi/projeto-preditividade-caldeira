import type { CaldeiraRegiaoDocument } from "@/lib/mongodb-types";
import type { RegiaoCaldeira } from "@/lib/caldeira-dados";
import type { ClasseConservacao } from "@/lib/classes-conservacao";

function isClasseConservacao(value: number): value is ClasseConservacao {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

export function mapMongoRegiao(
  item: CaldeiraRegiaoDocument
): RegiaoCaldeira {
  if (!isClasseConservacao(item.class)) {
    throw new Error("A região contém uma classe de conservação inválida.");
  }

  return {
    id: item.id,
    codigo: item.code,
    nome: item.name,
    classe: item.class,
    espessuraAtualMm:
      item.measured_thickness == null
        ? undefined
        : Number(item.measured_thickness),
    espessuraMinimaMm:
      item.min_thickness == null ? undefined : Number(item.min_thickness),
    taxaDesgasteMmAno:
      item.wear_rate == null ? undefined : Number(item.wear_rate),
    vidaRemanescenteAnos:
      item.remaining_life_years == null
        ? undefined
        : Number(item.remaining_life_years),
    ultimaInspecao: item.last_inspection_at ?? undefined,
    observacoes: item.notes ?? undefined,
    condutaTecnica: item.conduct ?? undefined,
  };
}
