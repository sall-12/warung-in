const NAMA_BULAN = [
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
 * Mengembalikan tanggal hari ini dalam format ISO `yyyy-mm-dd`.
 */
export function getTodayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
}

/**
 * Mengubah tanggal ISO `yyyy-mm-dd` menjadi format "15 Desember 2026".
 * Jika format tidak sesuai, mengembalikan string aslinya.
 */
export function formatTanggalIndo(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${Number(day)} ${NAMA_BULAN[Number(month) - 1]} ${year}`;
}

