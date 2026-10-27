import { mkdir } from "node:fs/promises";
import { MongoMemoryServer } from "mongodb-memory-server";

await mkdir(".data/test-mongo", { recursive: true });
const mongo = await MongoMemoryServer.create({
  instance: { dbPath: ".data/test-mongo", storageEngine: "wiredTiger" },
});
console.log("URI", mongo.getUri());
await mongo.stop();
