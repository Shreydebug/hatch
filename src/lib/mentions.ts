export function parseMentions(body: string, max = 5): string[] {
  const matches = body.matchAll(/(^|[^\w@])@([a-zA-Z0-9_]{3,30})\b/g);
  const found: string[] = [];
  const seen = new Set<string>();
  for (const match of matches) {
    const username = match[2]!.toLowerCase();
    if (!seen.has(username)) {
      seen.add(username);
      found.push(username);
      if (found.length >= max) break;
    }
  }
  return found;
}

export function highlightMentions(body: string): string[] {
  return parseMentions(body, 20);
}
