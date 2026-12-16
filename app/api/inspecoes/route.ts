import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { limitesDocumentosInspecao } from "@/lib/constants";
import { inspecaoSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

const noStore = { "Cache-Control": "no-store" };
const bucketDocumentos = "documentos-inspecoes";

export async function POST(request: NextRequest) {
  let payload: unknown;
  let documentos: File[];

  try {
    const formData = await request.formData();
    const dados = formData.get("dados");
    if (typeof dados !== "string") {
      throw new Error("Dados da inspeção não enviados.");
    }

    payload = JSON.parse(dados);
    const anexos = formData.getAll("documentos");
    if (anexos.some((anexo) => !(anexo instanceof File))) {
      throw new Error("Documento inválido.");
    }
    documentos = anexos.filter((anexo): anexo is File => anexo instanceof File);
  } catch {
    return NextResponse.json(
      { error: "Não foi possível validar os dados da inspeção." },
      { status: 400, headers: noStore }
    );
  }

  const validation = inspecaoSchema.safeParse(payload);
  if (!validation.success) {
    return NextResponse.json(
      { error: "Revise os dados informados para a inspeção." },
      { status: 400, headers: noStore }
    );
  }

  if (documentos.length > limitesDocumentosInspecao.quantidade) {
    return NextResponse.json(
      {
        error: `Anexe no máximo ${limitesDocumentosInspecao.quantidade} PDFs por inspeção.`,
      },
      { status: 400, headers: noStore }
    );
  }

  const tamanhoTotal = documentos.reduce(
    (total, documento) => total + documento.size,
    0
  );
  if (tamanhoTotal > limitesDocumentosInspecao.tamanhoTotalBytes) {
    return NextResponse.json(
      { error: "O tamanho total dos PDFs não pode ultrapassar 10 MB." },
      { status: 400, headers: noStore }
    );
  }

  for (const documento of documentos) {
    if (
      documento.type !== "application/pdf" ||
      !documento.name.toLowerCase().endsWith(".pdf")
    ) {
      return NextResponse.json(
        { error: "Anexe somente documentos em PDF." },
        { status: 400, headers: noStore }
      );
    }
    if (documento.size > limitesDocumentosInspecao.tamanhoArquivoBytes) {
      return NextResponse.json(
        { error: "Cada PDF deve ter no máximo 4 MB." },
        { status: 400, headers: noStore }
      );
    }
    const assinatura = new TextDecoder().decode(
      await documento.slice(0, 5).arrayBuffer()
    );
    if (assinatura !== "%PDF-") {
      return NextResponse.json(
        { error: "Um dos arquivos selecionados não contém um PDF válido." },
        { status: 400, headers: noStore }
      );
    }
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

  const caldeiraId = validation.data.inspecao.caldeiraId;
  const { data: caldeira, error: caldeiraError } = await supabase
    .from("caldeiras")
    .select("id, forma_construtiva_fabricante")
    .eq("id", caldeiraId)
    .maybeSingle();

  if (caldeiraError) {
    console.error("Supabase inspection boiler query failed.", caldeiraError);
    return NextResponse.json(
      { error: "Não foi possível validar a caldeira selecionada." },
      { status: 500, headers: noStore }
    );
  }
  if (!caldeira) {
    return NextResponse.json(
      { error: "A caldeira selecionada não foi encontrada." },
      { status: 404, headers: noStore }
    );
  }
  if (caldeira.forma_construtiva_fabricante.toLowerCase() !== "aquatubular") {
    return NextResponse.json(
      { error: "O MVP aceita apenas inspeções de caldeiras aquatubulares." },
      { status: 400, headers: noStore }
    );
  }

  const inspecaoId = randomUUID();
  const caminhosEnviados: string[] = [];
  const registrosDocumentos: {
    nome: string;
    caminho: string;
    tamanho: number;
  }[] = [];

  try {
    for (const documento of documentos) {
      const caminho = `${user.id}/${inspecaoId}/${randomUUID()}.pdf`;
      caminhosEnviados.push(caminho);
      const { error: uploadError } = await supabase.storage
        .from(bucketDocumentos)
        .upload(caminho, documento, {
          contentType: "application/pdf",
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      registrosDocumentos.push({
        nome: documento.name,
        caminho,
        tamanho: documento.size,
      });
    }

    const { data, error } = await supabase.rpc("salvar_inspecao", {
      p_inspecao_id: inspecaoId,
      p_dados: validation.data,
      p_documentos: registrosDocumentos,
    });

    if (error || !data) {
      throw error ?? new Error("A gravação da inspeção não foi confirmada.");
    }
  } catch (erro) {
    console.error("Supabase inspection save failed.", erro);
    if (caminhosEnviados.length > 0) {
      const { error: cleanupError } = await supabase.storage
        .from(bucketDocumentos)
        .remove(caminhosEnviados);
      if (cleanupError) {
        console.error(
          "Supabase inspection document cleanup failed.",
          cleanupError
        );
      }
    }
    return NextResponse.json(
      { error: "Não foi possível salvar a inspeção e seus documentos." },
      { status: 500, headers: noStore }
    );
  }

  return NextResponse.json(
    { success: true, id: inspecaoId },
    { status: 201, headers: noStore }
  );
}
