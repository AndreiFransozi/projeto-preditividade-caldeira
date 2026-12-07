import { MongoClient, type Db } from "mongodb";

const globalForMongo = globalThis as typeof globalThis & {
  mongoClientPromise?: Promise<MongoClient>;
  mongoIndexesPromise?: Promise<void>;
};

async function getMongoClient() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Defina MONGODB_URI no ambiente do servidor.");
  }

  if (!globalForMongo.mongoClientPromise) {
    const client = new MongoClient(uri);
    globalForMongo.mongoClientPromise = client.connect().catch((error: unknown) => {
      globalForMongo.mongoClientPromise = undefined;
      throw error;
    });
  }

  return globalForMongo.mongoClientPromise;
}

export async function connectDB(): Promise<Db> {
  const client = await getMongoClient();
  const database = client.db(process.env.MONGODB_DB || undefined);

  if (!globalForMongo.mongoIndexesPromise) {
    globalForMongo.mongoIndexesPromise = Promise.all([
      database.collection("caldeiras").createIndex(
        { id: 1 },
        { unique: true, name: "caldeiras_id_unique" }
      ),
      database.collection("caldeiras").createIndex(
        { owner_id: 1, numero_equipamento: 1 },
        { unique: true, name: "caldeiras_owner_equipment_unique" }
      ),
      database.collection("caldeira_regioes").createIndex(
        { id: 1 },
        { unique: true, name: "caldeira_regioes_id_unique" }
      ),
      database.collection("caldeira_regioes").createIndex(
        { caldeira_id: 1, code: 1 },
        { unique: true, name: "caldeira_regioes_boiler_code_unique" }
      ),
      database.collection("caldeira_logs").createIndex(
        { id: 1 },
        { unique: true, name: "caldeira_logs_id_unique" }
      ),
      database.collection("caldeira_logs").createIndex(
        { owner_id: 1, caldeira_id: 1, registrado_em: -1 },
        { name: "caldeira_logs_owner_boiler_date" }
      ),
      database.collection("user_table_preferences").createIndex(
        { user_id: 1, view_key: 1 },
        { unique: true, name: "user_table_preferences_user_view_unique" }
      ),
    ])
      .then(() => undefined)
      .catch((error: unknown) => {
        globalForMongo.mongoIndexesPromise = undefined;
        throw error;
      });
  }

  await globalForMongo.mongoIndexesPromise;
  return database;
}
