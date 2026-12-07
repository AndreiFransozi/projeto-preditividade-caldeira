import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import type {
  CaldeiraDocument,
  CaldeiraLogDocument,
} from "@/lib/mongodb-types";
import { getCurrentUserWithRole, isElevatedRole } from "@/lib/auth/roles";

const leituraSchema = z.object({
  temperatura: z.number().finite(),
  pressao: z.number().finite().min(0),
  nivelAgua: z.number().finite().min(0).max(100).optional(),
  statusOperacional: z
    .enum(["normal", "atencao", "alarme", "desligada"])
    .optional(),
  riscoFalha: z.number().finite().optional(),
});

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
    const caldeira = await database
      .collection<CaldeiraDocument>("caldeiras")
      .findOne(caldeiraFilter);

    if (!caldeira) {
      return NextResponse.json(
        { error: "Caldeira não encontrada." },
        { status: 404 }
      );
    }

    const leituras = await database
      .collection<CaldeiraLogDocument>("caldeira_logs")
      .find(elevated ? { caldeira_id: id } : { caldeira_id: id, owner_id: user.id })
      .sort({ registrado_em: -1 })
      .limit(100)
      .toArray();

    return NextResponse.json(
      {
        leituras: leituras.map((leitura) => ({
          id: leitura.id,
          caldeiraId: leitura.caldeira_id,
          temperatura: leitura.temperatura,
          pressao: leitura.pressao,
          nivelAgua: leitura.nivel_agua,
          statusOperacional: leitura.status_operacional,
          riscoFalha: leitura.risco_falha,
          registradoEm: leitura.registrado_em,
          registradoPor: leitura.registrado_por,
        })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("MongoDB boiler readings query failed.", error);
    return NextResponse.json(
      { error: "Não foi possível consultar as leituras." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Dados de leitura inválidos." }, { status: 400 });
  }

  const validation = leituraSchema.safeParse(payload);
  if (!validation.success) {
    return NextResponse.json({ error: "Dados de leitura inválidos." }, { status: 400 });
  }

  const { supabase: _supabase, user, role } = await getCurrentUserWithRole();

  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const database = await connectDB();
    const caldeiraFilter = isElevatedRole(role)
      ? { id }
      : { id, owner_id: user.id };
    const caldeira = await database
      .collection<CaldeiraDocument>("caldeiras")
      .findOne(caldeiraFilter);

    if (!caldeira) {
      return NextResponse.json(
        { error: "Caldeira não encontrada." },
        { status: 404 }
      );
    }

    const dados = validation.data;
    const leitura: CaldeiraLogDocument = {
      id: randomUUID(),
      owner_id: caldeira.owner_id,
      caldeira_id: id,
      temperatura: dados.temperatura,
      pressao: dados.pressao,
      registrado_por: user.id,
      registrado_em: new Date().toISOString(),
      ...(dados.nivelAgua === undefined
        ? {}
        : { nivel_agua: dados.nivelAgua }),
      ...(dados.statusOperacional === undefined
        ? {}
        : { status_operacional: dados.statusOperacional }),
      ...(dados.riscoFalha === undefined
        ? {}
        : { risco_falha: dados.riscoFalha }),
    };
    await database
      .collection<CaldeiraLogDocument>("caldeira_logs")
      .insertOne(leitura);

    return NextResponse.json(
      {
        leitura: {
          id: leitura.id,
          caldeiraId: leitura.caldeira_id,
          temperatura: leitura.temperatura,
          pressao: leitura.pressao,
          nivelAgua: leitura.nivel_agua,
          statusOperacional: leitura.status_operacional,
          riscoFalha: leitura.risco_falha,
          registradoEm: leitura.registrado_em,
          registradoPor: leitura.registrado_por,
        },
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("MongoDB boiler reading insert failed.", error);
    return NextResponse.json(
      { error: "Não foi possível salvar a leitura." },
      { status: 500 }
    );
  }
}
