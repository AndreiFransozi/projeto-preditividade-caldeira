"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ClasseConservacaoBadge from "@/components/caldeira/ClasseConservacaoBadge";
import {
  rankearRegioes,
  type RegiaoCaldeira,
} from "@/lib/caldeira-dados";

function formatarNumero(valor: number | undefined, casas = 1) {
  if (valor === undefined) return "Não informada";
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(valor);
}

function formatarData(valor: string | undefined) {
  if (!valor) return "Não informada";
  const data = new Date(valor);
  if (!Number.isFinite(data.getTime())) return "Não informada";
  return new Intl.DateTimeFormat("pt-BR").format(data);
}

export default function RegioesCaldeiraPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [nomeCaldeira, setNomeCaldeira] = useState("Caldeira");
  const [regioes, setRegioes] = useState<RegiaoCaldeira[]>([]);
  const [inspecoes, setInspecoes] = useState<
    {
      id: string;
      tipo_inspecao: string;
      empresa_inspecao: string;
      responsavel_tecnico: string;
      data_inspecao: string;
      numero_art: string;
      inspecao_regioes: {
        id: string;
        tipo_regiao: string;
        codigo: string;
        nome: string;
        classe_conservacao: number | null;
        criticidade: number | null;
        espessura_atual_mm: number | null;
        espessura_minima_mm: number | null;
        vida_remanescente_anos: number | null;
        conduta_tecnica: string | null;
        inspecao_subregioes: {
          id: string;
          codigo: string;
          nome: string;
          material: string | null;
          espessura_nominal: number | null;
          espessura_minima_calculada: number | null;
        }[];
      }[];
    }[]
  >([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    async function carregar() {
      try {
        const resposta = await fetch(`/api/caldeiras/${encodeURIComponent(id)}/regioes`, {
          cache: "no-store",
        });
        if (resposta.ok) {
          const dados = await resposta.json();
          if (!cancelado) {
            setNomeCaldeira(dados.caldeira.nome);
            setRegioes(dados.regioes);
            setInspecoes(dados.inspecoes ?? []);
          }
        } else if (resposta.status === 401) {
          router.replace("/login");
          return;
        } else {
          throw new Error("Não foi possível carregar as regiões.");
        }
      } catch (erroCarregamento) {
        if (!cancelado) {
          setErro(
            erroCarregamento instanceof Error
              ? erroCarregamento.message
              : "Não foi possível carregar as regiões."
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
  }, [id, router]);

  const ranking = useMemo(() => rankearRegioes(regioes), [regioes]);

  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-300">
            SafeLife AI · Integridade
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Regiões da caldeira {nomeCaldeira}
          </h1>
          <p className="mt-3 max-w-3xl text-sm text-slate-300">
            Ranking por classe de conservação, vida remanescente e margem de espessura.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={`/caldeiras/${encodeURIComponent(id)}/relatorios`}
              className="inline-flex min-h-10 items-center rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Inspeções e sub-regiões
            </a>
            <a
              href={`/caldeiras/${encodeURIComponent(id)}/exportar`}
              className="inline-flex min-h-10 items-center rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
            >
              Exportar cadastro completo
            </a>
          </div>
        </header>

        {erro && (
          <p role="alert" className="mb-4 rounded-lg border border-rose-800 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
            {erro}
          </p>
        )}

        {carregando ? (
          <p role="status" className="rounded-xl border border-slate-700 bg-slate-900/80 px-5 py-10 text-center text-slate-300">
            Carregando regiões...
          </p>
        ) : ranking.length === 0 ? (
          <p role="status" className="rounded-xl border border-slate-700 bg-slate-900/80 px-5 py-10 text-center text-slate-300">
            Nenhuma região cadastrada para esta caldeira.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-700 bg-slate-900/80">
            <table className="w-full min-w-[760px] border-collapse text-center text-sm">
              <thead style={{ backgroundColor: "#4472C4" }} className="text-white">
                <tr>
                  <th className="border border-blue-800 px-3 py-3">Posição</th>
                  <th className="border border-blue-800 px-3 py-3">Região</th>
                  <th className="border border-blue-800 px-3 py-3">Classe</th>
                  <th className="border border-blue-800 px-3 py-3">Vida remanescente</th>
                  <th className="border border-blue-800 px-3 py-3">Última inspeção</th>
                  <th className="border border-blue-800 px-3 py-3">Conduta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700 text-slate-200">
                {ranking.map((regiao, indice) => (
                  <tr key={regiao.id} className="h-16 hover:bg-slate-800/40">
                    <td className="border border-slate-700 px-3 py-3 font-bold">{indice + 1}</td>
                    <td className="border border-slate-700 px-3 py-3 font-semibold text-white">
                      {regiao.codigo ? `${regiao.codigo} — ` : ""}
                      {regiao.nome}
                    </td>
                    <td className="border border-slate-700 px-3 py-3">
                      <ClasseConservacaoBadge classe={regiao.classe} />
                    </td>
                    <td className="border border-slate-700 px-3 py-3">
                      {formatarNumero(regiao.vidaRemanescenteAnos)} anos
                    </td>
                    <td className="border border-slate-700 px-3 py-3">
                      {formatarData(regiao.ultimaInspecao)}
                    </td>
                    <td className="border border-slate-700 px-3 py-4 text-left">
                      {regiao.condutaTecnica ?? "Não informada"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!carregando && !erro && (
          <section className="mt-8 space-y-4">
            <h2 className="text-2xl font-bold text-white">
              Regiões e sub-regiões das inspeções
            </h2>
            {inspecoes.length === 0 ? (
              <p className="rounded-xl border border-slate-700 bg-slate-900/80 px-5 py-8 text-slate-300">
                As regiões e sub-regiões aparecerão aqui após o cadastro de uma
                inspeção para esta caldeira.
              </p>
            ) : (
              inspecoes.flatMap((inspecao) =>
                inspecao.inspecao_regioes.map((regiao) => (
                  <article
                    key={regiao.id}
                    className="rounded-xl border border-slate-700 bg-slate-900/80 p-5"
                  >
                    <h3 className="font-semibold text-white">
                      {regiao.codigo} — {regiao.nome}
                      <span className="ml-2 text-sm font-normal text-slate-400">
                        · inspeção {formatarData(inspecao.data_inspecao)}
                      </span>
                    </h3>
                    <p className="mt-1 text-sm text-slate-400">
                      {regiao.tipo_regiao} · Classe{" "}
                      {regiao.classe_conservacao ?? "não informada"} ·
                      Criticidade {regiao.criticidade ?? "não informada"}
                    </p>
                    {regiao.inspecao_subregioes.length > 0 && (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full min-w-[600px] text-left text-sm">
                          <thead className="text-slate-300">
                            <tr>
                              <th className="border-b border-slate-700 px-3 py-2">Sub-região</th>
                              <th className="border-b border-slate-700 px-3 py-2">Material</th>
                              <th className="border-b border-slate-700 px-3 py-2">Espessura nominal</th>
                              <th className="border-b border-slate-700 px-3 py-2">Espessura mínima calculada</th>
                            </tr>
                          </thead>
                          <tbody className="text-slate-200">
                            {regiao.inspecao_subregioes.map((subRegiao) => (
                              <tr key={subRegiao.id}>
                                <td className="border-b border-slate-800 px-3 py-2">
                                  {subRegiao.nome || subRegiao.codigo}
                                </td>
                                <td className="border-b border-slate-800 px-3 py-2">
                                  {subRegiao.material ?? "Não informado"}
                                </td>
                                <td className="border-b border-slate-800 px-3 py-2">
                                  {formatarNumero(subRegiao.espessura_nominal ?? undefined)}
                                </td>
                                <td className="border-b border-slate-800 px-3 py-2">
                                  {formatarNumero(subRegiao.espessura_minima_calculada ?? undefined)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </article>
                ))
              )
            )}
          </section>
        )}
      </div>
    </main>
  );
}
