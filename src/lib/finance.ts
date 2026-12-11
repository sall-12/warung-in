export const MONTH_NAMES = [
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
] as const;

export const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export type TransactionType = "income" | "expense";

export type ExpenseCategory = "Operasional" | "Bahan Baku" | "Lainnya";

export type Transaction = {
  id: string;
  type: TransactionType;
  title: string;
  amount: number;
  date: string;
  time: string;
  category: string;
  note?: string;
};

export type MonthTotals = {
  sales: number;
  profit: number;
  expense: number;
};

export type DailyTrend = {
  day: number;
  income: number;
  expense: number;
};

export const getMonthKey = (year: number, month: number) =>
  `${year}-${String(month + 1).padStart(2, "0")}`;

export const formatRupiah = (value: number) => {
  const sign = value < 0 ? "-" : "";
  return `${sign}Rp${Math.round(Math.abs(value)).toLocaleString("id-ID")}`;
};

export const formatCompactRupiah = (value: number) => {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `${millions.toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    })}jt`;
  }
  if (value >= 1_000) {
    const thousands = value / 1_000;
    return `${thousands.toLocaleString("id-ID", {
      maximumFractionDigits: thousands < 10 ? 1 : 0,
    })}rb`;
  }
  return String(value);
};

export const formatDateShort = (isoDate: string) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return `${day} ${MONTH_SHORT[month - 1]} ${year}`;
};

export const getTodayISO = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
