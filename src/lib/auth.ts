import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { ApiError, forbidden } from "./api";
import { collections } from "./db";
import type { SessionUser, UserDoc } from "./types";

export const SESSION_COOKIE = "hatch_session";
const SESSION_DAYS = 30;
const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;

function scrypt(
  password: string,
  salt: Buffer,
  keyLength: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCb(password, salt, keyLength, options, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: 128 * 1024 * 1024,
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  try {
    const [scheme, n, r, p, saltB64, hashB64] = stored.split("$");
    if (scheme !== "scrypt" || !n || !r || !p || !saltB64 || !hashB64) {
      return false;
    }
    const expected = Buffer.from(hashB64, "base64");
    const actual = await scrypt(
      password.normalize("NFKC"),
      Buffer.from(saltB64, "base64"),
      expected.length,
      {
        N: Number(n),
        r: Number(r),
        p: Number(p),
        maxmem: 128 * 1024 * 1024,
      },
    );
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function usernameLower(username: string): string {
  return username.trim().toLowerCase();
}

export function toSessionUser(user: UserDoc): SessionUser {
  return {
    id: user._id.toHexString(),
    username: user.username,
    displayName: user.displayName,
    email: user.email,
    avatarUrl: user.avatarUrl ?? null,
    role: user.role,
    status: user.status,
  };
}

export async function registerUser(input: {
  username: string;
  displayName: string;
  email: string;
  password: string;
}): Promise<UserDoc> {
  const { users } = await collections();
  const now = new Date();
  const username = input.username.trim();
  const doc: UserDoc = {
    _id: new ObjectId(),
    username,
    usernameLower: usernameLower(username),
    displayName: input.displayName.trim(),
    email: input.email.trim().toLowerCase(),
    passwordHash: await hashPassword(input.password),
    avatarAssetId: null,
    avatarUrl: null,
    bio: "",
    skills: [],
    interests: [],
    role: "user",
    status: "active",
    profileVisibility: "public",
    projectCount: 0,
    followerCount: 0,
    followingCount: 0,
    helpfulReceivedCount: 0,
    resolvedFeedbackCount: 0,
    isSample: false,
    createdAt: now,
    updatedAt: now,
  };

  const existing = await users.findOne({
    $or: [{ email: doc.email }, { usernameLower: doc.usernameLower }],
  });
  if (existing) {
    if (existing.email === doc.email) {
      throw new ApiError(
        409,
        "EMAIL_TAKEN",
        "An account with that email already exists.",
        { email: "That email is already registered." },
      );
    }
    throw new ApiError(409, "USERNAME_TAKEN", "That username is taken.", {
      username: "Choose a different username.",
    });
  }

  try {
    await users.insertOne(doc);
  } catch (error) {
    const mongoError = error as { code?: number };
    if (mongoError.code === 11000) {
      throw new ApiError(
        409,
        "ACCOUNT_EXISTS",
        "That email or username is already in use.",
      );
    }
    throw error;
  }
  return doc;
}

export async function authenticateUser(
  identifier: string,
  password: string,
): Promise<UserDoc | null> {
  const { users } = await collections();
  const normalized = identifier.trim().toLowerCase();
  const user = await users.findOne({
    $or: [{ email: normalized }, { usernameLower: normalized }],
  });
  if (!user) {
    // Keep the timing cost similar for unknown accounts.
    await hashPassword(password);
    return null;
  }
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return null;
  if (user.status === "suspended") {
    throw new ApiError(
      403,
      "ACCOUNT_SUSPENDED",
      "This account is suspended. Contact the moderators if you believe this is a mistake.",
    );
  }
  return user;
}

export async function createSession(
  userId: ObjectId,
  meta: { userAgent?: string; ip?: string } = {},
): Promise<{ token: string; expiresAt: Date }> {
  const { sessions } = await collections();
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sessions.insertOne({
    _id: new ObjectId(),
    userId,
    tokenHash: hashToken(token),
    userAgent: meta.userAgent?.slice(0, 300),
    ipHash: meta.ip ? createHash("sha256").update(meta.ip).digest("hex") : undefined,
    createdAt: now,
    expiresAt,
  });
  return { token, expiresAt };
}

export function sessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}

export async function destroySessionByToken(token: string): Promise<void> {
  const { sessions } = await collections();
  await sessions.deleteOne({ tokenHash: hashToken(token) });
}

export async function destroyAllSessions(userId: ObjectId, exceptToken?: string) {
  const { sessions } = await collections();
  const filter: Record<string, unknown> = { userId };
  if (exceptToken) filter.tokenHash = { $ne: hashToken(exceptToken) };
  await sessions.deleteMany(filter);
}

export async function revokeUserSessions(userId: ObjectId): Promise<void> {
  const { sessions } = await collections();
  await sessions.deleteMany({ userId });
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const { sessions, users } = await collections();
    const session = await sessions.findOne({
      tokenHash: hashToken(token),
      expiresAt: { $gt: new Date() },
    });
    if (!session) return null;
    const user = await users.findOne({ _id: session.userId });
    if (!user || user.status !== "active") return null;
    return toSessionUser(user);
  } catch (error) {
    if (error instanceof Error && error.message.includes("MONGODB_URI")) {
      return null;
    }
    if (
      error instanceof Error &&
      (error.message.includes("cookies") ||
        error.message.includes("outside a request"))
    ) {
      return null;
    }
    console.error("[hatch] session lookup failed", error);
    return null;
  }
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new ApiError(401, "UNAUTHORIZED", "Sign in to continue.");
  }
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") {
    forbidden("Administrator access is required.");
  }
  return user;
}

export async function getCurrentSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export function safeNextPath(value: string | null | undefined): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.includes("\\") || value.includes("\n") || value.includes("\r")) {
    return "/";
  }
  return value;
}
