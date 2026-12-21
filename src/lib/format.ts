interface FormatRupiahOptions {
  space?: boolean;
  absolute?: boolean;
}

export function formatRupiah(
  angka: number,
  { space = false, absolute = false }: FormatRupiahOptions = {}
): string {
  const value = absolute ? Math.abs(angka) : angka;
  return `${space ? "Rp " : "Rp"}${value.toLocaleString("id-ID")}`;
}

export function resolveImageSrc(url?: string | null): string | null {
  if (!url) return null;
  if (/^(https?:\/\/|\/)/.test(url)) return url;
  return `/${url}`;
}
