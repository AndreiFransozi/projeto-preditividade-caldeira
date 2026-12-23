"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

interface SubRegiao {
  id: string;
  codigo: string;
  nome: string;
  material: string | null;
  temperatura_calculo: number | null;
  tensao_maxima_admissivel: number | null;
  pressao_calculo: number | null;
  diametro_externo: number | null;
  espessura_nominal: number | null;
  espessura_minima_calculada: number | null;
  espessura_minima_recomendada: number | null;
  data_inicio_operacao: string | null;
}

interface Regiao {
  id: string;
  tipo_regiao: string;
  codigo: string;
  nome: string;
  material: string | null;
  temperatura_calculo: number | null;
  tensao_maxima_admissivel: number | null;
  pressao_calculo: number | null;
  diametro_externo: number | null;
  espessura_nominal: number | null;
  espessura_minima_calculada: number | null;
  espessura_minima_recomendada: number | null;
  data_inicio_operacao: string | null;
  classe_conservacao: number | null;
  criticidade: number | null;
  espessura_atual_mm: number | null;
  espessura_minima_mm: number | null;
  vida_remanescente_anos: number | null;
  conduta_tecnica: string | null;
  inspecao_subregioes: SubRegiao[];
}

interface Inspecao {
  id: string;
  tipo_inspecao: string;
  empresa_inspecao: string;
  responsavel_tecnico: string;
  numero_crea_plh: string;
  uf_crea: string;
  data_inspecao: string;
  numero_art: string;
  inspecao_regioes: Regiao[];
  inspecao_inspetores: { inspetores: { nome: string; qualificacao: string } | null }[];
  inspecao_documentos: { id: string; nome: string }[];
}

interface Caldeira {
  id: string;
  descricao_curta: string;
  numero_equipamento: string;
  inspecoes: Inspecao[];
}

function dataFormatada(value: string) {
  if (!value) return "Não informada";
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? "Não informada"
    : new Intl.DateTimeFormat("pt-BR").format(parsed);
}

function valor(value: number | null | undefined, sufixo = "") {
  if (value == null) return "Não informado";
  return `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(value)}${sufixo}`;
}

