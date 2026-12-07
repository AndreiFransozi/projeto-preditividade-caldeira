import { createClient } from "@supabase/supabase-js";
import { MongoClient } from "mongodb";

const supabaseUrl =
  process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const mongoUri = process.env.MONGODB_URI;
const mongoDatabaseName = process.env.MONGODB_DB;
const applyChanges = process.argv.includes("--apply");
const pageSize = 1000;

if (!supabaseUrl || !supabaseServiceRoleKey || !mongoUri) {
  throw new Error(
    "Defina SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e MONGODB_URI antes da migração."
  );
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const mongo = new MongoClient(mongoUri);

async function fetchAllRows(table) {
  const rows = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .range(offset, offset + pageSize - 1);
    if (error) {
      throw new Error(`Falha ao ler a tabela ${table}: ${error.message}`);
    }

    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

async function insertMissing(collection, rows, keyFields) {
  if (!applyChanges || rows.length === 0) return;

  await collection.bulkWrite(
    rows.map((row) => ({
      updateOne: {
        filter: Object.fromEntries(keyFields.map((field) => [field, row[field]])),
        update: { $setOnInsert: row },
        upsert: true,
      },
    })),
    { ordered: false }
  );
}

try {
  const database = (await mongo.connect()).db(mongoDatabaseName || undefined);
  const [caldeiras, combustiveis, regioes, preferencias] = await Promise.all([
    fetchAllRows("caldeiras"),
    fetchAllRows("caldeira_combustiveis"),
    fetchAllRows("caldeira_regioes"),
    fetchAllRows("user_table_preferences"),
  ]);

  const combustiveisPorCaldeira = new Map();
  for (const combustivel of combustiveis) {
    const lista = combustiveisPorCaldeira.get(combustivel.caldeira_id) ?? [];
    lista.push({
      tipo: combustivel.tipo,
      tipo_codigo: combustivel.tipo_codigo,
      principal: combustivel.principal,
      posicao: combustivel.posicao,
    });
    combustiveisPorCaldeira.set(combustivel.caldeira_id, lista);
  }

  const caldeirasMongo = caldeiras.map((caldeira) => ({
    ...caldeira,
    combustiveis: combustiveisPorCaldeira.get(caldeira.id) ?? [],
  }));
  const caldeiraCollection = database.collection("caldeiras");
  const regiaoCollection = database.collection("caldeira_regioes");
  const preferenciasCollection = database.collection("user_table_preferences");

  await Promise.all([
    caldeiraCollection.createIndex(
      { id: 1 },
      { unique: true, name: "caldeiras_id_unique" }
    ),
    caldeiraCollection.createIndex(
      { owner_id: 1, numero_equipamento: 1 },
      { unique: true, name: "caldeiras_owner_equipment_unique" }
    ),
    regiaoCollection.createIndex(
      { id: 1 },
      { unique: true, name: "caldeira_regioes_id_unique" }
    ),
    regiaoCollection.createIndex(
      { caldeira_id: 1, code: 1 },
      { unique: true, name: "caldeira_regioes_boiler_code_unique" }
    ),
    preferenciasCollection.createIndex(
      { user_id: 1, view_key: 1 },
      { unique: true, name: "user_table_preferences_user_view_unique" }
    ),
  ]);

  await Promise.all([
    insertMissing(caldeiraCollection, caldeirasMongo, ["id"]),
    insertMissing(regiaoCollection, regioes, ["id"]),
    insertMissing(preferenciasCollection, preferencias, ["user_id", "view_key"]),
  ]);

  console.log(
    JSON.stringify(
      {
        mode: applyChanges ? "apply" : "dry-run",
        caldeiras: caldeirasMongo.length,
        regioes: regioes.length,
        preferencias: preferencias.length,
      },
      null,
      2
    )
  );
} finally {
  await mongo.close();
}
