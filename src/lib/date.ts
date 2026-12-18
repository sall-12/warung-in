export const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const NAMA_BULAN_PENDEK = [
  "jan",
  "feb",
  "mar",
  "apr",
  "mei",
  "jun",
  "jul",
  "agu",
  "sep",
  "okt",
  "nov",
  "des",
];

/**
 * Mengubah berbagai format tanggal Indonesia (ISO, dd/mm/yyyy, "Senin, 15
 * Desember 2026", atau singkatan bulan) menjadi ISO yyyy-mm-dd. Jika gagal
 * diparse, mengembalikan `fallback`.
 */
export function parseIndoDateToISO(tanggalStr: string, fallback = ""): string {
  const trimmed = String(tanggalStr || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const slashMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (slashMatch) {
    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]);
    const year = Number(slashMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
        2,
        "0"
      )}`;
    }
  }

  const clean = trimmed.includes(",") ? trimmed.split(",")[1].trim() : trimmed;
  const parts = clean.split(/\s+/);
  if (parts.length >= 3) {
    const day = Number(parts[0]);
    const rawMonth = parts[1].toLowerCase();
    let monthIdx = NAMA_BULAN.findIndex((m) => m.toLowerCase() === rawMonth);
    if (monthIdx === -1) {
      monthIdx = NAMA_BULAN_PENDEK.findIndex((m) => rawMonth.startsWith(m));
    }
    const year = Number(parts[2]);
    if (!Number.isNaN(day) && monthIdx !== -1 && !Number.isNaN(year)) {
      return `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(
        day
      ).padStart(2, "0")}`;
    }
  }
  return fallback;
}

/**
 * Mencocokkan tanggal berformat Indonesia ("Senin, 15 Desember 2026") maupun
 * ISO ("2026-12-15") dengan bulan dan tahun yang dipilih.
 */
export function matchesMonthYear(
  tanggalStr: string,
  monthIndex: number,
  year: number
): boolean {
  const lower = tanggalStr.toLowerCase();
  const monthName = NAMA_BULAN[monthIndex].toLowerCase();
  const yearStr = String(year);
  const isoPrefix = `${yearStr}-${String(monthIndex + 1).padStart(2, "0")}`;

  return (
    (lower.includes(monthName) && lower.includes(yearStr)) ||
    tanggalStr.startsWith(isoPrefix)
  );
}
