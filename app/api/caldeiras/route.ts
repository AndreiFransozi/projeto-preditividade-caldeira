import { NextResponse, type NextRequest } from "next/server";
import { caracterizacaoCaldeiraSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Você precisa entrar no sistema antes de consultar." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data, error } = await supabase
    .from("caldeiras")
    .select(
      "id, descricao_curta, numero_equipamento, pmta, proxima_inspecao, expectativa_vida_anos, classe_conservacao, fabricante_nome, data_inicio_operacao, pressao_nominal_trabalho, local"
    )
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Boiler query failed.");
    return NextResponse.json(
      { error: "Não foi possível consultar as caldeiras." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  const caldeiras = (data ?? []).map((item) => ({
    id: item.id,
    nome: item.descricao_curta || item.numero_equipamento,
    pmtaBar: Number(item.pmta ?? 0),
    proximaInspecao: item.proxima_inspecao ?? "",
    expectativaVidaAnos: Number(item.expectativa_vida_anos ?? 0),
    classe: Number(item.classe_conservacao ?? 1),
    fabricante: item.fabricante_nome ?? undefined,
    anoFabricacao: item.data_inicio_operacao
      ? Number(String(item.data_inicio_operacao).slice(0, 4))
      : undefined,
    pressaoOperacaoBar: Number(item.pressao_nominal_trabalho ?? 0),
    local: item.local ?? undefined,
  }));

  return NextResponse.json(
    { caldeiras },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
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
  const { data: caldeira, error: caldeiraError } = await supabase
    .from("caldeiras")
    .insert({
      owner_id: user.id,
      proprietario_id: null,
      responsavel_id: null,
      descricao_curta: dados.identificacao.descricaoCurta,
      numero_equipamento: dados.identificacao.numeroEquipamento,
      descricao_equipamento: dados.identificacao.descricaoEquipamento,
      numero_posicao_operacional:
        dados.identificacao.numeroPosicaoOperacional,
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
    })
    .select("id")
    .single();

  if (caldeiraError || !caldeira) {
    console.error("Caldeira insert failed.");
    return NextResponse.json(
      { error: "Não foi possível salvar a caldeira." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  const combustiveis = [
    dados.combustiveis.principal,
    dados.combustiveis.auxiliar1,
    dados.combustiveis.auxiliar2,
  ].filter(Boolean);

  if (combustiveis.length > 0) {
    const { error: combustiveisError } = await supabase
      .from("caldeira_combustiveis")
      .insert(
        combustiveis.map((tipo, indice) => ({
          caldeira_id: caldeira.id,
          tipo,
          principal: indice === 0,
          posicao: indice + 1,
        }))
      );

    if (combustiveisError) {
      const { error: rollbackError } = await supabase
        .from("caldeiras")
        .delete()
        .eq("id", caldeira.id)
        .eq("owner_id", user.id);
      if (rollbackError) {
        console.error("Caldeira rollback failed.");
      }
      console.error("Boiler fuel insert failed.");
      return NextResponse.json(
        { error: "Não foi possível salvar a caldeira." },
        { status: 500, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  return NextResponse.json(
    { success: true },
    { headers: { "Cache-Control": "no-store" } }
  );
}
