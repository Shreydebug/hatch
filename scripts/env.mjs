import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Load local environment files without adding a dependency. Existing process
 * environment variables always win, which matches how hosting platforms inject
 * configuration. `.env.local` is loaded first so it takes precedence over `.env`.
 */
export function loadEnvFiles(cwd = process.cwd()) {
  for (const file of [".env.local", ".env"]) {
    const full = path.join(cwd, file);
    if (!existsSync(full)) continue;
    try {
      process.loadEnvFile(full);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Could not load ${file}: ${message}`);
    }
  }
}

export function dataDir(cwd = process.cwd()) {
  return path.join(cwd, ".data");
}

export function devMongoUriFile(cwd = process.cwd()) {
  return path.join(dataDir(cwd), "dev-mongo.uri");
}

export function resolveMongoUri(cwd = process.cwd()) {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;

  const cached = devMongoUriFile(cwd);
  if (existsSync(cached)) {
    const uri = readFileSync(cached, "utf8").trim();
    if (uri) return uri;
  }

  throw new Error(
    [
      "MONGODB_URI is not set and no local development database was found.",
      "",
      "Use one of:",
      "  npm run dev        start the persistent embedded development database",
      "  MONGODB_URI=...    point the seed at MongoDB 6+",
      "",
      "If the dev server is already running, its URI is cached in .data/dev-mongo.uri.",
    ].join("\n"),
  );
}

export function mongoDbName() {
  return process.env.MONGODB_DB || "hatch";
}

export function isProduction() {
  return process.env.NODE_ENV === "production";
}

export function localUploadRoot(cwd = process.cwd()) {
  return path.resolve(
    process.env.HATCH_STORAGE_DIR || path.join(cwd, ".uploads"),
  );
}
