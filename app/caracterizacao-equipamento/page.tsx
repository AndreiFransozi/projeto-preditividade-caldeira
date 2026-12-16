"use client";

import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import FormularioProprietario from "@/components/caracterizacao/FormularioProprietario";
import ResponsavelCaldeira from "@/components/caracterizacao/ResponsavelCaldeira";
import {
  caracterizacaoSchema,
  type CaracterizacaoFormData,
} from "@/lib/schemas";

export default function CaracterizacaoEquipamentoPage() {
  const [avisoPersistencia, setAvisoPersistencia] = useState("");
  const form = useForm<CaracterizacaoFormData>({
    resolver: zodResolver(caracterizacaoSchema),
    defaultValues: {
      proprietario: {
        nome: "",
        endereco: "",
        cnpj: "",
        outrasInformacoes: "",
      },
      responsavelContratacao: {
        nome: "",
        email: "",
        telefoneFixo: "",
        celular: "",
      },
      responsavelOperacao: {
        nome: "",
        email: "",
        telefoneFixo: "",
        celular: "",
      },
    },
    mode: "onSubmit",
  });

  function onSubmit() {
    setAvisoPersistencia(
      "Os dados foram validados, mas não foram salvos. O cadastro da empresa ainda não está conectado ao servidor."
    );
  }

  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-300">
            SafeLife AI · Equipamentos
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Caracterização de equipamento
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
            Cadastre a empresa e os contatos responsáveis pela contratação de
            inspeções e pela operação das caldeiras.
          </p>
        </header>

        <FormProvider {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-5"
          >
            <FormularioProprietario />
            <ResponsavelCaldeira />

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
                onClick={() => {
                  form.reset();
                  setAvisoPersistencia("");
                }}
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
      </div>
    </main>
  );
}