export default function RelatoriosCaldeira() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [caldeira, setCaldeira] = useState<Caldeira | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let cancelado = false;
    async function carregar() {
      try {
        const response = await fetch(
          `/api/caldeiras/${encodeURIComponent(id)}/dados-completos`,
          { cache: "no-store" }
        );
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error || "Não foi possível carregar os registros.");
        }
        if (!cancelado) setCaldeira(result.caldeira as Caldeira);
      } catch (loadError) {
        if (!cancelado) {
          setErro(
            loadError instanceof Error
              ? loadError.message
              : "Não foi possível carregar os registros."
          );
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }
    void carregar();
    return () => {
      cancelado = true;
    };
  }, [id, router]);

  const regioes = (caldeira?.inspecoes ?? []).flatMap((inspecao) =>
    (inspecao.inspecao_regioes ?? []).map((regiao) => ({ inspecao, regiao }))
  );
  const subRegioes = regioes.flatMap(({ inspecao, regiao }) =>
    (regiao.inspecao_subregioes ?? []).map((subRegiao) => ({
      inspecao,
      regiao,
      subRegiao,
    }))
  );
  const nomeCaldeira = caldeira?.descricao_curta || caldeira?.numero_equipamento;

  return (
    <section>
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-300">
          SafeLife AI · Histórico
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Registros da caldeira {nomeCaldeira ? `· ${nomeCaldeira}` : ""}
        </h1>
        <p className="mt-3 max-w-3xl text-sm text-slate-300">
          Inspeções, regiões e sub-regiões salvas para esta caldeira.
        </p>
        {caldeira && (
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={`/caracterizacao-inspecao?caldeira=${encodeURIComponent(caldeira.id)}`}
              className="inline-flex min-h-10 items-center rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
            >
              Cadastrar inspeção, regiões e sub-regiões
            </a>
            <a
              href={`/caldeiras/${encodeURIComponent(caldeira.id)}/exportar`}
              className="inline-flex min-h-10 items-center rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Exportar cadastro completo
            </a>
            <a
              href={`/caldeiras/${encodeURIComponent(caldeira.id)}/regioes`}
              className="inline-flex min-h-10 items-center rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Voltar ao ranking de regiões
            </a>
          </div>
        )}
      </header>

      {erro && (
        <p role="alert" className="mb-5 rounded-lg border border-rose-800 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          {erro}
        </p>
      )}
      {carregando ? (
        <p role="status" className="rounded-xl border border-slate-700 bg-slate-900/80 px-5 py-10 text-center text-slate-300">
          Carregando registros...
        </p>
      ) : caldeira ? (
        <div className="space-y-8">
          <section aria-labelledby="inspecoes-heading" className="overflow-x-auto rounded-2xl border border-slate-700 bg-slate-900/80">
            <h2 id="inspecoes-heading" className="px-5 py-4 text-xl font-semibold text-white">
              Inspeções ({caldeira.inspecoes?.length ?? 0})
            </h2>
            {(caldeira.inspecoes ?? []).length === 0 ? (
              <p className="px-5 pb-5 text-sm text-slate-300">Nenhuma inspeção cadastrada.</p>
            ) : (
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-blue-700 text-white">
                  <tr>
                    <th className="px-4 py-3">Data</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Empresa de inspeção</th>
                    <th className="px-4 py-3">Responsável técnico</th>
                    <th className="px-4 py-3">ART</th>
                    <th className="px-4 py-3">Regiões</th>
                    <th className="px-4 py-3">Documentos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700 text-slate-200">
                  {caldeira.inspecoes.map((inspecao) => (
                    <tr key={inspecao.id}>
                      <td className="px-4 py-3">{dataFormatada(inspecao.data_inspecao)}</td>
                      <td className="px-4 py-3">{inspecao.tipo_inspecao}</td>
                      <td className="px-4 py-3">{inspecao.empresa_inspecao}</td>
                      <td className="px-4 py-3">
                        {inspecao.responsavel_tecnico}
                        <span className="block text-xs text-slate-400">
                          CREA {inspecao.numero_crea_plh}/{inspecao.uf_crea}
                        </span>
                      </td>
                      <td className="px-4 py-3">{inspecao.numero_art}</td>
                      <td className="px-4 py-3">{inspecao.inspecao_regioes?.length ?? 0}</td>
                      <td className="px-4 py-3">
                        {(inspecao.inspecao_documentos ?? []).map((documento) => (
                          <span key={documento.id} className="block">{documento.nome}</span>
                        ))}
                        {inspecao.inspecao_documentos?.length ? "" : "Nenhum"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section aria-labelledby="regioes-heading" className="overflow-x-auto rounded-2xl border border-slate-700 bg-slate-900/80">
            <h2 id="regioes-heading" className="px-5 py-4 text-xl font-semibold text-white">
              Regiões cadastradas ({regioes.length})
            </h2>
            {regioes.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-slate-300">Nenhuma região registrada nas inspeções.</p>
            ) : (
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-blue-700 text-white">
                  <tr>
                    <th className="px-4 py-3">Inspeção</th>
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Região</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Material</th>
                    <th className="px-4 py-3">Temperatura de cálculo</th>
                    <th className="px-4 py-3">Tensão admissível</th>
                    <th className="px-4 py-3">Pressão de cálculo</th>
                    <th className="px-4 py-3">Diâmetro externo</th>
                    <th className="px-4 py-3">Espessura nominal</th>
                    <th className="px-4 py-3">Espessura mínima calculada</th>
                    <th className="px-4 py-3">Espessura mínima recomendada</th>
                    <th className="px-4 py-3">Início de operação</th>
                    <th className="px-4 py-3">Classe</th>
                    <th className="px-4 py-3">Criticidade</th>
                    <th className="px-4 py-3">Espessura atual</th>
                    <th className="px-4 py-3">Espessura mínima</th>
                    <th className="px-4 py-3">Vida remanescente</th>
                    <th className="px-4 py-3">Conduta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700 text-slate-200">
                  {regioes.map(({ inspecao, regiao }) => (
                    <tr key={regiao.id}>
                      <td className="px-4 py-3">{dataFormatada(inspecao.data_inspecao)}</td>
                      <td className="px-4 py-3">{regiao.codigo}</td>
                      <td className="px-4 py-3">{regiao.nome}</td>
                      <td className="px-4 py-3">{regiao.tipo_regiao}</td>
                      <td className="px-4 py-3">{regiao.material ?? "Não informado"}</td>
                      <td className="px-4 py-3">{valor(regiao.temperatura_calculo)}</td>
                      <td className="px-4 py-3">{valor(regiao.tensao_maxima_admissivel)}</td>
                      <td className="px-4 py-3">{valor(regiao.pressao_calculo)}</td>
                      <td className="px-4 py-3">{valor(regiao.diametro_externo, " mm")}</td>
                      <td className="px-4 py-3">{valor(regiao.espessura_nominal, " mm")}</td>
                      <td className="px-4 py-3">{valor(regiao.espessura_minima_calculada, " mm")}</td>
                      <td className="px-4 py-3">{valor(regiao.espessura_minima_recomendada, " mm")}</td>
                      <td className="px-4 py-3">{dataFormatada(regiao.data_inicio_operacao ?? "")}</td>
                      <td className="px-4 py-3">{regiao.classe_conservacao ?? "Não informada"}</td>
                      <td className="px-4 py-3">{valor(regiao.criticidade)}</td>
                      <td className="px-4 py-3">{valor(regiao.espessura_atual_mm, " mm")}</td>
                      <td className="px-4 py-3">{valor(regiao.espessura_minima_mm, " mm")}</td>
                      <td className="px-4 py-3">{valor(regiao.vida_remanescente_anos, " anos")}</td>
                      <td className="px-4 py-3">{regiao.conduta_tecnica ?? "Não informada"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section aria-labelledby="subregioes-heading" className="overflow-x-auto rounded-2xl border border-slate-700 bg-slate-900/80">
            <h2 id="subregioes-heading" className="px-5 py-4 text-xl font-semibold text-white">
              Sub-regiões cadastradas ({subRegioes.length})
            </h2>
            {subRegioes.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-slate-300">Nenhuma sub-região registrada nas inspeções.</p>
            ) : (
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-blue-700 text-white">
                  <tr>
                    <th className="px-4 py-3">Inspeção</th>
                    <th className="px-4 py-3">Região</th>
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Sub-região</th>
                    <th className="px-4 py-3">Material</th>
                    <th className="px-4 py-3">Temperatura de cálculo</th>
                    <th className="px-4 py-3">Tensão admissível</th>
                    <th className="px-4 py-3">Pressão de cálculo</th>
                    <th className="px-4 py-3">Diâmetro externo</th>
                    <th className="px-4 py-3">Espessura nominal</th>
                    <th className="px-4 py-3">Espessura mínima calculada</th>
                    <th className="px-4 py-3">Espessura mínima recomendada</th>
                    <th className="px-4 py-3">Início de operação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700 text-slate-200">
                  {subRegioes.map(({ inspecao, regiao, subRegiao }) => (
                    <tr key={subRegiao.id}>
                      <td className="px-4 py-3">{dataFormatada(inspecao.data_inspecao)}</td>
                      <td className="px-4 py-3">{regiao.nome}</td>
                      <td className="px-4 py-3">{subRegiao.codigo}</td>
                      <td className="px-4 py-3">{subRegiao.nome || subRegiao.codigo}</td>
                      <td className="px-4 py-3">{subRegiao.material ?? "Não informado"}</td>
                      <td className="px-4 py-3">{valor(subRegiao.temperatura_calculo)}</td>
                      <td className="px-4 py-3">{valor(subRegiao.tensao_maxima_admissivel)}</td>
                      <td className="px-4 py-3">{valor(subRegiao.pressao_calculo)}</td>
                      <td className="px-4 py-3">{valor(subRegiao.diametro_externo, " mm")}</td>
                      <td className="px-4 py-3">{valor(subRegiao.espessura_nominal, " mm")}</td>
                      <td className="px-4 py-3">{valor(subRegiao.espessura_minima_calculada, " mm")}</td>
                      <td className="px-4 py-3">{valor(subRegiao.espessura_minima_recomendada, " mm")}</td>
                      <td className="px-4 py-3">{dataFormatada(subRegiao.data_inicio_operacao ?? "")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      ) : null}
    </section>
  );
}
