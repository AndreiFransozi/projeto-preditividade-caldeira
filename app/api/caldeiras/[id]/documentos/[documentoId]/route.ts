import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import type { CaldeiraDocument } from "@/lib/mongodb-types";
import { getCurrentUserWithRole, isElevatedRole } from "@/lib/auth/roles";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; documentoId: string }> }
) {
  const { id, documentoId } = await params;
  const { supabase: _supabase, user, role } = await getCurrentUserWithRole();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const database = await connectDB();
    const filtro = isElevatedRole(role)
      ? { id }
      : { id, owner_id: user.id };
    const caldeira = await database
      .collection<CaldeiraDocument>("caldeiras")
      .findOne(filtro);

    if (!caldeira) {
      return NextResponse.json(
        { error: "Caldeira não encontrada." },
        { status: 404 }
      );
    }

    const documento = caldeira.historico_documentos?.find(
      (item) => item.id === documentoId
    );
    if (!documento) {
      return NextResponse.json(
        { error: "Documento não encontrado." },
        { status: 404 }
      );
    }

    const conteudo = Buffer.from(documento.conteudo.value());
    const nomeSeguro = documento.nome.replace(/[\r\n"]/g, "_");
    return new NextResponse(conteudo, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${nomeSeguro}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("MongoDB boiler document download failed.", error);
    return NextResponse.json(
      { error: "Não foi possível carregar o documento." },
      { status: 500 }
    );
  }
}
