export function assetUrl(asset: {
  _id?: unknown;
  url?: string | null;
  id?: string;
} | null | undefined): string | null {
  if (!asset) return null;
  if (asset.url) return asset.url;
  const id = asset.id ?? (asset._id ? String(asset._id) : null);
  return id ? `/api/media/${id}` : null;
}

export function absoluteUrl(path: string): string {
  const base =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    "http://localhost:3000";
  return path.startsWith("http") ? path : `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function externalHref(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function displayHost(value: string | null | undefined): string {
  if (!value) return "";
  try {
    return new URL(value).host.replace(/^www\./, "");
  } catch {
    return value;
  }
}

export function projectPath(slug: string): string {
  return `/project/${slug}`;
}
