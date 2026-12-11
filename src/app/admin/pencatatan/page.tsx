"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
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
  ShoppingBag,
  Layers,
  CreditCard,
  Settings,
  LogOut,
  Menu,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type TipeTransaksi = "penjualan" | "pengeluaran";

interface TransaksiItem {
  id: string;
  tipe: TipeTransaksi;
  judul: string;
  nominal: number;
  keuntunganKotor?: number;
  tanggal: string; // Format YYYY-MM-DD
  waktu: string;
  catatan?: string;
}

const MENU_ADMIN = [
  { label: "Pesanan", href: "/admin/pesanan", icon: ShoppingBag },
  { label: "Kategori", href: "/admin/kategori", icon: Layers },
  { label: "Pencatatan", href: "/admin/pencatatan", icon: CreditCard },
];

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

const SARAN_PENGELUARAN = [
  "Beli Plastik Kemasan",
  "Beli Gas LPG",
  "Beli Lakban & Label",
  "Biaya Transportasi",
  "Beli Perlengkapan Toko",
];

const INITIAL_TRANSAKSI: TransaksiItem[] = [
  {
    id: "TRX-001",
    tipe: "penjualan",
    judul: "Penjualan OrderId #1 - Faishal",
    nominal: 42500,
    keuntunganKotor: 20000,
    tanggal: "2026-12-11",
    waktu: "08:30",
    catatan: "Pesanan selesai & dibayar lunas",
  },
  {
    id: "TRX-002",
    tipe: "pengeluaran",
    judul: "Pengeluaran - Beli Lem",
    nominal: 5000,
    tanggal: "2026-12-10",
    waktu: "14:15",
    catatan: "Keperluan packing barang",
  },
];

