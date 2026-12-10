import { randomUUID } from "node:crypto";
import { Binary } from "mongodb";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { mapMongoRegiao } from "@/lib/mongodb-mappers";
import type {
  CaldeiraDocument,
  CaldeiraRegiaoDocument,
} from "@/lib/mongodb-types";
import { caracterizacaoCaldeiraSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserWithRole, isElevatedRole } from "@/lib/auth/roles";

export async function GET() {
  const { supabase: _supabase, user, role } = await getCurrentUserWithRole();

  if (!user) {
    return NextResponse.json(
      { error: "Você precisa entrar no sistema antes de consultar." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const database = await connectDB();
    const elevated = isElevatedRole(role);
    const ownershipFilter = elevated ? {} : { owner_id: user.id };
    const [data, regioes] = await Promise.all([
      database
        .collection<CaldeiraDocument>("caldeiras")
        .find(ownershipFilter)
        .sort({ created_at: 1 })
        .toArray(),
      database
        .collection<CaldeiraRegiaoDocument>("caldeira_regioes")
        .find(ownershipFilter)
        .toArray(),
    ]);
    const regioesPorCaldeira = new Map<string, CaldeiraRegiaoDocument[]>();
    for (const regiao of regioes) {
      const lista = regioesPorCaldeira.get(regiao.caldeira_id) ?? [];
      lista.push(regiao);
      regioesPorCaldeira.set(regiao.caldeira_id, lista);
    }

    const caldeiras = data.map((item) => ({
      id: item.id,
      nome: item.descricao_curta || item.numero_equipamento,
      pmtaBar: Number(item.pmta ?? 0),
      proximaInspecao: item.proxima_inspecao ?? "",
      expectativaVidaAnos: Number(item.expectativa_vida_anos ?? 0),
      classe: Number(item.classe_conservacao ?? 1),
      fabricante: item.fabricante_nome ?? undefined,
      anoFabricacao:
        item.ano_fabricacao ??
        (item.data_inicio_operacao
          ? Number(String(item.data_inicio_operacao).slice(0, 4))
          : undefined),
      pressaoOperacaoBar: Number(item.pressao_nominal_trabalho ?? 0),
      local: item.local ?? undefined,
      historicoDocumentos: (item.historico_documentos ?? []).map((documento) => ({
        id: documento.id,
        nome: documento.nome,
        tamanho: documento.tamanho,
        criadoEm: documento.criado_em,
      })),
      regioes: (regioesPorCaldeira.get(item.id) ?? []).map(mapMongoRegiao),
    }));

    return NextResponse.json(
      { caldeiras },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("MongoDB boiler query failed.", error);
    return NextResponse.json(
      { error: "Não foi possível consultar as caldeiras." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: NextRequest) {
  let payload: unknown;
  let arquivoPdf: File | null = null;
  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const dados = formData.get("dados");
      if (typeof dados !== "string") {
        throw new Error("Dados da caldeira não enviados.");
      }
      payload = JSON.parse(dados);
      const arquivo = formData.get("arquivo");
      if (arquivo instanceof File) {
        arquivoPdf = arquivo;
      }
    } else {
      payload = await request.json();
    }
  } catch {
    return NextResponse.json(
      { error: "Não foi possível validar os dados da caldeira." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const validation = caracterizacaoCaldeiraSchema.safeParse(payload);
  if (!validation.success) {
    return NextResponse.json(
      { error: "Não foi possível validar os dados da caldeira." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Você precisa entrar no sistema antes de salvar." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const dados = validation.data;
  let historicoDocumentos: CaldeiraDocument["historico_documentos"] = [];
  if (arquivoPdf) {
    if (arquivoPdf.type !== "application/pdf" || !arquivoPdf.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "O histórico documental deve ser um arquivo PDF." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (arquivoPdf.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "O arquivo PDF deve ter no máximo 10 MB." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const conteudo = new Uint8Array(await arquivoPdf.arrayBuffer());
    historicoDocumentos = [
      {
        id: randomUUID(),
        nome: arquivoPdf.name,
        tipo: "application/pdf",
        tamanho: arquivoPdf.size,
        criado_em: new Date().toISOString(),
        conteudo: new Binary(conteudo),
      },
    ];
  }

  const combustiveis = [
    dados.combustiveis.principal,
    dados.combustiveis.auxiliar1,
    dados.combustiveis.auxiliar2,
  ].filter(Boolean);
  const agora = new Date().toISOString();
  const caldeira: CaldeiraDocument = {
    id: randomUUID(),
    owner_id: user.id,
    proprietario_id: null,
    responsavel_id: null,
    descricao_curta: dados.identificacao.descricaoCurta,
    numero_equipamento: dados.identificacao.numeroEquipamento,
    descricao_equipamento: dados.identificacao.descricaoEquipamento,
    numero_posicao_operacional: dados.identificacao.numeroPosicaoOperacional,
    descricao_posicao: dados.identificacao.descricaoPosicao,
    categoria_nr13: dados.identificacao.categoriaNr13,
    data_inicio_operacao: dados.identificacao.dataInicioOperacao,
    fabricante_nome: dados.fabricante.nome,
    fabricante_modelo: dados.fabricante.modelo,
    numero_serie: dados.fabricante.numeroSerie,
    numero_ordem_fabricacao: dados.fabricante.numeroOrdemFabricacao,
    forma_construtiva_fabricante: dados.fabricante.formaConstrutiva,
    vapor_gerado: dados.fabricante.vaporGerado,
    capacidade_geracao_vapor: dados.dadosTecnicos.capacidadeGeracaoVapor,
    capacidade_queima_solidos: dados.dadosTecnicos.capacidadeQueimaSolidos,
    pmta: dados.dadosTecnicos.pmta,
    pressao_nominal_trabalho: dados.dadosTecnicos.pressaoNominalTrabalho,
    pressao_saida_vapor: dados.dadosTecnicos.pressaoSaidaVapor,
    temperatura_vapor_processo: dados.dadosTecnicos.temperaturaVaporProcesso,
    natureza_vapor_gerado: dados.dadosTecnicos.naturezaVaporGerado,
    superficie_aquecimento: dados.dadosTecnicos.superficieAquecimento,
    forma_construtiva_dados_tecnicos:
      dados.dadosTecnicos.formaConstrutiva,
    historico_documentos: historicoDocumentos,
    combustiveis: combustiveis.map((tipo, indice) => ({
      tipo,
      principal: indice === 0,
      posicao: indice + 1,
    })),
    created_at: agora,
    updated_at: agora,
  };

  try {
    const database = await connectDB();
    await database.collection<CaldeiraDocument>("caldeiras").insertOne(caldeira);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { error: "Já existe uma caldeira com este número de equipamento." },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }

    console.error("MongoDB boiler insert failed.", error);
    return NextResponse.json(
      { error: "Não foi possível salvar a caldeira." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    { success: true },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}
