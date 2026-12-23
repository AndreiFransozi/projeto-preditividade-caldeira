import { NextResponse } from "next/server";
import { caracterizacaoSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

const noStore = { "Cache-Control": "no-store" };

const contatoVazio = {
  nome: "",
  email: "",
  telefoneFixo: "",
  celular: "",
};

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Você precisa entrar no sistema antes de consultar." },
      { status: 401, headers: noStore }
    );
  }

  const { data: proprietario, error: proprietarioError } = await supabase
    .from("proprietarios")
    .select("id, nome, endereco, cnpj, outras_informacoes")
    .eq("owner_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (proprietarioError) {
    console.error("Supabase company query failed.", proprietarioError);
    return NextResponse.json(
      { error: "Não foi possível carregar o cadastro da empresa." },
      { status: 500, headers: noStore }
    );
  }

  if (!proprietario) {
    return NextResponse.json(
      {
        empresa: null,
        usuario: {
          nome: user.user_metadata?.full_name ?? "",
          empresa: user.user_metadata?.company_name ?? "",
          email: user.email ?? "",
        },
      },
      { headers: noStore }
    );
  }

  const { data: contatos, error: contatosError } = await supabase
    .from("empresa_contatos")
    .select("funcao, nome, email, telefone_fixo, celular")
    .eq("proprietario_id", proprietario.id)
    .eq("owner_id", user.id);

  if (contatosError) {
    console.error("Supabase company contacts query failed.", contatosError);
    return NextResponse.json(
      { error: "Não foi possível carregar os contatos da empresa." },
      { status: 500, headers: noStore }
    );
  }

  const contato = (funcao: "contratacao" | "operacao") => {
    const salvo = contatos?.find((item) => item.funcao === funcao);
    return salvo
      ? {
          nome: salvo.nome,
          email: salvo.email,
          telefoneFixo: salvo.telefone_fixo,
          celular: salvo.celular,
        }
      : contatoVazio;
  };

  return NextResponse.json(
    {
      empresa: {
        proprietario: {
          nome: proprietario.nome,
          endereco: proprietario.endereco,
          cnpj: proprietario.cnpj,
          outrasInformacoes: proprietario.outras_informacoes,
        },
        responsavelContratacao: contato("contratacao"),
        responsavelOperacao: contato("operacao"),
      },
      usuario: {
        nome: user.user_metadata?.full_name ?? "",
        empresa: user.user_metadata?.company_name ?? "",
        email: user.email ?? "",
      },
    },
    { headers: noStore }
  );
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Não foi possível validar os dados da empresa." },
      { status: 400, headers: noStore }
    );
  }

  const validation = caracterizacaoSchema.safeParse(payload);
  if (!validation.success) {
    return NextResponse.json(
      { error: "Revise os dados informados para a empresa e os contatos." },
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

  const { data, error } = await supabase.rpc("salvar_empresa", {
    p_dados: validation.data,
  });

  if (error || !data) {
    console.error("Supabase company save failed.", error);
    return NextResponse.json(
      { error: "Não foi possível salvar o cadastro da empresa." },
      { status: 500, headers: noStore }
    );
  }

  return NextResponse.json(
    { success: true },
    { status: 200, headers: noStore }
  );
}
