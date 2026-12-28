"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Banknote,
  ArrowUpFromLine,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Plus,
  Search,
  Trash2,
  CheckCircle2,
  Receipt,
  Download,
  Eye,
  Pencil,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { createId } from "@/lib/id";
import AdminSidebar from "@/components/AdminSidebar";
import {
  getStoredOrders,
  getServerOrdersSnapshot,
  subscribeOrders,
  initOrdersSync,
} from "@/lib/orderStore";
import { formatRupiah } from "@/lib/format";
import {
  formatTanggalIndo,
  getTodayISO,
  parseIndoDateToISO,
} from "@/lib/date";

type TipeTransaksi = "penjualan" | "pengeluaran";
type PeriodeMode = "semua" | "harian" | "bulanan" | "tahunan";

interface DetailProdukTransaksi {
  nama: string;
  qty: number;
  hargaJual: number;
  hargaModal: number;
  subtotalJual: number;
  subtotalModal: number;
  laba: number;
}

interface TransaksiItem {
  id: string;
  tipe: TipeTransaksi;
  judul: string;
  nominal: number;
  modalTerjual?: number;
  keuntunganKotor?: number;
  tanggal: string;
  waktu: string;
  catatan?: string;
  orderId?: string;
  customerName?: string;
  metodePembayaran?: string;
  opsiPengiriman?: string;
  detailItems?: DetailProdukTransaksi[];
}

interface ExpenseRow {
  id: string;
  judul: string;
  nominal: number;
  tanggal: string;
  waktu: string;
  catatan: string | null;
}

interface ProductCostRow {
  id: string;
  nama: string;
  harga_modal: number | null;
}

interface OrderItemWithCost {
  productId?: string;
  nama: string;
  qty: number;
  harga: number;
  harga_modal?: number;
  hargaModal?: number;
}

const SARAN_PENGELUARAN = [
  "Beli Plastik Kemasan",
  "Beli Lakban & Label",
  "Biaya Transportasi",
  "Beli Perlengkapan Toko",
];

const NAMA_BULAN = [
  { value: "01", label: "Januari" },
  { value: "02", label: "Februari" },
  { value: "03", label: "Maret" },
  { value: "04", label: "April" },
  { value: "05", label: "Mei" },
  { value: "06", label: "Juni" },
  { value: "07", label: "Juli" },
  { value: "08", label: "Agustus" },
  { value: "09", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
];

const PERIODE_OPTIONS: { value: PeriodeMode; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "harian", label: "Harian" },
  { value: "bulanan", label: "Bulanan" },
  { value: "tahunan", label: "Tahunan" },
];

const EXPENSES_STORAGE_KEY = "warungin_expenses_v1";
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SERVER_EXPENSES_SNAPSHOT: TransaksiItem[] = [];
let cachedExpensesRaw: string | null = null;
let cachedExpenses: TransaksiItem[] = [];

function getServerExpensesSnapshot(): TransaksiItem[] {
  return SERVER_EXPENSES_SNAPSHOT;
}

function getStoredExpenses(): TransaksiItem[] {
  if (typeof window === "undefined") return SERVER_EXPENSES_SNAPSHOT;

  try {
    const raw = window.localStorage.getItem(EXPENSES_STORAGE_KEY);
    if (!raw) {
      if (cachedExpensesRaw !== null) {
        cachedExpensesRaw = null;
        cachedExpenses = [];
      }
      return cachedExpenses;
    }

    if (raw === cachedExpensesRaw) {
      return cachedExpenses;
    }

    const parsed: unknown = JSON.parse(raw);
    cachedExpensesRaw = raw;
    cachedExpenses = Array.isArray(parsed) ? (parsed as TransaksiItem[]) : [];
    return cachedExpenses;
  } catch {
    return [];
  }
}

function persistExpenses(nextExpenses: TransaksiItem[]) {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(nextExpenses);
  window.localStorage.setItem(EXPENSES_STORAGE_KEY, serialized);
  cachedExpensesRaw = serialized;
  cachedExpenses = nextExpenses;
  window.dispatchEvent(new Event("expensesUpdated"));
}

function subscribeExpenses(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === EXPENSES_STORAGE_KEY) {
      listener();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener("expensesUpdated", listener);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("expensesUpdated", listener);
  };
}

async function syncExpensesFromSupabase() {
  const { data, error } = await supabase
    .from("expenses")
    .select("id, judul, nominal, tanggal, waktu, catatan")
    .order("tanggal", { ascending: false })
    .order("created_at", { ascending: false });

  if (!error && Array.isArray(data)) {
    const mapped: TransaksiItem[] = (data as ExpenseRow[]).map((row) => ({
      id: row.id,
      tipe: "pengeluaran",
      judul: row.judul.startsWith("Pengeluaran - ")
        ? row.judul
        : `Pengeluaran - ${row.judul}`,
      nominal: Number(row.nominal) || 0,
      tanggal: row.tanggal,
      waktu: row.waktu,
      catatan: row.catatan || undefined,
    }));
    persistExpenses(mapped);
  }
}

async function createExpenseRecord(input: {
  nama: string;
  nominal: number;
  tanggal: string;
  catatan?: string;
}) {
  const now = new Date();
  const jamSekarang = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;

  const cleanTitle = input.nama.trim();
  const newItem: TransaksiItem = {
    id: createId("exp"),
    tipe: "pengeluaran",
    judul: `Pengeluaran - ${cleanTitle}`,
    nominal: input.nominal,
    tanggal: input.tanggal,
    waktu: jamSekarang,
    catatan: input.catatan?.trim() || undefined,
  };

  persistExpenses([newItem, ...getStoredExpenses()]);

  try {
    const { error } = await supabase.from("expenses").insert({
      id: newItem.id,
      judul: newItem.judul,
      nominal: newItem.nominal,
      tanggal: newItem.tanggal,
      waktu: newItem.waktu,
      catatan: newItem.catatan || null,
    });
    return !error;
  } catch {
    return false;
  }
}

