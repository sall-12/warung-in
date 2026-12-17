"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  X,
  Check,
  MapPin,
  Receipt,
  Truck,
  Banknote,
  AlertTriangle,
  RotateCcw,
  Ban,
  XCircle,
  Calendar,
} from "lucide-react";
import LoadingPopup from "@/components/LoadingPopup";
import AdminSidebar from "@/components/AdminSidebar";
import PaymentMethodTag from "@/components/PaymentMethodTag";
import { formatRupiah } from "@/lib/format";
import { NAMA_BULAN } from "@/lib/date";
import {
  SharedOrder,
  AdminOrderStatus,
  getStoredOrders,
  getServerOrdersSnapshot,
  initOrdersSync,
  updateOrderAdminStatus,
  rejectOrderPayment,
  markOrderAsFailed,
  subscribeOrders,
} from "@/lib/orderStore";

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

const ALASAN_TOLAK_CEPAT = [
  "Foto bukti transfer buram / tidak terbaca",
  "Nominal transfer tidak sesuai total tagihan",
  "Tanggal / jam transaksi terpotong",
  "Bukan bukti transfer yang valid",
];

const ALASAN_GAGAL_CEPAT = [
  "Stok barang habis",
  "Alamat pengiriman di luar jangkauan",
  "Pembeli tidak dapat dihubungi / alamat tidak valid",
  "Permintaan pembatalan dari pembeli",
];

function parseIndoDateToISO(tanggalStr: string): string {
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
  return "";
}

