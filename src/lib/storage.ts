import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { ObjectId } from "mongodb";
import sharp from "sharp";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ApiError } from "./api";
import { collections } from "./db";
import { LIMITS } from "./constants";
import type { ProjectAssetDoc } from "./types";

export type UploadKind = "cover" | "screenshot" | "video" | "avatar";

type DetectedFile = {
  mime: string;
  extension: string;
  family: "image" | "gif" | "video";
};

const MIME_ALIASES: Record<string, string> = {
  "image/jpg": "image/jpeg",
  "image/pjpeg": "image/jpeg",
  "image/x-png": "image/png",
  "video/quicktime": "video/mp4",
};

function normaliseMime(mime: string): string {
  const clean = mime.split(";")[0]!.trim().toLowerCase();
  return MIME_ALIASES[clean] ?? clean;
}

export function detectFileType(buffer: Buffer): DetectedFile | null {
  if (buffer.length < 12) return null;

  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { mime: "image/jpeg", extension: "jpg", family: "image" };
  }
  if (
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    )
  ) {
    return { mime: "image/png", extension: "png", family: "image" };
  }
  const ascii6 = buffer.subarray(0, 6).toString("ascii");
  if (ascii6 === "GIF87a" || ascii6 === "GIF89a") {
    return { mime: "image/gif", extension: "gif", family: "gif" };
  }
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", extension: "webp", family: "image" };
  }
  if (
    buffer.length > 12 &&
    buffer.subarray(4, 8).toString("ascii") === "ftyp"
  ) {
    return { mime: "video/mp4", extension: "mp4", family: "video" };
  }
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { mime: "video/webm", extension: "webm", family: "video" };
  }
  return null;
}

function sanitiseFilename(name: string): string {
  const base = path.basename(name || "upload");
  return base
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[<>:"/\\|?*]/g, "-")
    .slice(0, 120);
}

function storageDriver(): "local" | "s3" {
  return process.env.S3_BUCKET ? "s3" : "local";
}

function localRoot(): string {
  return path.resolve(
    process.env.HATCH_STORAGE_DIR || path.join(process.cwd(), ".uploads"),
  );
}

function localPathFor(key: string): string {
  if (!/^assets\/\d{4}\/\d{2}\/[a-f0-9-]{36}\.(webp|gif|mp4|webm)$/.test(key)) {
    throw new ApiError(400, "INVALID_STORAGE_KEY", "Invalid storage key.");
  }
  const root = localRoot();
  const full = path.resolve(root, key);
  if (full !== root && !full.startsWith(root + path.sep)) {
    throw new ApiError(400, "INVALID_STORAGE_KEY", "Invalid storage path.");
  }
  return full;
}

function assertStorageAvailable(): void {
  if (
    storageDriver() === "local" &&
    process.env.NODE_ENV === "production" &&
    process.env.HATCH_ALLOW_LOCAL_STORAGE !== "1"
  ) {
    throw new ApiError(
      503,
      "STORAGE_NOT_CONFIGURED",
      "Uploads are not configured for this deployment. Set S3_BUCKET and credentials, or explicitly enable local storage on a persistent host.",
    );
  }
}

let s3Client: S3Client | null = null;

function getS3(): S3Client {
  if (!process.env.S3_BUCKET) {
    throw new ApiError(503, "STORAGE_NOT_CONFIGURED", "Object storage is not configured.");
  }
  if (!s3Client) {
    s3Client = new S3Client({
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
  }
  return s3Client;
}

async function putObject(key: string, body: Buffer, contentType: string) {
  assertStorageAvailable();
  if (storageDriver() === "s3") {
    try {
      await getS3().send(
        new PutObjectCommand({
          Bucket: process.env.S3_BUCKET!,
          Key: key,
          Body: body,
          ContentType: contentType,
          CacheControl: "private, max-age=31536000, immutable",
          ServerSideEncryption: "AES256",
        }),
      );
    } catch (error) {
      console.error("[hatch] object storage upload failed", error);
      throw new ApiError(
        502,
        "STORAGE_UNAVAILABLE",
        "The asset could not be stored. Please try again.",
      );
    }
    return;
  }

  try {
    const full = localPathFor(key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, body, { flag: "wx", mode: 0o600 });
  } catch (error) {
    console.error("[hatch] local storage write failed", error);
    throw new ApiError(
      500,
      "STORAGE_UNAVAILABLE",
      "The asset could not be stored. Please try again.",
    );
  }
}

async function removeObject(key: string) {
  if (storageDriver() === "s3") {
    try {
      await getS3().send(
        new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET!, Key: key }),
      );
    } catch (error) {
      console.error("[hatch] object storage delete failed", error);
    }
    return;
  }
  try {
    await unlink(localPathFor(key));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ENOENT") {
      console.error("[hatch] local storage delete failed", error);
    }
  }
}

