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
  Receipt,
  Download,
  Printer,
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
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function escapeHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getFilterLabel(filterTipe: "semua" | TipeTransaksi): string {
  if (filterTipe === "penjualan") return "Penjualan";
  if (filterTipe === "pengeluaran") return "Pengeluaran";
  return "Semua Transaksi";
}

function getTransaksiBreakdown(filteredTransaksi: TransaksiItem[]) {
  const penjualanRows = filteredTransaksi.filter(
    (item) => item.tipe === "penjualan"
  );
  const pengeluaranRows = filteredTransaksi.filter(
    (item) => item.tipe === "pengeluaran"
  );
  const totalLabaKotor = penjualanRows.reduce(
    (sum, item) => sum + (item.keuntunganKotor ?? 0),
    0
  );

  return { penjualanRows, pengeluaranRows, totalLabaKotor };
}

function getProdukPreview(detailItems?: DetailProdukTransaksi[]) {
  const totalQty =
    detailItems?.reduce((sum, detail) => sum + detail.qty, 0) ?? 0;
  const previewProduk = detailItems
    ?.slice(0, 2)
    .map((detail) => `${detail.nama} (${detail.qty}x)`)
    .join(", ");
  const sisaProduk = Math.max(0, (detailItems?.length ?? 0) - 2);

  return { totalQty, previewProduk, sisaProduk };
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

  const [productCosts, setProductCosts] = useState<ProductCostRow[]>([]);
  const [tanggalMulai, setTanggalMulai] = useState("");
  const [tanggalAkhir, setTanggalAkhir] = useState("");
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
  const [expenseFormError, setExpenseFormError] = useState<string | null>(null);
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

  const normalizedRange = useMemo(() => {
    if (tanggalMulai && tanggalAkhir && tanggalMulai > tanggalAkhir) {
      return { start: tanggalAkhir, end: tanggalMulai };
    }
    return { start: tanggalMulai, end: tanggalAkhir };
  }, [tanggalMulai, tanggalAkhir]);

  const transaksiPeriode = useMemo(() => {
    const { start, end } = normalizedRange;
    if (!start && !end) {
      return transaksiList;
    }

    return transaksiList.filter((item) => {
      if (start && item.tanggal < start) return false;
      if (end && item.tanggal > end) return false;
      return true;
    });
  }, [transaksiList, normalizedRange]);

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
    const { start, end } = normalizedRange;
    if (!start && !end) return "semua periode";
    if (start && end) {
      return start === end
        ? formatTanggalIndo(start)
        : `${formatTanggalIndo(start)} – ${formatTanggalIndo(end)}`;
    }
    if (start) return `mulai ${formatTanggalIndo(start)}`;
    return `sampai ${formatTanggalIndo(end)}`;
  }, [normalizedRange]);

  const hasPeriodeFilter = Boolean(tanggalMulai || tanggalAkhir);

  const handleResetPeriode = () => {
    setTanggalMulai("");
    setTanggalAkhir("");
  };

  const showToast = (message: string, duration = 3000) => {
    setToastMsg(message);
    setTimeout(() => setToastMsg(null), duration);
  };

  const handleExportLaporan = () => {
    if (filteredTransaksi.length === 0) {
      showToast("Tidak ada data transaksi untuk diekspor.");
      return;
    }

    const filterLabel = getFilterLabel(filterTipe);
    const { penjualanRows, pengeluaranRows, totalLabaKotor } =
      getTransaksiBreakdown(filteredTransaksi);

    const rows: (string | number)[][] = [
      ["LAPORAN PENCATATAN KEUANGAN WARUNG.IN"],
      ["Periode", periodeLabel],
      ["Filter Data", filterLabel],
      ["Tanggal Ekspor", formatTanggalIndo(getTodayISO())],
      [],
      ["1. RINGKASAN KEUANGAN"],
      ["Keterangan", "Jumlah / Nominal (Rp)"],
      ["Jumlah Transaksi Penjualan", penjualanRows.length],
      ["Jumlah Catatan Pengeluaran", pengeluaranRows.length],
      ["Total Penjualan (Pemasukan)", tableSummary.pemasukan],
      ["Total Modal Produk Terjual", tableSummary.modal],
      ["Total Laba Kotor Penjualan", totalLabaKotor],
      ["Total Pengeluaran Operasional", tableSummary.pengeluaran],
      ["Keuntungan Bersih", tableSummary.labaBersih],
    ];

    if (penjualanRows.length > 0) {
      rows.push(
        [],
        ["2. RINCIAN PENJUALAN"],
        [
          "No",
          "Tanggal",
          "Waktu",
          "Kode Pesanan",
          "Nama Pembeli",
          "Rincian Produk",
          "Pembayaran",
          "Pengiriman",
          "Modal (Rp)",
          "Pemasukan (Rp)",
          "Keuntungan (Rp)",
        ]
      );

      penjualanRows.forEach((item, index) => {
        const rincianProduk = (item.detailItems || [])
          .map(
            (detail) =>
              `${detail.nama} (${detail.qty}x @ Rp${detail.hargaJual.toLocaleString("id-ID")})`
          )
          .join(" | ");

        rows.push([
          index + 1,
          formatTanggalIndo(item.tanggal),
          item.waktu,
          item.orderId || item.id,
          item.customerName || "-",
          rincianProduk || "-",
          item.metodePembayaran || "-",
          item.opsiPengiriman || "-",
          item.modalTerjual ?? 0,
          item.nominal,
          item.keuntunganKotor ?? 0,
        ]);
      });

      rows.push([
        "",
        "TOTAL PENJUALAN",
        "",
        "",
        `${penjualanRows.length} pesanan`,
        "",
        "",
        "",
        tableSummary.modal,
        tableSummary.pemasukan,
        totalLabaKotor,
      ]);
    }

    if (pengeluaranRows.length > 0) {
      rows.push(
        [],
        [
          penjualanRows.length > 0
            ? "3. RINCIAN PENGELUARAN"
            : "2. RINCIAN PENGELUARAN",
        ],
        ["No", "Tanggal", "Waktu", "Keperluan Pengeluaran", "Nominal (Rp)"]
      );

      pengeluaranRows.forEach((item, index) => {
        rows.push([
          index + 1,
          formatTanggalIndo(item.tanggal),
          item.waktu,
          item.judul.replace(/^Pengeluaran\s*-\s*/i, ""),
          item.nominal,
        ]);
      });

      rows.push([
        "",
        "TOTAL PENGELUARAN",
        "",
        `${pengeluaranRows.length} catatan`,
        tableSummary.pengeluaran,
      ]);
    }

    const csvContent =
      "\uFEFF" +
      rows.map((row) => row.map(escapeCsvCell).join(";")).join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const { start, end } = normalizedRange;
    const safePeriode =
      !start && !end
        ? "semua-periode"
        : start && end
        ? `${start}-sd-${end}`
        : start
        ? `mulai-${start}`
        : `sampai-${end}`;
    link.href = url;
    link.download = `laporan-pencatatan-warungin-${safePeriode}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast("Laporan Excel (CSV) berhasil diekspor.");
  };

  const handlePrintLaporan = () => {
    if (filteredTransaksi.length === 0) {
      showToast("Tidak ada data transaksi untuk dicetak.");
      return;
    }

    const printWindow = window.open("", "_blank", "width=1024,height=760");
    if (!printWindow) {
      showToast("Izinkan pop-up browser untuk mencetak atau menyimpan PDF.");
      return;
    }

    const filterLabel = getFilterLabel(filterTipe);
    const { penjualanRows, pengeluaranRows, totalLabaKotor } =
      getTransaksiBreakdown(filteredTransaksi);

    const penjualanTableHtml =
      penjualanRows.length > 0
        ? `
          <section class="section">
            <h2>Rincian Penjualan (${penjualanRows.length} pesanan)</h2>
            <table>
              <thead>
                <tr>
                  <th style="width:36px;text-align:center;">No</th>
                  <th style="width:125px;">Tanggal</th>
                  <th style="width:150px;">Pesanan & Pembeli</th>
                  <th>Rincian Produk</th>
                  <th style="width:100px;text-align:right;">Modal</th>
                  <th style="width:110px;text-align:right;">Harga Jual</th>
                  <th style="width:105px;text-align:right;">Keuntungan</th>
                </tr>
              </thead>
              <tbody>
                ${penjualanRows
                  .map((item, idx) => {
                    const produkHtml = (item.detailItems || [])
                      .map(
                        (d) =>
                          `<div>• ${escapeHtml(d.nama)} (${d.qty}x @ ${escapeHtml(formatRupiahAbs(d.hargaJual))})</div>`
                      )
                      .join("");
                    const laba = item.keuntunganKotor ?? 0;
                    return `
                      <tr>
                        <td style="text-align:center;">${idx + 1}</td>
                        <td>
                          <strong>${escapeHtml(formatTanggalIndo(item.tanggal))}</strong>
                          <div class="muted">${escapeHtml(item.waktu)}</div>
                        </td>
                        <td>
                          <div class="code">${escapeHtml(item.orderId || item.id)}</div>
                          <div><strong>${escapeHtml(item.customerName || "-")}</strong></div>
                          <div class="muted">${escapeHtml(item.catatan || "-")}</div>
                        </td>
                        <td>${produkHtml || "-"}</td>
                        <td style="text-align:right;">${escapeHtml(formatRupiahAbs(item.modalTerjual ?? 0))}</td>
                        <td style="text-align:right;color:#059669;font-weight:700;">+${escapeHtml(formatRupiahAbs(item.nominal))}</td>
                        <td style="text-align:right;color:${laba < 0 ? "#dc2626" : "#d97706"};font-weight:700;">${laba < 0 ? "-" : "+"}${escapeHtml(formatRupiahAbs(laba))}</td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="4" style="text-align:right;">Total Penjualan</td>
                  <td style="text-align:right;">${escapeHtml(formatRupiahAbs(tableSummary.modal))}</td>
                  <td style="text-align:right;color:#059669;">+${escapeHtml(formatRupiahAbs(tableSummary.pemasukan))}</td>
                  <td style="text-align:right;color:#d97706;">+${escapeHtml(formatRupiahAbs(totalLabaKotor))}</td>
                </tr>
              </tfoot>
            </table>
          </section>
        `
        : "";

    const pengeluaranTableHtml =
      pengeluaranRows.length > 0
        ? `
          <section class="section">
            <h2>Rincian Pengeluaran (${pengeluaranRows.length} catatan)</h2>
            <table>
              <thead>
                <tr>
                  <th style="width:36px;text-align:center;">No</th>
                  <th style="width:140px;">Tanggal</th>
                  <th>Keperluan Pengeluaran</th>
                  <th style="width:140px;text-align:right;">Nominal</th>
                </tr>
              </thead>
              <tbody>
                ${pengeluaranRows
                  .map(
                    (item, idx) => `
                      <tr>
                        <td style="text-align:center;">${idx + 1}</td>
                        <td>
                          <strong>${escapeHtml(formatTanggalIndo(item.tanggal))}</strong>
                          <div class="muted">${escapeHtml(item.waktu)}</div>
                        </td>
                        <td><strong>${escapeHtml(item.judul.replace(/^Pengeluaran\s*-\s*/i, ""))}</strong></td>
                        <td style="text-align:right;color:#dc2626;font-weight:700;">-${escapeHtml(formatRupiahAbs(item.nominal))}</td>
                      </tr>
                    `
                  )
                  .join("")}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="3" style="text-align:right;">Total Pengeluaran</td>
                  <td style="text-align:right;color:#dc2626;">-${escapeHtml(formatRupiahAbs(tableSummary.pengeluaran))}</td>
                </tr>
              </tfoot>
            </table>
          </section>
        `
        : "";

    const html = `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>Laporan Pencatatan Keuangan Warung.in</title>
        <style>
          * { box-sizing: border-box; }
          body { font-family: Arial, Helvetica, sans-serif; color: #111827; margin: 0; padding: 28px; background: #fff; font-size: 12px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #f59e0b; padding-bottom: 14px; margin-bottom: 20px; }
          .header h1 { margin: 0; font-size: 20px; color: #111827; }
          .header p { margin: 4px 0 0; color: #6b7280; font-size: 12px; }
          .meta { text-align: right; font-size: 11px; color: #4b5563; line-height: 1.6; }
          .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 22px; }
          .card { border: 1px solid #e5e7eb; border-radius: 10px; padding: 12px; background: #f9fafb; }
          .card .label { font-size: 11px; color: #6b7280; margin-bottom: 4px; }
          .card .value { font-size: 15px; font-weight: 800; }
          .green { color: #059669; }
          .amber { color: #d97706; }
          .red { color: #dc2626; }
          .section { margin-bottom: 22px; }
          .section h2 { font-size: 14px; margin: 0 0 10px; color: #1f2937; }
          table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
          th, td { border: 1px solid #e5e7eb; padding: 8px 10px; vertical-align: top; }
          thead th { background: #f3f4f6; text-align: left; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.4px; color: #4b5563; }
          tbody tr:nth-child(even) { background: #fcfcfd; }
          tfoot td { background: #fffbeb; font-weight: 800; }
          .muted { color: #6b7280; font-size: 10.5px; margin-top: 2px; }
          .code { font-family: monospace; font-size: 10.5px; color: #374151; font-weight: 700; }
          .footer { margin-top: 24px; padding-top: 10px; border-top: 1px dashed #d1d5db; display: flex; justify-content: space-between; font-size: 10.5px; color: #6b7280; }
          @media print {
            body { padding: 10px; }
            .card { break-inside: avoid; }
            tr { break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>Laporan Pencatatan Keuangan Warung.in</h1>
            <p>Ringkasan pemasukan penjualan, modal produk, dan pengeluaran operasional</p>
          </div>
          <div class="meta">
            <div><strong>Periode:</strong> ${escapeHtml(periodeLabel)}</div>
            <div><strong>Filter:</strong> ${escapeHtml(filterLabel)}</div>
            <div><strong>Dicetak:</strong> ${escapeHtml(formatTanggalIndo(getTodayISO()))}</div>
          </div>
        </div>

        <div class="summary">
          <div class="card">
            <div class="label">Total Penjualan</div>
            <div class="value green">${escapeHtml(formatRupiahAbs(tableSummary.pemasukan))}</div>
          </div>
          <div class="card">
            <div class="label">Total Modal Terjual</div>
            <div class="value">${escapeHtml(formatRupiahAbs(tableSummary.modal))}</div>
          </div>
          <div class="card">
            <div class="label">Total Pengeluaran</div>
            <div class="value red">${escapeHtml(formatRupiahAbs(tableSummary.pengeluaran))}</div>
          </div>
          <div class="card">
            <div class="label">Keuntungan Bersih</div>
            <div class="value ${tableSummary.labaBersih < 0 ? "red" : "amber"}">${tableSummary.labaBersih < 0 ? "-" : ""}${escapeHtml(formatRupiahAbs(tableSummary.labaBersih))}</div>
          </div>
        </div>

        ${penjualanTableHtml}
        ${pengeluaranTableHtml}

        <div class="footer">
          <span>Warung.in — Laporan Keuangan Otomatis</span>
          <span>Total ${filteredTransaksi.length} catatan transaksi</span>
        </div>

        <script>
          window.onload = function () {
            window.focus();
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handleNominalChange = (value: string) => {
    if (expenseFormError) setExpenseFormError(null);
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
    setExpenseFormError(null);
  };

  const openModalPengeluaran = () => {
    setEditingExpenseId(null);
    setExpenseFormError(null);
    setNamaPengeluaran("");
    setNominalInput("");
    setTanggalInput(
      tanggalMulai && tanggalMulai === tanggalAkhir
        ? tanggalMulai
        : getTodayISO()
    );
    setIsModalOpen(true);
  };

  const handleEditPengeluaran = (item: TransaksiItem) => {
    setEditingExpenseId(item.id);
    setExpenseFormError(null);
    setNamaPengeluaran(item.judul.replace(/^Pengeluaran\s*-\s*/i, ""));
    setNominalInput(item.nominal.toLocaleString("id-ID"));
    setTanggalInput(item.tanggal);
    setIsModalOpen(true);
  };

  const handleSimpanPengeluaran = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericNominal = Number(nominalInput.replace(/\D/g, ""));
    if (!namaPengeluaran.trim()) {
      setExpenseFormError("Keperluan pengeluaran wajib diisi.");
      return;
    }
    if (numericNominal < 1000) {
      setExpenseFormError("Nominal pengeluaran minimal Rp 1.000.");
      return;
    }

    setExpenseFormError(null);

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
          <div className="max-w-6xl mx-auto space-y-5 sm:space-y-6">
            {toastMsg && (
              <div className="fixed bottom-5 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-5 z-50 w-max max-w-[calc(100vw-2rem)] flex items-center gap-2.5 bg-gray-900 text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-2xl shadow-lg">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{toastMsg}</span>
              </div>
            )}

            {/* Header */}
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                Pencatatan Keuangan
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                Pantau pemasukan penjualan, keuntungan bersih setelah modal, dan
                pengeluaran operasional warung.
              </p>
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
                onClick={() =>
                  setFilterTipe((prev) =>
                    prev === "pengeluaran" ? "semua" : "pengeluaran"
                  )
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    setFilterTipe((prev) =>
                      prev === "pengeluaran" ? "semua" : "pengeluaran"
                    );
                  }
                }}
                className={`group bg-white rounded-2xl p-2.5 sm:p-5 md:p-6 border transition cursor-pointer shadow-2xs hover:shadow-md min-w-0 flex flex-col ${
                  filterTipe === "pengeluaran"
                    ? "border-red-400 ring-2 ring-red-100"
                    : "border-gray-200/80 hover:border-red-300"
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-2 sm:mb-4">
                  <div className="w-6 h-6 sm:w-11 sm:h-11 rounded-lg sm:rounded-2xl bg-red-50 border border-red-100 text-red-500 flex items-center justify-center shrink-0">
                    <ArrowUpFromLine className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </div>
                </div>
                <p className="text-[10px] sm:text-sm font-medium text-gray-500 leading-tight">
                  Total Pengeluaran
                </p>
                <p className="text-[11px] sm:text-xl lg:text-2xl font-extrabold text-gray-900 leading-tight wrap-break-word mt-0.5 sm:mt-1">
                  {formatRupiahAbs(totalPengeluaran)}
                </p>
              </div>
            </div>

            {/* Bar Filter Per Periode + Tombol Catat Pengeluaran */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
              {/* Filter Per Periode (Dari Tanggal – Sampai Tanggal) */}
              <div className="w-full lg:w-auto bg-white border border-gray-200 hover:border-yellow-400 rounded-xl p-2.5 sm:px-3 sm:py-0 sm:h-10.5 shadow-2xs transition flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wide">
                      Periode
                    </span>
                  </div>

                  {hasPeriodeFilter && (
                    <button
                      type="button"
                      onClick={handleResetPeriode}
                      aria-label="Reset periode"
                      className="sm:hidden inline-flex items-center gap-1 text-[11px] font-semibold text-red-500 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 bg-gray-50 sm:bg-transparent rounded-lg px-2.5 py-1.5 sm:p-0 min-w-0">
                    <span className="sm:hidden text-[10px] font-semibold text-gray-400">
                      Dari
                    </span>
                    <input
                      type="date"
                      aria-label="Tanggal Mulai Periode"
                      value={tanggalMulai}
                      max={tanggalAkhir || undefined}
                      onChange={(e) => setTanggalMulai(e.target.value)}
                      className="w-full sm:w-auto min-w-0 bg-transparent text-xs sm:text-sm font-semibold text-gray-800 focus:outline-none cursor-pointer"
                    />
                  </div>

                  <span className="hidden sm:inline text-gray-300 font-semibold shrink-0">
                    s/d
                  </span>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 bg-gray-50 sm:bg-transparent rounded-lg px-2.5 py-1.5 sm:p-0 min-w-0">
                    <span className="sm:hidden text-[10px] font-semibold text-gray-400">
                      Sampai
                    </span>
                    <input
                      type="date"
                      aria-label="Tanggal Akhir Periode"
                      value={tanggalAkhir}
                      min={tanggalMulai || undefined}
                      onChange={(e) => setTanggalAkhir(e.target.value)}
                      className="w-full sm:w-auto min-w-0 bg-transparent text-xs sm:text-sm font-semibold text-gray-800 focus:outline-none cursor-pointer"
                    />
                  </div>
                </div>

                {hasPeriodeFilter && (
                  <button
                    type="button"
                    onClick={handleResetPeriode}
                    aria-label="Reset periode"
                    title="Tampilkan semua periode"
                    className="hidden sm:inline-flex p-1 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 transition cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Tombol Khusus Input Catat Pengeluaran */}
              <button
                type="button"
                onClick={openModalPengeluaran}
                className="w-full lg:w-auto inline-flex items-center justify-center gap-1.5 h-10.5 px-4 rounded-md bg-red-500 hover:bg-red-600 active:scale-[0.99] text-white font-bold text-xs sm:text-sm shadow-2xs transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
                <span>Catat Pengeluaran</span>
              </button>
            </div>

            {/* Kartu Tabel Daftar Transaksi Detail */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs p-4 sm:p-7">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-gray-100">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-900">
                    Rincian Transaksi & Pengeluaran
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
                    Coba ubah rentang periode atau klik tombol{" "}
                    <span className="font-semibold text-red-500">
                      Catat Pengeluaran
                    </span>{" "}
                    di atas untuk menambahkan data.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {/* TAMPILAN MOBILE: Kartu Vertikal */}
                  <div className="md:hidden space-y-3">
                    {filteredTransaksi.map((item) => {
                      const isPenjualan = item.tipe === "penjualan";
                      const labaItem = item.keuntunganKotor ?? 0;
                      const modalItem = item.modalTerjual ?? 0;
                      const {
                        totalQty: totalQtyItem,
                        previewProduk,
                        sisaProduk,
                      } = getProdukPreview(item.detailItems);

                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            if (isPenjualan) setDetailTransaksi(item);
                          }}
                          className={`rounded-xl border p-3.5 space-y-2.5 transition ${
                            isPenjualan
                              ? "border-gray-200/90 bg-white active:bg-emerald-50/40 cursor-pointer"
                              : "border-red-100 bg-red-50/20"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-gray-500">
                              {formatTanggalIndo(item.tanggal)} • {item.waktu}
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                                isPenjualan
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-red-50 text-red-600 border-red-200"
                              }`}
                            >
                              {isPenjualan ? "Penjualan" : "Pengeluaran"}
                            </span>
                          </div>

                          <div className="flex items-start gap-2.5 min-w-0">
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                                isPenjualan
                                  ? "bg-emerald-100 text-emerald-600"
                                  : "bg-red-100 text-red-500"
                              }`}
                            >
                              {isPenjualan ? (
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.2]" />
                              ) : (
                                <ArrowDownLeft className="w-3.5 h-3.5 stroke-[2.2]" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              {isPenjualan ? (
                                <>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 font-mono text-[10px] font-bold">
                                      {item.orderId}
                                    </span>
                                    <p className="font-bold text-xs text-gray-900 truncate">
                                      {item.customerName}
                                    </p>
                                  </div>
                                  {previewProduk && (
                                    <p className="text-[11px] text-gray-600 line-clamp-2 mt-0.5">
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
                                  <p className="font-bold text-xs text-red-600 wrap-break-word">
                                    {item.judul}
                                  </p>
                                  {item.catatan && (
                                    <p className="text-[11px] text-gray-400 mt-0.5">
                                      {item.catatan}
                                    </p>
                                  )}
                                </>
                              )}
                            </div>
                          </div>

                          <div
                            className="pt-2.5 border-t border-gray-100 flex items-end justify-between gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="space-y-0.5 min-w-0">
                              <p
                                className={`text-sm font-extrabold ${
                                  isPenjualan
                                    ? "text-emerald-600"
                                    : "text-red-500"
                                }`}
                              >
                                {isPenjualan ? "+" : "-"}
                                {formatRupiahAbs(item.nominal)}
                              </p>
                              {isPenjualan && (
                                <p className="text-[10px] text-gray-500">
                                  Modal {formatRupiahAbs(modalItem)} •{" "}
                                  <span
                                    className={`font-bold ${
                                      labaItem < 0
                                        ? "text-red-500"
                                        : "text-amber-600"
                                    }`}
                                  >
                                    Laba {labaItem < 0 ? "-" : "+"}
                                    {formatRupiahAbs(labaItem)}
                                  </span>
                                </p>
                              )}
                            </div>

                            {isPenjualan ? (
                              <button
                                type="button"
                                onClick={() => setDetailTransaksi(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:border-amber-400 hover:bg-amber-50 hover:text-amber-700 text-gray-700 text-[11px] font-semibold transition cursor-pointer shrink-0"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Detail</span>
                              </button>
                            ) : (
                              <div className="inline-flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleEditPengeluaran(item)}
                                  aria-label="Edit pengeluaran"
                                  className="p-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-600 transition cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleHapusPengeluaran(item.id)
                                  }
                                  aria-label="Hapus catatan pengeluaran"
                                  className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-500 transition cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* TAMPILAN TABLET & DESKTOP: Tabel */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full min-w-195 text-left border-collapse">
                      <thead>
                        <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                          <th className="py-3 px-4 rounded-tl-xl">Tanggal</th>
                          <th className="py-3 px-4">Pesanan</th>
                          <th className="py-3 px-4">Tipe</th>
                          <th className="py-3 px-4 text-right">Modal</th>
                          <th className="py-3 px-4 text-right">Harga jual</th>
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
                          const {
                            totalQty: totalQtyItem,
                            previewProduk,
                            sisaProduk,
                          } = getProdukPreview(item.detailItems);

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
                                      className="inline-flex items-center justify-center text-red-500 hover:text-red-600 p-1.5 rounded-lg hover:bg-amber-50 transition cursor-pointer"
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

                  {/* Tombol Cetak / PDF & Ekspor Excel (CSV) */}
                  <div className="flex flex-col sm:flex-row justify-end gap-2">
                    <button
                      type="button"
                      onClick={handlePrintLaporan}
                      disabled={filteredTransaksi.length === 0}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-white hover:bg-gray-50 disabled:bg-gray-100 border border-gray-300 text-gray-700 disabled:text-gray-400 font-bold text-xs sm:text-sm px-4 py-2.5 sm:py-2 rounded-lg shadow-2xs transition cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <Printer className="w-4 h-4 shrink-0" />
                      <span>Cetak / PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleExportLaporan}
                      disabled={filteredTransaksi.length === 0}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white font-bold text-xs sm:text-sm px-4 py-2.5 sm:py-2 rounded-lg shadow-2xs transition cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>Ekspor Excel (CSV)</span>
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
                  onChange={(e) => {
                    setNamaPengeluaran(e.target.value);
                    if (expenseFormError) setExpenseFormError(null);
                  }}
                  placeholder="Contoh: Beli Lem, Plastik, Gas..."
                  className="w-full bg-gray-50 focus:bg-white border border-gray-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-gray-900 focus:outline-none transition"
                />

                <div className="flex flex-wrap gap-1.5 mt-2">
                  {SARAN_PENGELUARAN.map((saran) => (
                    <button
                      key={saran}
                      type="button"
                      onClick={() => {
                        setNamaPengeluaran(saran);
                        if (expenseFormError) setExpenseFormError(null);
                      }}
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
                      className="w-full bg-gray-50 focus:bg-white border border-gray-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 rounded-xl py-2.5 pl-9 pr-3.5 text-xs sm:text-sm font-bold text-gray-900 focus:outline-none transition"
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
                    className="w-full bg-gray-50 focus:bg-white border border-gray-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-gray-800 focus:outline-none transition cursor-pointer"
                  />
                </div>
              </div>

              {expenseFormError && (
                <p className="text-xs font-semibold text-red-500">
                  {expenseFormError}
                </p>
              )}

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