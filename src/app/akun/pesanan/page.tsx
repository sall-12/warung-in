"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ClipboardList,
  MapPin,
  Truck,
  Banknote,
  QrCode,
  Building2,
  AlertTriangle,
  Ban,
  Check,
  Upload,
  X,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import LoadingPopup from "@/components/LoadingPopup";
import {
  SharedOrder,
  BuyerOrderStatus,
  getStoredOrders,
  getServerOrdersSnapshot,
  subscribeOrders,
  initOrdersSync,
  reuploadOrderProof,
  confirmOrderReceived,
  cancelOrderByBuyer,
} from "@/lib/orderStore";

type FilterTab = "ALL" | "MENUNGGU" | "PROSES" | "DIKIRIM" | "SELESAI" | "GAGAL";

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: "ALL", label: "Semua" },
  { key: "MENUNGGU", label: "Menunggu" },
  { key: "PROSES", label: "Diproses" },
  { key: "DIKIRIM", label: "Dikirim" },
  { key: "SELESAI", label: "Selesai" },
  { key: "GAGAL", label: "Gagal" },
];

const ALASAN_BATAL_PEMBELI = [
  "Ingin mengubah alamat / detail pesanan",
  "Salah pilih metode pembayaran",
  "Ingin menambah atau mengurangi produk",
  "Berubah pikiran",
];

