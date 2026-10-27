export type SearchParams = Record<string, string | string[] | undefined>;

export function firstParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function searchParamsToObject(
  params: SearchParams,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    const first = firstParam(value);
    if (first !== undefined && first !== "") result[key] = first;
  }
  return result;
}

export function buildQuery(
  current: SearchParams | Record<string, string>,
  updates: Record<string, string | number | null | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(current)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first !== undefined && first !== "") params.set(key, first);
  }
  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined || value === null || value === "") {
      params.delete(key);
    } else {
      params.set(key, String(value));
    }
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function withPath(
  path: string,
  current: SearchParams | Record<string, string>,
  updates: Record<string, string | number | null | undefined>,
): string {
  return `${path}${buildQuery(current, updates)}`;
}

export function pageNumbers(
  page: number,
  totalPages: number,
  radius = 1,
): (number | "ellipsis")[] {
  if (totalPages <= 1) return [1];
  const pages = new Set<number>([1, totalPages]);
  for (let i = page - radius; i <= page + radius; i += 1) {
    if (i >= 1 && i <= totalPages) pages.add(i);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | "ellipsis")[] = [];
  let previous = 0;
  for (const current of sorted) {
    if (previous && current - previous > 1) result.push("ellipsis");
    result.push(current);
    previous = current;
  }
  return result;
}
