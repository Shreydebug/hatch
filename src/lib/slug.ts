import { collections } from "./db";

export function slugify(input: string): string {
  const base = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
  return base || "project";
}

export async function uniqueProjectSlug(title: string): Promise<string> {
  const { projects } = await collections();
  const base = slugify(title);
  let candidate = base;
  for (let i = 2; i < 100; i += 1) {
    const exists = await projects.findOne(
      { slug: candidate },
      { projection: { _id: 1 } },
    );
    if (!exists) return candidate;
    candidate = `${base}-${i}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export function safeSlug(value: string): string | null {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 100
    ? value
    : null;
}