async function updateExpenseRecord(input: {
  id: string;
  nama: string;
  nominal: number;
  tanggal: string;
}): Promise<boolean> {
  const cleanTitle = input.nama.trim();
  const updatedJudul = `Pengeluaran - ${cleanTitle}`;

  const nextExpenses = getStoredExpenses().map((item) =>
    item.id === input.id
      ? {
          ...item,
          judul: updatedJudul,
          nominal: input.nominal,
          tanggal: input.tanggal,
        }
      : item
  );

  persistExpenses(nextExpenses);

  if (!UUID_REGEX.test(input.id)) return true;

  try {
    const { error } = await supabase
      .from("expenses")
      .update({
        judul: updatedJudul,
        nominal: input.nominal,
        tanggal: input.tanggal,
      })
      .eq("id", input.id);
    return !error;
  } catch {
    return false;
  }
}

async function removeExpenseRecord(id: string): Promise<boolean> {
  persistExpenses(getStoredExpenses().filter((item) => item.id !== id));

  if (!UUID_REGEX.test(id)) return true;

  try {
    const { error } = await supabase.from("expenses").delete().eq("id", id);
    return !error;
  } catch {
    return false;
  }
}

const formatRupiahAbs = (angka: number) =>
  formatRupiah(angka, { space: true, absolute: true });

