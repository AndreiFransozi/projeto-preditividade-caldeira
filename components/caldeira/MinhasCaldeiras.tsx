"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ClasseConservacaoBadge from "@/components/caldeira/ClasseConservacaoBadge";
import LegendaClassesConservacao from "@/components/caldeira/LegendaClassesConservacao";
import RegiaoDrawer from "@/components/caldeira/RegiaoDrawer";
import {
  rankearRegioes,
  type CaldeiraResumo,
  type RegiaoCaldeira,
} from "@/lib/caldeira-dados";

type ColunaId =
  | "item"
  | "nome"
  | "status"
  | "pmta"
  | "inspecao"
  | "vida"
  | "classe"
  | "regiao"
  | "fabricante"
  | "ano"
  | "pressao"
  | "local";

const colunas: { id: ColunaId; titulo: string; fixa?: boolean }[] = [
  { id: "item", titulo: "Item", fixa: true },
  { id: "nome", titulo: "Minhas Caldeiras", fixa: true },
  { id: "status", titulo: "Status" },
  { id: "pmta", titulo: "PMTA (bar)" },
  { id: "inspecao", titulo: "Próxima Inspeção (NR-13)" },
  { id: "vida", titulo: "Expectativa de Vida Calculada (anos)" },
  { id: "classe", titulo: "Classe de Conservação da Caldeira" },
  { id: "regiao", titulo: "Região Mais Comprometida" },
  { id: "fabricante", titulo: "Fabricante" },
  { id: "ano", titulo: "Ano" },
  { id: "pressao", titulo: "Pressão de Operação (bar)" },
  { id: "local", titulo: "Local" },
];

const chavePreferencias = "safelife:minhas-caldeiras:colunas:v2";
const ordemInicial = colunas.map((coluna) => coluna.id);

interface ConfiguracaoTabela {
  ordem: ColunaId[];
  visiveis: ColunaId[];
  filtroClasse: "todas" | "1" | "2" | "3" | "4";
  vencimento: "todos" | "vencidas" | "90dias";
  ordenarClasse: "nenhum" | "asc" | "desc";
}

const configuracaoInicial: ConfiguracaoTabela = {
  ordem: ordemInicial,
  visiveis: ordemInicial.filter((id) => id !== "fabricante" && id !== "ano" && id !== "pressao" && id !== "local"),
  filtroClasse: "todas",
  vencimento: "todos",
  ordenarClasse: "nenhum",
};

function formatarNumero(valor: number, casas = 1) {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(valor);
}

function formatarData(valor: string) {
  if (!valor) return "Não informada";
  const data = new Date(`${valor.slice(0, 10)}T00:00:00.000Z`);
  if (!Number.isFinite(data.getTime())) return "Não informada";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(data);
}

function diasAteInspecao(valor: string) {
  if (!valor) return Number.POSITIVE_INFINITY;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const data = new Date(`${valor.slice(0, 10)}T00:00:00.000Z`);
  return Math.ceil((data.getTime() - hoje.getTime()) / 86400000);
}

function rotuloStatus(status: CaldeiraResumo["status"]) {
  switch (status) {
    case "em_montagem":
      return "Em Montagem";
    case "em_operacao":
      return "Em Operação";
    case "fora_de_operacao":
      return "Fora de Operação";
    default:
      return "Não informado";
  }
}