async function uploadReuploadProofFile(
  file: File,
  orderId: string
): Promise<string> {
  const ext = file.name.split(".").pop() || "jpg";
  const filePath = `bukti-tf/${orderId.toLowerCase()}-reupload.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from("produk")
    .upload(filePath, file, { upsert: true });

  if (uploadErr) {
    throw new Error(
      "Gagal mengunggah ulang bukti transfer: " + uploadErr.message
    );
  }

  const { data } = supabase.storage.from("produk").getPublicUrl(filePath);
  return data.publicUrl;
}

export default function AkunPesananPage() {
  const router = useRouter();
  const orders = useSyncExternalStore(
    subscribeOrders,
    getStoredOrders,
    getServerOrdersSnapshot
  );

  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<FilterTab>("ALL");
  const [selectedOrder, setSelectedOrder] = useState<SharedOrder | null>(null);

  // State Modal Batalkan Pesanan oleh Pembeli
  const [cancelTargetOrder, setCancelTargetOrder] =
    useState<SharedOrder | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState({
    title: "Memproses...",
    subtitle: "Mohon tunggu sebentar.",
  });

  useEffect(() => {
    let isMounted = true;

    const verifyAuth = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted) return;

      if (!user) {
        router.replace("/login?redirect=/akun/pesanan");
        return;
      }

      setIsAuthChecked(true);
      initOrdersSync("user");
    };

    verifyAuth();

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (!isAuthChecked) {
    return null;
  }

  const formatRupiah = (angka: number) => "Rp" + angka.toLocaleString("id-ID");

  const canBuyerCancel = (order: SharedOrder) =>
    ["Pesanan Masuk", "Bukti Ditolak"].includes(order.adminStatus);

  const openCancelModal = (order: SharedOrder) => {
    setSelectedOrder(null);
    setCancelReason("");
    setCancelTargetOrder(order);
  };

  const closeCancelModal = () => {
    setCancelReason("");
    setCancelTargetOrder(null);
  };

  const filteredOrders = orders.filter((order) => {
    if (activeTab === "MENUNGGU") {
      return ["Menunggu Konfirmasi", "Bukti Ditolak"].includes(
        order.buyerStatus
      );
    }
    if (activeTab === "PROSES") {
      return order.buyerStatus === "Sedang Diproses";
    }
    if (activeTab === "DIKIRIM") {
      return ["Sedang Diantar", "Siap Diambil"].includes(order.buyerStatus);
    }
    if (activeTab === "SELESAI") {
      return order.buyerStatus === "Selesai";
    }
    if (activeTab === "GAGAL") {
      return order.buyerStatus === "Gagal";
    }
    return true;
  });

  const getBuyerBadgeStyle = (status: BuyerOrderStatus) => {
    switch (status) {
      case "Menunggu Konfirmasi":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Bukti Ditolak":
        return "bg-orange-50 text-orange-700 border-orange-200";
      case "Sedang Diproses":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "Sedang Diantar":
      case "Siap Diambil":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "Selesai":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Gagal":
        return "bg-red-50 text-red-700 border-red-200";
    }
  };

  const renderPaymentTag = (method: SharedOrder["metodePembayaran"]) => {
    const icon =
      method === "COD" ? (
        <Banknote className="w-3 h-3 text-gray-500" />
      ) : method === "QRIS" ? (
        <QrCode className="w-3 h-3 text-gray-500" />
      ) : (
        <Building2 className="w-3 h-3 text-gray-500" />
      );

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-700 border border-gray-200/80 text-[11px] font-semibold">
        {icon}
        <span>{method}</span>
      </span>
    );
  };

  const handleReuploadProof = async (
    order: SharedOrder,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setLoadingMsg({
      title: "Mengunggah Bukti Baru...",
      subtitle: `Mengirim ulang bukti pembayaran untuk ${order.id}.`,
    });
    setIsLoading(true);

    try {
      const proofUrl = await uploadReuploadProofFile(file, order.id);
      await reuploadOrderProof(order.id, proofUrl);
      if (selectedOrder?.id === order.id) {
        setSelectedOrder(null);
      }
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Gagal mengunggah ulang bukti pembayaran."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmReceived = async (order: SharedOrder) => {
    setLoadingMsg({
      title: "Menyelesaikan Pesanan...",
      subtitle: `Mengonfirmasi ${order.id} telah diterima.`,
    });
    setIsLoading(true);
    try {
      await confirmOrderReceived(order.id);
      if (selectedOrder?.id === order.id) {
        setSelectedOrder(null);
      }
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Gagal mengonfirmasi pesanan diterima."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmBuyerCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTargetOrder) return;

    const targetOrder = cancelTargetOrder;
    const reasonText = cancelReason;

    closeCancelModal();
    setLoadingMsg({
      title: "Membatalkan Pesanan...",
      subtitle: `Pesanan ${targetOrder.id} sedang dibatalkan.`,
    });
    setIsLoading(true);

    try {
      await cancelOrderByBuyer(targetOrder.id, reasonText);
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Gagal membatalkan pesanan."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gray-100 min-h-[calc(100vh-64px)] pb-24 font-sans">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 md:px-10 pt-4 sm:pt-6">
        {/* Tombol Kembali */}
        <div className="mb-3.5">
          <Link
            href="/akun"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-600 hover:text-amber-600 transition group"
          >
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-2xs transition">
              <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-amber-600" />
            </span>
            <span>Kembali ke Akun</span>
          </Link>
        </div>

        {/* Judul Halaman */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-amber-500" />
            <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 tracking-tight">
              Pesanan Saya
            </h1>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-700 text-xs font-bold">
            {orders.length} Transaksi
          </span>
        </div>

        {/* Tab Filter Status */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-4 no-scrollbar">
          {FILTER_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                  isActive
                    ? "bg-yellow-400 border-yellow-400 text-white shadow-2xs"
                    : "bg-white border-gray-200 text-gray-600 hover:border-yellow-300"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Daftar Pesanan */}
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200/80 p-10 sm:p-14 text-center flex flex-col items-center shadow-2xs">
            <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mb-3">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h2 className="text-base font-bold text-gray-900 mb-1">
              Belum Ada Pesanan
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 max-w-xs mb-5 leading-relaxed">
              Pesanan yang kamu buat dari halaman checkout akan langsung muncul
              di sini.
            </p>
            <Link
              href="/"
              className="px-6 py-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm transition"
            >
              Belanja Sekarang
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-gray-200/80 p-4 sm:p-5 shadow-2xs space-y-3.5"
              >
                {/* Header Kartu: TRX-XXXXX & Status */}
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-gray-100">
                  <div>
                    <p className="text-sm font-extrabold text-gray-900">
                      {order.id}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      {order.tanggal} • {order.waktu}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 ${getBuyerBadgeStyle(
                      order.buyerStatus
                    )}`}
                  >
                    {order.buyerStatus}
                  </span>
                </div>

                {/* Banner Jika Bukti Transfer Ditolak */}
                {order.adminStatus === "Bukti Ditolak" && (
                  <div className="rounded-xl bg-orange-50 border border-orange-200 p-3 text-xs text-orange-800 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Bukti Pembayaran Ditolak</p>
                        {order.alasanPenolakan && (
                          <p className="mt-0.5">{order.alasanPenolakan}</p>
                        )}
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs transition cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Ulang Bukti</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleReuploadProof(order, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}

                {/* Banner Jika Pesanan Gagal / Dibatalkan */}
                {order.adminStatus === "Gagal" && order.alasanGagal && (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-start gap-2">
                    <Ban className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <span>
                      <strong>Pesanan Dibatalkan:</strong> {order.alasanGagal}
                    </span>
                  </div>
                )}

                {/* Tag Metode Pembayaran & Pengiriman */}
                <div className="flex items-center gap-2">
                  {renderPaymentTag(order.metodePembayaran)}
                  <span className="px-2.5 py-0.5 rounded-md bg-gray-100 border border-gray-200/80 text-gray-700 text-[11px] font-semibold">
                    {order.opsiPengiriman}
                  </span>
                </div>

                {/* Daftar Produk */}
                <div className="space-y-1.5 text-xs sm:text-sm">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="text-gray-800 font-medium truncate">
                        {item.nama}{" "}
                        <span className="text-gray-400">x{item.qty}</span>
                      </span>
                      <span className="font-semibold text-gray-900 shrink-0">
                        {formatRupiah(item.harga * item.qty)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Footer Total & Tombol Aksi */}
                <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] text-gray-500 block">
                      Total Pembayaran
                    </span>
                    <span className="text-sm sm:text-base font-extrabold text-amber-600">
                      {formatRupiah(order.subtotal)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {canBuyerCancel(order) && (
                      <button
                        type="button"
                        onClick={() => openCancelModal(order)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs whitespace-nowrap transition cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Batalkan Pesanan</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="px-4 py-2 rounded-full border border-gray-300 hover:border-gray-400 hover:bg-gray-50 text-gray-700 font-semibold text-xs whitespace-nowrap transition cursor-pointer"
                    >
                      Detail Pesanan
                    </button>

                    {order.adminStatus === "Sedang Diantar" && (
                      <button
                        type="button"
                        onClick={() => handleConfirmReceived(order)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs whitespace-nowrap transition cursor-pointer shadow-2xs"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Pesanan Diterima</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal Detail Pesanan */}
      {selectedOrder && (
        <div
          onClick={() => setSelectedOrder(null)}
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
                onClick={() => setSelectedOrder(null)}
                aria-label="Tutup"
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-base font-bold text-gray-900">
                  {selectedOrder.id}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getBuyerBadgeStyle(
                    selectedOrder.buyerStatus
                  )}`}
                >
                  {selectedOrder.buyerStatus}
                </span>
              </div>
              <p className="text-xs text-gray-400 mb-4">
                {selectedOrder.tanggal} • {selectedOrder.waktu}
              </p>

              <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-3.5 mb-4 space-y-2">
                {selectedOrder.items.map((item, idx) => (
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

              <div className="space-y-2.5 text-xs text-gray-600 mb-4">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-gray-800">
                      {selectedOrder.customerName} (
                      {selectedOrder.customerPhone})
                    </p>
                    <p className="leading-relaxed mt-0.5">
                      {selectedOrder.alamat}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-gray-500 shrink-0" />
                  <span>
                    Pengiriman:{" "}
                    <strong className="text-gray-800">
                      {selectedOrder.opsiPengiriman}
                    </strong>{" "}
                    - Pembayaran:{" "}
                    <strong className="text-gray-800">
                      {selectedOrder.metodePembayaran}
                    </strong>
                  </span>
                </div>
              </div>

              {selectedOrder.metodePembayaran !== "COD" &&
                selectedOrder.buktiTransferUrl && (
                  <div className="mb-4 bg-gray-50 border border-gray-200 rounded-2xl p-3">
                    <p className="text-[11px] font-semibold text-gray-500 mb-2">
                      Bukti Pembayaran ({selectedOrder.metodePembayaran})
                    </p>
                    <div className="relative w-full h-44 bg-white rounded-xl border border-gray-100 overflow-hidden">
                      <Image
                        src={selectedOrder.buktiTransferUrl}
                        alt="Bukti Transfer"
                        fill
                        unoptimized
                        className="object-contain p-2"
                      />
                    </div>
                  </div>
                )}

              <div className="flex items-center justify-between pt-3 border-t border-gray-100 mb-5 text-sm">
                <span className="font-bold text-gray-800">Total Tagihan</span>
                <span className="font-extrabold text-amber-600 text-base">
                  {formatRupiah(selectedOrder.subtotal)}
                </span>
              </div>

              {canBuyerCancel(selectedOrder) && (
                <button
                  type="button"
                  onClick={() => openCancelModal(selectedOrder)}
                  className="w-full mb-2.5 py-2.5 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Batalkan Pesanan</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-sm py-2.5 rounded-full transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Batalkan Pesanan oleh Pembeli */}
      {cancelTargetOrder && (
        <div
          onClick={closeCancelModal}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100 relative"
          >
            <div className="h-1.5 bg-gradient-to-r from-red-400 via-orange-400 to-amber-400" />
            <div className="p-6">
              <button
                type="button"
                onClick={closeCancelModal}
                aria-label="Tutup"
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    Batalkan Pesanan {cancelTargetOrder.id}?
                  </h3>
                  <p className="text-xs text-gray-500">
                    Total {formatRupiah(cancelTargetOrder.subtotal)} •{" "}
                    {cancelTargetOrder.metodePembayaran}
                  </p>
                </div>
              </div>

              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                Pesanan yang sudah dibatalkan tidak dapat dikembalikan. Pilih
                atau tulis alasan pembatalan di bawah ini:
              </p>

              <form onSubmit={handleConfirmBuyerCancel} className="space-y-3.5">
                <div className="flex flex-wrap gap-1.5">
                  {ALASAN_BATAL_PEMBELI.map((alasan) => (
                    <button
                      key={alasan}
                      type="button"
                      onClick={() => setCancelReason(alasan)}
                      className={`px-3 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                        cancelReason === alasan
                          ? "bg-red-500 text-white border-red-500"
                          : "bg-gray-50 text-gray-600 border-gray-200 hover:border-red-300"
                      }`}
                    >
                      {alasan}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Alasan Pembatalan
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Tulis alasan pembatalan pesanan..."
                    className="w-full border border-gray-300 focus:border-red-400 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-100"
                  />
                </div>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={closeCancelModal}
                    className="flex-1 py-2.5 rounded-full border border-gray-300 text-gray-700 font-semibold text-xs sm:text-sm hover:bg-gray-50 transition cursor-pointer"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm transition cursor-pointer"
                  >
                    Ya, Batalkan
                  </button>
                </div>
              </form>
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