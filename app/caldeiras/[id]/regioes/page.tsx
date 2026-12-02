"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import ClasseConservacaoBadge from "@/components/caldeira/ClasseConservacaoBadge";
import {
  getMinhasCaldeiras,
  getRegioesRankeadas,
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
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const caldeiraLocal = getMinhasCaldeiras().find((caldeira) => caldeira.id === id);
  const [nomeCaldeira, setNomeCaldeira] = useState(
    caldeiraLocal?.nome ?? "Caldeira"
  );
  const [regioes, setRegioes] = useState<RegiaoCaldeira[]>(
    getRegioesRankeadas(id)
  );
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
          }
        } else if (resposta.status === 401) {
          // Mantém os dados locais usados pelo modo de visualização.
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
  }, [id]);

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
      </div>
    </main>
  );
}