function buildKey(extension: string): string {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `assets/${yyyy}/${mm}/${randomUUID()}.${extension}`;
}

export async function processUpload(
  file: File,
  kind: UploadKind,
  ownerId: ObjectId,
): Promise<ProjectAssetDoc> {
  assertStorageAvailable();
  if (!(file instanceof File) || file.size <= 0) {
    throw new ApiError(422, "EMPTY_FILE", "Choose a file to upload.");
  }

  const declared = normaliseMime(file.type || "");
  if (file.size > LIMITS.maxVideoBytes) {
    throw new ApiError(
      413,
      "FILE_TOO_LARGE",
      `Files must be under ${Math.round(LIMITS.maxVideoBytes / 1024 / 1024)} MB.`,
    );
  }

  const raw = Buffer.from(await file.arrayBuffer());
  const detected = detectFileType(raw);
  if (!detected) {
    throw new ApiError(
      422,
      "UNSUPPORTED_FILE",
      "That file type is not supported. Use PNG, JPEG, WebP, GIF, MP4, or WebM.",
    );
  }
  if (declared && declared !== detected.mime && declared !== "application/octet-stream") {
    throw new ApiError(
      422,
      "MIME_MISMATCH",
      "The file contents do not match its declared type.",
    );
  }

  if (kind === "video" && detected.family !== "video") {
    throw new ApiError(422, "INVALID_VIDEO", "Choose an MP4 or WebM video.");
  }
  if (kind !== "video" && detected.family === "video") {
    throw new ApiError(422, "INVALID_IMAGE", "Choose an image for this field.");
  }
  if (kind === "avatar" && detected.family !== "image") {
    throw new ApiError(422, "INVALID_AVATAR", "Choose a still image for your avatar.");
  }

  let processed = raw;
  let mimeType = detected.mime;
  let extension = detected.extension;
  let width: number | undefined;
  let height: number | undefined;
  let sizeBytes = raw.length;

  if (detected.family === "image") {
    if (raw.length > LIMITS.maxImageBytes) {
      throw new ApiError(413, "FILE_TOO_LARGE", "Images must be under 10 MB.");
    }
    try {
      const result = await sharp(raw, {
        limitInputPixels: 40_000_000,
        failOn: "error",
      })
        .rotate()
        .resize({
          width: 2400,
          height: 2400,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 84, effort: 4 })
        .toBuffer({ resolveWithObject: true });
      processed = result.data;
      mimeType = "image/webp";
      extension = "webp";
      width = result.info.width;
      height = result.info.height;
      sizeBytes = processed.length;
    } catch (error) {
      console.error("[hatch] image validation failed", error);
      throw new ApiError(
        422,
        "INVALID_IMAGE",
        "That image could not be read. Try a different file.",
      );
    }
  } else if (detected.family === "gif") {
    if (raw.length > LIMITS.maxGifBytes) {
      throw new ApiError(413, "FILE_TOO_LARGE", "GIFs must be under 12 MB.");
    }
    try {
      const meta = await sharp(raw, {
        limitInputPixels: 40_000_000,
        animated: false,
        failOn: "error",
      }).metadata();
      if (!meta.width || !meta.height || meta.width > 6000 || meta.height > 6000) {
        throw new Error("Invalid GIF dimensions");
      }
      width = meta.width;
      height = meta.height;
    } catch (error) {
      console.error("[hatch] GIF validation failed", error);
      throw new ApiError(422, "INVALID_IMAGE", "That GIF could not be read.");
    }
  } else {
    if (raw.length > LIMITS.maxVideoBytes) {
      throw new ApiError(413, "FILE_TOO_LARGE", "Videos must be under 25 MB.");
    }
  }

  const key = buildKey(extension);
  const driver = storageDriver();
  await putObject(key, processed, mimeType);

  const { assets } = await collections();
  const doc: ProjectAssetDoc = {
    _id: new ObjectId(),
    ownerId,
    projectId: null,
    storageKey: key,
    storageDriver: driver,
    originalFilename: sanitiseFilename(file.name),
    mimeType,
    sizeBytes,
    width,
    height,
    assetType: kind,
    alt: "",
    isSample: false,
    createdAt: new Date(),
  };

  try {
    await assets.insertOne(doc);
  } catch (error) {
    await removeObject(key);
    throw error;
  }
  return doc;
}

export async function deleteUnattachedAsset(
  assetId: ObjectId,
  ownerId: ObjectId,
): Promise<void> {
  const { assets } = await collections();
  const asset = await assets.findOne({ _id: assetId, ownerId });
  if (!asset) {
    throw new ApiError(404, "NOT_FOUND", "That upload does not exist.");
  }
  if (asset.projectId) {
    throw new ApiError(
      409,
      "ASSET_IN_USE",
      "This asset belongs to a project. Remove it from the project instead.",
    );
  }
  await assets.deleteOne({ _id: assetId, ownerId });
  if (asset.storageKey) await removeObject(asset.storageKey);
}

