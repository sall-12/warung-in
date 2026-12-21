/**
 * Membuat ID unik untuk data lokal. Menggunakan `crypto.randomUUID()` bila
 * tersedia, atau fallback berbasis prefix + string acak.
 */
export function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 11)}`;
}
