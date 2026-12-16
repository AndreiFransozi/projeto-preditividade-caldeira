"use client";

import {
  Controller,
  useFormContext,
  type FieldPathByValue,
} from "react-hook-form";
import type { CaracterizacaoFormData } from "@/lib/schemas";
import { formatarTelefone } from "@/lib/utils";

const inputClassName =
  "mt-2 block w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus-visible:border-sky-400 focus-visible:ring-2 focus-visible:ring-sky-400/30 disabled:cursor-not-allowed disabled:opacity-60";

type ContatoPrefixo = "responsavelContratacao" | "responsavelOperacao";

function CampoTelefone({
  prefixo,
  campo,
  label,
  obrigatorio = false,
}: {
  prefixo: ContatoPrefixo;
  campo: "telefoneFixo" | "celular";
  label: string;
  obrigatorio?: boolean;
}) {
  const {
    control,
    formState: { errors },
  } = useFormContext<CaracterizacaoFormData>();
  const id = prefixo.toLowerCase();
  const nome =
    `${prefixo}.${campo}` as FieldPathByValue<CaracterizacaoFormData, string>;

  return (
    <div>
      <label
        htmlFor={`${id}-${campo}`}
        className="text-sm font-medium text-slate-200"
      >
        {label}
        {obrigatorio && <span className="ml-1 text-rose-300">*</span>}
      </label>
      <Controller
        name={nome}
        control={control}
        render={({ field, fieldState }) => (
          <>
            <input
              {...field}
              id={`${id}-${campo}`}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={15}
              className={inputClassName}
              placeholder="(00) 00000-0000"
              required={obrigatorio}
              aria-invalid={fieldState.invalid}
              aria-describedby={
                fieldState.error ? `${id}-${campo}-erro` : undefined
              }
              onChange={(event) =>
                field.onChange(formatarTelefone(event.target.value))
              }
            />
            {fieldState.error && (
              <p
                id={`${id}-${campo}-erro`}
                className="mt-1.5 text-sm text-rose-300"
                role="alert"
              >
                {fieldState.error.message}
              </p>
            )}
          </>
        )}
      />
    </div>
  );
}

function ContatoResponsavel({
  prefixo,
  titulo,
}: {
  prefixo: ContatoPrefixo;
  titulo: string;
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext<CaracterizacaoFormData>();
  const erros = errors[prefixo];
  const id = prefixo.toLowerCase();

  return (
    <fieldset className="rounded-xl border border-slate-700 p-4 sm:p-5">
      <legend className="px-2 text-sm font-semibold text-sky-200">
        {titulo}
      </legend>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor={`${id}-nome`}
            className="text-sm font-medium text-slate-200"
          >
            Nome <span className="text-rose-300">*</span>
          </label>
          <input
            id={`${id}-nome`}
            autoComplete="name"
            className={inputClassName}
            required
            aria-invalid={Boolean(erros?.nome)}
            aria-describedby={erros?.nome ? `${id}-nome-erro` : undefined}
            {...register(`${prefixo}.nome`)}
          />
          {erros?.nome && (
            <p
              id={`${id}-nome-erro`}
              className="mt-1.5 text-sm text-rose-300"
              role="alert"
            >
              {erros.nome.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${id}-email`}
            className="text-sm font-medium text-slate-200"
          >
            E-mail <span className="text-rose-300">*</span>
          </label>
          <input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            className={inputClassName}
            required
            aria-invalid={Boolean(erros?.email)}
            aria-describedby={erros?.email ? `${id}-email-erro` : undefined}
            {...register(`${prefixo}.email`)}
          />
          {erros?.email && (
            <p
              id={`${id}-email-erro`}
              className="mt-1.5 text-sm text-rose-300"
              role="alert"
            >
              {erros.email.message}
            </p>
          )}
        </div>

        <CampoTelefone
          prefixo={prefixo}
          campo="telefoneFixo"
          label="Telefone fixo"
        />
        <CampoTelefone
          prefixo={prefixo}
          campo="celular"
          label="Celular/WhatsApp"
          obrigatorio
        />
      </div>
    </fieldset>
  );
}

export default function ResponsavelCaldeira() {
  return (
    <section
      aria-labelledby="contatos-heading"
      className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5 shadow-xl shadow-black/10 sm:p-7"
    >
      <div className="mb-6 border-b border-slate-700 pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
          Seção 2
        </p>
        <h2
          id="contatos-heading"
          className="mt-1 text-xl font-semibold text-white"
        >
          Pessoas de contato
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Cadastre as pessoas responsáveis pela contratação da inspeção e pela
          operação da caldeira.
        </p>
      </div>

      <div className="space-y-5">
        <ContatoResponsavel
          prefixo="responsavelContratacao"
          titulo="Responsável pela contratação de inspeção"
        />
        <ContatoResponsavel
          prefixo="responsavelOperacao"
          titulo="Responsável pela operação das caldeiras"
        />
      </div>
    </section>
  );
}
