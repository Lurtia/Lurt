// Not a client module: a Server Component may call this.

/** Whether `file` is one that a file input with this `accept` would offer. */
export function matchesAccept(file: File, accept: string | undefined) {
  const wanted = (accept ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  if (!wanted.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return wanted.some((entry) => {
    if (entry.startsWith('.')) return name.endsWith(entry);
    if (entry.endsWith('/*')) return type.startsWith(entry.slice(0, -1));
    return type === entry;
  });
}
