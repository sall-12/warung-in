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
  X,
  Trash2,
  CheckCircle2,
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

  const [productCosts, setProductCosts] = useState<ProductCostRow[]>([]);

  // Filter tanggal global (format YYYY-MM-DD). Kosong = semua periode
  const [filterTanggal, setFilterTanggal] = useState("");

  const [filterTipe, setFilterTipe] = useState<"semua" | TipeTransaksi>("semua");
  const [searchQuery, setSearchQuery] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [namaPengeluaran, setNamaPengeluaran] = useState("");
  const [nominalInput, setNominalInput] = useState("");
  const [tanggalInput, setTanggalInput] = useState(getTodayISO);
  const [catatanInput, setCatatanInput] = useState("");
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

  // Peta harga modal produk berdasarkan ID dan nama produk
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
        const totalModalOrder = itemsWithCost.reduce((sum, item) => {
          const modalSatuan =
            typeof item.hargaModal === "number"
              ? item.hargaModal
              : typeof item.harga_modal === "number"
              ? item.harga_modal
              : (item.productId
                  ? costById.get(String(item.productId))
                  : undefined) ??
                costByName.get(item.nama.trim().toLowerCase()) ??
                0;

          return sum + modalSatuan * (Number(item.qty) || 0);
        }, 0);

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
        };
      });

    return [...completedSales, ...expensesList].sort((a, b) => {
      const dateCmp = b.tanggal.localeCompare(a.tanggal);
      if (dateCmp !== 0) return dateCmp;
      return b.waktu.localeCompare(a.waktu);
    });
  }, [orders, expensesList, costById, costByName]);

  // Data tersaring untuk 3 kartu ringkasan & daftar transaksi sekaligus
  const transaksiPeriode = useMemo(() => {
    if (!filterTanggal) {
      return transaksiList;
    }
    return transaksiList.filter((item) => item.tanggal === filterTanggal);
  }, [transaksiList, filterTanggal]);

  const {
    totalPenjualan,
    totalModalTerjual,
    totalPengeluaran,
    totalKeuntungan,
    jumlahOrder,
  } = useMemo(() => {
    let penjualan = 0;
    let modal = 0;
    let pengeluaran = 0;
    let labaKotor = 0;
    let orderCount = 0;

    for (const item of transaksiPeriode) {
      if (item.tipe === "penjualan") {
        penjualan += item.nominal;
        modal += item.modalTerjual ?? 0;
        labaKotor += item.keuntunganKotor ?? item.nominal;
        orderCount += 1;
      } else {
        pengeluaran += item.nominal;
      }
    }

    return {
      totalPenjualan: penjualan,
      totalModalTerjual: modal,
      totalPengeluaran: pengeluaran,
      totalKeuntungan: labaKotor - pengeluaran,
      jumlahOrder: orderCount,
    };
  }, [transaksiPeriode]);

  const filteredTransaksi = useMemo(() => {
    return transaksiPeriode.filter((item) => {
      const matchTipe = filterTipe === "semua" || item.tipe === filterTipe;
      const matchSearch =
        !searchQuery.trim() ||
        item.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.catatan &&
          item.catatan.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchTipe && matchSearch;
    });
  }, [transaksiPeriode, filterTipe, searchQuery]);

  const periodeLabel = filterTanggal
    ? formatTanggalIndo(filterTanggal)
    : "semua periode";

  const handleNominalChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    if (!digitsOnly) {
      setNominalInput("");
      return;
    }
    setNominalInput(Number(digitsOnly).toLocaleString("id-ID"));
  };

  const openModalPengeluaran = () => {
    setNamaPengeluaran("");
    setNominalInput("");
    setTanggalInput(getTodayISO());
    setCatatanInput("");
    setIsModalOpen(true);
  };

  const handleSimpanPengeluaran = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericNominal = Number(nominalInput.replace(/\D/g, ""));
    if (!namaPengeluaran.trim() || numericNominal <= 0) return;

    const isSynced = await createExpenseRecord({
      nama: namaPengeluaran,
      nominal: numericNominal,
      tanggal: tanggalInput,
      catatan: catatanInput,
    });

    setIsModalOpen(false);
    setToastMsg(
      isSynced
        ? "Pengeluaran berhasil dicatat."
        : "Pengeluaran dicatat lokal, namun gagal sinkron ke server."
    );
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleHapusPengeluaran = async (id: string) => {
    const isSynced = await removeExpenseRecord(id);
    setToastMsg(
      isSynced
        ? "Catatan pengeluaran dihapus."
        : "Catatan dihapus lokal, namun gagal sinkron ke server."
    );
    setTimeout(() => setToastMsg(null), 2500);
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

            {/* Header + Filter Tanggal Global */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Pencatatan Keuangan
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  Pantau pemasukan penjualan, keuntungan bersih setelah modal,
                  dan pengeluaran operasional warung.
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <div className="inline-flex items-center gap-2 bg-white border border-gray-200 hover:border-yellow-400 rounded-md px-3.5 py-2 text-xs text-gray-700 shadow-2xs transition">
                  <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
                  <input
                    type="date"
                    aria-label="Filter Tanggal"
                    value={filterTanggal}
                    onChange={(e) => setFilterTanggal(e.target.value)}
                    className="bg-transparent text-xs sm:text-sm font-semibold text-gray-800 focus:outline-none cursor-pointer"
                  />
                  {filterTanggal && (
                    <button
                      type="button"
                      onClick={() => setFilterTanggal("")}
                      aria-label="Reset tanggal"
                      title="Reset tanggal"
                      className="text-gray-400 hover:text-red-500 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 3 Kartu Ringkasan Keuangan */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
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
                className={`group bg-white rounded-2xl p-5 sm:p-6 border transition cursor-pointer shadow-2xs hover:shadow-md ${
                  filterTipe === "penjualan"
                    ? "border-emerald-400 ring-2 ring-emerald-100"
                    : "border-gray-200/80 hover:border-emerald-300"
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
                    <ShoppingCart className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-xs sm:text-sm font-medium text-gray-500">
                  Total Penjualan
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-gray-900 mt-1">
                  {formatRupiahAbs(totalPenjualan)}
                </p>
                <p className="text-[11px] text-emerald-600 font-semibold mt-2">
                  {jumlahOrder} transaksi • {periodeLabel}
                </p>
              </div>

              <div
                onClick={() => setFilterTipe("semua")}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setFilterTipe("semua");
                }}
                className="group bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 hover:border-yellow-400 transition cursor-pointer shadow-2xs hover:shadow-md"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-yellow-50 border border-yellow-200 text-amber-600 flex items-center justify-center">
                    <Banknote className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-xs sm:text-sm font-medium text-gray-500">
                  Total Keuntungan
                </p>
                <p
                  className={`text-xl sm:text-2xl font-extrabold mt-1 ${
                    totalKeuntungan < 0 ? "text-red-600" : "text-gray-900"
                  }`}
                >
                  {totalKeuntungan < 0 ? "-" : ""}
                  {formatRupiahAbs(totalKeuntungan)}
                </p>
                <p className="text-[11px] text-amber-600 font-semibold mt-2">
                  Modal terjual {formatRupiahAbs(totalModalTerjual)} • Laba
                  bersih
                </p>
              </div>

              <div
                onClick={openModalPengeluaran}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") openModalPengeluaran();
                }}
                className="group bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 hover:border-red-300 transition cursor-pointer shadow-2xs hover:shadow-md"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-red-50 border border-red-100 text-red-500 flex items-center justify-center">
                    <ArrowUpFromLine className="w-5 h-5" />
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 group-hover:bg-red-500 text-red-600 group-hover:text-white text-[11px] font-bold transition">
                    <Plus className="w-3 h-3" />
                    Input
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-medium text-gray-500">
                  Total Pengeluaran
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-gray-900 mt-1">
                  {formatRupiahAbs(totalPengeluaran)}
                </p>
                <p className="text-[11px] text-gray-400 group-hover:text-red-500 font-medium mt-2 transition">
                  Klik kartu untuk mencatat pengeluaran baru
                </p>
              </div>
            </div>

            {/* Kartu Tabel Daftar Transaksi */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs p-5 sm:p-7">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-gray-100">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-900">
                    Transaksi
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Menampilkan {filteredTransaksi.length} catatan transaksi (
                    {periodeLabel})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-4 mr-1.5 text-xs font-semibold">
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

                  <div className="relative flex-1 sm:flex-initial">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari transaksi..."
                      className="w-full sm:w-44 bg-gray-50 focus:bg-white border border-gray-200 focus:border-yellow-400 rounded-full py-1.5 pl-9 pr-3 text-xs text-gray-700 focus:outline-none transition"
                    />
                  </div>
                </div>
              </div>

              {filteredTransaksi.length === 0 ? (
                <div className="py-14 text-center">
                  <p className="text-sm font-semibold text-gray-600">
                    Belum ada catatan transaksi
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Coba ubah filter tanggal atau klik kartu{" "}
                    <span className="font-semibold text-amber-600">
                      Total Pengeluaran
                    </span>{" "}
                    untuk menambahkan data.
                  </p>
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                        <th className="py-3 px-4 rounded-tl-xl">Tanggal</th>
                        <th className="py-3 px-4">Transaksi</th>
                        <th className="py-3 px-4">Tipe</th>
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

                        return (
                          <tr
                            key={item.id}
                            className="hover:bg-gray-50/80 transition group"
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

                            {/* Judul & Catatan */}
                            <td className="py-3.5 px-4 align-middle">
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-full   flex items-center justify-center shrink-0 ${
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
                                  <p
                                    className={`font-bold text-xs sm:text-sm truncate max-w-[240px] sm:max-w-xs ${
                                      isPenjualan
                                        ? "text-gray-900"
                                        : "text-red-600"
                                    }`}
                                  >
                                    {item.judul}
                                  </p>
                                  {item.catatan && (
                                    <p className="text-[11px] text-gray-400 truncate max-w-[240px] sm:max-w-xs mt-0.5">
                                      {item.catatan}
                                    </p>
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

                            {/* Nominal */}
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
                                  className={`font-semibold text-xs ${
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
                            <td className="py-3.5 px-4 text-center whitespace-nowrap align-middle">
                              {!isPenjualan ? (
                                <button
                                  type="button"
                                  onClick={() => handleHapusPengeluaran(item.id)}
                                  aria-label="Hapus catatan pengeluaran"
                                  title="Hapus pengeluaran"
                                  className="inline-flex items-center justify-center text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              ) : (
                                <span className="text-xs text-gray-300">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Pop Up Input Pengeluaran */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-2xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-gray-100 border-t-4 border-t-yellow-400 max-w-md w-full p-6 sm:p-7 shadow-2xl relative"
          >
            <div className="mb-5">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 text-[11px] font-bold mb-1.5">
                Pengeluaran Operasional
              </span>
              <h3 className="text-lg font-bold text-gray-900">
                Catat Pengeluaran Baru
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
                  className="w-full bg-gray-50 focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-gray-900 focus:outline-none transition"
                />

                <div className="flex flex-wrap gap-1.5 mt-2">
                  {SARAN_PENGELUARAN.map((saran) => (
                    <button
                      key={saran}
                      type="button"
                      onClick={() => setNamaPengeluaran(saran)}
                      className="px-2.5 py-1 rounded-full bg-gray-100 hover:bg-yellow-50 hover:text-amber-700 border border-transparent hover:border-yellow-300 text-[11px] font-medium text-gray-600 transition cursor-pointer"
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
                      className="w-full bg-gray-50 focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-xl py-2.5 pl-9 pr-3.5 text-xs sm:text-sm font-bold text-gray-900 focus:outline-none transition"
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
                    className="w-full bg-gray-50 focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-gray-800 focus:outline-none transition cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Catatan{" "}
                  <span className="text-gray-400 font-normal">(Opsional)</span>
                </label>
                <input
                  type="text"
                  value={catatanInput}
                  onChange={(e) => setCatatanInput(e.target.value)}
                  placeholder="Keterangan tambahan jika perlu..."
                  className="w-full bg-gray-50 focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-gray-900 focus:outline-none transition"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-xs sm:text-sm py-2.5 rounded-md transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-xs py-2.5 rounded-md shadow-xs transition cursor-pointer"
                >
                  Simpan Pengeluaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}