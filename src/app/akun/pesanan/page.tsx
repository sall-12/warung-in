"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Package,
  AlertTriangle,
  Upload,
  MapPin,
  Truck,
  Receipt,
  Banknote,
  QrCode,
  Building2,
  X,
  CheckCircle2,
  Ban,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import LoadingPopup from "@/components/LoadingPopup";
import {
  SharedOrder,
  BuyerOrderStatus,
  getStoredOrders,
  getServerOrdersSnapshot,
  subscribeOrders,
  reuploadOrderProof,
} from "@/lib/orderStore";

const STATUS_TABS: ("SEMUA" | BuyerOrderStatus)[] = [
  "SEMUA",
  "Menunggu Konfirmasi",
  "Sedang Diproses",
  "Sedang Diantar",
  "Selesai",
  "Gagal",
];

export default function PesananSayaPage() {
  const router = useRouter();
  const orders = useSyncExternalStore(
    subscribeOrders,
    getStoredOrders,
    getServerOrdersSnapshot
  );

  const [selectedTab, setSelectedTab] = useState<"SEMUA" | BuyerOrderStatus>(
    "SEMUA"
  );
  const [detailOrder, setDetailOrder] = useState<SharedOrder | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const verifyBuyer = async () => {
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

      if (isMounted && profile?.role === "admin") {
        router.replace("/admin");
      }
    };

    verifyBuyer();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const formatRupiah = (angka: number) => "Rp" + angka.toLocaleString("id-ID");

  const filteredOrders = orders.filter((order) =>
    selectedTab === "SEMUA" ? true : order.buyerStatus === selectedTab
  );

  const getBuyerBadgeStyle = (status: BuyerOrderStatus) => {
    switch (status) {
      case "Menunggu Konfirmasi":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "Bukti Ditolak":
        return "bg-orange-50 text-orange-700 border-orange-200";
      case "Sedang Diproses":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "Sedang Diantar":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "Selesai":
        return "bg-[#b6ddb9]/55 text-emerald-900 border-emerald-200";
      case "Gagal":
        return "bg-red-100 text-red-700 border-red-200";
    }
  };

  const getPaymentIcon = (method: SharedOrder["metodePembayaran"]) => {
    if (method === "COD") return <Banknote className="w-3.5 h-3.5" />;
    if (method === "QRIS") return <QrCode className="w-3.5 h-3.5" />;
    return <Building2 className="w-3.5 h-3.5" />;
  };

  const handleReuploadProof = async (
    orderId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);

    try {
      const fileExt = file.name.split(".").pop() || "jpg";
      const safeOrderId = orderId.replace(/[^a-zA-Z0-9_-]/g, "");
      const filePath = `bukti-tf/${safeOrderId}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("produk")
        .upload(filePath, file, { upsert: true });

      let finalUrl = "";
      if (!uploadError) {
        const { data } = supabase.storage.from("produk").getPublicUrl(filePath);
        finalUrl = data.publicUrl;
      } else {
        finalUrl = URL.createObjectURL(file);
      }

      reuploadOrderProof(orderId, finalUrl);
      setToastMsg("Bukti transfer baru berhasil dikirim ke admin.");
      setTimeout(() => setToastMsg(null), 3000);
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="bg-gray-100 min-h-[calc(100vh-80px)] py-6 md:py-8 font-sans">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 md:px-10">
        {toastMsg && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-gray-900 text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-2xl shadow-lg">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Tombol Kembali */}
        <div className="mb-5">
          <Link
            href="/akun"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-yellow-600 transition group"
          >
            <span className="w-7 h-7 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-2xs transition">
              <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-yellow-600" />
            </span>
            Kembali ke Akun
          </Link>
        </div>

        {/* Header & Tab Filter Status */}
        <div className="mb-5">
          <h1 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
            Pesanan Saya
          </h1>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {STATUS_TABS.map((tab) => {
              const active = selectedTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSelectedTab(tab)}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer shrink-0 ${
                    active
                      ? "bg-yellow-400 border-yellow-400 text-white shadow-2xs"
                      : "bg-white border-gray-200 text-gray-600 hover:border-yellow-300"
                  }`}
                >
                  {tab === "SEMUA" ? "Semua Pesanan" : tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* Daftar Kartu Pesanan */}
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200/80 p-12 text-center flex flex-col items-center">
            <Package className="w-10 h-10 text-gray-300 mb-2" />
            <p className="text-sm font-semibold text-gray-700">
              Belum ada pesanan
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Pesanan Anda pada kategori ini akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-2xs"
              >
                {/* Header Kartu */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-gray-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">
                        {order.id}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 text-[11px] font-semibold">
                        {getPaymentIcon(order.metodePembayaran)}
                        {order.metodePembayaran}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {order.tanggal} • {order.waktu}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${getBuyerBadgeStyle(
                      order.buyerStatus
                    )}`}
                  >
                    {order.buyerStatus}
                  </span>
                </div>

                {/* Daftar Item */}
                <div className="space-y-1.5 text-xs sm:text-sm mb-3">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-gray-700"
                    >
                      <span>
                        {item.nama}{" "}
                        <span className="text-gray-400">x{item.qty}</span>
                      </span>
                      <span className="font-semibold text-gray-900">
                        {formatRupiah(item.harga * item.qty)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Kotak Peringatan & Upload Ulang Jika Bukti Ditolak */}
                {order.adminStatus === "Bukti Ditolak" && (
                  <div className="my-3.5 rounded-xl bg-orange-50 border border-orange-200 p-4 space-y-3">
                    <div className="flex items-start gap-2.5 text-xs text-orange-800">
                      <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">
                          Bukti Transfer Ditolak Admin
                        </p>
                        <p className="mt-0.5 leading-relaxed">
                          {order.alasanPenolakan ||
                            "Foto bukti transfer kurang jelas. Silakan unggah ulang foto yang terbaca."}
                        </p>
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs transition cursor-pointer shadow-2xs">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Ulang Bukti Transfer</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleReuploadProof(order.id, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}

                {/* Kotak Info Jika Pesanan Gagal */}
                {order.adminStatus === "Gagal" && (
                  <div className="my-3.5 rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-2.5 text-xs text-red-700">
                    <Ban className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Pesanan Gagal / Dibatalkan</p>
                      <p className="mt-0.5 leading-relaxed">
                        {order.alasanGagal ||
                          "Pesanan tidak dapat diproses oleh warung."}
                      </p>
                    </div>
                  </div>
                )}

                {/* Footer Total & Tombol Detail */}
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-[11px] text-gray-400">
                      Total Belanja
                    </span>
                    <span className="text-sm sm:text-base font-extrabold text-amber-600">
                      {formatRupiah(order.subtotal)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailOrder(order)}
                    className="px-4 py-2 rounded-full border border-gray-300 hover:border-yellow-400 hover:bg-yellow-50/50 text-gray-700 font-semibold text-xs transition cursor-pointer"
                  >
                    Lihat Detail
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal Detail Pesanan */}
      {detailOrder && (
        <div
          onClick={() => setDetailOrder(null)}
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
                onClick={() => setDetailOrder(null)}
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
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getBuyerBadgeStyle(
                    detailOrder.buyerStatus
                  )}`}
                >
                  {detailOrder.buyerStatus}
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

              <div className="space-y-2.5 text-xs text-gray-600 mb-4">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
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
                  <Truck className="w-4 h-4 text-amber-600 shrink-0" />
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
                  <strong>Alasan Gagal:</strong> {detailOrder.alasanGagal}
                </div>
              )}

              {detailOrder.buktiTransferUrl &&
                detailOrder.metodePembayaran !== "COD" && (
                  <div className="mb-4 bg-gray-50 border border-gray-200 rounded-2xl p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 mb-2">
                      <Receipt className="w-3.5 h-3.5 text-amber-600" />
                      <span>Bukti Transfer Terkirim</span>
                    </div>
                    <div className="relative w-full h-44 bg-white rounded-xl border border-gray-100 overflow-hidden">
                      <Image
                        src={detailOrder.buktiTransferUrl}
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
                  {formatRupiah(detailOrder.subtotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="w-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-sm py-2.5 rounded-full transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <LoadingPopup
        isOpen={isUploading}
        title="Mengunggah Bukti..."
        subtitle="Sedang mengirim ulang foto bukti transfer Anda."
      />
    </div>
  );
}