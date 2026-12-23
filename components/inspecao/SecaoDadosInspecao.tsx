"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFormContext } from "react-hook-form";
import type { InspecaoFormData, InspecaoFormInput } from "@/lib/schemas";
import { tiposInspecao } from "@/lib/constants";
import { formatarData } from "@/lib/utils";
import FieldError from "@/components/ui/FieldError";

const inputClassName =
  "mt-2 block w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus-visible:border-sky-400 focus-visible:ring-2 focus-visible:ring-sky-400/30";

const rotulosTipoInspecao: Record<(typeof tiposInspecao)[number], string> = {
  inicial: "Inicial",
  regular: "Regular",
  extraordinaria: "Extraordinária",
  "25-anos": "25 anos",
};

interface CaldeiraOpcao {
  id: string;
  nome: string;
}

export default function SecaoDadosInspecao() {
  const router = useRouter();
  const [caldeiras, setCaldeiras] = useState<CaldeiraOpcao[]>([]);
  const [carregandoCaldeiras, setCarregandoCaldeiras] = useState(true);
  const [erroCaldeiras, setErroCaldeiras] = useState("");
  const {
    control,
    register,
    setValue,
    formState: { errors },
  } = useFormContext<InspecaoFormInput, unknown, InspecaoFormData>();
  const erros = errors.inspecao;

  useEffect(() => {
    let cancelado = false;

    async function carregarCaldeiras() {
      try {
        const caldeiraSelecionada =
          new URLSearchParams(window.location.search).get("caldeira") ?? "";
        const resposta = await fetch("/api/caldeiras", { cache: "no-store" });
        if (resposta.status === 401) {
          router.replace("/login");
          return;
        }
        const resultado = await resposta.json();
        if (!resposta.ok) {
          throw new Error(
            resultado.error || "Não foi possível carregar as caldeiras."
          );
        }
        if (!Array.isArray(resultado.caldeiras)) {
          throw new Error("A resposta de caldeiras está em formato inválido.");
        }
        if (!cancelado) {
          const opcoes: CaldeiraOpcao[] = resultado.caldeiras.map((caldeira: CaldeiraOpcao) => ({
              id: caldeira.id,
              nome: caldeira.nome,
            }));
          setCaldeiras(opcoes);
          if (opcoes.some((caldeira) => caldeira.id === caldeiraSelecionada)) {
            setValue("inspecao.caldeiraId", caldeiraSelecionada);
          }
          setErroCaldeiras("");
        }
      } catch (erroCarregamento) {
        if (!cancelado) {
          setErroCaldeiras(
            erroCarregamento instanceof Error
              ? erroCarregamento.message
              : "Não foi possível carregar as caldeiras."
          );
        }
      } finally {
        if (!cancelado) setCarregandoCaldeiras(false);
      }
    }

    void carregarCaldeiras();
    return () => {
      cancelado = true;
    };
  }, [router, setValue]);

  return (
    <section
      aria-labelledby="dados-inspecao-heading"
      className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5 shadow-xl shadow-black/10 sm:p-7"
    >
      <div className="mb-6 border-b border-slate-700 pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
          Seção 2
        </p>
        <h2
          id="dados-inspecao-heading"
          className="mt-1 text-xl font-semibold text-white"
        >
          Dados da inspeção
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="caldeira-inspecionada"
            className="text-sm font-medium text-slate-200"
          >
            Caldeira inspecionada <span className="text-rose-300">*</span>
          </label>
          <Controller
            name="inspecao.caldeiraId"
            control={control}
            render={({ field }) => (
              <>
                <select
                  {...field}
                  id="caldeira-inspecionada"
                  required
                  disabled={carregandoCaldeiras || caldeiras.length === 0}
                  className={inputClassName}
                  aria-invalid={Boolean(erros?.caldeiraId)}
                  aria-describedby={
                    erros?.caldeiraId
                      ? "caldeira-inspecionada-erro"
                      : undefined
                  }
                >
                  <option value="">
                    {carregandoCaldeiras
                      ? "Carregando..."
                      : "Selecione uma caldeira..."}
                  </option>
                  {caldeiras.map((caldeira) => (
                    <option key={caldeira.id} value={caldeira.id}>
                      {caldeira.nome}
                    </option>
                  ))}
                </select>
                <FieldError
                  id="caldeira-inspecionada-erro"
                  message={erros?.caldeiraId?.message}
                />
              </>
            )}
          />
          {erroCaldeiras ? (
            <p className="mt-2 text-sm text-rose-300" role="alert">
              {erroCaldeiras}
            </p>
          ) : caldeiras.length === 0 && !carregandoCaldeiras ? (
            <p className="mt-2 text-sm text-slate-400">
              Nenhuma caldeira cadastrada.{" "}
              <a className="text-sky-300 underline" href="/caldeira">
                Cadastrar caldeira
              </a>
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="tipo-inspecao"
            className="text-sm font-medium text-slate-200"
          >
            Tipo de inspeção <span className="text-rose-300">*</span>
          </label>
          <select
            id="tipo-inspecao"
            required
            className={inputClassName}
            aria-invalid={Boolean(erros?.tipoInspecao)}
            aria-describedby={
              erros?.tipoInspecao ? "tipo-inspecao-erro" : undefined
            }
            {...register("inspecao.tipoInspecao")}
          >
            <option value="">Selecione...</option>
            {tiposInspecao.map((tipo) => (
              <option key={tipo} value={tipo}>
                {rotulosTipoInspecao[tipo]}
              </option>
            ))}
          </select>
          <FieldError
            id="tipo-inspecao-erro"
            message={erros?.tipoInspecao?.message}
          />
        </div>

        <div>
          <label
            htmlFor="data-inspecao"
            className="text-sm font-medium text-slate-200"
          >
            Data de inspeção <span className="text-rose-300">*</span>
          </label>
          <Controller
            name="inspecao.dataInspecao"
            control={control}
            render={({ field, fieldState }) => (
              <>
                <input
                  {...field}
                  id="data-inspecao"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={10}
                  placeholder="DD/MM/AAAA"
                  required
                  className={inputClassName}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={
                    fieldState.error ? "data-inspecao-erro" : undefined
                  }
                  onChange={(event) =>
                    field.onChange(formatarData(event.target.value))
                  }
                />
                <FieldError
                  id="data-inspecao-erro"
                  message={fieldState.error?.message}
                />
              </>
            )}
          />
        </div>

        <div>
          <label
            htmlFor="numero-art"
            className="text-sm font-medium text-slate-200"
          >
            Número da Anotação de Responsabilidade Técnica (ART) do CREA{" "}
            <span className="text-rose-300">*</span>
          </label>
          <input
            id="numero-art"
            type="text"
            maxLength={20}
            autoComplete="off"
            required
            className={inputClassName}
            aria-invalid={Boolean(erros?.numeroArt)}
            aria-describedby={
              erros?.numeroArt ? "numero-art-erro" : undefined
            }
            {...register("inspecao.numeroArt")}
          />
          <FieldError
            id="numero-art-erro"
            message={erros?.numeroArt?.message}
          />
        </div>
        <div className="md:col-span-2">
          <label
            htmlFor="outras-informacoes-inspecao"
            className="text-sm font-medium text-slate-200"
          >
            Outras informações
          </label>
          <textarea
            id="outras-informacoes-inspecao"
            rows={3}
            maxLength={1000}
            className={inputClassName}
            aria-invalid={Boolean(erros?.outrasInformacoes)}
            aria-describedby={
              erros?.outrasInformacoes
                ? "outras-informacoes-inspecao-erro"
                : undefined
            }
            {...register("inspecao.outrasInformacoes")}
          />
          <FieldError
            id="outras-informacoes-inspecao-erro"
            message={erros?.outrasInformacoes?.message}
          />
        </div>
      </div>
    </section>
  );
}
