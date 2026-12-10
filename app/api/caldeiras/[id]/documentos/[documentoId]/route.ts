import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const bucketHistorico = "historico-caldeiras";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; documentoId: string }> }
) {
  const { id, documentoId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { data: documento, error } = await supabase
    .from("caldeira_documentos")
    .select("nome, caminho")
    .eq("id", documentoId)
    .eq("caldeira_id", id)
    .maybeSingle();

  if (error) {
    console.error("Supabase boiler document query failed.", error);
    return NextResponse.json(
      { error: "Não foi possível consultar o documento." },
      { status: 500 }
    );
  }
  if (!documento) {
    return NextResponse.json(
      { error: "Documento não encontrado." },
      { status: 404 }
    );
  }

  const { data: arquivo, error: downloadError } = await supabase.storage
    .from(bucketHistorico)
    .download(documento.caminho);
  if (downloadError || !arquivo) {
    console.error("Supabase boiler document download failed.", downloadError);
    return NextResponse.json(
      { error: "Não foi possível carregar o documento." },
      { status: 500 }
    );
  }

  const nomeSeguro = documento.nome.replace(/[\r\n"]/g, "_");
  return new NextResponse(await arquivo.arrayBuffer(), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${nomeSeguro}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
