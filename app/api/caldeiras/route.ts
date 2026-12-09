import { NextResponse, type NextRequest } from "next/server";
import { caracterizacaoCaldeiraSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";
import { mapRegiao, type CaldeiraRegiaoRow } from "@/lib/supabase-mappers";

const noStore = { "Cache-Control": "no-store" };

// Lista as caldeiras visíveis ao usuário. O RLS do Supabase filtra:
// o profissional vê só as dele; CEO/dev veem todas.
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Você precisa entrar no sistema antes de consultar." },
      { status: 401, headers: noStore }
    );
  }

  const { data, error } = await supabase
    .from("caldeiras")
    .select(
      "id, descricao_curta, numero_equipamento, pmta, proxima_inspecao, expectativa_vida_anos, classe_conservacao, fabricante_nome, ano_fabricacao, data_inicio_operacao, pressao_nominal_trabalho, local, caldeira_regioes(*)"
    )
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Supabase boiler query failed.", error);
    return NextResponse.json(
      { error: "Não foi possível consultar as caldeiras." },
      { status: 500, headers: noStore }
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
    anoFabricacao:
      item.ano_fabricacao ??
      (item.data_inicio_operacao
        ? Number(String(item.data_inicio_operacao).slice(0, 4))
        : undefined),
    pressaoOperacaoBar: Number(item.pressao_nominal_trabalho ?? 0),
    local: item.local ?? undefined,
    regioes: ((item.caldeira_regioes ?? []) as CaldeiraRegiaoRow[]).map(
      mapRegiao
    ),
  }));

  return NextResponse.json({ caldeiras }, { headers: noStore });
}

// Cadastra uma caldeira e seus combustíveis.
export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Não foi possível validar os dados da caldeira." },
      { status: 400, headers: noStore }
    );
  }

  const validation = caracterizacaoCaldeiraSchema.safeParse(payload);
  if (!validation.success) {
    return NextResponse.json(
      { error: "Não foi possível validar os dados da caldeira." },
      { status: 400, headers: noStore }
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
      { status: 401, headers: noStore }
    );
  }

  const dados = validation.data;
  const { data: caldeira, error: insertError } = await supabase
    .from("caldeiras")
    .insert({
      owner_id: user.id,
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
      forma_construtiva_dados_tecnicos: dados.dadosTecnicos.formaConstrutiva,
    })
    .select("id")
    .single();

  if (insertError || !caldeira) {
    console.error("Supabase boiler insert failed.", insertError);
    const duplicada = insertError?.code === "23505";
    return NextResponse.json(
      {
        error: duplicada
          ? "Já existe uma caldeira com este número de equipamento."
          : "Não foi possível salvar a caldeira.",
      },
      { status: duplicada ? 409 : 500, headers: noStore }
    );
  }

  const combustiveis = [
    dados.combustiveis.principal,
    dados.combustiveis.auxiliar1,
    dados.combustiveis.auxiliar2,
  ]
    .filter(Boolean)
    .map((tipo, indice) => ({
      caldeira_id: caldeira.id,
      tipo,
      principal: indice === 0,
      posicao: indice + 1,
    }));

  if (combustiveis.length > 0) {
    const { error: combError } = await supabase
      .from("caldeira_combustiveis")
      .insert(combustiveis);

    if (combError) {
      console.error("Supabase fuel insert failed.", combError);
      // Desfaz a caldeira para não deixar registro pela metade.
      await supabase.from("caldeiras").delete().eq("id", caldeira.id);
      return NextResponse.json(
        { error: "Não foi possível salvar os combustíveis da caldeira." },
        { status: 500, headers: noStore }
      );
    }
  }

  return NextResponse.json(
    { success: true, id: caldeira.id },
    { status: 201, headers: noStore }
  );
}
