import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { mapMongoRegiao } from "@/lib/mongodb-mappers";
import type {
  CaldeiraDocument,
  CaldeiraRegiaoDocument,
} from "@/lib/mongodb-types";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const database = await connectDB();
    const [caldeira, data] = await Promise.all([
      database.collection<CaldeiraDocument>("caldeiras").findOne({
        id,
        owner_id: user.id,
      }),
      database
        .collection<CaldeiraRegiaoDocument>("caldeira_regioes")
        .find({ caldeira_id: id, owner_id: user.id })
        .toArray(),
    ]);

    if (!caldeira) {
      return NextResponse.json(
        { error: "Caldeira não encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        caldeira: {
          id: caldeira.id,
          nome: caldeira.descricao_curta || caldeira.numero_equipamento,
        },
        regioes: data.map(mapMongoRegiao),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("MongoDB boiler region query failed.", error);
    return NextResponse.json(
      { error: "Não foi possível consultar os dados da caldeira." },
      { status: 500 }
    );
  }
}
