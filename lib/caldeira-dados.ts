import type { ClasseConservacao } from "@/lib/classes-conservacao";

export interface CaldeiraResumo {
  id: string;
  nome: string;
  status?: "em_montagem" | "em_operacao" | "fora_de_operacao";
  pmtaBar: number;
  proximaInspecao: string;
  expectativaVidaAnos: number;
  classe: ClasseConservacao;
  fabricante?: string;
  anoFabricacao?: number;
  pressaoOperacaoBar?: number;
  local?: string;
  historicoDocumentos?: {
    id: string;
    nome: string;
    tamanho: number;
    criadoEm: string;
  }[];
  regioes?: RegiaoCaldeira[];
}

export interface RegiaoCaldeira {
  id: string;
  nome: string;
  codigo?: string;
  classe: ClasseConservacao;
  criticidade?: number;
  espessuraAtualMm?: number;
  espessuraMinimaMm?: number;
  taxaDesgasteMmAno?: number;
  vidaRemanescenteAnos?: number;
  ultimaInspecao?: string;
  observacoes?: string;
  condutaTecnica?: string;
}

const caldeiras: CaldeiraResumo[] = [
  {
    id: "cr-3",
    nome: "CR-3",
    pmtaBar: 86,
    proximaInspecao: "2027-02-20",
    expectativaVidaAnos: 13.4,
    classe: 2,
    fabricante: "Andritz",
    anoFabricacao: 2015,
    pressaoOperacaoBar: 72,
    local: "Usina Sul",
  },
  {
    id: "cr-2",
    nome: "CR-2",
    pmtaBar: 72.5,
    proximaInspecao: "2027-05-14",
    expectativaVidaAnos: 17.2,
    classe: 1,
    fabricante: "Babcock",
    anoFabricacao: 2018,
    pressaoOperacaoBar: 64,
    local: "Usina Norte",
  },
  {
    id: "cr-1",
    nome: "CR-1",
    pmtaBar: 64,
    proximaInspecao: "2026-12-10",
    expectativaVidaAnos: 8.6,
    classe: 3,
    fabricante: "Loos",
    anoFabricacao: 2012,
    pressaoOperacaoBar: 58,
    local: "Usina Central",
  },
  {
    id: "cr-4",
    nome: "CR-4",
    pmtaBar: 42,
    proximaInspecao: "2026-11-20",
    expectativaVidaAnos: 5.8,
    classe: 4,
    fabricante: "CLEAVER-BROOKS",
    anoFabricacao: 2009,
    pressaoOperacaoBar: 38,
    local: "Usina Oeste",
  },
  {
    id: "cr-5",
    nome: "CR-5",
    pmtaBar: 28,
    proximaInspecao: "2027-09-08",
    expectativaVidaAnos: 20.1,
    classe: 1,
    fabricante: "Miura",
    anoFabricacao: 2021,
    pressaoOperacaoBar: 24,
    local: "Usina Leste",
  },
];

