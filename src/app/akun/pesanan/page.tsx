"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ChevronLeft,
  X,
  Package,
  MapPin,
  CreditCard,
  ClipboardList,
} from "lucide-react";
import {
  getStoredOrders,
  getServerOrdersSnapshot,
  subscribeOrders,
  mapAdminToBuyerStatus,
} from "@/lib/orderStore";

type OrderStatus =
  | "Menunggu Konfirmasi"
  | "Sedang Diproses"
  | "Pesanan Siap"
  | "Selesai";

interface OrderItemProduct {
  nama: string;
  qty: number;
  harga: number;
  gambar: string;
}

interface Order {
  id: string;
  status: OrderStatus;
  tanggal: string;
  metodePembayaran: string;
  opsiPengiriman: string;
  alamat: string;
  items: OrderItemProduct[];
  subtotal: number;
}

const STATUS_TABS: ("Semua" | OrderStatus)[] = [
  "Semua",
  "Menunggu Konfirmasi",
  "Sedang Diproses",
  "Pesanan Siap",
  "Selesai",
];

export default function PesananSayaPage() {
  const sharedOrders = useSyncExternalStore(
    subscribeOrders,
    getStoredOrders,
    getServerOrdersSnapshot
  );

  const [selectedStatus, setSelectedStatus] = useState<"Semua" | OrderStatus>(
    "Semua"
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const orders: Order[] = sharedOrders.map((item) => ({
    id: item.id,
    status: mapAdminToBuyerStatus(item.adminStatus),
    tanggal: `${item.tanggal}, ${item.waktu}`,
    metodePembayaran: item.metodePembayaran,
    opsiPengiriman: item.opsiPengiriman,
    alamat: `${item.customerName} ${item.customerPhone} — ${item.alamat}`,
    items: item.items.map((p) => ({
      nama: p.nama,
      qty: p.qty,
      harga: p.harga,
      gambar: p.gambar || "",
    })),
    subtotal: item.subtotal,
  }));

  const formatRupiah = (angka: number) => "Rp" + angka.toLocaleString("id-ID");

  const filteredOrders =
    selectedStatus === "Semua"
      ? orders
      : orders.filter((order) => order.status === selectedStatus);

  const selectedOrder =
    orders.find((order) => order.id === selectedOrderId) || null;

  const getStatusBadgeStyle = (status: OrderStatus) => {
    switch (status) {
      case "Menunggu Konfirmasi":
        return "border-amber-200 bg-amber-50 text-amber-700";
      case "Sedang Diproses":
        return "border-yellow-300 bg-yellow-100/80 text-amber-800";
      case "Pesanan Siap":
        return "border-blue-200 bg-blue-50 text-blue-700";
      case "Selesai":
        return "border-emerald-200 bg-[#b6ddb9]/45 text-emerald-800";
    }
  };

  return (
    <div className="bg-gray-100 min-h-screen py-6 md:py-10 font-sans">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Header: Tombol Kembali & Judul Pesanan Saya Sejajar */}
        <div className="relative flex items-center justify-center md:justify-start md:gap-4 mb-5 md:mb-6 min-h-[28px]">
          <Link
            href="/akun"
            className="absolute left-0 md:static inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-amber-600 transition cursor-pointer group"
          >
            <span className="w-7 h-7 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-2xs transition">
              <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-amber-600" />
            </span>
            
          </Link>

          <span className="hidden md:block h-5 w-px bg-gray-300" />

          <h1 className="text-lg md:text-xl font-bold text-gray-900 text-center md:text-left">
            Pesanan Saya
          </h1>
        </div>

        {/* Kartu Utama Lebar Penuh */}
        <div className="bg-white rounded-2xl border border-gray-200/80 border-t-4 border-t-yellow-400 shadow-xs overflow-hidden min-h-[420px]">
          {/* Header Kartu dengan Gradien Krem-Hijau Tipis */}
          <div className="bg-gradient-to-r from-amber-50/70 via-yellow-50/40 to-emerald-50/40 px-5 sm:px-8 py-5 border-b border-amber-100/80 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-yellow-100 text-amber-600 flex items-center justify-center shrink-0">
                <ClipboardList className="w-4 h-4" />
              </div>
              <h2 className="text-base md:text-lg font-bold text-gray-900">
                Daftar Pesanan
              </h2>
            </div>

            {/* Baris Filter Status */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4">
              <span className="text-xs sm:text-sm font-semibold text-gray-700 shrink-0">
                Status
              </span>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {STATUS_TABS.map((status) => {
                  const isActive = selectedStatus === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setSelectedStatus(status)}
                      className={`px-4 py-1.5 rounded-full text-xs border transition shrink-0 cursor-pointer ${
                        isActive
                          ? "bg-yellow-400 border-yellow-400 text-white font-bold shadow-2xs"
                          : "bg-white border-gray-200 text-gray-600 hover:border-yellow-400 hover:text-amber-700 font-medium"
                      }`}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Kontainer Daftar Pesanan */}
          <div className="p-5 sm:p-8">
            {filteredOrders.length === 0 ? (
              <div className="border border-dashed border-amber-200 bg-amber-50/20 rounded-xl h-[280px] flex flex-col items-center justify-center text-center px-4">
                <Package className="w-10 h-10 mb-2 text-amber-300" />
                <p className="text-xs sm:text-sm font-medium text-gray-500">
                  Belum ada pesanan dengan status &quot;{selectedStatus}&quot;.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const firstItem = order.items[0];
                  const extraItemsCount = order.items.length - 1;

                  return (
                    <div
                      key={order.id}
                      className="rounded-xl border border-amber-200/60 hover:border-yellow-400 bg-amber-50/15 hover:bg-amber-50/35 p-4 sm:p-5 transition"
                    >
                      {/* Baris Atas: OrderID & Badge Status */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 mb-3.5 border-b border-amber-100/80">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs sm:text-sm font-bold text-gray-900">
                            {order.id}
                          </span>
                          <span className="text-gray-300 hidden sm:inline">
                            |
                          </span>
                          <span className="text-[11px] sm:text-xs text-gray-500 hidden sm:inline">
                            {order.tanggal}
                          </span>
                        </div>

                        <span
                          className={`px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold border ${getStatusBadgeStyle(
                            order.status
                          )}`}
                        >
                          {order.status}
                        </span>
                      </div>

                      {/* Baris Bawah: Produk, Tombol Detail & Subtotal */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 sm:gap-4">
                          <div className="w-16 h-16 sm:w-20 sm:h-20 border border-amber-100 rounded-xl bg-gradient-to-b from-amber-50/70 to-gray-50 flex items-center justify-center relative overflow-hidden shrink-0">
                            {firstItem?.gambar ? (
                              <Image
                                src={
                                  firstItem.gambar.startsWith("/")
                                    ? firstItem.gambar
                                    : `/${firstItem.gambar}`
                                }
                                alt={firstItem.nama}
                                fill
                                className="object-contain p-1.5"
                              />
                            ) : (
                              <span className="text-[10px] text-gray-300">
                                No Image
                              </span>
                            )}
                          </div>

                          <div>
                            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                              <span className="font-semibold text-gray-900">
                                {firstItem?.nama}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold">
                                x{firstItem?.qty}
                              </span>
                            </div>

                            {extraItemsCount > 0 && (
                              <p className="text-[11px] text-gray-500 mt-1">
                                +{extraItemsCount} produk lainnya
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Kanan Bawah: Tombol Detail & Subtotal */}
                        <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-amber-100/80">
                          <div className="flex items-center gap-2 text-xs sm:text-sm">
                            <span className="text-gray-600 font-medium">
                              Subtotal:
                            </span>
                            <span className="font-extrabold text-amber-600 text-sm sm:text-base">
                              {formatRupiah(order.subtotal)}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(order.id)}
                            className="px-6 py-2 rounded-full bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs sm:text-sm transition shadow-2xs cursor-pointer"
                          >
                            Detail
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Modal Detail Pesanan */}
      {selectedOrder && (
        <div
          onClick={() => setSelectedOrderId(null)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-xl border-t-4 border-t-yellow-400 relative"
          >
            <div className="p-6">
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                aria-label="Tutup"
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-wrap items-center gap-2.5 mb-1">
                <h3 className="text-base font-bold text-gray-900">
                  Detail {selectedOrder.id}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadgeStyle(
                    selectedOrder.status
                  )}`}
                >
                  {selectedOrder.status}
                </span>
              </div>
              <p className="text-xs text-gray-400 mb-4">
                {selectedOrder.tanggal}
              </p>

              {/* Daftar Produk */}
              <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-3.5 mb-4 space-y-2.5">
                {selectedOrder.items.map((prod, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs sm:text-sm"
                  >
                    <div>
                      <p className="font-semibold text-gray-800">{prod.nama}</p>
                      <p className="text-gray-500 text-xs">
                        {prod.qty} x {formatRupiah(prod.harga)}
                      </p>
                    </div>
                    <span className="font-bold text-gray-900">
                      {formatRupiah(prod.qty * prod.harga)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Info Pengiriman & Pembayaran */}
              <div className="space-y-2.5 text-xs text-gray-600 mb-5">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-gray-800 block">
                      Pengiriman ({selectedOrder.opsiPengiriman})
                    </span>
                    <span className="leading-relaxed">
                      {selectedOrder.alamat}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Pembayaran:{" "}
                    <strong className="text-gray-800">
                      {selectedOrder.metodePembayaran}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Total */}
              <div className="flex items-center justify-between pt-3 border-t border-gray-100 mb-5 text-sm">
                <span className="font-bold text-gray-800">Total Tagihan</span>
                <span className="font-extrabold text-amber-600 text-base">
                  {formatRupiah(selectedOrder.subtotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="w-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-sm py-2.5 rounded-full transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}