export default function PencatatanAdminPage() {
  const pathname = usePathname();
  const router = useRouter();

  // State Sidebar & Logout Admin
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  // State Bulan & Transaksi
  const [selectedMonth, setSelectedMonth] = useState(11); // 11 = Desember
  const [selectedYear, setSelectedYear] = useState(2026);
  const [transaksiList, setTransaksiList] =
    useState<TransaksiItem[]>(INITIAL_TRANSAKSI);

  // Filter & Pencarian
  const [filterTipe, setFilterTipe] = useState<"semua" | TipeTransaksi>("semua");
  const [filterTanggal, setFilterTanggal] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // State Pop Up Input Pengeluaran
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [namaPengeluaran, setNamaPengeluaran] = useState("");
  const [nominalInput, setNominalInput] = useState("");
  const [tanggalInput, setTanggalInput] = useState("2026-12-11");
  const [catatanInput, setCatatanInput] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Proteksi Halaman Khusus Admin
  useEffect(() => {
    let isMounted = true;

    const verifyAdmin = async () => {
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

      if (isMounted && profile?.role !== "admin") {
        router.replace("/");
      }
    };

    verifyAdmin();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleLogout = async () => {
    setIsLogoutOpen(false);
    await supabase.auth.signOut();
    router.replace("/login");
  };

  const formatRupiah = (angka: number) =>
    "Rp " + Math.abs(angka).toLocaleString("id-ID");

  const formatTanggalIndo = (isoDate: string) => {
    const [year, month, day] = isoDate.split("-");
    if (!year || !month || !day) return isoDate;
    return `${Number(day)} ${NAMA_BULAN[Number(month) - 1]} ${year}`;
  };

  // Navigasi Bulan
  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((prev) => prev - 1);
    } else {
      setSelectedMonth((prev) => prev - 1);
    }
    setFilterTanggal("");
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((prev) => prev + 1);
    } else {
      setSelectedMonth((prev) => prev + 1);
    }
    setFilterTanggal("");
  };

  // Data transaksi berdasarkan bulan & tahun terpilih
  const transaksiBulanIni = useMemo(() => {
    const prefix = `${selectedYear}-${String(selectedMonth + 1).padStart(
      2,
      "0"
    )}`;
    return transaksiList.filter((item) => item.tanggal.startsWith(prefix));
  }, [transaksiList, selectedMonth, selectedYear]);

  // Kalkulasi Ringkasan Keuangan
  const { totalPenjualan, totalPengeluaran, totalKeuntungan, jumlahOrder } =
    useMemo(() => {
      let penjualan = 0;
      let pengeluaran = 0;
      let labaKotor = 0;
      let orderCount = 0;

      for (const item of transaksiBulanIni) {
        if (item.tipe === "penjualan") {
          penjualan += item.nominal;
          labaKotor += item.keuntunganKotor ?? 0;
          orderCount += 1;
        } else {
          pengeluaran += item.nominal;
        }
      }

      return {
        totalPenjualan: penjualan,
        totalPengeluaran: pengeluaran,
        totalKeuntungan: labaKotor - pengeluaran,
        jumlahOrder: orderCount,
      };
    }, [transaksiBulanIni]);

  // Daftar transaksi terfilter
  const filteredTransaksi = useMemo(() => {
    return transaksiBulanIni.filter((item) => {
      const matchTipe = filterTipe === "semua" || item.tipe === filterTipe;
      const matchTanggal = !filterTanggal || item.tanggal === filterTanggal;
      const matchSearch =
        !searchQuery.trim() ||
        item.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.catatan &&
          item.catatan.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchTipe && matchTanggal && matchSearch;
    });
  }, [transaksiBulanIni, filterTipe, filterTanggal, searchQuery]);

  // Format input angka ribuan otomatis saat mengetik
  const handleNominalChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    if (!digitsOnly) {
      setNominalInput("");
      return;
    }
    setNominalInput(Number(digitsOnly).toLocaleString("id-ID"));
  };

  const openModalPengeluaran = () => {
    const defaultDate = `${selectedYear}-${String(selectedMonth + 1).padStart(
      2,
      "0"
    )}-11`;
    setNamaPengeluaran("");
    setNominalInput("");
    setTanggalInput(defaultDate);
    setCatatanInput("");
    setIsModalOpen(true);
  };

  const handleSimpanPengeluaran = (e: React.FormEvent) => {
    e.preventDefault();
    const numericNominal = Number(nominalInput.replace(/\D/g, ""));
    if (!namaPengeluaran.trim() || numericNominal <= 0) return;

    const now = new Date();
    const jamSekarang = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    const newItem: TransaksiItem = {
      id: `EXP-${Date.now()}`,
      tipe: "pengeluaran",
      judul: `Pengeluaran - ${namaPengeluaran.trim()}`,
      nominal: numericNominal,
      tanggal: tanggalInput,
      waktu: jamSekarang,
      catatan: catatanInput.trim() || undefined,
    };

    setTransaksiList((prev) => [newItem, ...prev]);
    setIsModalOpen(false);
    setToastMsg("Pengeluaran berhasil dicatat.");
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleHapusPengeluaran = (id: string) => {
    setTransaksiList((prev) => prev.filter((item) => item.id !== id));
    setToastMsg("Catatan pengeluaran dihapus.");
    setTimeout(() => setToastMsg(null), 2500);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col md:flex-row font-sans">
      {/* Header Khusus Mobile */}
      <header className="md:hidden sticky top-0 z-30 h-14 bg-white border-b border-gray-200 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            aria-label="Buka menu admin"
            className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 transition cursor-pointer"
          >
            {isSidebarOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>

          <Link href="/admin/pesanan" className="flex items-center gap-2">
            <Image
              src="/warungin.png"
              alt="Logo Warung.in"
              width={110}
              height={32}
              className="w-[105px] h-auto object-contain"
              priority
            />
            <span className="px-2 py-0.5 rounded-full bg-amber-100/80 text-amber-800 text-[10px] font-bold">
              Admin
            </span>
          </Link>
        </div>
      </header>

      {/* Overlay Mobile */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 top-14 z-20 bg-black/40 md:hidden"
        />
      )}

      {/* Sidebar Kiri Full Height (Konsisten dengan Halaman Kategori & Pesanan) */}
      <aside
        className={`fixed md:sticky top-14 md:top-0 left-0 z-20 h-[calc(100vh-3.5rem)] md:h-screen w-60 bg-white border-r border-gray-200/90 flex flex-col justify-between shrink-0 transition-transform duration-200 ${
          isSidebarOpen
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div>
          {/* Logo & Badge Admin di Atas Sidebar (Desktop) */}
          <div className="hidden md:flex items-center justify-between px-5 py-5 border-b border-gray-100">
            <Link href="/admin/pesanan" className="flex items-center">
              <Image
                src="/warungin.png"
                alt="Logo Warung.in"
                width={115}
                height={34}
                className="w-[110px] h-auto object-contain"
                priority
              />
            </Link>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100/80 text-amber-800 text-[11px] font-bold">
              Admin
            </span>
          </div>

          {/* Menu Navigasi Utama */}
          <nav className="p-3.5 space-y-1.5">
            {MENU_ADMIN.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition ${
                    isActive
                      ? "bg-yellow-50/80 text-amber-600 border border-yellow-300 font-semibold"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-amber-500" : "text-gray-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Menu Bawah: Setting & Log Out */}
        <div className="p-3.5 border-t border-gray-100 space-y-1.5">
          <Link
            href="/admin/setting"
            onClick={() => setIsSidebarOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition ${
              pathname === "/admin/setting"
                ? "bg-yellow-50/80 text-amber-600 border border-yellow-300 font-semibold"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium"
            }`}
          >
            <Settings
              className={`w-4 h-4 shrink-0 ${
                pathname === "/admin/setting"
                  ? "text-amber-500"
                  : "text-gray-400"
              }`}
            />
            <span>Setting</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsLogoutOpen(true)}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Konten Utama Pencatatan */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 md:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Notifikasi Toast Ringan */}
          {toastMsg && (
            <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-gray-900 text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-2xl shadow-lg">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{toastMsg}</span>
            </div>
          )}

          {/* Header: Judul, Navigasi Bulan, & Tombol Catat Pengeluaran */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                Pencatatan Keuangan
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                Pantau pemasukan penjualan, keuntungan bersih, dan pengeluaran
                operasional warung.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Switcher Bulan */}
              <div className="inline-flex items-center bg-white border border-gray-200 rounded-full px-2 py-1 shadow-2xs">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Bulan sebelumnya"
                  className="w-7 h-7 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-600 transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-3 text-xs sm:text-sm font-bold text-gray-800 min-w-[125px] text-center select-none">
                  {NAMA_BULAN[selectedMonth]} {selectedYear}
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Bulan berikutnya"
                  className="w-7 h-7 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-600 transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Tombol Utama Catat Pengeluaran */}
              <button
                type="button"
                onClick={openModalPengeluaran}
                className="inline-flex items-center gap-1.5 bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-full shadow-xs transition cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Catat Pengeluaran</span>
              </button>
            </div>
          </div>

          {/* 3 Kartu Ringkasan Keuangan */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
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
                <span className="w-8 h-8 rounded-full bg-gray-100 group-hover:bg-emerald-500 text-gray-500 group-hover:text-white flex items-center justify-center transition">
                  <ChevronRight className="w-4 h-4" />
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-gray-500">
                Total Penjualan
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-gray-900 mt-1">
                {formatRupiah(totalPenjualan)}
              </p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-2">
                {jumlahOrder} transaksi masuk bulan ini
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
              className="group bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 hover:border-yellow-400 transition cursor-pointer shadow-2xs hover:shadow-md"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-2xl bg-yellow-50 border border-yellow-200 text-amber-600 flex items-center justify-center">
                  <Banknote className="w-5 h-5" />
                </div>
                <span className="w-8 h-8 rounded-full bg-gray-100 group-hover:bg-yellow-400 text-gray-500 group-hover:text-white flex items-center justify-center transition">
                  <ChevronRight className="w-4 h-4" />
                </span>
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
                {formatRupiah(totalKeuntungan)}
              </p>
              <p className="text-[11px] text-amber-600 font-semibold mt-2">
                Laba bersih setelah pengeluaran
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
                {formatRupiah(totalPengeluaran)}
              </p>
              <p className="text-[11px] text-gray-400 group-hover:text-red-500 font-medium mt-2 transition">
                Klik kartu untuk mencatat pengeluaran baru
              </p>
            </div>
          </div>

          {/* Kartu Daftar Transaksi */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs p-5 sm:p-7">
            {/* Header Transaksi & Filter */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-gray-100">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Transaksi
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Menampilkan {filteredTransaksi.length} catatan transaksi
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Tab Filter Tipe */}
                <div className="inline-flex bg-gray-100 p-1 rounded-full text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setFilterTipe("semua")}
                    className={`px-3.5 py-1.5 rounded-full transition cursor-pointer ${
                      filterTipe === "semua"
                        ? "bg-white text-gray-900 shadow-2xs"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterTipe("penjualan")}
                    className={`px-3.5 py-1.5 rounded-full transition cursor-pointer ${
                      filterTipe === "penjualan"
                        ? "bg-white text-emerald-700 shadow-2xs"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    Penjualan
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterTipe("pengeluaran")}
                    className={`px-3.5 py-1.5 rounded-full transition cursor-pointer ${
                      filterTipe === "pengeluaran"
                        ? "bg-white text-red-600 shadow-2xs"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    Pengeluaran
                  </button>
                </div>

                {/* Pencarian */}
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

                {/* Filter Tanggal */}
                <div className="inline-flex items-center gap-1.5 bg-white border border-gray-200 hover:border-yellow-400 rounded-full px-3 py-1.5 text-xs text-gray-700 transition">
                  <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <input
                    type="date"
                    aria-label="Filter Tanggal"
                    value={filterTanggal}
                    onChange={(e) => setFilterTanggal(e.target.value)}
                    className="bg-transparent text-xs font-medium text-gray-700 focus:outline-none cursor-pointer"
                  />
                  {filterTanggal && (
                    <button
                      type="button"
                      onClick={() => setFilterTanggal("")}
                      aria-label="Reset tanggal"
                      className="text-gray-400 hover:text-red-500 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Daftar Baris Transaksi */}
            {filteredTransaksi.length === 0 ? (
              <div className="py-14 text-center">
                <p className="text-sm font-semibold text-gray-600">
                  Belum ada catatan transaksi
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Coba ubah filter tanggal atau klik tombol{" "}
                  <span className="font-semibold text-amber-600">
                    Catat Pengeluaran
                  </span>{" "}
                  untuk menambahkan data.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredTransaksi.map((item) => {
                  const isPenjualan = item.tipe === "penjualan";
                  return (
                    <div
                      key={item.id}
                      className="py-4 flex items-center justify-between gap-4 hover:bg-gray-50/70 -mx-2 px-2 rounded-xl transition group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {/* Ikon Bulat Hijau / Merah */}
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                            isPenjualan
                              ? "bg-emerald-100 text-emerald-600"
                              : "bg-red-100 text-red-500"
                          }`}
                        >
                          {isPenjualan ? (
                            <ArrowUpRight className="w-5 h-5 stroke-[2.2]" />
                          ) : (
                            <ArrowDownLeft className="w-5 h-5 stroke-[2.2]" />
                          )}
                        </div>

                        {/* Keterangan & Waktu */}
                        <div className="min-w-0">
                          <p
                            className={`text-xs sm:text-sm font-bold truncate ${
                              isPenjualan ? "text-emerald-600" : "text-red-500"
                            }`}
                          >
                            {item.judul}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-gray-400">
                            <span>
                              {formatTanggalIndo(item.tanggal)} • {item.waktu}
                            </span>
                            {item.catatan && (
                              <>
                                <span>•</span>
                                <span className="truncate max-w-[200px] sm:max-w-xs text-gray-500">
                                  {item.catatan}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Nominal & Tombol Hapus Pengeluaran */}
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-xs sm:text-sm font-extrabold ${
                            isPenjualan ? "text-emerald-600" : "text-red-500"
                          }`}
                        >
                          {isPenjualan ? "+" : "-"}
                          {formatRupiah(item.nominal)}
                        </span>

                        {!isPenjualan && (
                          <button
                            type="button"
                            onClick={() => handleHapusPengeluaran(item.id)}
                            aria-label="Hapus catatan pengeluaran"
                            title="Hapus pengeluaran"
                            className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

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
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              aria-label="Tutup popup"
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 hover:text-gray-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mb-5">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 text-[11px] font-bold mb-1.5">
                Pengeluaran Operasional
              </span>
              <h3 className="text-lg font-bold text-gray-900">
                Catat Pengeluaran Baru
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Nominal akan otomatis mengurangi total keuntungan bulan ini.
              </p>
            </div>

            <form onSubmit={handleSimpanPengeluaran} className="space-y-4">
              {/* Nama / Keperluan Pengeluaran */}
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

                {/* Pilihan Cepat */}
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

              {/* Nominal & Tanggal */}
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

              {/* Catatan Opsional */}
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
                  className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-xs sm:text-sm py-2.5 rounded-full transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm py-2.5 rounded-full shadow-xs transition cursor-pointer"
                >
                  Simpan Pengeluaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Log Out Admin */}
      {isLogoutOpen && (
        <div
          onClick={() => setIsLogoutOpen(false)}
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl text-center relative"
          >
            <h3 className="text-base font-bold text-gray-900 mb-1.5">
              Keluar dari Dashboard Admin?
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 mb-6">
              Sesi admin Anda akan diakhiri dan diarahkan ke halaman login.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsLogoutOpen(false)}
                className="flex-1 py-2.5 rounded-full border border-gray-300 text-gray-700 font-semibold text-xs sm:text-sm hover:bg-gray-50 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 py-2.5 rounded-full bg-red-500 hover:bg-red-600 text-white font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}