import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { MongoClient } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import {
  dataDir,
  devMongoUriFile,
  loadEnvFiles,
  mongoDbName,
} from "./env.mjs";

/**
 * Development entry point.
 *
 * If MONGODB_URI is set, use it. Otherwise start a persistent embedded MongoDB
 * under .data/dev-mongo. The URI is cached so `npm run seed` can find the same
 * database while the dev server is running. An empty database is seeded once.
 */

const MONGOMS_VERSION = process.env.MONGOMS_VERSION || "8.2.6";

function log(message) {
  console.log(`[hatch:dev] ${message}`);
}

async function ping(uri) {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 1_500,
    connectTimeoutMS: 1_500,
  });
  try {
    await client.connect();
    await client.db("admin").command({ ping: 1 });
    return true;
  } catch {
    return false;
  } finally {
    await client.close().catch(() => {});
  }
}

async function databaseIsEmpty(uri, dbName) {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5_000,
    connectTimeoutMS: 5_000,
  });
  try {
    await client.connect();
    const db = client.db(dbName);
    const [users, projects] = await Promise.all([
      db.collection("users").countDocuments(),
      db.collection("projects").countDocuments(),
    ]);
    return users === 0 && projects === 0;
  } finally {
    await client.close().catch(() => {});
  }
}

function runSeed(uri, dbName, cwd) {
  const result = spawnSync(
    process.execPath,
    [path.join(cwd, "scripts", "seed.mjs")],
    {
      cwd,
      env: { ...process.env, MONGODB_URI: uri, MONGODB_DB: dbName },
      stdio: "inherit",
    },
  );
  if (result.status !== 0) {
    throw new Error("The development seed failed. Fix the error above and retry.");
  }
}

async function main() {
  loadEnvFiles();
  const cwd = process.cwd();
  const dbName = mongoDbName();
  const data = dataDir(cwd);
  await mkdir(data, { recursive: true });

  let uri = process.env.MONGODB_URI?.trim() || "";
  let external = Boolean(uri);
  let reused = false;
  let mongo = null;

  if (!uri) {
    const cachedFile = devMongoUriFile(cwd);
    if (existsSync(cachedFile)) {
      const cached = (await readFile(cachedFile, "utf8")).trim();
      if (cached && (await ping(cached))) {
        uri = cached;
        reused = true;
        log("using the development database that is already running");
      }
    }
  }

  if (!uri) {
    const dbPath = path.join(data, "dev-mongo");
    await mkdir(dbPath, { recursive: true });
    try {
      mongo = await MongoMemoryServer.create({
        binary: { version: MONGOMS_VERSION },
        instance: {
          dbPath,
          storageEngine: "wiredTiger",
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(
        [
          "Could not start the embedded development database.",
          message,
          "",
          "If a previous run crashed, remove the stale lock:",
          `  ${path.join(dbPath, "mongod.lock")}`,
          "",
          "Or point HATCH at an external MongoDB with MONGODB_URI.",
        ].join("\n"),
      );
    }
    uri = mongo.getUri();
    await writeFile(devMongoUriFile(cwd), `${uri}\n`, "utf8");
    log("started a persistent embedded MongoDB at .data/dev-mongo");
  }

  const autoSeed = process.env.HATCH_AUTO_SEED !== "0";
  if (autoSeed && !external && (await databaseIsEmpty(uri, dbName))) {
    log("the database is empty; seeding sample content");
    runSeed(uri, dbName, cwd);
  }

  const env = {
    ...process.env,
    MONGODB_URI: uri,
    MONGODB_DB: dbName,
  };
  const nextBin = path.join(cwd, "node_modules", "next", "dist", "bin", "next");
  const child = spawn(
    process.execPath,
    [nextBin, "dev", ...process.argv.slice(2)],
    {
      cwd,
      env,
      stdio: "inherit",
    },
  );

  let shuttingDown = false;

  async function shutdown(code = 0) {
    if (shuttingDown) return;
    shuttingDown = true;
    log("shutting down");

    if (child.exitCode === null && !child.killed) {
      await new Promise((resolve) => {
        const timeout = setTimeout(resolve, 4_000);
        child.once("exit", () => {
          clearTimeout(timeout);
          resolve();
        });
        child.kill();
      });
      if (child.exitCode === null) {
        try {
          child.kill("SIGKILL");
        } catch {
          // The process may already be gone.
        }
      }
    }

    if (mongo) {
      try {
        await mongo.stop({ doCleanup: false });
      } catch (error) {
        log(
          `could not stop the embedded database cleanly: ${
            error instanceof Error ? error.message : error
          }`,
        );
      }
    }

    if (mongo || !reused) {
      try {
        await unlink(devMongoUriFile(cwd));
      } catch {
        // The cache may already be gone.
      }
    }

    process.exit(code);
  }

  child.on("error", (error) => {
    console.error(`[hatch:dev] failed to start Next.js: ${error.message}`);
    void shutdown(1);
  });

  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    if (signal) log(`Next.js exited after ${signal}`);
    void shutdown(code ?? 0);
  });

  process.on("SIGINT", () => {
    void shutdown(0);
  });
  process.on("SIGTERM", () => {
    void shutdown(0);
  });

  log(`Next.js will use MongoDB database "${dbName}"`);
}

main().catch((error) => {
  console.error(
    `[hatch:dev] ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
});