const regioesPorCaldeira: Record<string, RegiaoCaldeira[]> = {
  "cr-3": [
    {
      id: "sh-1-curvas-inferiores",
      nome: "SH-1 Curvas Inferiores",
      classe: 2,
      criticidade: 72,
      espessuraAtualMm: 5.8,
      espessuraMinimaMm: 4.5,
      vidaRemanescenteAnos: 13.4,
      taxaDesgasteMmAno: 0.18,
      ultimaInspecao: "2025-08-12",
      observacoes:
        "Variação localizada observada na inspeção mais recente.",
      condutaTecnica:
        "Monitorar a evolução da espessura e registrar os resultados na próxima inspeção programada.",
    },
    {
      id: "economizador-1",
      nome: "Economizador 1",
      classe: 1,
      criticidade: 24,
      espessuraAtualMm: 7.2,
      espessuraMinimaMm: 5.1,
      vidaRemanescenteAnos: 21,
      condutaTecnica:
        "Manter a rotina regular de inspeção e manutenção preventiva.",
    },
  ],
  "cr-2": [
    {
      id: "parede-agua-leste",
      nome: "Parede d'água Leste",
      classe: 1,
      criticidade: 18,
      espessuraAtualMm: 6.4,
      espessuraMinimaMm: 4.8,
      vidaRemanescenteAnos: 17.2,
      taxaDesgasteMmAno: 0.08,
      ultimaInspecao: "2026-03-10",
      observacoes: "Espessuras dentro da margem prevista.",
      condutaTecnica:
        "Manter a rotina regular de inspeção e manutenção preventiva.",
    },
  ],
  "cr-1": [
    {
      id: "tubos-2-passe",
      nome: "Tubos 2º passe",
      classe: 3,
      criticidade: 88,
      espessuraAtualMm: 3.9,
      espessuraMinimaMm: 3.6,
      vidaRemanescenteAnos: 8.6,
      taxaDesgasteMmAno: 0.42,
      ultimaInspecao: "2025-11-03",
      observacoes:
        "Perda de espessura relevante em trecho sujeito a fluxo de gases.",
      condutaTecnica:
        "Planejar avaliação complementar e intervenção na próxima parada programada.",
    },
  ],
  "cr-4": [
    {
      id: "corpo-principal",
      nome: "Corpo Principal",
      codigo: "CP-01",
      classe: 4,
      criticidade: 96,
      espessuraAtualMm: 3.2,
      espessuraMinimaMm: 3.5,
      vidaRemanescenteAnos: 1.2,
      taxaDesgasteMmAno: 0.65,
      ultimaInspecao: "2026-08-15",
      observacoes: "Espessura medida abaixo do mínimo recomendado.",
      condutaTecnica:
        "Interditar até reavaliação formal e executar correção imediata.",
    },
  ],
  "cr-5": [
    {
      id: "tubos",
      nome: "Tubos",
      codigo: "TUB-01",
      classe: 1,
      criticidade: 12,
      espessuraAtualMm: 8.1,
      espessuraMinimaMm: 5.8,
      vidaRemanescenteAnos: 20.1,
      taxaDesgasteMmAno: 0.04,
      ultimaInspecao: "2026-06-20",
      observacoes: "Nenhuma anomalia relevante identificada.",
      condutaTecnica:
        "Manter a rotina regular de inspeção e manutenção preventiva.",
    },
  ],
};

/**
 * Ranking da mais crítica para a menos crítica.
 * Ordem futura: classe, vida remanescente, margem de espessura.
 * Mantida isolada para permitir aprimoramentos sem alterar a interface.
 */
export function rankearRegioes(regioes: RegiaoCaldeira[]): RegiaoCaldeira[] {
  return [...regioes].sort((a, b) => {
    if (b.classe !== a.classe) return b.classe - a.classe;
    const vidaA = a.vidaRemanescenteAnos ?? Number.POSITIVE_INFINITY;
    const vidaB = b.vidaRemanescenteAnos ?? Number.POSITIVE_INFINITY;
    if (vidaA !== vidaB) return vidaA - vidaB;
    const margemA =
      (a.espessuraAtualMm ?? Number.NEGATIVE_INFINITY) -
      (a.espessuraMinimaMm ?? Number.NEGATIVE_INFINITY);
    const margemB =
      (b.espessuraAtualMm ?? Number.NEGATIVE_INFINITY) -
      (b.espessuraMinimaMm ?? Number.NEGATIVE_INFINITY);
    return margemA - margemB;
  });
}

export function getMinhasCaldeiras(): CaldeiraResumo[] {
  return caldeiras.map((caldeira) => ({ ...caldeira }));
}

export function getRegioesRankeadas(
  caldeiraId: string
): RegiaoCaldeira[] {
  return [...(regioesPorCaldeira[caldeiraId] ?? [])].sort(
    (a, b) => (b.criticidade ?? 0) - (a.criticidade ?? 0)
  );
}
