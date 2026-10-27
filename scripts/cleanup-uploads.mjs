import { unlink } from "node:fs/promises";
import path from "node:path";
import { MongoClient } from "mongodb";
import {
  isProduction,
  loadEnvFiles,
  localUploadRoot,
  mongoDbName,
  resolveMongoUri,
} from "./env.mjs";

/**
 * Remove old unattached uploads.
 *
 * Dry-run by default. Use `npm run cleanup:uploads -- --apply` to delete.
 * Assets are kept when they are referenced by a project, a published version
 * snapshot, or a profile avatar. Sample assets are never touched.
 */

const DAY_MS = 86_400_000;

function parseArgs(argv) {
  const args = { apply: false, days: 24, help: false };
  for (const arg of argv) {
    if (arg === "--apply") args.apply = true;
    else if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg.startsWith("--days=")) {
      const value = Number(arg.slice("--days=".length));
      if (!Number.isFinite(value) || value < 1) {
        throw new Error("--days must be a positive number.");
      }
      args.days = value;
    }
  }
  return args;
}

function printHelp() {
  console.log(
    [
      "Usage: npm run cleanup:uploads -- [--apply] [--days=24]",
      "",
      "Dry-run by default. Deletes unattached, non-sample assets older than",
      "the cutoff. Referenced assets (projects, versions, avatars) are kept.",
    ].join("\n"),
  );
}

function safeLocalPath(key) {
  if (
    !/^assets\/\d{4}\/\d{2}\/[a-f0-9-]{36}\.(webp|gif|mp4|webm)$/.test(key)
  ) {
    return null;
  }
  const root = localUploadRoot();
  const full = path.resolve(root, key);
  if (full !== root && !full.startsWith(root + path.sep)) return null;
  return full;
}

function s3Client() {
  if (!process.env.S3_BUCKET) {
    throw new Error("S3_BUCKET is not configured.");
  }
  // Imported lazily so the script still runs in local-storage-only setups.
  return import("@aws-sdk/client-s3").then(({ S3Client }) => {
    return new S3Client({
      region: process.env.S3_REGION || "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: Boolean(process.env.S3_ENDPOINT),
      credentials: process.env.S3_ACCESS_KEY_ID
        ? {
            accessKeyId: process.env.S3_ACCESS_KEY_ID,
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
          }
        : undefined,
    });
  });
}

async function removeStoredObject(asset) {
  if (!asset.storageKey) return { removed: true, note: "no storage key" };
  const driver = asset.storageDriver ?? (process.env.S3_BUCKET ? "s3" : "local");
  if (driver === "s3") {
    const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
    const client = await s3Client();
    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: process.env.S3_BUCKET,
          Key: asset.storageKey,
        }),
      );
      return { removed: true };
    } finally {
      client.destroy();
    }
  }
  const full = safeLocalPath(asset.storageKey);
  if (!full) {
    return { removed: false, note: "invalid local storage key" };
  }
  try {
    await unlink(full);
    return { removed: true };
  } catch (error) {
    if (error?.code === "ENOENT") return { removed: true, note: "file already gone" };
    throw error;
  }
}

async function main() {
  loadEnvFiles();
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const uri = resolveMongoUri();
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8_000 });
  await client.connect();
  const db = client.db(mongoDbName());

  try {
    const cutoff = new Date(Date.now() - args.days * DAY_MS);
    const [users, projects, versions, assets] = await Promise.all([
      db
        .collection("users")
        .find({ avatarAssetId: { $ne: null } }, { projection: { avatarAssetId: 1 } })
        .toArray(),
      db
        .collection("projects")
        .find(
          {},
          { projection: { coverAssetId: 1, assetIds: 1 } },
        )
        .toArray(),
      db
        .collection("project_versions")
        .find(
          {},
          { projection: { coverSnapshot: 1, assetSnapshot: 1 } },
        )
        .toArray(),
      db
        .collection("project_assets")
        .find({
          isSample: { $ne: true },
          createdAt: { $lt: cutoff },
          $or: [
            { projectId: null },
            { projectId: { $exists: false } },
          ],
        })
        .sort({ createdAt: 1 })
        .toArray(),
    ]);

    const referenced = new Set();
    for (const user of users) {
      if (user.avatarAssetId) referenced.add(user.avatarAssetId.toHexString());
    }
    for (const project of projects) {
      if (project.coverAssetId) referenced.add(project.coverAssetId.toHexString());
      for (const id of project.assetIds ?? []) referenced.add(id.toHexString());
    }
    for (const version of versions) {
      if (version.coverSnapshot?.id) {
        referenced.add(version.coverSnapshot.id.toHexString());
      }
      for (const asset of version.assetSnapshot ?? []) {
        if (asset.id) referenced.add(asset.id.toHexString());
      }
    }

    const candidates = assets.filter(
      (asset) => !referenced.has(asset._id.toHexString()),
    );

    if (!candidates.length) {
      console.log(
        `[hatch:cleanup] no unattached assets older than ${args.days}h`,
      );
      return;
    }

    const totalBytes = candidates.reduce(
      (sum, asset) => sum + (asset.sizeBytes ?? 0),
      0,
    );
    console.log(
      `[hatch:cleanup] ${candidates.length} candidate(s), ${(totalBytes / 1024 / 1024).toFixed(1)} MB`,
    );
    for (const asset of candidates) {
      console.log(
        [
          asset._id.toHexString(),
          asset.storageDriver ?? "local",
          asset.originalFilename,
          `${((asset.sizeBytes ?? 0) / 1024).toFixed(1)} KB`,
          asset.createdAt.toISOString(),
        ].join("  "),
      );
    }

    if (!args.apply) {
      console.log("[hatch:cleanup] dry run; re-run with --apply to delete");
      return;
    }

    let removed = 0;
    for (const asset of candidates) {
      try {
        const result = await removeStoredObject(asset);
        if (!result.removed) {
          console.error(
            `[hatch:cleanup] kept ${asset._id.toHexString()}: ${result.note}`,
          );
          continue;
        }
        const deleted = await db.collection("project_assets").deleteOne({
          _id: asset._id,
          $or: [{ projectId: null }, { projectId: { $exists: false } }],
        });
        if (deleted.deletedCount) removed += 1;
      } catch (error) {
        console.error(
          `[hatch:cleanup] failed to remove ${asset._id.toHexString()}: ${
            error instanceof Error ? error.message : error
          }`,
        );
      }
    }
    console.log(`[hatch:cleanup] removed ${removed} asset(s)`);
    if (isProduction()) {
      console.log(
        "[hatch:cleanup] production cleanup completed; review object-storage lifecycle rules as well",
      );
    }
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(
    `[hatch:cleanup] ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
});