export default function MinhasCaldeiras() {
  const router = useRouter();
  const [caldeiras, setCaldeiras] = useState<CaldeiraResumo[]>([]);
  const [config, setConfig] = useState<ConfiguracaoTabela>(configuracaoInicial);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const preferenciasCarregadas = useRef(false);
  const [arrastando, setArrastando] = useState<ColunaId | null>(null);
  const [regiaoSelecionada, setRegiaoSelecionada] = useState<RegiaoCaldeira | null>(null);
  const [caldeiraSelecionada, setCaldeiraSelecionada] = useState<CaldeiraResumo | null>(null);

  useEffect(() => {
    let cancelado = false;

    async function carregar() {
      try {
        const resposta = await fetch("/api/caldeiras", { cache: "no-store" });
        if (resposta.ok) {
          const dados = await resposta.json();
          if (!cancelado && Array.isArray(dados.caldeiras)) {
            // Primeiro acesso: sem caldeiras, vai direto para o cadastro.
            if (dados.caldeiras.length === 0) {
              router.replace("/caldeira");
              return;
            }
            setCaldeiras(dados.caldeiras);
          }
        } else if (resposta.status === 401) {
          router.replace("/login");
          return;
        } else {
          throw new Error("Não foi possível consultar as caldeiras.");
        }

        const preferenciaResposta = await fetch(
          "/api/preferencias-tabela?viewKey=minhas-caldeiras",
          { cache: "no-store" }
        );
        if (preferenciaResposta.ok) {
          const preferencia = await preferenciaResposta.json();
          const configSalva = preferencia.config as Partial<ConfiguracaoTabela> | null;
          if (!cancelado && configSalva) {
            setConfig((atual) => ({ ...atual, ...configSalva }));
          }
        } else if (preferenciaResposta.status === 401) {
          router.replace("/login");
          return;
        } else {
          throw new Error("Não foi possível consultar as preferências.");
        }

        preferenciasCarregadas.current = true;
        if (!cancelado) setErro(null);
      } catch (erroCarregamento) {
        if (!cancelado) {
          setErro(
            erroCarregamento instanceof Error
              ? erroCarregamento.message
              : "Não foi possível carregar os dados."
          );
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }

    carregar();
    return () => {
      cancelado = true;
    };
  }, [router]);

  useEffect(() => {
    if (!preferenciasCarregadas.current) return;
    const timer = window.setTimeout(() => {
      async function salvarPreferencias() {
        try {
          const response = await fetch("/api/preferencias-tabela", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              viewKey: "minhas-caldeiras",
              config,
            }),
          });
          if (response.status === 401) {
            router.replace("/login");
            return;
          }
          if (!response.ok) {
            throw new Error("Não foi possível salvar as preferências.");
          }
        } catch (saveError) {
          setErro(
            saveError instanceof Error
              ? saveError.message
              : "Não foi possível salvar as preferências."
          );
        }
      }

      void salvarPreferencias();
    }, 500);
    return () => window.clearTimeout(timer);
  }, [config, router]);

  const caldeirasFiltradas = useMemo(() => {
    let resultado = [...caldeiras];
    if (config.filtroClasse !== "todas") {
      resultado = resultado.filter(
        (caldeira) => String(caldeira.classe) === config.filtroClasse
      );
    }
    if (config.vencimento !== "todos") {
      resultado = resultado.filter((caldeira) => {
        const dias = diasAteInspecao(caldeira.proximaInspecao);
        return config.vencimento === "vencidas" ? dias < 0 : dias >= 0 && dias <= 90;
      });
    }
    if (config.ordenarClasse !== "nenhum") {
      resultado.sort((a, b) =>
        config.ordenarClasse === "asc"
          ? a.classe - b.classe
          : b.classe - a.classe
      );
    }
    return resultado;
  }, [caldeiras, config]);

  const salvarConfig = useCallback((novaConfig: Partial<ConfiguracaoTabela>) => {
    setConfig((atual) => ({ ...atual, ...novaConfig }));
  }, []);

  function alternarColuna(id: ColunaId) {
    const fixa = colunas.find((coluna) => coluna.id === id)?.fixa;
    if (fixa) return;
    salvarConfig({
      visiveis: config.visiveis.includes(id)
        ? config.visiveis.filter((visivel) => visivel !== id)
        : [...config.visiveis, id],
    });
  }

  function soltarColuna(destino: ColunaId) {
    if (!arrastando || arrastando === destino) return;
    const ordem = [...config.ordem];
    const origemIndice = ordem.indexOf(arrastando);
    const destinoIndice = ordem.indexOf(destino);
    ordem.splice(origemIndice, 1);
    ordem.splice(destinoIndice, 0, arrastando);
    salvarConfig({ ordem });
    setArrastando(null);
  }

  function valorExportavel(caldeira: CaldeiraResumo, id: ColunaId, indice: number) {
    const regiao = rankearRegioes(caldeira.regioes ?? [])[0];
    switch (id) {
      case "item": return indice + 1;
      case "nome": return caldeira.nome;
      case "status": return rotuloStatus(caldeira.status);
      case "pmta": return formatarNumero(caldeira.pmtaBar);
      case "inspecao": return formatarData(caldeira.proximaInspecao);
      case "vida": return formatarNumero(caldeira.expectativaVidaAnos);
      case "classe": return caldeira.classe;
      case "regiao": return regiao?.nome ?? "Não informada";
      case "fabricante": return caldeira.fabricante ?? "";
      case "ano": return caldeira.anoFabricacao ?? "";
      case "pressao": return caldeira.pressaoOperacaoBar ? formatarNumero(caldeira.pressaoOperacaoBar) : "";
      case "local": return caldeira.local ?? "";
    }
  }

  function exportarCsv() {
    const visiveis = config.ordem.filter((id) => config.visiveis.includes(id));
    const cabecalho = visiveis.map((id) => colunas.find((coluna) => coluna.id === id)?.titulo ?? id);
    const linhas = caldeirasFiltradas.map((caldeira, indice) =>
      visiveis.map((id) => valorExportavel(caldeira, id, indice))
    );
    const csv = [cabecalho, ...linhas]
      .map((linha) => linha.map((valor) => `"${String(valor).replaceAll('"', '""')}"`).join(";"))
      .join("\n");
    const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "minhas-caldeiras.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function abrirDetalhes(caldeira: CaldeiraResumo) {
    const regiao = rankearRegioes(caldeira.regioes ?? [])[0] ?? null;
    setCaldeiraSelecionada(caldeira);
    setRegiaoSelecionada(regiao);
  }

  const fecharDetalhes = useCallback(() => {
    setRegiaoSelecionada(null);
    setCaldeiraSelecionada(null);
  }, []);

  const visiveis = config.ordem.filter((id) => config.visiveis.includes(id));

  return (
    <div>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-300">
            SafeLife AI · Equipamentos
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Minhas Caldeiras
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => router.push("/caracterizacao-equipamento")}
            className="min-h-11 rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800"
          >
            Empresa e usuários
          </button>
          <button
            type="button"
            onClick={() => router.push("/caracterizacao-inspecao")}
            className="min-h-11 rounded-lg border border-sky-400/50 px-4 py-2 text-sm font-semibold text-sky-200 hover:bg-sky-400/10"
          >
            Cadastrar inspeção
          </button>
          <button
            type="button"
            onClick={() => router.push("/caldeira")}
            className="min-h-11 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
          >
            + Inserir nova caldeira
          </button>
        </div>
      </header>

      <div className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-700 bg-slate-900/80 p-4">
        <label className="text-sm text-slate-300">
          Classe
          <select
            value={config.filtroClasse}
            onChange={(event) => salvarConfig({ filtroClasse: event.target.value as ConfiguracaoTabela["filtroClasse"] })}
            className="mt-1 block min-h-10 rounded-lg border border-slate-600 bg-slate-950 px-3 text-slate-100"
          >
            <option value="todas">Todas</option>
            <option value="1">Classe 1</option>
            <option value="2">Classe 2</option>
            <option value="3">Classe 3</option>
            <option value="4">Classe 4</option>
          </select>
        </label>
        <label className="text-sm text-slate-300">
          Inspeção
          <select
            value={config.vencimento}
            onChange={(event) => salvarConfig({ vencimento: event.target.value as ConfiguracaoTabela["vencimento"] })}
            className="mt-1 block min-h-10 rounded-lg border border-slate-600 bg-slate-950 px-3 text-slate-100"
          >
            <option value="todos">Todas</option>
            <option value="vencidas">Vencidas</option>
            <option value="90dias">Até 90 dias</option>
          </select>
        </label>
        <label className="text-sm text-slate-300">
          Ordenar classe
          <select
            value={config.ordenarClasse}
            onChange={(event) => salvarConfig({ ordenarClasse: event.target.value as ConfiguracaoTabela["ordenarClasse"] })}
            className="mt-1 block min-h-10 rounded-lg border border-slate-600 bg-slate-950 px-3 text-slate-100"
          >
            <option value="nenhum">Sem ordenação</option>
            <option value="desc">4 para 1</option>
            <option value="asc">1 para 4</option>
          </select>
        </label>
        <details className="ml-auto">
          <summary className="cursor-pointer rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800">
            Personalizar colunas
          </summary>
          <div className="absolute z-30 mt-2 max-h-96 w-80 overflow-y-auto rounded-xl border border-slate-700 bg-slate-950 p-4 shadow-2xl">
            {config.ordem.map((id) => {
              const coluna = colunas.find((item) => item.id === id)!;
              return (
                <div
                  key={id}
                  draggable
                  onDragStart={() => setArrastando(id)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => soltarColuna(id)}
                  className="flex items-center justify-between gap-3 rounded px-2 py-2 hover:bg-slate-900"
                >
                  <label className="flex items-center gap-2 text-sm text-slate-200">
                    <input
                      type="checkbox"
                      checked={config.visiveis.includes(id)}
                      disabled={coluna.fixa}
                      onChange={() => alternarColuna(id)}
                    />
                    {coluna.titulo}
                  </label>
                  <span aria-hidden="true" className="cursor-grab text-slate-500">⋮⋮</span>
                </div>
              );
            })}
          </div>
        </details>
        <button type="button" onClick={exportarCsv} className="min-h-10 rounded-lg border border-slate-600 px-3 text-sm font-semibold text-slate-200 hover:bg-slate-800">
          Exportar Excel/CSV
        </button>
        <button type="button" onClick={() => window.print()} className="min-h-10 rounded-lg border border-slate-600 px-3 text-sm font-semibold text-slate-200 hover:bg-slate-800">
          Exportar PDF
        </button>
      </div>

      {erro && (
        <p role="alert" className="mb-4 rounded-lg border border-rose-800 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          {erro}
        </p>
      )}

      <section aria-labelledby="caldeiras-heading" className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900/80">
        <div className="border-b border-slate-700 px-5 py-4">
          <h2 id="caldeiras-heading" className="text-lg font-semibold text-white">
            Caldeiras cadastradas
          </h2>
        </div>
        {carregando ? (
          <p role="status" className="px-5 py-10 text-center text-slate-300">Carregando caldeiras...</p>
        ) : caldeirasFiltradas.length === 0 ? (
          <p role="status" className="px-5 py-10 text-center text-slate-300">Nenhuma caldeira encontrada para os filtros selecionados.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-center text-sm">
              <thead style={{ backgroundColor: "#4472C4" }} className="text-white">
                <tr>
                  {visiveis.map((id) => (
                    <th key={id} scope="col" className="border border-blue-800 px-3 py-3 font-bold">
                      {colunas.find((coluna) => coluna.id === id)?.titulo}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700 text-slate-200">
                {caldeirasFiltradas.map((caldeira, indice) => {
                  const regioes = rankearRegioes(caldeira.regioes ?? []);
                  const regiao = regioes[0];
                  const dias = diasAteInspecao(caldeira.proximaInspecao);
                  const vencidaOuProxima = dias < 0 || dias <= 90;
                  return (
                    <tr key={caldeira.id} className="h-14 hover:bg-slate-800/40">
                      {visiveis.map((id) => (
                        <td key={id} className="border border-slate-700 px-3 py-3">
                          {id === "item" && indice + 1}
                          {id === "nome" && (
                            <div className="space-y-1">
                              <span className="block font-semibold text-white">{caldeira.nome}</span>
                              {caldeira.historicoDocumentos?.map((documento) => (
                                <a
                                  key={documento.id}
                                  href={`/api/caldeiras/${caldeira.id}/documentos/${documento.id}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="block text-xs font-medium text-sky-300 underline decoration-sky-700 underline-offset-4 hover:text-sky-200"
                                >
                                  PDF: {documento.nome}
                                </a>
                              ))}
                              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                                <a
                                  href={`/caldeiras/${encodeURIComponent(caldeira.id)}/relatorios`}
                                  className="font-medium text-sky-300 underline underline-offset-4 hover:text-sky-200"
                                >
                                  Inspeções, regiões e sub-regiões
                                </a>
                                <a
                                  href={`/caldeiras/${encodeURIComponent(caldeira.id)}/exportar`}
                                  className="font-medium text-sky-300 underline underline-offset-4 hover:text-sky-200"
                                >
                                  Exportar cadastro completo
                                </a>
                              </div>
                            </div>
                          )}
                          {id === "status" && rotuloStatus(caldeira.status)}
                          {id === "pmta" && formatarNumero(caldeira.pmtaBar)}
                          {id === "inspecao" && (
                            <span className={vencidaOuProxima ? "font-bold text-red-400" : ""}>
                              {formatarData(caldeira.proximaInspecao)}
                            </span>
                          )}
                          {id === "vida" && formatarNumero(caldeira.expectativaVidaAnos)}
                          {id === "classe" && <ClasseConservacaoBadge classe={caldeira.classe} />}
                          {id === "regiao" && regiao && (
                            <button
                              type="button"
                              onClick={() => abrirDetalhes(caldeira)}
                              className="font-medium text-sky-300 underline decoration-sky-700 underline-offset-4 hover:text-sky-200"
                            >
                              {regiao.nome}
                            </button>
                          )}
                          {id === "fabricante" && (caldeira.fabricante ?? "Não informado")}
                          {id === "ano" && (caldeira.anoFabricacao ?? "Não informado")}
                          {id === "pressao" && (caldeira.pressaoOperacaoBar ? formatarNumero(caldeira.pressaoOperacaoBar) : "Não informado")}
                          {id === "local" && (caldeira.local ?? "Não informado")}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <LegendaClassesConservacao />

      {regiaoSelecionada && caldeiraSelecionada && (
        <div>
          <RegiaoDrawer regiao={regiaoSelecionada} onClose={fecharDetalhes} />
          {caldeiraSelecionada.historicoDocumentos?.length ? (
            <div className="fixed bottom-24 left-8 z-[60] max-w-sm rounded-xl border border-slate-700 bg-slate-950 p-4 shadow-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                Histórico documental
              </p>
              <div className="mt-2 space-y-2">
                {caldeiraSelecionada.historicoDocumentos.map((documento) => (
                  <a
                    key={documento.id}
                    href={`/api/caldeiras/${caldeiraSelecionada.id}/documentos/${documento.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-sm font-medium text-sky-300 underline decoration-sky-700 underline-offset-4 hover:text-sky-200"
                  >
                    {documento.nome}
                  </a>
                ))}
              </div>
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => router.push(`/caldeiras/${caldeiraSelecionada.id}/regioes`)}
            className="fixed bottom-8 right-8 z-[60] rounded-lg bg-sky-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-xl"
          >
            Ver todas as regiões desta caldeira
          </button>
        </div>
      )}
    </div>
  );
}