export default function AdminPesananPage() {
  const orders = useSyncExternalStore(
    subscribeOrders,
    getStoredOrders,
    getServerOrdersSnapshot
  );

  useEffect(() => {
    initOrdersSync("all");
  }, []);

  const [filterGroup, setFilterGroup] = useState<
    "ALL" | "MASUK" | "PROSES" | "SELESAI" | "GAGAL"
  >("ALL");

  const [filterTanggal, setFilterTanggal] = useState("");

  const [detailOrder, setDetailOrder] = useState<SharedOrder | null>(null);
  const [paymentModalOrder, setPaymentModalOrder] =
    useState<SharedOrder | null>(null);

  const [paymentActionMode, setPaymentActionMode] = useState<
    "NONE" | "REJECT_PROOF" | "REJECT_ORDER"
  >("NONE");
  const [rejectReason, setRejectReason] = useState("");

  const [isFailingMode, setIsFailingMode] = useState(false);
  const [failReason, setFailReason] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState({
    title: "Memproses...",
    subtitle: "Sedang memperbarui status pesanan.",
  });

  const openPaymentModal = (order: SharedOrder) => {
    setPaymentActionMode("NONE");
    setRejectReason("");
    setPaymentModalOrder(order);
  };

  const closePaymentModal = () => {
    setPaymentActionMode("NONE");
    setRejectReason("");
    setPaymentModalOrder(null);
  };

  const openDetailModal = (order: SharedOrder) => {
    setIsFailingMode(false);
    setFailReason("");
    setDetailOrder(order);
  };

  const closeDetailModal = () => {
    setIsFailingMode(false);
    setFailReason("");
    setDetailOrder(null);
  };

  const ordersByDate = filterTanggal
    ? orders.filter(
        (order) => parseIndoDateToISO(order.tanggal) === filterTanggal
      )
    : orders;

  const countMasuk = ordersByDate.filter((o) =>
    ["Pesanan Masuk", "Bukti Ditolak"].includes(o.adminStatus)
  ).length;
  const countProses = ordersByDate.filter((o) =>
    ["Dikonfirmasi", "Diproses", "Sedang Diantar"].includes(o.adminStatus)
  ).length;
  const countSelesai = ordersByDate.filter(
    (o) => o.adminStatus === "Selesai"
  ).length;
  const countGagal = ordersByDate.filter(
    (o) => o.adminStatus === "Gagal"
  ).length;

  const displayedOrders = ordersByDate.filter((order) => {
    if (filterGroup === "MASUK")
      return ["Pesanan Masuk", "Bukti Ditolak"].includes(order.adminStatus);
    if (filterGroup === "PROSES")
      return ["Dikonfirmasi", "Diproses", "Sedang Diantar"].includes(
        order.adminStatus
      );
    if (filterGroup === "SELESAI") return order.adminStatus === "Selesai";
    if (filterGroup === "GAGAL") return order.adminStatus === "Gagal";
    return true;
  });

  const handleAdvanceStatus = async (
    order: SharedOrder,
    nextStatus: AdminOrderStatus,
    loadingTitle: string
  ) => {
    closePaymentModal();
    setLoadingMsg({
      title: loadingTitle,
      subtitle: `Status ${order.id} sedang diperbarui untuk pembeli.`,
    });
    setIsLoading(true);
    try {
      await updateOrderAdminStatus(order.id, nextStatus, "all");
      if (filterGroup === "MASUK" && nextStatus === "Dikonfirmasi") {
        setFilterGroup("ALL");
      }
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui status pesanan."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmRejectProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalOrder || !rejectReason.trim()) return;

    const targetOrder = paymentModalOrder;
    const trimmedReason = rejectReason.trim();

    closePaymentModal();
    setLoadingMsg({
      title: "Menolak Bukti Transfer...",
      subtitle: `Meminta ${targetOrder.customerName} mengunggah ulang bukti transfer.`,
    });
    setIsLoading(true);
    try {
      await rejectOrderPayment(targetOrder.id, trimmedReason);
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Gagal menolak bukti transfer."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmRejectOrderFromModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalOrder || !rejectReason.trim()) return;

    const targetOrder = paymentModalOrder;
    const trimmedReason = rejectReason.trim();

    closePaymentModal();
    setLoadingMsg({
      title: "Menolak Pesanan...",
      subtitle: `Pesanan ${targetOrder.id} ditolak dan stok produk dikembalikan.`,
    });
    setIsLoading(true);
    try {
      await markOrderAsFailed(targetOrder.id, trimmedReason);
      if (filterGroup === "MASUK") {
        setFilterGroup("ALL");
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menolak pesanan.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmFailOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailOrder || !failReason.trim()) return;

    const targetOrder = detailOrder;
    const trimmedReason = failReason.trim();

    closeDetailModal();
    setLoadingMsg({
      title: "Menolak Pesanan...",
      subtitle: `Status ${targetOrder.id} sedang diubah menjadi Gagal.`,
    });
    setIsLoading(true);
    try {
      await markOrderAsFailed(targetOrder.id, trimmedReason);
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Gagal menolak pesanan."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadgeStyle = (status: AdminOrderStatus) => {
    switch (status) {
      case "Pesanan Masuk":
        return "bg-amber-100 text-amber-800 border-amber-300";
      case "Bukti Ditolak":
        return "bg-orange-100 text-orange-800 border-orange-300";
      case "Dikonfirmasi":
        return "bg-sky-100 text-sky-800 border-sky-300";
      case "Diproses":
        return "bg-teal-100 text-teal-800 border-teal-300";
      case "Sedang Diantar":
        return "bg-purple-100 text-purple-800 border-purple-300";
      case "Selesai":
        return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "Gagal":
        return "bg-red-100 text-red-800 border-red-300";
    }
  };

  const renderPrimaryAction = (order: SharedOrder) => {
    const activeActionClass =
      "w-full py-2.5 px-3 rounded-full bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs whitespace-nowrap transition cursor-pointer shadow-2xs";

    switch (order.adminStatus) {
      case "Pesanan Masuk":
        return (
          <button
            type="button"
            onClick={() => openPaymentModal(order)}
            className={activeActionClass}
          >
            {order.metodePembayaran === "COD"
              ? "Konfirmasi COD"
              : "Cek Pesanan"}
          </button>
        );

      case "Bukti Ditolak":
        return (
          <button
            type="button"
            onClick={() => openPaymentModal(order)}
            className="w-full py-2.5 px-3 rounded-full bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 font-bold text-xs whitespace-nowrap transition cursor-pointer"
          >
            Menunggu Upload
          </button>
        );

      case "Dikonfirmasi":
        return (
          <button
            type="button"
            onClick={() =>
              handleAdvanceStatus(order, "Diproses", "Memproses Pesanan...")
            }
            className={activeActionClass}
          >
            Proses Pesanan
          </button>
        );

      case "Diproses":
        return (
          <button
            type="button"
            onClick={() =>
              handleAdvanceStatus(
                order,
                "Sedang Diantar",
                order.opsiPengiriman === "Diambil"
                  ? "Menyiapkan Pesanan..."
                  : "Mengirim Pesanan..."
              )
            }
            className={activeActionClass}
          >
            {order.opsiPengiriman === "Diambil"
              ? "Siap Diambil"
              : "Siap Diantar"}
          </button>
        );

      case "Sedang Diantar":
        return (
          <button
            type="button"
            onClick={() =>
              handleAdvanceStatus(order, "Selesai", "Menyelesaikan Pesanan...")
            }
            className={activeActionClass}
          >
            Selesaikan
          </button>
        );

      case "Selesai":
        return (
          <button
            type="button"
            disabled
            className="w-full py-2.5 px-3 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs whitespace-nowrap cursor-default"
          >
            Selesai
          </button>
        );

      case "Gagal":
        return (
          <button
            type="button"
            disabled
            className="w-full py-2.5 px-3 rounded-full bg-red-50 border border-red-200 text-red-600 font-bold text-xs whitespace-nowrap cursor-default"
          >
            Pesanan Ditolak
          </button>
        );
    }
  };

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden bg-gray-100 flex flex-col md:flex-row font-sans">
      <AdminSidebar />

      <div className="flex-1 min-w-0 md:h-full md:overflow-y-auto">
        <main className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full">
          {/* 4 Kartu Ringkasan Atas */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5">
            <button
              type="button"
              onClick={() =>
                setFilterGroup(filterGroup === "MASUK" ? "ALL" : "MASUK")
              }
              className={`bg-white rounded-2xl p-4 sm:p-5 text-left border transition cursor-pointer shadow-2xs ${
                filterGroup === "MASUK"
                  ? "border-amber-400 ring-2 ring-amber-100"
                  : "border-gray-200/80 hover:border-amber-300"
              }`}
            >
              <p className="text-xs sm:text-sm font-semibold text-gray-600 mb-2">
                Pesanan Masuk
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-amber-500">
                {countMasuk}
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setFilterGroup(filterGroup === "PROSES" ? "ALL" : "PROSES")
              }
              className={`bg-white rounded-2xl p-4 sm:p-5 text-left border transition cursor-pointer shadow-2xs ${
                filterGroup === "PROSES"
                  ? "border-teal-400 ring-2 ring-teal-100"
                  : "border-gray-200/80 hover:border-teal-300"
              }`}
            >
              <p className="text-xs sm:text-sm font-semibold text-gray-600 mb-2">
                Pesanan di Proses
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-teal-600">
                {countProses}
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setFilterGroup(filterGroup === "SELESAI" ? "ALL" : "SELESAI")
              }
              className={`bg-white rounded-2xl p-4 sm:p-5 text-left border transition cursor-pointer shadow-2xs ${
                filterGroup === "SELESAI"
                  ? "border-emerald-400 ring-2 ring-emerald-100"
                  : "border-gray-200/80 hover:border-emerald-300"
              }`}
            >
              <p className="text-xs sm:text-sm font-semibold text-gray-600 mb-2">
                Pesanan Selesai
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">
                {countSelesai}
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setFilterGroup(filterGroup === "GAGAL" ? "ALL" : "GAGAL")
              }
              className={`bg-white rounded-2xl p-4 sm:p-5 text-left border transition cursor-pointer shadow-2xs ${
                filterGroup === "GAGAL"
                  ? "border-red-400 ring-2 ring-red-100"
                  : "border-gray-200/80 hover:border-red-300"
              }`}
            >
              <p className="text-xs sm:text-sm font-semibold text-gray-600 mb-2">
                Pesanan Gagal
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-red-600">
                {countGagal}
              </p>
            </button>
          </div>

          {/* Filter Tanggal (Disamakan dengan halaman Pencatatan) */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-5">
            <div className="inline-flex items-center gap-1.5 bg-white border border-gray-200 hover:border-yellow-400 rounded-full px-3.5 py-1.5 text-xs text-gray-700 shadow-2xs transition">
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

            <span className="text-xs text-gray-500 font-medium">
              Menampilkan{" "}
              <strong className="text-gray-800">{displayedOrders.length}</strong>{" "}
              pesanan
            </span>
          </div>

          {/* Info Filter Status Aktif */}
          {filterGroup !== "ALL" && (
            <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 mb-5 text-xs">
              <span className="text-amber-800 font-medium">
                Menampilkan filter kategori terpilih ({displayedOrders.length}{" "}
                pesanan)
              </span>
              <button
                type="button"
                onClick={() => setFilterGroup("ALL")}
                className="font-bold text-amber-700 hover:underline cursor-pointer"
              >
                Tampilkan Semua
              </button>
            </div>
          )}

          {/* Grid Kartu Pesanan */}
          {displayedOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200/80 p-12 text-center shadow-2xs">
              <p className="text-sm font-semibold text-gray-600">
                Belum ada pesanan ditemukan
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Coba ubah atau reset filter tanggal di atas untuk melihat
                semua pesanan.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {displayedOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-2xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-700 font-extrabold text-base flex items-center justify-center shrink-0">
                          {order.customerName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-gray-900 leading-tight truncate">
                            {order.customerName}
                          </h3>
                          <p className="text-xs font-mono font-semibold text-gray-500 mt-0.5">
                            {order.id}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 ${getStatusBadgeStyle(
                          order.adminStatus
                        )}`}
                      >
                        {order.adminStatus === "Gagal"
                          ? "Ditolak / Gagal"
                          : order.adminStatus}
                      </span>
                    </div>

                    {order.adminStatus === "Bukti Ditolak" &&
                      order.alasanPenolakan && (
                        <div className="mb-3 rounded-xl bg-orange-50 border border-orange-200 px-3 py-2 text-[11px] text-orange-800 flex items-start gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                          <span>
                            <strong>Bukti Ditolak:</strong>{" "}
                            {order.alasanPenolakan}
                          </span>
                        </div>
                      )}

                    {order.adminStatus === "Gagal" && order.alasanGagal && (
                      <div className="mb-3 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-[11px] text-red-700 flex items-start gap-2">
                        <Ban className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                        <span>
                          <strong>Alasan Penolakan:</strong> {order.alasanGagal}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 mb-3">
                      <PaymentMethodTag method={order.metodePembayaran} />
                      <span className="px-2.5 py-0.5 rounded-md bg-gray-100 border border-gray-200/80 text-gray-700 text-[11px] font-semibold">
                        {order.opsiPengiriman}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-gray-500 pb-3 mb-3 border-b border-gray-100">
                      <span>{order.tanggal}</span>
                      <span>{order.waktu}</span>
                    </div>

                    <div className="mb-4">
                      <div className="grid grid-cols-12 text-[11px] font-semibold text-gray-400 mb-2">
                        <div className="col-span-6">Item</div>
                        <div className="col-span-2 text-center">Qty</div>
                        <div className="col-span-4 text-right">Harga</div>
                      </div>

                      <div className="space-y-1.5 text-xs text-gray-700 max-h-28 overflow-y-auto pr-1">
                        {order.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="grid grid-cols-12 items-center gap-1"
                          >
                            <div className="col-span-6 truncate font-medium text-gray-800">
                              {item.nama}
                            </div>
                            <div className="col-span-2 text-center text-gray-600">
                              {item.qty}
                            </div>
                            <div className="col-span-4 text-right font-medium text-gray-800">
                              {formatRupiah(item.harga * item.qty)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-extrabold text-gray-800 tracking-wide">
                        TOTAL
                      </span>
                      <span className="text-sm font-extrabold text-gray-900">
                        {formatRupiah(order.subtotal)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 items-center">
                      <button
                        type="button"
                        onClick={() => openDetailModal(order)}
                        className="w-full py-2.5 px-3 rounded-full border border-gray-300 hover:border-gray-400 hover:bg-gray-50 text-gray-700 font-semibold text-xs whitespace-nowrap transition cursor-pointer"
                      >
                        Details
                      </button>

                      {renderPrimaryAction(order)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* POP-UP 1: Cek Bukti Transfer / Konfirmasi COD / Tolak Pesanan */}
      {paymentModalOrder && (
        <div
          onClick={closePaymentModal}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100 relative"
          >
            <div className="h-1.5 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />

            <div className="p-6 sm:p-7">
              <button
                type="button"
                onClick={closePaymentModal}
                aria-label="Tutup"
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {paymentModalOrder.metodePembayaran === "COD" ? (
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                      <Banknote className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-gray-900">
                        Konfirmasi Pesanan COD
                      </h3>
                      <p className="text-xs text-gray-500">
                        {paymentModalOrder.id} •{" "}
                        {paymentModalOrder.customerName}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-amber-50/60 border border-amber-200/80 p-4 my-4 text-xs sm:text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Metode Pembayaran</span>
                      <span className="font-bold text-gray-900">
                        Bayar di Tempat (COD)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Opsi Pengiriman</span>
                      <span className="font-semibold text-gray-800">
                        {paymentModalOrder.opsiPengiriman}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-amber-200/70">
                      <span className="font-semibold text-gray-700">
                        Uang Tunai Ditagih
                      </span>
                      <span className="font-extrabold text-amber-600 text-base">
                        {formatRupiah(paymentModalOrder.subtotal)}
                      </span>
                    </div>
                  </div>

                  {paymentActionMode === "NONE" ? (
                    <>
                      <p className="text-xs text-gray-500 leading-relaxed mb-5">
                        Terima pesanan agar status berubah menjadi{" "}
                        <strong className="text-gray-700">Sedang Diproses</strong>
                        , atau tolak pesanan jika stok tidak tersedia.
                      </p>

                      <div className="flex gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setRejectReason("");
                            setPaymentActionMode("REJECT_ORDER");
                          }}
                          className="flex-1 py-2.5 rounded-full border border-red-300 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Tolak Pesanan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleAdvanceStatus(
                              paymentModalOrder,
                              "Dikonfirmasi",
                              "Mengonfirmasi Pesanan COD..."
                            )
                          }
                          className="flex-1 py-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-4 h-4 stroke-[2.5]" />
                          <span>Konfirmasi</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <form
                      onSubmit={handleConfirmRejectOrderFromModal}
                      className="space-y-3 pt-2 border-t border-gray-100"
                    >
                      <div>
                        <label className="block text-xs font-bold text-red-700 mb-1.5">
                          Alasan Penolakan Pesanan (Akan dilihat pembeli)
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {ALASAN_GAGAL_CEPAT.map((alasan) => (
                            <button
                              key={alasan}
                              type="button"
                              onClick={() => setRejectReason(alasan)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                                rejectReason === alasan
                                  ? "bg-red-500 text-white border-red-500"
                                  : "bg-gray-50 text-gray-600 border-gray-200 hover:border-red-300"
                              }`}
                            >
                              {alasan}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Tulis alasan penolakan pesanan..."
                          className="w-full border border-red-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-100"
                        />
                      </div>

                      <div className="flex gap-2.5">
                        <button
                          type="button"
                          onClick={() => setPaymentActionMode("NONE")}
                          className="flex-1 py-2 rounded-full border border-gray-300 text-gray-700 font-semibold text-xs hover:bg-gray-50 transition cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="flex-1 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition cursor-pointer"
                        >
                          Tolak Pesanan
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-gray-900">
                        Cek Pesanan &amp; Bukti Transfer
                      </h3>
                      <p className="text-xs text-gray-500">
                        {paymentModalOrder.id} •{" "}
                        {paymentModalOrder.metodePembayaran}
                      </p>
                    </div>
                  </div>

                  <div className="my-4 bg-gray-50 border border-gray-200 rounded-2xl p-3 flex flex-col items-center">
                    <div className="relative w-full h-56 bg-white rounded-xl border border-gray-100 overflow-hidden flex items-center justify-center">
                      {paymentModalOrder.buktiTransferUrl ? (
                        <Image
                          src={paymentModalOrder.buktiTransferUrl}
                          alt="Bukti Transfer Pembeli"
                          fill
                          unoptimized
                          className="object-contain p-2"
                        />
                      ) : (
                        <span className="text-xs text-gray-400">
                          Tidak ada lampiran bukti transfer
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-2">
                      Pengirim:{" "}
                      <strong className="text-gray-800">
                        {paymentModalOrder.customerName}
                      </strong>
                    </p>
                  </div>

                  <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 px-4 py-3 mb-4 flex items-center justify-between text-xs sm:text-sm">
                    <span className="text-gray-600 font-medium">
                      Total Tagihan
                    </span>
                    <span className="font-extrabold text-amber-600 text-base">
                      {formatRupiah(paymentModalOrder.subtotal)}
                    </span>
                  </div>

                  {paymentActionMode === "NONE" && (
                    <div className="space-y-2.5">
                      <div className="flex gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setRejectReason("");
                            setPaymentActionMode("REJECT_PROOF");
                          }}
                          className="flex-1 py-2.5 rounded-full border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Tolak Bukti</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleAdvanceStatus(
                              paymentModalOrder,
                              "Dikonfirmasi",
                              "Mengonfirmasi Pembayaran..."
                            )
                          }
                          className="flex-1 py-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-4 h-4 stroke-[2.5]" />
                          <span>Konfirmasi</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setRejectReason("");
                          setPaymentActionMode("REJECT_ORDER");
                        }}
                        className="w-full py-2.5 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Tolak Pesanan</span>
                      </button>
                    </div>
                  )}

                  {paymentActionMode === "REJECT_PROOF" && (
                    <form
                      onSubmit={handleConfirmRejectProof}
                      className="space-y-3 pt-2 border-t border-gray-100"
                    >
                      <div>
                        <label className="block text-xs font-bold text-orange-700 mb-1.5">
                          Alasan Penolakan Bukti (Pembeli diminta upload ulang)
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {ALASAN_TOLAK_CEPAT.map((alasan) => (
                            <button
                              key={alasan}
                              type="button"
                              onClick={() => setRejectReason(alasan)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                                rejectReason === alasan
                                  ? "bg-orange-500 text-white border-orange-500"
                                  : "bg-gray-50 text-gray-600 border-gray-200 hover:border-orange-300"
                              }`}
                            >
                              {alasan}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Tulis alasan penolakan bukti transfer..."
                          className="w-full border border-orange-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-100"
                        />
                      </div>

                      <div className="flex gap-2.5">
                        <button
                          type="button"
                          onClick={() => setPaymentActionMode("NONE")}
                          className="flex-1 py-2 rounded-full border border-gray-300 text-gray-700 font-semibold text-xs hover:bg-gray-50 transition cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="flex-1 py-2 rounded-full bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs transition cursor-pointer"
                        >
                          Tolak Bukti
                        </button>
                      </div>
                    </form>
                  )}

                  {paymentActionMode === "REJECT_ORDER" && (
                    <form
                      onSubmit={handleConfirmRejectOrderFromModal}
                      className="space-y-3 pt-2 border-t border-gray-100"
                    >
                      <div>
                        <label className="block text-xs font-bold text-red-700 mb-1.5">
                          Alasan Penolakan Pesanan (Pesanan akan dibatalkan)
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {ALASAN_GAGAL_CEPAT.map((alasan) => (
                            <button
                              key={alasan}
                              type="button"
                              onClick={() => setRejectReason(alasan)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                                rejectReason === alasan
                                  ? "bg-red-500 text-white border-red-500"
                                  : "bg-gray-50 text-gray-600 border-gray-200 hover:border-red-300"
                              }`}
                            >
                              {alasan}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Tulis alasan penolakan pesanan..."
                          className="w-full border border-red-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-100"
                        />
                      </div>

                      <div className="flex gap-2.5">
                        <button
                          type="button"
                          onClick={() => setPaymentActionMode("NONE")}
                          className="flex-1 py-2 rounded-full border border-gray-300 text-gray-700 font-semibold text-xs hover:bg-gray-50 transition cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="flex-1 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition cursor-pointer"
                        >
                          Tolak Pesanan
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* POP-UP 2: Details Pesanan Lengkap + Opsi Tolak / Batalkan Pesanan */}
      {detailOrder && (
        <div
          onClick={closeDetailModal}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100 relative"
          >
            <div className="h-1.5 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />
            <div className="p-6">
              <button
                type="button"
                onClick={closeDetailModal}
                aria-label="Tutup"
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-base font-bold text-gray-900">
                  Detail {detailOrder.id}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeStyle(
                    detailOrder.adminStatus
                  )}`}
                >
                  {detailOrder.adminStatus === "Gagal"
                    ? "Ditolak / Gagal"
                    : detailOrder.adminStatus}
                </span>
              </div>
              <p className="text-xs text-gray-400 mb-4">
                {detailOrder.tanggal} • {detailOrder.waktu}
              </p>

              <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-3.5 mb-4 space-y-2">
                {detailOrder.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between text-xs sm:text-sm"
                  >
                    <span className="text-gray-800 font-medium">
                      {item.nama}{" "}
                      <span className="text-gray-500">x{item.qty}</span>
                    </span>
                    <span className="font-bold text-gray-900">
                      {formatRupiah(item.harga * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 text-xs text-gray-600 mb-5">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-gray-800">
                      {detailOrder.customerName} ({detailOrder.customerPhone})
                    </p>
                    <p className="leading-relaxed mt-0.5">
                      {detailOrder.alamat}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-gray-500 shrink-0" />
                  <span>
                    Pengiriman:{" "}
                    <strong className="text-gray-800">
                      {detailOrder.opsiPengiriman}
                    </strong>{" "}
                    - Pembayaran:{" "}
                    <strong className="text-gray-800">
                      {detailOrder.metodePembayaran}
                    </strong>
                  </span>
                </div>
              </div>

              {detailOrder.adminStatus === "Gagal" && detailOrder.alasanGagal && (
                <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                  <strong>Alasan Penolakan:</strong> {detailOrder.alasanGagal}
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-gray-100 mb-5 text-sm">
                <span className="font-bold text-gray-800">Total Tagihan</span>
                <span className="font-extrabold text-amber-600 text-base">
                  {formatRupiah(detailOrder.subtotal)}
                </span>
              </div>

              {!["Selesai", "Gagal"].includes(detailOrder.adminStatus) && (
                <div className="mb-3">
                  {!isFailingMode ? (
                    <button
                      type="button"
                      onClick={() => setIsFailingMode(true)}
                      className="w-full py-2.5 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Tolak / Batalkan Pesanan</span>
                    </button>
                  ) : (
                    <form
                      onSubmit={handleConfirmFailOrder}
                      className="rounded-2xl bg-red-50/70 border border-red-200 p-3.5 space-y-2.5"
                    >
                      <label className="block text-xs font-bold text-red-700">
                        Alasan Penolakan Pesanan
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {ALASAN_GAGAL_CEPAT.map((alasan) => (
                          <button
                            key={alasan}
                            type="button"
                            onClick={() => setFailReason(alasan)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                              failReason === alasan
                                ? "bg-red-500 text-white border-red-500"
                                : "bg-white text-gray-600 border-gray-200 hover:border-red-300"
                            }`}
                          >
                            {alasan}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={failReason}
                        onChange={(e) => setFailReason(e.target.value)}
                        placeholder="Tulis alasan pesanan ditolak / dibatalkan..."
                        className="w-full bg-white border border-red-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-100"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setIsFailingMode(false)}
                          className="flex-1 py-2 rounded-full bg-white border border-gray-300 text-gray-700 font-semibold text-xs hover:bg-gray-50 transition cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="flex-1 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition cursor-pointer"
                        >
                          Tolak Pesanan
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={closeDetailModal}
                className="w-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-sm py-2.5 rounded-full transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <LoadingPopup
        isOpen={isLoading}
        title={loadingMsg.title}
        subtitle={loadingMsg.subtitle}
      />
    </div>
  );
}