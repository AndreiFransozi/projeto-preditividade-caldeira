"use client";

import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import FormularioProprietario from "@/components/caracterizacao/FormularioProprietario";
import ResponsavelCaldeira from "@/components/caracterizacao/ResponsavelCaldeira";
import {
  caracterizacaoSchema,
  type CaracterizacaoFormData,
} from "@/lib/schemas";

export default function CaracterizacaoEquipamentoPage() {
  const router = useRouter();
  const [mensagem, setMensagem] = useState<{
    tipo: "erro" | "sucesso";
    texto: string;
  } | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [usuario, setUsuario] = useState<{
    nome: string;
    empresa: string;
    email: string;
  } | null>(null);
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

  useEffect(() => {
    let cancelado = false;

    async function carregarEmpresa() {
      try {
        const resposta = await fetch("/api/empresa", { cache: "no-store" });
        if (resposta.status === 401) {
          router.replace("/login");
          return;
        }

        const resultado = await resposta.json();
        if (!resposta.ok) {
          throw new Error(
            resultado.error || "Não foi possível carregar o cadastro."
          );
        }

        if (!cancelado) {
          setUsuario(resultado.usuario ?? null);
          if (resultado.empresa) form.reset(resultado.empresa);
        }
      } catch (erro) {
        if (!cancelado) {
          setMensagem({
            tipo: "erro",
            texto:
              erro instanceof Error
                ? erro.message
                : "Não foi possível carregar o cadastro da empresa.",
          });
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }

    void carregarEmpresa();
    return () => {
      cancelado = true;
    };
  }, [form, router]);

  async function onSubmit(dados: CaracterizacaoFormData) {
    setSalvando(true);
    setMensagem(null);
    try {
      const resposta = await fetch("/api/empresa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
      });
      if (resposta.status === 401) {
        router.replace("/login");
        return;
      }

      const resultado = await resposta.json();
      if (!resposta.ok) {
        throw new Error(resultado.error || "Não foi possível salvar.");
      }
      setMensagem({
        tipo: "sucesso",
        texto: "Cadastro da empresa e contatos salvo com sucesso.",
      });
    } catch (erro) {
      setMensagem({
        tipo: "erro",
        texto:
          erro instanceof Error
            ? erro.message
            : "Não foi possível salvar o cadastro da empresa.",
      });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-300">
            SafeLife AI · Equipamentos
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Cadastro da empresa e usuários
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
            {usuario && (
              <section className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5 shadow-xl shadow-black/10 sm:p-7">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
                  Conta de acesso
                </p>
                <h2 className="mt-1 text-xl font-semibold text-white">
                  Usuário cadastrado
                </h2>
                <p className="mt-2 text-sm text-slate-300">
                  {usuario.nome || usuario.email}
                  {usuario.empresa ? ` · ${usuario.empresa}` : ""}
                  {usuario.email ? ` · ${usuario.email}` : ""}
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  Novos usuários criam suas próprias contas pela opção “Criar
                  conta” na tela de acesso. Os cadastros de caldeiras permanecem
                  separados por conta.
                </p>
              </section>
            )}
            <fieldset
              disabled={carregando || salvando}
              className="min-w-0 space-y-5 border-0 p-0"
            >
              <FormularioProprietario />
              <ResponsavelCaldeira />
            </fieldset>

            {mensagem && (
              <p
                role={mensagem.tipo === "erro" ? "alert" : "status"}
                className={`rounded-lg border px-4 py-3 text-sm ${
                  mensagem.tipo === "erro"
                    ? "border-rose-800 bg-rose-950/40 text-rose-200"
                    : "border-emerald-800 bg-emerald-950/40 text-emerald-200"
                }`}
              >
                {mensagem.texto}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  form.reset();
                  setMensagem(null);
                }}
                disabled={carregando || salvando}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-600 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-slate-400 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                Limpar
              </button>
              <button
                type="submit"
                disabled={carregando || salvando}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-sky-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
              >
                {carregando
                  ? "Carregando..."
                  : salvando
                    ? "Salvando..."
                    : "Salvar cadastro"}
              </button>
            </div>
          </form>
        </FormProvider>
      </div>
    </main>
  );
}
