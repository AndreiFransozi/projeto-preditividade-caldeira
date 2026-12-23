"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

interface CaldeiraExportavel {
  descricao_curta: string;
  numero_equipamento: string;
  inspecoes?: {
    inspecao_regioes?: {
      inspecao_subregioes?: unknown[];
    }[];
  }[];
  [key: string]: unknown;
}

function contar(caldeira: CaldeiraExportavel) {
  const regioes = (caldeira.inspecoes ?? []).flatMap(
    (inspecao) => inspecao.inspecao_regioes ?? []
  );
  return {
    inspecoes: caldeira.inspecoes?.length ?? 0,
    regioes: regioes.length,
    subRegioes: regioes.reduce(
      (total, regiao) => total + (regiao.inspecao_subregioes?.length ?? 0),
      0
    ),
  };
}

function linhasExportacao(
  secao: string,
  valor: unknown,
  caminho: string,
  registro: string,
  linhas: string[][]
) {
  if (valor === null || valor === undefined || typeof valor !== "object") {
    linhas.push([secao, caminho, registro, valor == null ? "" : String(valor)]);
    return;
  }
  if (Array.isArray(valor)) {
    valor.forEach((item, index) =>
      linhasExportacao(
        secao,
        item,
        caminho,
        `${registro ? `${registro}.` : ""}${index + 1}`,
        linhas
      )
    );
    return;
  }
  Object.entries(valor as Record<string, unknown>).forEach(([chave, item]) =>
    linhasExportacao(
      secao,
      item,
      caminho ? `${caminho}.${chave}` : chave,
      registro,
      linhas
    )
  );
}

function campoCsv(value: string) {
  const safe = /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

function baixarCsv(caldeira: CaldeiraExportavel) {
  const linhas: string[][] = [["Seção", "Campo", "Registro", "Valor"]];
  const relacionamentos = new Set([
    "caldeira_combustiveis",
    "caldeira_documentos",
    "inspecoes",
  ]);
  Object.entries(caldeira).forEach(([chave, valor]) => {
    if (!relacionamentos.has(chave)) {
      linhasExportacao("Caldeira", valor, chave, "", linhas);
    }
  });
  for (const [chave, rotulo] of [
    ["caldeira_combustiveis", "Combustíveis"],
    ["caldeira_documentos", "Documentos da caldeira"],
    ["inspecoes", "Inspeções"],
  ] as const) {
    linhasExportacao(rotulo, caldeira[chave], "", "", linhas);
  }
  const csv = linhas.map((linha) => linha.map(campoCsv).join(";")).join("\r\n");
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const nome = (caldeira.descricao_curta || caldeira.numero_equipamento || "caldeira")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  link.download = `${nome}-cadastro-completo.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ExportarCaldeira() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [caldeira, setCaldeira] = useState<CaldeiraExportavel | null>(null);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);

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
          throw new Error(result.error || "Não foi possível carregar a caldeira.");
        }
        if (!cancelado) setCaldeira(result.caldeira as CaldeiraExportavel);
      } catch (loadError) {
        if (!cancelado) {
          setErro(
            loadError instanceof Error
              ? loadError.message
              : "Não foi possível carregar a caldeira."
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

  const contagem = caldeira ? contar(caldeira) : null;

  return (
    <section>
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-300">
        SafeLife AI · Exportação
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
        Exportar dados completos da caldeira
      </h1>
      {carregando ? (
        <p role="status" className="mt-6 rounded-xl border border-slate-700 bg-slate-900/80 px-5 py-8 text-slate-300">
          Carregando cadastro...
        </p>
      ) : erro ? (
        <p role="alert" className="mt-6 rounded-lg border border-rose-800 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          {erro}
        </p>
      ) : caldeira && contagem ? (
        <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-900/80 p-6">
          <h2 className="text-xl font-semibold text-white">
            {caldeira.descricao_curta || caldeira.numero_equipamento}
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            O arquivo inclui todos os campos cadastrados da caldeira,
            combustíveis, documentos vinculados, inspeções, inspetores, regiões,
            sub-regiões e seções.
          </p>
          <dl className="mt-5 grid gap-3 text-sm text-slate-200 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-700 p-3">
              Inspeções: <strong>{contagem.inspecoes}</strong>
            </div>
            <div className="rounded-lg border border-slate-700 p-3">
              Regiões: <strong>{contagem.regioes}</strong>
            </div>
            <div className="rounded-lg border border-slate-700 p-3">
              Sub-regiões: <strong>{contagem.subRegioes}</strong>
            </div>
          </dl>
          <p className="mt-4 text-xs text-slate-400">
            A exportação é um CSV com codificação compatível com Excel.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => baixarCsv(caldeira)}
              className="inline-flex min-h-11 items-center rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
            >
              Baixar arquivo CSV
            </button>
            <a
              href={`/caldeiras/${encodeURIComponent(id)}/relatorios`}
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-600 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Ver inspeções, regiões e sub-regiões
            </a>
            <button
              type="button"
              onClick={() => router.push("/minhas-caldeiras")}
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-600 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Voltar às caldeiras
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
