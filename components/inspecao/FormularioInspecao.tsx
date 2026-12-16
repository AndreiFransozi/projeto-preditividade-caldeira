"use client";

import { useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import {
  regioesAquatubularesFixas,
  regioesFlamotubularesFixas,
  subRegioesAquatubularesFixas,
} from "@/lib/constants";
import { criarCaracterizacaoRegiaoVazia } from "@/lib/utils";
import SecaoDadosInspecao from "@/components/inspecao/SecaoDadosInspecao";
import SecaoEmpresaResponsavel from "@/components/inspecao/SecaoEmpresaResponsavel";
import SecaoInspetores from "@/components/inspecao/SecaoInspetores";
import SecaoRegioesCaldeira from "@/components/inspecao/SecaoRegioesCaldeira";
import SecaoQuantidadeTubos from "@/components/inspecao/SecaoQuantidadeTubos";
import {
  inspecaoSchema,
  type InspecaoFormData,
  type InspecaoFormInput,
} from "@/lib/schemas";

function criarValoresIniciais(): InspecaoFormInput {
  return {
    inspecao: {
      caldeiraId: "",
      tipoCaldeira: "aquatubular",
      tipoInspecao: "",
      empresaInspecao: "",
      outrasInformacoes: "",
      responsavelTecnico: "",
      numeroCreaPlh: "",
      ufCrea: "",
      dataInspecao: "",
      numeroArt: "",
      inspetores: [],
      regioesFlamotubulares: regioesFlamotubularesFixas.map((regiao) => ({
        ...regiao,
        personalizada: false,
        ...(regiao.id === "camara-combustao" ? { tipoCamara: "" as const } : {}),
        caracterizacao: criarCaracterizacaoRegiaoVazia(),
      })),
      regioesAquatubulares: regioesAquatubularesFixas.map((regiao) => ({
        ...regiao,
        personalizada: false,
        subRegioes: subRegioesAquatubularesFixas.map((subRegiao) => ({
          ...subRegiao,
          caracterizacao: criarCaracterizacaoRegiaoVazia(),
        })),
        outrasSecoes: [
          {
            id: "tubos-trecho-reto",
            nome: "Tubos trecho reto",
            texto: "",
            personalizada: false,
          },
          {
            id: "curvas-inferiores",
            nome: "Curvas inferiores",
            texto: "",
            personalizada: false,
          },
        ],
      })),
      quantidadeTubos: {
        paredeFrontal: "",
        paredeTraseira: "",
        paredeLateralEsquerda: "",
        paredeLateralDireita: "",
      },
    },
  };
}

export default function FormularioInspecao() {
  const [documentos, setDocumentos] = useState<File[]>([]);
  const [erroDocumentos, setErroDocumentos] = useState("");
  const [avisoPersistencia, setAvisoPersistencia] = useState("");
  const documentosInput = useRef<HTMLInputElement>(null);
  const [nomeInspetor, setNomeInspetor] = useState("");
  const [qualificacao, setQualificacao] = useState("");
  const [mostrarAvisoRascunho, setMostrarAvisoRascunho] = useState(false);
  const form = useForm<InspecaoFormInput, unknown, InspecaoFormData>({
    resolver: zodResolver(inspecaoSchema),
    defaultValues: criarValoresIniciais(),
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  function onSubmit() {
    setAvisoPersistencia(
      "Os dados foram validados, mas não foram salvos. O cadastro de inspeções ainda não está conectado ao servidor."
    );
  }

  function selecionarDocumentos(arquivos: File[]) {
    const invalido = arquivos.find(
      (arquivo) =>
        arquivo.type !== "application/pdf" ||
        !arquivo.name.toLowerCase().endsWith(".pdf") ||
        arquivo.size > 4 * 1024 * 1024
    );
    if (invalido) {
      setErroDocumentos(
        invalido.size > 4 * 1024 * 1024
          ? "Cada PDF deve ter no máximo 4 MB."
          : "Selecione apenas arquivos PDF."
      );
      setDocumentos([]);
      if (documentosInput.current) documentosInput.current.value = "";
      return;
    }

    setErroDocumentos("");
    setAvisoPersistencia("");
    setDocumentos(arquivos);
  }

  function limparFormulario() {
    form.reset();
    setDocumentos([]);
    setErroDocumentos("");
    setAvisoPersistencia("");
    if (documentosInput.current) documentosInput.current.value = "";
    setNomeInspetor("");
    setQualificacao("");
    setMostrarAvisoRascunho(false);
  }

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(event) => {
          if (nomeInspetor.trim() || qualificacao.trim()) {
            event.preventDefault();
            setMostrarAvisoRascunho(true);
            return;
          }

          setMostrarAvisoRascunho(false);
          void form.handleSubmit(onSubmit)(event);
        }}
        className="space-y-5"
      >
        <SecaoEmpresaResponsavel />
        <SecaoDadosInspecao />
        <SecaoInspetores
          nomeInspetor={nomeInspetor}
          qualificacao={qualificacao}
          onNomeInspetorChange={(valor) => {
            setNomeInspetor(valor);
            setMostrarAvisoRascunho(false);
          }}
          onQualificacaoChange={(valor) => {
            setQualificacao(valor);
            setMostrarAvisoRascunho(false);
          }}
          mostrarAvisoRascunho={mostrarAvisoRascunho}
        />
        <SecaoRegioesCaldeira
          tipoDisponivelDoModelo
        />
        <SecaoQuantidadeTubos />

        <section
          aria-labelledby="documentos-inspecao-heading"
          className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5 shadow-xl shadow-black/10 sm:p-7"
        >
          <div className="mb-6 border-b border-slate-700 pb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
              Seção 5
            </p>
            <h2
              id="documentos-inspecao-heading"
              className="mt-1 text-xl font-semibold text-white"
            >
              Anexar documentos da inspeção
            </h2>
          </div>
          <label
            htmlFor="documentos-inspecao"
            className="text-sm font-medium text-slate-200"
          >
            Documentos em PDF
          </label>
          <input
            ref={documentosInput}
            id="documentos-inspecao"
            type="file"
            accept="application/pdf,.pdf"
            multiple
            onChange={(event) =>
              selecionarDocumentos(Array.from(event.target.files ?? []))
            }
            className="mt-2 block min-h-11 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100 file:mr-3 file:rounded-md file:border-0 file:bg-sky-500 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-slate-950"
            aria-invalid={Boolean(erroDocumentos)}
            aria-describedby={
              erroDocumentos
                ? "documentos-inspecao-erro"
                : "documentos-inspecao-nota"
            }
          />
          {erroDocumentos ? (
            <p
              id="documentos-inspecao-erro"
              className="mt-2 text-sm text-rose-300"
              role="alert"
            >
              {erroDocumentos}
            </p>
          ) : (
            <p
              id="documentos-inspecao-nota"
              className="mt-2 text-xs text-slate-400"
            >
              Opcional. PDFs de até 4 MB cada. Os arquivos ficam apenas nesta
              tela e ainda não são enviados ao servidor.
            </p>
          )}
          {documentos.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-slate-300">
              {documentos.map((documento) => (
                <li key={`${documento.name}-${documento.lastModified}`}>
                  {documento.name}
                </li>
              ))}
            </ul>
          )}
        </section>

        {avisoPersistencia && (
          <p
            role="alert"
            className="rounded-lg border border-amber-800 bg-amber-950/40 px-4 py-3 text-sm text-amber-200"
          >
            {avisoPersistencia}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={limparFormulario}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-600 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-slate-400 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Limpar
          </button>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-sky-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            Validar cadastro
          </button>
        </div>
      </form>
    </FormProvider>
  );
}
