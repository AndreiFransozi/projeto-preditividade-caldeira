"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  FormProvider,
  useForm,
  useFormContext,
  type FieldPath,
} from "react-hook-form";
import { useState } from "react";
import { useRouter } from "next/navigation";
import FieldError from "@/components/ui/FieldError";
import {
  categoriasNr13,
  formasConstrutivasCaldeira,
  statusCaldeira,
  tiposVaporGerado,
} from "@/lib/constants";
import {
  caracterizacaoCaldeiraSchema,
  type CaracterizacaoCaldeiraData,
  type CaracterizacaoCaldeiraInput,
} from "@/lib/schemas";

const valoresIniciais: CaracterizacaoCaldeiraInput = {
  identificacao: {
    descricaoCurta: "",
    numeroEquipamento: "",
    descricaoEquipamento: "",
    numeroPosicaoOperacional: "",
    descricaoPosicao: "",
    categoriaNr13: "",
    dataInicioOperacao: "",
    status: "",
  },
  fabricante: {
    nome: "",
    modelo: "",
    numeroSerie: "",
    numeroOrdemFabricacao: "",
    formaConstrutiva: "",
  },
  dadosTecnicos: {
    capacidadeGeracaoVapor: "",
    capacidadeQueimaSolidos: "",
    pmta: "",
    pressaoNominalTrabalho: "",
    pressaoSaidaVapor: "",
    temperaturaVaporProcesso: "",
    naturezaVaporGerado: "",
    superficieAquecimento: "",
  },
  combustiveis: {
    principal: "",
    auxiliar1: "",
    auxiliar2: "",
  },
};

const inputClassName =
  "mt-2 block min-h-11 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus-visible:border-sky-400 focus-visible:ring-2 focus-visible:ring-sky-400/40";

function CampoTexto({
  id,
  label,
  name,
  error,
  type = "text",
  required = true,
}: {
  id: string;
  label: string;
  name: FieldPath<CaracterizacaoCaldeiraInput>;
  error?: string;
  type?: "text" | "date";
  required?: boolean;
}) {
  const { register } = useFormContext<
    CaracterizacaoCaldeiraInput,
    unknown,
    CaracterizacaoCaldeiraData
  >();

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-slate-200">
        {label}
        {required && <span className="ml-1 text-rose-300">*</span>}
      </label>
      <input
        id={id}
        type={type}
        lang={type === "date" ? "pt-BR" : undefined}
        required={required}
        className={inputClassName}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-erro` : undefined}
        {...register(name)}
      />
      <FieldError id={`${id}-erro`} message={error} />
    </div>
  );
}

function CampoNumerico({
  id,
  label,
  name,
  error,
}: {
  id: string;
  label: string;
  name: FieldPath<CaracterizacaoCaldeiraInput>;
  error?: string;
}) {
  const { register } = useFormContext<
    CaracterizacaoCaldeiraInput,
    unknown,
    CaracterizacaoCaldeiraData
  >();

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-slate-200">
        {label} <span className="ml-1 text-rose-300">*</span>
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        required
        placeholder="0,0"
        className={inputClassName}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-erro` : undefined}
        {...register(name)}
      />
      <FieldError id={`${id}-erro`} message={error} />
    </div>
  );
}

