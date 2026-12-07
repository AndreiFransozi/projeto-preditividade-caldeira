import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { mapMongoRegiao } from "@/lib/mongodb-mappers";
import type {
  CaldeiraDocument,
  CaldeiraRegiaoDocument,
} from "@/lib/mongodb-types";
import { getCurrentUserWithRole, isElevatedRole } from "@/lib/auth/roles";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { supabase: _supabase, user, role } = await getCurrentUserWithRole();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const database = await connectDB();
    const elevated = isElevatedRole(role);
    const caldeiraFilter = elevated ? { id } : { id, owner_id: user.id };
    const regionFilter = elevated
      ? { caldeira_id: id }
      : { caldeira_id: id, owner_id: user.id };
    const [caldeira, data] = await Promise.all([
      database.collection<CaldeiraDocument>("caldeiras").findOne(caldeiraFilter),
      database
        .collection<CaldeiraRegiaoDocument>("caldeira_regioes")
        .find(regionFilter)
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