export async function readLocalAsset(asset: ProjectAssetDoc): Promise<Buffer> {
  if (!asset.storageKey) {
    throw new ApiError(404, "NOT_FOUND", "Asset file is missing.");
  }
  if (asset.storageDriver === "s3") {
    throw new ApiError(400, "WRONG_DRIVER", "Use signed asset delivery.");
  }
  try {
    return await readFile(localPathFor(asset.storageKey));
  } catch {
    throw new ApiError(404, "NOT_FOUND", "Asset file is missing.");
  }
}

export async function signedAssetUrl(asset: ProjectAssetDoc): Promise<string> {
  if (!asset.storageKey) {
    throw new ApiError(404, "NOT_FOUND", "Asset file is missing.");
  }
  if (process.env.S3_PUBLIC_URL) {
    return `${process.env.S3_PUBLIC_URL.replace(/\/+$/, "")}/${asset.storageKey}`;
  }
  return getSignedUrl(
    getS3(),
    new GetObjectCommand({
      Bucket: process.env.S3_BUCKET!,
      Key: asset.storageKey,
    }),
    { expiresIn: 300 },
  );
}

export async function deleteStoredAsset(asset: ProjectAssetDoc): Promise<void> {
  if (asset.storageKey) await removeObject(asset.storageKey);
}

export function assetOwnerFingerprint(asset: ProjectAssetDoc): string {
  return createHash("sha256")
    .update(`${asset.ownerId.toHexString()}:${asset._id.toHexString()}`)
    .digest("hex")
    .slice(0, 16);
}

export async function validateAssetsForProject(options: {
  assetIds: ObjectId[];
  coverAssetId: ObjectId | null;
  projectId: ObjectId;
  ownerId: ObjectId;
}): Promise<{ assets: ProjectAssetDoc[]; cover: ProjectAssetDoc | null }> {
  const { assets } = await collections();
  const allIds = [
    ...options.assetIds,
    ...(options.coverAssetId ? [options.coverAssetId] : []),
  ];
  const unique = [...new Map(allIds.map((id) => [id.toHexString(), id])).values()];
  if (unique.length > LIMITS.assetsPerProject) {
    throw new ApiError(422, "TOO_MANY_ASSETS", "This project has too many assets.");
  }
  if (!unique.length) return { assets: [], cover: null };

  const found = await assets
    .find({ _id: { $in: unique }, ownerId: options.ownerId })
    .toArray();
  if (found.length !== unique.length) {
    throw new ApiError(
      422,
      "INVALID_ASSET",
      "One or more assets are missing or do not belong to you.",
    );
  }
  for (const asset of found) {
    if (asset.projectId && !asset.projectId.equals(options.projectId)) {
      throw new ApiError(
        422,
        "ASSET_IN_USE",
        "One of those assets already belongs to another project.",
      );
    }
    if (asset.assetType === "avatar") {
      throw new ApiError(
        422,
        "INVALID_ASSET",
        "Profile avatars cannot be used as project media.",
      );
    }
    if (asset.assetType === "video" && asset._id.equals(options.coverAssetId ?? new ObjectId())) {
      throw new ApiError(
        422,
        "INVALID_COVER",
        "A cover image must be a still image, not a video.",
      );
    }
  }
  const cover = options.coverAssetId
    ? found.find((asset) => asset._id.equals(options.coverAssetId!)) ?? null
    : null;
  if (options.coverAssetId && !cover) {
    throw new ApiError(422, "INVALID_COVER", "The cover asset could not be found.");
  }
  return {
    assets: found.filter((asset) => !asset._id.equals(options.coverAssetId ?? new ObjectId())),
    cover,
  };
}

export async function attachAssetsToProject(options: {
  assetIds: ObjectId[];
  coverAssetId: ObjectId | null;
  projectId: ObjectId;
  ownerId: ObjectId;
}): Promise<void> {
  const { assets } = await collections();
  const { assets: gallery, cover } = await validateAssetsForProject(options);
  const attachIds = [
    ...gallery.map((asset) => asset._id),
    ...(cover ? [cover._id] : []),
  ];
  if (attachIds.length) {
    await assets.updateMany(
      {
        _id: { $in: attachIds },
        ownerId: options.ownerId,
        $or: [{ projectId: null }, { projectId: { $exists: false } }, { projectId: options.projectId }],
      },
      { $set: { projectId: options.projectId } },
    );
  }
  await assets.updateMany(
    {
      ownerId: options.ownerId,
      projectId: options.projectId,
      ...(attachIds.length ? { _id: { $nin: attachIds } } : {}),
    },
    { $set: { projectId: null } },
  );
}

export function publicAssetUrl(asset: ProjectAssetDoc): string {
  if (asset.url) return asset.url;
  return `/api/media/${asset._id.toHexString()}`;
}