function CampoSelect({
  id,
  label,
  name,
  options,
  error,
}: {
  id: string;
  label: string;
  name: FieldPath<CaracterizacaoCaldeiraInput>;
  options: readonly (string | { value: string; label: string })[];
  error?: string;
}) {
  const { register } = useFormContext<
    CaracterizacaoCaldeiraInput,
    unknown,
    CaracterizacaoCaldeiraData
  >();

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-slate-200">
        {label} <span className="ml-1 text-rose-300">*</span>
      </label>
      <select
        id={id}
        required
        className={inputClassName}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-erro` : undefined}
        {...register(name)}
      >
        <option value="">Selecione...</option>
        {options.map((option) => (
          <option
            key={typeof option === "string" ? option : option.value}
            value={typeof option === "string" ? option : option.value}
          >
            {typeof option === "string" ? option : option.label}
          </option>
        ))}
      </select>
      <FieldError id={`${id}-erro`} message={error} />
    </div>
  );
}

function CabecalhoSecao({
  numero,
  titulo,
  id,
}: {
  numero: number;
  titulo: string;
  id: string;
}) {
  return (
    <div className="mb-5 border-b border-slate-700 pb-4">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
        Seção {numero}
      </p>
      <h2 id={id} className="mt-1 text-lg font-semibold text-white">
        {titulo}
      </h2>
    </div>
  );
}

export default function FormularioCaldeira() {
  const [feedback, setFeedback] = useState<{
    tipo: "sucesso" | "erro" | "info";
    mensagem: string;
  } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [arquivoPdf, setArquivoPdf] = useState<File | null>(null);
  const router = useRouter();
  const form = useForm<
    CaracterizacaoCaldeiraInput,
    unknown,
    CaracterizacaoCaldeiraData
  >({
    resolver: zodResolver(caracterizacaoCaldeiraSchema),
    defaultValues: valoresIniciais,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const errosIdentificacao = form.formState.errors.identificacao;
  const errosFabricante = form.formState.errors.fabricante;
  const errosTecnicos = form.formState.errors.dadosTecnicos;
  const errosCombustiveis = form.formState.errors.combustiveis;

  async function onSubmit() {
    setSalvando(true);
    setFeedback(null);

    try {
      if (arquivoPdf && arquivoPdf.type !== "application/pdf") {
        throw new Error("Selecione um arquivo PDF.");
      }
      if (arquivoPdf && arquivoPdf.size > 4 * 1024 * 1024) {
        throw new Error("O arquivo PDF deve ter no máximo 4 MB.");
      }

      const formData = new FormData();
      formData.append("dados", JSON.stringify(form.getValues()));
      if (arquivoPdf) {
        formData.append("arquivo", arquivoPdf);
      }

      const response = await fetch("/api/caldeiras", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Não foi possível salvar a caldeira."
        );
      }

      setFeedback({
        tipo: "sucesso",
        mensagem: "Caldeira salva com sucesso.",
      });
      setArquivoPdf(null);
      router.push(`/caldeiras/${encodeURIComponent(result.id)}/relatorios`);
      router.refresh();
    } catch (error) {
      setFeedback({
        tipo: "erro",
        mensagem:
          error instanceof Error
            ? error.message
            : "Não foi possível salvar a caldeira.",
      });
    } finally {
      setSalvando(false);
    }
  }

  function cancelar() {
    form.reset(valoresIniciais);
    setArquivoPdf(null);
    setFeedback({
      tipo: "info",
      mensagem: "As alterações deste formulário foram descartadas.",
    });
  }

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit, () =>
          setFeedback({
            tipo: "erro",
            mensagem: "Não foi possível validar. Revise os campos indicados.",
          })
        )}
        className="space-y-5"
      >
        <aside className="rounded-xl border border-sky-800/70 bg-sky-950/30 p-4 text-sm text-slate-200">
          <strong className="text-white">Regiões e sub-regiões:</strong>{" "}
          cadastre-as nas inspeções da caldeira depois de salvar este
          equipamento.{" "}
          <a
            href="/caracterizacao-inspecao"
            className="font-semibold text-sky-300 underline underline-offset-4 hover:text-sky-200"
          >
            Abrir cadastro de inspeção
          </a>
        </aside>
        <p className="text-sm text-slate-400">
          <span className="text-rose-300">*</span> Campos obrigatórios
        </p>

        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-4">
          <section
            aria-labelledby="identificacao-heading"
            className="rounded-2xl border border-slate-700 bg-slate-900/80 p-4 shadow-xl shadow-black/10"
          >
            <CabecalhoSecao
              numero={1}
              titulo="Identificação"
              id="identificacao-heading"
            />
            <div className="space-y-4">
              <CampoTexto
                id="descricao-curta"
                label="Descrição Curta"
                name="identificacao.descricaoCurta"
                error={errosIdentificacao?.descricaoCurta?.message}
              />
              <CampoTexto
                id="numero-equipamento"
                label="Nr. Equipamento"
                name="identificacao.numeroEquipamento"
                error={errosIdentificacao?.numeroEquipamento?.message}
              />
              <CampoTexto
                id="descricao-equipamento"
                label="Descrição do Equipamento"
                name="identificacao.descricaoEquipamento"
                error={errosIdentificacao?.descricaoEquipamento?.message}
              />
              <CampoTexto
                id="numero-posicao-operacional"
                label="Nr. Posição Operacional"
                name="identificacao.numeroPosicaoOperacional"
                error={errosIdentificacao?.numeroPosicaoOperacional?.message}
              />
              <CampoTexto
                id="descricao-posicao"
                label="Descrição da Posição"
                name="identificacao.descricaoPosicao"
                error={errosIdentificacao?.descricaoPosicao?.message}
              />
              <CampoSelect
                id="categoria-nr13"
                label="Categoria NR-13"
                name="identificacao.categoriaNr13"
                options={categoriasNr13}
                error={errosIdentificacao?.categoriaNr13?.message}
              />
              <CampoTexto
                id="data-inicio-operacao"
                label="Data do Início de Operação"
                name="identificacao.dataInicioOperacao"
                type="date"
                error={errosIdentificacao?.dataInicioOperacao?.message}
              />
              <CampoSelect
                id="status-caldeira"
                label="Status da Caldeira"
                name="identificacao.status"
                options={[
                  { value: statusCaldeira[0], label: "Em Montagem" },
                  { value: statusCaldeira[1], label: "Em Operação" },
                  { value: statusCaldeira[2], label: "Fora de Operação" },
                ]}
                error={errosIdentificacao?.status?.message}
              />
            </div>
          </section>

          <section
            aria-labelledby="fabricante-heading"
            className="rounded-2xl border border-slate-700 bg-slate-900/80 p-4 shadow-xl shadow-black/10"
          >
            <CabecalhoSecao
              numero={2}
              titulo="Fabricante"
              id="fabricante-heading"
            />
            <div className="space-y-4">
              <CampoTexto
                id="fabricante-nome"
                label="Nome do Fabricante"
                name="fabricante.nome"
                error={errosFabricante?.nome?.message}
              />
              <CampoTexto
                id="fabricante-modelo"
                label="Modelo do Fabricante"
                name="fabricante.modelo"
                error={errosFabricante?.modelo?.message}
              />
              <CampoTexto
                id="fabricante-numero-serie"
                label="Nr. de Série"
                name="fabricante.numeroSerie"
                error={errosFabricante?.numeroSerie?.message}
              />
              <CampoTexto
                id="ordem-fabricacao"
                label="Nr. Ordem de Fabricação"
                name="fabricante.numeroOrdemFabricacao"
                error={errosFabricante?.numeroOrdemFabricacao?.message}
              />
              <CampoSelect
                id="fabricante-forma-construtiva"
                label="Forma Construtiva"
                name="fabricante.formaConstrutiva"
                options={formasConstrutivasCaldeira}
                error={errosFabricante?.formaConstrutiva?.message}
              />
            </div>
          </section>

          <section
            aria-labelledby="dados-tecnicos-heading"
            className="rounded-2xl border border-slate-700 bg-slate-900/80 p-4 shadow-xl shadow-black/10"
          >
            <CabecalhoSecao
              numero={3}
              titulo="Dados Técnicos"
              id="dados-tecnicos-heading"
            />
            <div className="space-y-4">
              <CampoNumerico
                id="capacidade-geracao-vapor"
                label="Capacidade de Geração de Vapor (kg/hr)"
                name="dadosTecnicos.capacidadeGeracaoVapor"
                error={errosTecnicos?.capacidadeGeracaoVapor?.message}
              />
              <CampoNumerico
                id="capacidade-queima-solidos"
                label="Capacidade de Queima de Sólidos Secos (tss/Dia)"
                name="dadosTecnicos.capacidadeQueimaSolidos"
                error={errosTecnicos?.capacidadeQueimaSolidos?.message}
              />
              <CampoNumerico
                id="pmta"
                label="PMTA (bar)"
                name="dadosTecnicos.pmta"
                error={errosTecnicos?.pmta?.message}
              />
              <CampoNumerico
                id="pressao-nominal-trabalho"
                label="Pressão Nominal de Trabalho (bar)"
                name="dadosTecnicos.pressaoNominalTrabalho"
                error={errosTecnicos?.pressaoNominalTrabalho?.message}
              />
              <CampoNumerico
                id="pressao-saida-vapor"
                label="Pressão de Saída de Vapor (bar)"
                name="dadosTecnicos.pressaoSaidaVapor"
                error={errosTecnicos?.pressaoSaidaVapor?.message}
              />
              <CampoNumerico
                id="temperatura-vapor-processo"
                label="Temperatura de Vapor p/ Processo (°C)"
                name="dadosTecnicos.temperaturaVaporProcesso"
                error={errosTecnicos?.temperaturaVaporProcesso?.message}
              />
              <CampoSelect
                id="natureza-vapor-gerado"
                label="Natureza do Vapor Gerado"
                name="dadosTecnicos.naturezaVaporGerado"
                options={tiposVaporGerado}
                error={errosTecnicos?.naturezaVaporGerado?.message}
              />
              <CampoNumerico
                id="superficie-aquecimento"
                label="Superfície de Aquecimento (m²)"
                name="dadosTecnicos.superficieAquecimento"
                error={errosTecnicos?.superficieAquecimento?.message}
              />
            </div>
          </section>

          <section
            aria-labelledby="combustiveis-heading"
            className="rounded-2xl border border-slate-700 bg-slate-900/80 p-4 shadow-xl shadow-black/10"
          >
            <CabecalhoSecao
              numero={4}
              titulo="Combustíveis"
              id="combustiveis-heading"
            />
            <div className="space-y-4">
              <CampoTexto
                id="combustivel-principal"
                label="Combustível Principal"
                name="combustiveis.principal"
                error={errosCombustiveis?.principal?.message}
              />
              <CampoTexto
                id="combustivel-auxiliar-1"
                label="Combustível auxiliar-1"
                name="combustiveis.auxiliar1"
                required={false}
                error={errosCombustiveis?.auxiliar1?.message}
              />
              <CampoTexto
                id="combustivel-auxiliar-2"
                label="Combustível auxiliar-2"
                name="combustiveis.auxiliar2"
                required={false}
                error={errosCombustiveis?.auxiliar2?.message}
              />
            </div>
          </section>
        </div>

        <section
          aria-labelledby="historico-documental-heading"
          className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5 shadow-xl shadow-black/10"
        >
          <CabecalhoSecao
            numero={5}
            titulo="Histórico Documental"
            id="historico-documental-heading"
          />
          <div>
            <label
              htmlFor="historico-pdf"
              className="text-sm font-medium text-slate-200"
            >
              Características da caldeira em PDF
            </label>
            <input
              id="historico-pdf"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => setArquivoPdf(event.target.files?.[0] ?? null)}
              className="mt-2 block min-h-11 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100 file:mr-3 file:rounded-md file:border-0 file:bg-sky-500 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-slate-950"
            />
            <p className="mt-2 text-xs text-slate-400">
              Opcional. Informe um documento PDF com até 4 MB.
            </p>
          </div>
        </section>

        {feedback && (
          <p
            role={feedback.tipo === "erro" ? "alert" : "status"}
            className={`rounded-lg border px-4 py-3 text-sm ${
              feedback.tipo === "erro"
                ? "border-rose-800 bg-rose-950/50 text-rose-200"
                : feedback.tipo === "sucesso"
                  ? "border-emerald-800 bg-emerald-950/40 text-emerald-200"
                  : "border-slate-700 bg-slate-900 text-slate-200"
            }`}
          >
            {feedback.mensagem}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={cancelar}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-600 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-slate-400 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={salvando}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-sky-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            {salvando ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </form>
    </FormProvider>
  );
}