function escapeCsvCell(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export default function PencatatanAdminPage() {
  const router = useRouter();

  const orders = useSyncExternalStore(
    subscribeOrders,
    getStoredOrders,
    getServerOrdersSnapshot
  );

  const expensesList = useSyncExternalStore(
    subscribeExpenses,
    getStoredExpenses,
    getServerExpensesSnapshot
  );

  const todayISO = getTodayISO();
  const [productCosts, setProductCosts] = useState<ProductCostRow[]>([]);
  const [periodeMode, setPeriodeMode] = useState<PeriodeMode>("semua");
  const [filterTanggal, setFilterTanggal] = useState(todayISO);
  const [filterBulan, setFilterBulan] = useState(todayISO.slice(5, 7));
  const [filterTahun, setFilterTahun] = useState(todayISO.slice(0, 4));
  const [filterTipe, setFilterTipe] = useState<"semua" | TipeTransaksi>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [detailTransaksi, setDetailTransaksi] = useState<TransaksiItem | null>(
    null
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [namaPengeluaran, setNamaPengeluaran] = useState("");
  const [nominalInput, setNominalInput] = useState("");
  const [tanggalInput, setTanggalInput] = useState(getTodayISO);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const verifyAndLoadData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (isMounted) router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (!isMounted) return;

      if (profile?.role !== "admin") {
        router.replace("/");
        return;
      }

      initOrdersSync("all");
      void syncExpensesFromSupabase();

      const { data: prodData } = await supabase
        .from("products")
        .select("id, nama, harga_modal");

      if (isMounted && Array.isArray(prodData)) {
        setProductCosts(prodData as ProductCostRow[]);
      }
    };

    verifyAndLoadData();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const { costById, costByName } = useMemo(() => {
    const byId = new Map<string, number>();
    const byName = new Map<string, number>();

    for (const prod of productCosts) {
      const modal = Number(prod.harga_modal) || 0;
      byId.set(String(prod.id), modal);
      byName.set(prod.nama.trim().toLowerCase(), modal);
    }

    return { costById: byId, costByName: byName };
  }, [productCosts]);

  const transaksiList = useMemo<TransaksiItem[]>(() => {
    const completedSales: TransaksiItem[] = orders
      .filter((order) => order.adminStatus === "Selesai")
      .map((order) => {
        const itemsWithCost = order.items as OrderItemWithCost[];

        const detailItems: DetailProdukTransaksi[] = itemsWithCost.map(
          (item) => {
            const qty = Number(item.qty) || 0;
            const hargaJual = Number(item.harga) || 0;
            const hargaModal =
              typeof item.hargaModal === "number"
                ? item.hargaModal
                : typeof item.harga_modal === "number"
                ? item.harga_modal
                : (item.productId
                    ? costById.get(String(item.productId))
                    : undefined) ??
                  costByName.get(item.nama.trim().toLowerCase()) ??
                  0;

            const subtotalJual = hargaJual * qty;
            const subtotalModal = hargaModal * qty;

            return {
              nama: item.nama,
              qty,
              hargaJual,
              hargaModal,
              subtotalJual,
              subtotalModal,
              laba: subtotalJual - subtotalModal,
            };
          }
        );

        const totalModalOrder = detailItems.reduce(
          (sum, detail) => sum + detail.subtotalModal,
          0
        );
        const labaKotorOrder = order.subtotal - totalModalOrder;

        return {
          id: order.id,
          tipe: "penjualan",
          judul: `Penjualan ${order.id} - ${order.customerName}`,
          nominal: order.subtotal,
          modalTerjual: totalModalOrder,
          keuntunganKotor: labaKotorOrder,
          tanggal: parseIndoDateToISO(order.tanggal, getTodayISO()),
          waktu: order.waktu.replace(/\s*WIB$/i, "").replace(".", ":"),
          catatan: `${order.metodePembayaran} • ${order.opsiPengiriman}`,
          orderId: order.id,
          customerName: order.customerName,
          metodePembayaran: order.metodePembayaran,
          opsiPengiriman: order.opsiPengiriman,
          detailItems,
        };
      });

    return [...completedSales, ...expensesList].sort((a, b) => {
      const dateCmp = b.tanggal.localeCompare(a.tanggal);
      if (dateCmp !== 0) return dateCmp;
      return b.waktu.localeCompare(a.waktu);
    });
  }, [orders, expensesList, costById, costByName]);

  // Daftar tahun yang tersedia (dari data transaksi + tahun saat ini & tahun sebelumnya)
  const availableYears = useMemo(() => {
    const currentYear = Number(getTodayISO().slice(0, 4));
    const years = new Set<string>([
      String(currentYear),
      String(currentYear - 1),
      filterTahun,
    ]);

    for (const item of transaksiList) {
      const yearPart = item.tanggal.slice(0, 4);
      if (/^\d{4}$/.test(yearPart)) {
        years.add(yearPart);
      }
    }

    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [transaksiList, filterTahun]);

  const transaksiPeriode = useMemo(() => {
    if (periodeMode === "semua") {
      return transaksiList;
    }
    if (periodeMode === "harian") {
      if (!filterTanggal) return transaksiList;
      return transaksiList.filter((item) => item.tanggal === filterTanggal);
    }
    if (periodeMode === "bulanan") {
      const prefix = `${filterTahun}-${filterBulan}`;
      return transaksiList.filter((item) => item.tanggal.startsWith(prefix));
    }
    // Mode tahunan
    return transaksiList.filter((item) => item.tanggal.startsWith(filterTahun));
  }, [transaksiList, periodeMode, filterTanggal, filterBulan, filterTahun]);

  const { totalPenjualan, totalPengeluaran, totalKeuntungan } = useMemo(() => {
    let penjualan = 0;
    let pengeluaran = 0;
    let labaKotor = 0;

    for (const item of transaksiPeriode) {
      if (item.tipe === "penjualan") {
        penjualan += item.nominal;
        labaKotor += item.keuntunganKotor ?? item.nominal;
      } else {
        pengeluaran += item.nominal;
      }
    }

    return {
      totalPenjualan: penjualan,
      totalPengeluaran: pengeluaran,
      totalKeuntungan: labaKotor - pengeluaran,
    };
  }, [transaksiPeriode]);

  const filteredTransaksi = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return transaksiPeriode.filter((item) => {
      const matchTipe = filterTipe === "semua" || item.tipe === filterTipe;
      const matchSearch =
        !query ||
        item.judul.toLowerCase().includes(query) ||
        (item.catatan && item.catatan.toLowerCase().includes(query)) ||
        (item.detailItems &&
          item.detailItems.some((detail) =>
            detail.nama.toLowerCase().includes(query)
          ));
      return matchTipe && matchSearch;
    });
  }, [transaksiPeriode, filterTipe, searchQuery]);

  const tableSummary = useMemo(() => {
    let pemasukan = 0;
    let pengeluaran = 0;
    let modal = 0;
    let laba = 0;

    for (const item of filteredTransaksi) {
      if (item.tipe === "penjualan") {
        pemasukan += item.nominal;
        modal += item.modalTerjual ?? 0;
        laba += item.keuntunganKotor ?? 0;
      } else {
        pengeluaran += item.nominal;
      }
    }

    return {
      pemasukan,
      pengeluaran,
      modal,
      labaBersih: laba - pengeluaran,
    };
  }, [filteredTransaksi]);

  const periodeLabel = useMemo(() => {
    if (periodeMode === "semua") return "semua periode";
    if (periodeMode === "harian") {
      return filterTanggal ? formatTanggalIndo(filterTanggal) : "harian";
    }
    if (periodeMode === "bulanan") {
      const bulanLabel =
        NAMA_BULAN.find((b) => b.value === filterBulan)?.label || filterBulan;
      return `${bulanLabel} ${filterTahun}`;
    }
    return `Tahun ${filterTahun}`;
  }, [periodeMode, filterTanggal, filterBulan, filterTahun]);

  const showToast = (message: string, duration = 3000) => {
    setToastMsg(message);
    setTimeout(() => setToastMsg(null), duration);
  };

  const handleChangePeriodeMode = (mode: PeriodeMode) => {
    setPeriodeMode(mode);
    if (mode === "harian" && !filterTanggal) {
      setFilterTanggal(getTodayISO());
    }
  };

  const handleExportLaporan = () => {
    if (filteredTransaksi.length === 0) {
      showToast("Tidak ada data transaksi untuk diekspor.");
      return;
    }

    const filterLabel =
      filterTipe === "semua"
        ? "Semua Transaksi"
        : filterTipe === "penjualan"
        ? "Penjualan"
        : "Pengeluaran";

    const rows: (string | number)[][] = [
      ["Laporan Pencatatan Keuangan Warung.in"],
      ["Periode", periodeLabel],
      ["Filter", filterLabel],
      ["Tanggal Ekspor", formatTanggalIndo(getTodayISO())],
      [],
      [
        "Tanggal",
        "Waktu",
        "Kode Pesanan / ID",
        "Tipe",
        "Pembeli / Keperluan",
        "Rincian Produk",
        "Metode & Catatan",
        "Modal (Rp)",
        "Pemasukan (Rp)",
        "Pengeluaran (Rp)",
        "Keuntungan (Rp)",
      ],
    ];

    for (const item of filteredTransaksi) {
      const isPenjualan = item.tipe === "penjualan";
      const rincianProduk = isPenjualan
        ? (item.detailItems || [])
            .map(
              (detail) =>
                `${detail.nama} (${detail.qty}x @ Rp${detail.hargaJual.toLocaleString("id-ID")})`
            )
            .join("; ")
        : "-";

      rows.push([
        formatTanggalIndo(item.tanggal),
        item.waktu,
        isPenjualan ? item.orderId || item.id : item.id,
        isPenjualan ? "Penjualan" : "Pengeluaran",
        isPenjualan ? item.customerName || "-" : item.judul,
        rincianProduk,
        item.catatan || "-",
        isPenjualan ? item.modalTerjual ?? 0 : 0,
        isPenjualan ? item.nominal : 0,
        isPenjualan ? 0 : item.nominal,
        isPenjualan ? item.keuntunganKotor ?? 0 : -item.nominal,
      ]);
    }

    rows.push([]);
    rows.push([
      "TOTAL",
      "",
      "",
      "",
      `${filteredTransaksi.length} transaksi`,
      "",
      "",
      tableSummary.modal,
      tableSummary.pemasukan,
      tableSummary.pengeluaran,
      tableSummary.labaBersih,
    ]);

    const csvContent =
      "\uFEFF" +
      rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safePeriode =
      periodeMode === "semua"
        ? "semua-periode"
        : periodeMode === "harian"
        ? `harian-${filterTanggal}`
        : periodeMode === "bulanan"
        ? `bulanan-${filterTahun}-${filterBulan}`
        : `tahunan-${filterTahun}`;
    link.href = url;
    link.download = `laporan-pencatatan-warungin-${safePeriode}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast("Laporan pencatatan berhasil diekspor (CSV).");
  };

  const handleNominalChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    if (!digitsOnly) {
      setNominalInput("");
      return;
    }
    setNominalInput(Number(digitsOnly).toLocaleString("id-ID"));
  };

  const closeModalPengeluaran = () => {
    setIsModalOpen(false);
    setEditingExpenseId(null);
  };

  const openModalPengeluaran = () => {
    setEditingExpenseId(null);
    setNamaPengeluaran("");
    setNominalInput("");
    setTanggalInput(
      periodeMode === "harian" && filterTanggal ? filterTanggal : getTodayISO()
    );
    setIsModalOpen(true);
  };

  const handleEditPengeluaran = (item: TransaksiItem) => {
    setEditingExpenseId(item.id);
    setNamaPengeluaran(item.judul.replace(/^Pengeluaran\s*-\s*/i, ""));
    setNominalInput(item.nominal.toLocaleString("id-ID"));
    setTanggalInput(item.tanggal);
    setIsModalOpen(true);
  };

  const handleSimpanPengeluaran = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericNominal = Number(nominalInput.replace(/\D/g, ""));
    if (!namaPengeluaran.trim() || numericNominal <= 1000) return;

    if (editingExpenseId) {
      const isSynced = await updateExpenseRecord({
        id: editingExpenseId,
        nama: namaPengeluaran,
        nominal: numericNominal,
        tanggal: tanggalInput,
      });

      closeModalPengeluaran();
      showToast(
        isSynced
          ? "Pengeluaran berhasil diperbarui."
          : "Pengeluaran diperbarui lokal, namun gagal sinkron ke server."
      );
      return;
    }

    const isSynced = await createExpenseRecord({
      nama: namaPengeluaran,
      nominal: numericNominal,
      tanggal: tanggalInput,
    });

    closeModalPengeluaran();
    showToast(
      isSynced
        ? "Pengeluaran berhasil dicatat."
        : "Pengeluaran dicatat lokal, namun gagal sinkron ke server."
    );
  };

  const handleHapusPengeluaran = async (id: string) => {
    const isSynced = await removeExpenseRecord(id);
    showToast(
      isSynced
        ? "Catatan pengeluaran dihapus."
        : "Catatan dihapus lokal, namun gagal sinkron ke server.",
      2500
    );
  };

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden bg-gray-100 flex flex-col md:flex-row font-sans">
      <AdminSidebar />

      {/* Konten Utama Pencatatan */}
      <div className="flex-1 min-w-0 md:h-full md:overflow-y-auto">
        <main className="p-4 sm:p-6 md:p-8">
          <div className="max-w-6xl mx-auto space-y-6">
            {toastMsg && (
              <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-gray-900 text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-2xl shadow-lg">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{toastMsg}</span>
              </div>
            )}

            {/* Header + Filter Periode (Posisi & Ukuran Konsisten) */}
            <div className="flex flex-col gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Pencatatan Keuangan
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  Pantau pemasukan penjualan, keuntungan bersih setelah modal,
                  dan pengeluaran operasional warung.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                {/* Tombol Pilihan Mode Periode */}
                <div className="grid grid-cols-4 sm:inline-flex items-center bg-white border border-gray-200 rounded-xl p-1 h-10.5 shadow-2xs shrink-0">
                  {PERIODE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleChangePeriodeMode(opt.value)}
                      className={`h-full px-2.5 sm:px-3.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                        periodeMode === opt.value
                          ? "bg-amber-400 text-white shadow-2xs"
                          : "text-gray-500 hover:text-gray-800"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Slot Picker — Lebar & tinggi dikunci sama untuk semua mode */}
                <div className="flex items-center gap-2 bg-white border border-gray-200 hover:border-yellow-400 rounded-xl px-3 h-10.5 w-full sm:w-64 text-xs text-gray-700 shadow-2xs transition shrink-0">
                  <Calendar className="w-4 h-4 text-amber-500 shrink-0" />

                  {periodeMode === "semua" && (
                    <span className="text-xs sm:text-sm font-semibold text-gray-500 truncate">
                      Semua Periode
                    </span>
                  )}

                  {periodeMode === "harian" && (
                    <input
                      type="date"
                      aria-label="Filter Harian"
                      value={filterTanggal}
                      onChange={(e) => setFilterTanggal(e.target.value)}
                      className="w-full min-w-0 bg-transparent text-xs sm:text-sm font-semibold text-gray-800 focus:outline-none cursor-pointer"
                    />
                  )}

                  {periodeMode === "bulanan" && (
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <select
                        aria-label="Pilih Bulan"
                        value={filterBulan}
                        onChange={(e) => setFilterBulan(e.target.value)}
                        className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-semibold text-gray-800 focus:outline-none cursor-pointer"
                      >
                        {NAMA_BULAN.map((bulan) => (
                          <option key={bulan.value} value={bulan.value}>
                            {bulan.label}
                          </option>
                        ))}
                      </select>
                      <span className="text-gray-300 shrink-0">|</span>
                      <select
                        aria-label="Pilih Tahun"
                        value={filterTahun}
                        onChange={(e) => setFilterTahun(e.target.value)}
                        className="shrink-0 bg-transparent text-xs sm:text-sm font-semibold text-gray-800 focus:outline-none cursor-pointer"
                      >
                        {availableYears.map((tahun) => (
                          <option key={tahun} value={tahun}>
                            {tahun}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {periodeMode === "tahunan" && (
                    <select
                      aria-label="Filter Tahun"
                      value={filterTahun}
                      onChange={(e) => setFilterTahun(e.target.value)}
                      className="w-full min-w-0 bg-transparent text-xs sm:text-sm font-semibold text-gray-800 focus:outline-none cursor-pointer"
                    >
                      {availableYears.map((tahun) => (
                        <option key={tahun} value={tahun}>
                          Tahun {tahun}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </div>

            {/* 3 Kartu Ringkasan Keuangan (sejajar ke samping di mobile & desktop) */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 md:gap-5">
              {/* Kartu 1: Total Penjualan */}
              <div
                onClick={() =>
                  setFilterTipe((prev) =>
                    prev === "penjualan" ? "semua" : "penjualan"
                  )
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    setFilterTipe((prev) =>
                      prev === "penjualan" ? "semua" : "penjualan"
                    );
                  }
                }}
                className={`group bg-white rounded-2xl p-2.5 sm:p-5 md:p-6 border transition cursor-pointer shadow-2xs hover:shadow-md min-w-0 flex flex-col ${
                  filterTipe === "penjualan"
                    ? "border-emerald-400 ring-2 ring-emerald-100"
                    : "border-gray-200/80 hover:border-emerald-300"
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-2 sm:mb-4">
                  <div className="w-6 h-6 sm:w-11 sm:h-11 rounded-lg sm:rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <ShoppingCart className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </div>
                </div>
                <p className="text-[10px] sm:text-sm font-medium text-gray-500 leading-tight">
                  Total Penjualan
                </p>
                <p className="text-[11px] sm:text-xl lg:text-2xl font-extrabold text-gray-900 leading-tight wrap-break-word mt-0.5 sm:mt-1">
                  {formatRupiahAbs(totalPenjualan)}
                </p>
              </div>

              {/* Kartu 2: Total Keuntungan */}
              <div
                onClick={() => setFilterTipe("semua")}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setFilterTipe("semua");
                }}
                className="group bg-white rounded-2xl p-2.5 sm:p-5 md:p-6 border border-gray-200/80 hover:border-yellow-400 transition cursor-pointer shadow-2xs hover:shadow-md min-w-0 flex flex-col"
              >
                <div className="flex items-center justify-between gap-1 mb-2 sm:mb-4">
                  <div className="w-6 h-6 sm:w-11 sm:h-11 rounded-lg sm:rounded-2xl bg-yellow-50 border border-yellow-200 text-amber-600 flex items-center justify-center shrink-0">
                    <Banknote className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </div>
                </div>
                <p className="text-[10px] sm:text-sm font-medium text-gray-500 leading-tight">
                  Total Keuntungan
                </p>
                <p
                  className={`text-[11px] sm:text-xl lg:text-2xl font-extrabold leading-tight wrap-break-word mt-0.5 sm:mt-1 ${
                    totalKeuntungan < 0 ? "text-red-600" : "text-gray-900"
                  }`}
                >
                  {totalKeuntungan < 0 ? "-" : ""}
                  {formatRupiahAbs(totalKeuntungan)}
                </p>
              </div>

              {/* Kartu 3: Total Pengeluaran */}
              <div
                onClick={openModalPengeluaran}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") openModalPengeluaran();
                }}
                className="group bg-white rounded-2xl p-2.5 sm:p-5 md:p-6 border border-gray-200/80 hover:border-red-300 transition cursor-pointer shadow-2xs hover:shadow-md min-w-0 flex flex-col"
              >
                <div className="flex items-center justify-between gap-1 mb-2 sm:mb-4">
                  <div className="w-6 h-6 sm:w-11 sm:h-11 rounded-lg sm:rounded-2xl bg-red-50 border border-red-100 text-red-500 flex items-center justify-center shrink-0">
                    <ArrowUpFromLine className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </div>
                  <span className="inline-flex items-center gap-0.5 sm:gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-red-50 group-hover:bg-red-500 text-red-600 group-hover:text-white text-[9px] sm:text-[11px] font-bold transition whitespace-nowrap shrink-0">
                    <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                    Input
                  </span>
                </div>
                <p className="text-[10px] sm:text-sm font-medium text-gray-500 leading-tight">
                  Total Pengeluaran
                </p>
                <p className="text-[11px] sm:text-xl lg:text-2xl font-extrabold text-gray-900 leading-tight wrap-break-word mt-0.5 sm:mt-1">
                  {formatRupiahAbs(totalPengeluaran)}
                </p>
              </div>
            </div>

            {/* Kartu Tabel Daftar Transaksi Detail */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs p-4 sm:p-7">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-gray-100">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-900">
                    Rincian Transaksi & Pemasukan
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Menampilkan {filteredTransaksi.length} catatan (
                    {periodeLabel})
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-2.5">
                  <div className="inline-flex items-center gap-4 sm:mr-1.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setFilterTipe("semua")}
                      className={`py-1 transition cursor-pointer ${
                        filterTipe === "semua"
                          ? "text-gray-900 font-bold underline underline-offset-4 decoration-2 decoration-yellow-400"
                          : "text-gray-400 hover:text-gray-700"
                      }`}
                    >
                      Semua
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterTipe("penjualan")}
                      className={`py-1 transition cursor-pointer ${
                        filterTipe === "penjualan"
                          ? "text-emerald-600 font-bold underline underline-offset-4 decoration-2 decoration-emerald-500"
                          : "text-gray-400 hover:text-emerald-600"
                      }`}
                    >
                      Penjualan
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterTipe("pengeluaran")}
                      className={`py-1 transition cursor-pointer ${
                        filterTipe === "pengeluaran"
                          ? "text-red-500 font-bold underline underline-offset-4 decoration-2 decoration-red-500"
                          : "text-gray-400 hover:text-red-500"
                      }`}
                    >
                      Pengeluaran
                    </button>
                  </div>

                  <div className="relative w-full sm:w-auto">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari Transaksi"
                      className="w-full sm:w-52 bg-gray-50 focus:bg-white border border-gray-200 focus:border-yellow-400 rounded-full py-2 sm:py-1.5 pl-9 pr-3 text-xs text-gray-700 focus:outline-none transition"
                    />
                  </div>
                </div>
              </div>

              {filteredTransaksi.length === 0 ? (
                <div className="py-14 text-center">
                  <p className="text-sm font-semibold text-gray-600">
                    Belum ada catatan transaksi pada {periodeLabel}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Coba ubah filter periode atau klik kartu{" "}
                    <span className="font-semibold text-amber-600">
                      Total Pengeluaran
                    </span>{" "}
                    untuk menambahkan data.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-195 text-left border-collapse">
                      <thead>
                        <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                          <th className="py-3 px-4 rounded-tl-xl">Tanggal</th>
                          <th className="py-3 px-4">Pesanan</th>
                          <th className="py-3 px-4">Tipe</th>
                          <th className="py-3 px-4 text-right">Modal</th>
                          <th className="py-3 px-4 text-right">Nominal</th>
                          <th className="py-3 px-4 text-right">Keuntungan</th>
                          <th className="py-3 px-4 text-center rounded-tr-xl">
                            Aksi
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-gray-100 text-xs sm:text-sm">
                        {filteredTransaksi.map((item) => {
                          const isPenjualan = item.tipe === "penjualan";
                          const labaItem = item.keuntunganKotor ?? 0;
                          const modalItem = item.modalTerjual ?? 0;
                          const totalQtyItem =
                            item.detailItems?.reduce(
                              (sum, detail) => sum + detail.qty,
                              0
                            ) ?? 0;
                          const previewProduk = item.detailItems
                            ?.slice(0, 2)
                            .map((detail) => `${detail.nama} (${detail.qty}x)`)
                            .join(", ");
                          const sisaProduk = Math.max(
                            0,
                            (item.detailItems?.length ?? 0) - 2
                          );

                          return (
                            <tr
                              key={item.id}
                              onClick={() => {
                                if (isPenjualan) setDetailTransaksi(item);
                              }}
                              className={`transition group ${
                                isPenjualan
                                  ? "cursor-pointer hover:bg-emerald-50/35"
                                  : "hover:bg-gray-50/80"
                              }`}
                            >
                              {/* Tanggal & Waktu */}
                              <td className="py-3.5 px-4 whitespace-nowrap align-middle">
                                <p className="font-semibold text-gray-800 text-xs">
                                  {formatTanggalIndo(item.tanggal)}
                                </p>
                                <p className="text-[11px] text-gray-400 mt-0.5">
                                  {item.waktu}
                                </p>
                              </td>

                              {/* Sumber / Detail Singkat Pesanan */}
                              <td className="py-3.5 px-4 align-middle">
                                <div className="flex items-start gap-3 min-w-0">
                                  <div
                                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                                      isPenjualan
                                        ? "bg-emerald-100 text-emerald-600"
                                        : "bg-red-100 text-red-500"
                                    }`}
                                  >
                                    {isPenjualan ? (
                                      <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
                                    ) : (
                                      <ArrowDownLeft className="w-4 h-4 stroke-[2.2]" />
                                    )}
                                  </div>

                                  <div className="min-w-0">
                                    {isPenjualan ? (
                                      <>
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 font-mono text-[10px] font-bold">
                                            {item.orderId}
                                          </span>
                                          <p className="font-bold text-xs sm:text-sm text-gray-900 truncate max-w-50">
                                            {item.customerName}
                                          </p>
                                        </div>
                                        {previewProduk && (
                                          <p className="text-[11px] text-gray-600 truncate max-w-70 sm:max-w-sm mt-0.5">
                                            {totalQtyItem} pcs • {previewProduk}
                                            {sisaProduk > 0
                                              ? ` +${sisaProduk} lainnya`
                                              : ""}
                                          </p>
                                        )}
                                        {item.catatan && (
                                          <p className="text-[10px] text-gray-400 mt-0.5">
                                            {item.catatan}
                                          </p>
                                        )}
                                      </>
                                    ) : (
                                      <>
                                        <p className="font-bold text-xs sm:text-sm text-red-600 truncate max-w-65 sm:max-w-xs">
                                          {item.judul}
                                        </p>
                                        {item.catatan && (
                                          <p className="text-[11px] text-gray-400 truncate max-w-65 sm:max-w-xs mt-0.5">
                                            {item.catatan}
                                          </p>
                                        )}
                                      </>
                                    )}
                                  </div>
                                </div>
                              </td>

                              {/* Badge Tipe */}
                              <td className="py-3.5 px-4 whitespace-nowrap align-middle">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                    isPenjualan
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                      : "bg-red-50 text-red-600 border-red-200"
                                  }`}
                                >
                                  {isPenjualan ? "Penjualan" : "Pengeluaran"}
                                </span>
                              </td>

                              {/* Modal Terjual */}
                              <td className="py-3.5 px-4 text-right whitespace-nowrap align-middle">
                                {isPenjualan ? (
                                  <span className="text-xs font-medium text-gray-600">
                                    {formatRupiahAbs(modalItem)}
                                  </span>
                                ) : (
                                  <span className="text-xs text-gray-300">—</span>
                                )}
                              </td>

                              {/* Nominal (Pemasukan / Pengeluaran) */}
                              <td className="py-3.5 px-4 text-right whitespace-nowrap align-middle">
                                <span
                                  className={`font-extrabold text-xs sm:text-sm ${
                                    isPenjualan
                                      ? "text-emerald-600"
                                      : "text-red-500"
                                  }`}
                                >
                                  {isPenjualan ? "+" : "-"}
                                  {formatRupiahAbs(item.nominal)}
                                </span>
                              </td>

                              {/* Keuntungan */}
                              <td className="py-3.5 px-4 text-right whitespace-nowrap align-middle">
                                {isPenjualan ? (
                                  <span
                                    className={`font-bold text-xs ${
                                      labaItem < 0
                                        ? "text-red-500"
                                        : "text-amber-600"
                                    }`}
                                  >
                                    {labaItem < 0 ? "-" : "+"}
                                    {formatRupiahAbs(labaItem)}
                                  </span>
                                ) : (
                                  <span className="text-xs text-gray-300">—</span>
                                )}
                              </td>

                              {/* Aksi */}
                              <td
                                className="py-3.5 px-4 text-center whitespace-nowrap align-middle"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {isPenjualan ? (
                                  <button
                                    type="button"
                                    onClick={() => setDetailTransaksi(item)}
                                    aria-label="Lihat detail pesanan"
                                    title="Detail pesanan"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 bg-white hover:border-amber-400 hover:bg-amber-50 hover:text-amber-700 text-gray-600 text-[11px] font-semibold transition cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Detail</span>
                                  </button>
                                ) : (
                                  <div className="inline-flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleEditPengeluaran(item)}
                                      aria-label="Edit pengeluaran"
                                      title="Edit pengeluaran"
                                      className="inline-flex items-center justify-center text-amber-500 hover:text-amber-600 p-1.5 rounded-lg hover:bg-amber-50 transition cursor-pointer"
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleHapusPengeluaran(item.id)
                                      }
                                      aria-label="Hapus catatan pengeluaran"
                                      title="Hapus pengeluaran"
                                      className="inline-flex items-center justify-center text-red-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleExportLaporan}
                      disabled={filteredTransaksi.length === 0}
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white font-bold text-xs sm:text-sm px-3.5 py-2 rounded-sm shadow-2xs transition cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>Ekspor Laporan</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Pop Up Detail Pemasukan Pesanan */}
      {detailTransaksi && (
        <div
          onClick={() => setDetailTransaksi(null)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-2xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-gray-100 border-t-4 border-t-emerald-500 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 shadow-2xl relative"
          >
            {/* Tombol Tutup Pojok Kanan Atas */}
            <button
              type="button"
              onClick={() => setDetailTransaksi(null)}
              aria-label="Tutup detail pesanan"
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 p-1 rounded-lg hover:bg-gray-100 transition cursor-pointer"
            />

            {/* Header Pop Up */}
            <div className="pr-8 mb-5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold mb-1.5">
                <Receipt className="w-3.5 h-3.5" />
                Detail Pemasukan Pesanan
              </span>
              <h3 className="text-lg font-bold text-gray-900">
                Pesanan {detailTransaksi.orderId}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {formatTanggalIndo(detailTransaksi.tanggal)} •{" "}
                {detailTransaksi.waktu}
              </p>
            </div>

            {/* Ringkasan Info Pembeli & Pengiriman */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-gray-50 rounded-md p-3.5 mb-5 border border-gray-100 text-xs">
              <div>
                <p className="text-gray-400 text-[11px]">Pembeli</p>
                <p className="font-bold text-gray-900 mt-0.5">
                  {detailTransaksi.customerName || "-"}
                </p>
              </div>
              <div>
                <p className="text-gray-400 text-[11px]">Metode Pembayaran</p>
                <p className="font-bold text-gray-900 mt-0.5">
                  {detailTransaksi.metodePembayaran || "-"}
                </p>
              </div>
              <div>
                <p className="text-gray-400 text-[11px]">Opsi Pengiriman</p>
                <p className="font-bold text-gray-900 mt-0.5">
                  {detailTransaksi.opsiPengiriman || "-"}
                </p>
              </div>
            </div>

            {/* Rincian Produk Terjual */}
            <div className="mb-5">
              <p className="text-xs font-bold text-gray-800 mb-2.5">
                Rincian Produk ({detailTransaksi.detailItems?.length ?? 0} item)
              </p>

              {detailTransaksi.detailItems &&
              detailTransaksi.detailItems.length > 0 ? (
                <div className="border border-gray-200/80 rounded-md overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-120 text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200 text-[10px] uppercase tracking-wider text-gray-500">
                          <th className="py-2.5 px-3 font-bold">Produk</th>
                          <th className="py-2.5 px-2 text-center font-bold">
                            Qty
                          </th>
                          <th className="py-2.5 px-2 text-right font-bold">
                            Harga Jual
                          </th>
                          <th className="py-2.5 px-2 text-right font-bold">
                            Modal / pcs
                          </th>
                          <th className="py-2.5 px-2 text-right font-bold">
                            Subtotal
                          </th>
                          <th className="py-2.5 px-3 text-right font-bold">
                            Laba
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {detailTransaksi.detailItems.map((prod, idx) => (
                          <tr key={`${detailTransaksi.id}-${idx}`}>
                            <td className="py-2.5 px-3 font-semibold text-gray-800">
                              {prod.nama}
                            </td>
                            <td className="py-2.5 px-2 text-center text-gray-700 font-medium">
                              {prod.qty}x
                            </td>
                            <td className="py-2.5 px-2 text-right text-gray-600 whitespace-nowrap">
                              {formatRupiahAbs(prod.hargaJual)}
                            </td>
                            <td className="py-2.5 px-2 text-right text-gray-500 whitespace-nowrap">
                              {formatRupiahAbs(prod.hargaModal)}
                            </td>
                            <td className="py-2.5 px-2 text-right font-bold text-emerald-600 whitespace-nowrap">
                              {formatRupiahAbs(prod.subtotalJual)}
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right font-bold whitespace-nowrap ${
                                prod.laba < 0
                                  ? "text-red-500"
                                  : "text-amber-600"
                              }`}
                            >
                              {prod.laba < 0 ? "-" : "+"}
                              {formatRupiahAbs(prod.laba)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-400 bg-gray-50 rounded-xl p-4 text-center">
                  Detail produk tidak tersedia untuk pesanan ini.
                </p>
              )}
            </div>

            {/* Ringkasan Hitungan Pemasukan Pesanan */}
            <div className="bg-amber-50/60 border border-amber-200/70 rounded-md p-4 space-y-2 text-xs sm:text-sm">
              <div className="flex items-center justify-between text-gray-600">
                <span>Total Modal Terjual</span>
                <span className="font-semibold text-gray-800">
                  {formatRupiahAbs(detailTransaksi.modalTerjual ?? 0)}
                </span>
              </div>
              <div className="flex items-center justify-between text-gray-600">
                <span>Total Pemasukan Pesanan</span>
                <span className="font-extrabold text-emerald-600">
                  +{formatRupiahAbs(detailTransaksi.nominal)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-amber-200/70 font-bold">
                <span className="text-gray-900">Keuntungan Pesanan</span>
                <span
                  className={
                    (detailTransaksi.keuntunganKotor ?? 0) < 0
                      ? "text-red-600 font-extrabold"
                      : "text-amber-600 font-extrabold"
                  }
                >
                  {(detailTransaksi.keuntunganKotor ?? 0) < 0 ? "-" : "+"}
                  {formatRupiahAbs(detailTransaksi.keuntunganKotor ?? 0)}
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailTransaksi(null)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pop Up Input / Edit Pengeluaran */}
      {isModalOpen && (
        <div
          onClick={closeModalPengeluaran}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-2xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-gray-100 border-t-4 border-t-red-400 max-w-md w-full p-6 sm:p-7 shadow-2xl relative"
          >
            <div className="mb-5">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 text-[11px] font-bold mb-1.5">
                Pengeluaran Operasional
              </span>
              <h3 className="text-lg font-bold text-gray-900">
                {editingExpenseId
                  ? "Edit Pengeluaran"
                  : "Catat Pengeluaran Baru"}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Nominal akan otomatis mengurangi total keuntungan pada periode
                terkait.
              </p>
            </div>

            <form onSubmit={handleSimpanPengeluaran} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Keperluan Pengeluaran
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={namaPengeluaran}
                  onChange={(e) => setNamaPengeluaran(e.target.value)}
                  placeholder="Contoh: Beli Lem, Plastik, Gas..."
                  className="w-full bg-gray-50 focus:bg-white border border-gray-200 focus:border-red-400 focus:ring-2 focus:ring-yellow-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-gray-900 focus:outline-none transition"
                />

                <div className="flex flex-wrap gap-1.5 mt-2">
                  {SARAN_PENGELUARAN.map((saran) => (
                    <button
                      key={saran}
                      type="button"
                      onClick={() => setNamaPengeluaran(saran)}
                      className="px-2.5 py-1 rounded-full bg-gray-100 hover:bg-red-50 hover:text-red-700 border border-transparent hover:border-red-300 text-[11px] font-medium text-gray-600 transition cursor-pointer"
                    >
                      {saran}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Nominal (Rp)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={nominalInput}
                      onChange={(e) => handleNominalChange(e.target.value)}
                      placeholder="5.000"
                      className="w-full bg-gray-50 focus:bg-white border border-gray-200 focus:border-red-400 focus:ring-2 focus:ring-yellow-100 rounded-xl py-2.5 pl-9 pr-3.5 text-xs sm:text-sm font-bold text-gray-900 focus:outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggalInput}
                    onChange={(e) => setTanggalInput(e.target.value)}
                    className="w-full bg-gray-50 focus:bg-white border border-gray-200 focus:border-red-400 focus:ring-2 focus:ring-yellow-100 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-gray-800 focus:outline-none transition cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeModalPengeluaran}
                  className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-xs sm:text-sm py-2.5 rounded-md transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-red-400 hover:bg-red-500 text-white font-bold text-xs sm:text-sm py-2.5 rounded-md shadow-xs transition cursor-pointer"
                >
                  {editingExpenseId
                    ? "Simpan Perubahan"
                    : "Simpan Pengeluaran"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}