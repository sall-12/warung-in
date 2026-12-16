export function formatRupiah(angka: number): string {
  return "Rp" + angka.toLocaleString("id-ID");
}

export function resolveImageSrc(url?: string | null): string | null {
  if (!url) return null;
  if (/^(https?:\/\/|\/)/.test(url)) return url;
  return `/${url}`;
}
