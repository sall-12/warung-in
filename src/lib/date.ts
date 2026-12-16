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
