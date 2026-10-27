import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import type { SessionUser } from "@/lib/types";

/**
 * Server-side gate for pages that require an account. API routes enforce their
 * own authorization; this only handles the navigation experience.
 */
export async function requirePageUser(nextPath?: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    const next = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/login${next}`);
  }
  return user;
}

export async function requirePageAdmin(nextPath?: string): Promise<SessionUser> {
  const user = await requirePageUser(nextPath);
  if (user.role !== "admin") notFound();
  return user;
}

export async function optionalPageUser(): Promise<SessionUser | null> {
  return getSessionUser();
}
