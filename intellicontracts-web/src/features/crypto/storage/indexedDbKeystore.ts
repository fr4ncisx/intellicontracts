import { openDB, IDBPDatabase } from "idb";

const DB_NAME = "IntelliContracts_Keystore";
const DB_VERSION = 1;
const STORE_NAME = "keys";
const DEFAULT_KEY_ID = "default_identity";

let dbPromise: Promise<IDBPDatabase> | null = null;

async function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  }
  return dbPromise;
}

export async function storeKeyPair(
  keyPair: CryptoKeyPair,
  id: string = DEFAULT_KEY_ID,
): Promise<void> {
  const db = await getDB();
  await db.put(STORE_NAME, keyPair, id);
}

export async function getKeyPair(
  id: string = DEFAULT_KEY_ID,
): Promise<CryptoKeyPair | undefined> {
  const db = await getDB();
  return await db.get(STORE_NAME, id);
}

export async function deleteKeyPair(
  id: string = DEFAULT_KEY_ID,
): Promise<void> {
  const db = await getDB();
  await db.delete(STORE_NAME, id);
}
