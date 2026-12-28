"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Minus,
  Plus,
  Trash2,
  ShoppingCart,
  ArrowRight,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/context/CartContext";
import { formatRupiah, resolveImageSrc } from "@/lib/format";

export default function KeranjangPage() {
  const router = useRouter();
  const {
    items,
    isAdmin,
    isCartLoaded,
    toggleSelectAll,
    toggleSelectItem,
    updateQty,
    removeItem,
    removeSelectedItems,
  } = useCart();

  const [isCheckingAuth, setIsCheckingAuth] = useState(false);
  const [cartSearch, setCartSearch] = useState("");

  useEffect(() => {
    if (isAdmin) {
      router.replace("/admin");
    }
  }, [isAdmin, router]);

  const filteredItems = useMemo(() => {
    const query = cartSearch.trim().toLowerCase();
    if (!query) return items;
    return items.filter((item) => item.nama.toLowerCase().includes(query));
  }, [items, cartSearch]);

  if (isAdmin) return null;

  const isAllSelected =
    items.length > 0 && items.every((item) => item.selected);

  const selectedItems = items.filter((item) => item.selected);
  const totalSelectedQty = selectedItems.reduce(
    (sum, item) => sum + item.qty,
    0
  );
  const totalPrice = selectedItems.reduce(
    (sum, item) => sum + item.harga * item.qty,
    0
  );

  const handleProceedCheckout = async () => {
    if (selectedItems.length === 0 || isCheckingAuth) return;

    setIsCheckingAuth(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login?redirect=/checkout");
        return;
      }

      router.push("/checkout");
    } finally {
      setIsCheckingAuth(false);
    }
  };

  return (
    <div className="bg-gray-100 min-h-[calc(100vh-64px)] pb-28 font-sans">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 md:px-10 pt-4 sm:pt-6">
        {/* Baris 1: Tombol Kembali */}
        <div className="mb-3.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-600 hover:text-amber-600 transition group"
          >
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-2xs transition">
              <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-amber-600" />
            </span>
            <span>Kembali</span>
          </Link>
        </div>

        {/* Baris 2: Judul Halaman & Jumlah Produk */}
        <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">
          <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 tracking-tight">
            Keranjang Belanja
          </h1>

          {items.length > 0 && (
            <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-700 text-xs font-bold shrink-0">
              {cartSearch.trim()
                ? `${filteredItems.length} dari ${items.length} Produk`
                : `${items.length} Produk`}
            </span>
          )}
        </div>

        {/* Loading State saat membaca localStorage */}
        {!isCartLoaded ? (
          <div className="space-y-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl border border-gray-200/80 p-5 animate-pulse flex items-center gap-4"
              >
                <div className="w-4 h-4 rounded bg-gray-200" />
                <div className="w-16 h-16 rounded-xl bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-44 bg-gray-200 rounded" />
                  <div className="h-3 w-24 bg-gray-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          /* Tampilan Jika Keranjang Kosong */
          <div className="bg-white rounded-3xl border border-gray-200/80 p-10 sm:p-14 text-center flex flex-col items-center shadow-2xs">
            <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mb-4">
              <ShoppingCart className="w-8 h-8" />
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-1">
              Keranjang Belanja Masih Kosong
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 max-w-sm mb-6 leading-relaxed">
              Belum ada produk yang ditambahkan. Yuk pilih kebutuhan harianmu di
              Warung.in!
            </p>
            <Link
              href="/"
              className="px-6 py-2.5 rounded-full bg-amber-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm transition shadow-2xs"
            >
              Mulai Belanja
            </Link>
          </div>
        ) : (
          <div className="space-y-3.5 sm:space-y-4">
            {/* Bar Pilih Semua, Pencarian Khusus Keranjang & Hapus Terpilih */}
            <div className="bg-white rounded-2xl border border-gray-200/80 px-4 sm:px-5 py-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center justify-between gap-3">
                <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded border-gray-300 text-yellow-400 focus:ring-yellow-400 cursor-pointer"
                  />
                  <span className="text-xs sm:text-sm font-bold text-gray-800 whitespace-nowrap">
                    Pilih Semua ({items.length})
                  </span>
                </label>

                {selectedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={removeSelectedItems}
                    className="sm:hidden inline-flex items-center gap-1.5 text-xs font-semibold text-red-500 hover:text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-full transition cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus ({selectedItems.length})</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                {/* Input Pencarian Khusus Keranjang */}
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={cartSearch}
                    onChange={(e) => setCartSearch(e.target.value)}
                    placeholder="Cari di keranjang..."
                    aria-label="Cari produk di keranjang"
                    className="w-full bg-gray-50 focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-xl py-2 pl-9 pr-8 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
                  />
                  {cartSearch && (
                    <button
                      type="button"
                      onClick={() => setCartSearch("")}
                      aria-label="Hapus pencarian keranjang"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {selectedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={removeSelectedItems}
                    className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-red-500 hover:text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-full transition cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus ({selectedItems.length})</span>
                  </button>
                )}
              </div>
            </div>

            {filteredItems.length === 0 ? (
              /* Tampilan Jika Produk yang Dicari di Keranjang Tidak Ditemukan */
              <div className="bg-white rounded-2xl border border-gray-200/80 py-12 px-4 text-center shadow-2xs flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mb-3">
                  <Search className="w-5 h-5" />
                </div>
                <p className="text-sm font-bold text-gray-800">
                  Produk &ldquo;{cartSearch.trim()}&rdquo; tidak ada di keranjang
                </p>
                <p className="text-xs text-gray-500 mt-1 mb-4">
                  Coba kata kunci lain atau cari produk baru lewat pencarian di atas.
                </p>
                <button
                  type="button"
                  onClick={() => setCartSearch("")}
                  className="px-4 py-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold transition cursor-pointer"
                >
                  Tampilkan Semua Keranjang
                </button>
              </div>
            ) : (
              <>
                {/* Header Tabel Desktop */}
                <div className="hidden md:grid grid-cols-12 items-center bg-white rounded-2xl border border-gray-200/80 px-5 py-3 text-xs font-bold text-gray-500 shadow-2xs">
                  <div className="col-span-6 pl-7">Produk</div>
                  <div className="col-span-2 text-center">Harga Satuan</div>
                  <div className="col-span-2 text-center">Jumlah</div>
                  <div className="col-span-2 text-right">Subtotal</div>
                </div>

                {/* Daftar Produk di Keranjang */}
                <div className="space-y-3">
                  {filteredItems.map((item) => {
                    const imgSrc = resolveImageSrc(item.gambar);
                    const atStockLimit =
                      typeof item.stok === "number" && item.qty >= item.stok;
                    return (
                      <div
                        key={item.id}
                        className={`bg-white rounded-2xl border p-4 sm:px-5 sm:py-4 shadow-2xs transition grid grid-cols-1 md:grid-cols-12 items-center gap-3 md:gap-2 ${
                          item.selected
                            ? "border-yellow-400 bg-amber-50/15"
                            : "border-gray-200/80"
                        }`}
                      >
                        {/* Checkbox + Gambar + Nama Produk */}
                        <div className="md:col-span-6 flex items-center gap-3 sm:gap-4">
                          <input
                            type="checkbox"
                            checked={item.selected}
                            onChange={() => toggleSelectItem(item.id)}
                            aria-label={`Pilih ${item.nama}`}
                            className="w-4 h-4 rounded border-gray-300 text-yellow-400 focus:ring-yellow-400 cursor-pointer shrink-0"
                          />

                          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-center relative overflow-hidden shrink-0">
                            {imgSrc ? (
                              <Image
                                src={imgSrc}
                                alt={item.nama}
                                fill
                                unoptimized
                                className="object-contain p-1.5"
                              />
                            ) : (
                              <span className="text-[10px] text-gray-300">
                                No Image
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-bold text-gray-900 line-clamp-2">
                              {item.nama}
                            </p>
                            <p className="md:hidden text-xs font-semibold text-amber-600 mt-1">
                              {formatRupiah(item.harga)}
                            </p>
                          </div>

                          {/* Tombol Hapus Mobile */}
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Hapus ${item.nama}`}
                            className="md:hidden p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition cursor-pointer shrink-0"
                          ></button>
                        </div>

                        {/* Harga Satuan Desktop */}
                        <div className="hidden md:block md:col-span-2 text-center text-sm font-medium text-gray-700">
                          {formatRupiah(item.harga)}
                        </div>

                        {/* Kontrol Kuantitas (- / +) */}
                        <div className="md:col-span-2 flex flex-col items-start md:items-center gap-1 pl-7 md:pl-0">
                          <div className="flex items-center gap-2">
                            <span className="md:hidden text-xs text-gray-400">
                              Jumlah:
                            </span>
                            <div className="inline-flex items-center border border-gray-300 rounded-full bg-white overflow-hidden">
                              <button
                                type="button"
                                onClick={() => updateQty(item.id, -1)}
                                disabled={item.qty <= 1}
                                aria-label="Kurangi jumlah"
                                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-35 transition cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-8 sm:w-10 text-center text-xs sm:text-sm font-bold text-gray-900">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQty(item.id, 1)}
                                disabled={atStockLimit}
                                aria-label="Tambah jumlah"
                                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-35 transition cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          {atStockLimit && (
                            <span className="text-[10px] sm:text-[11px] font-semibold text-red-500">
                              Maksimal {item.stok} item tersedia
                            </span>
                          )}
                        </div>

                        {/* Subtotal + Tombol Hapus Desktop */}
                        <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-3 pl-7 md:pl-0 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100">
                          <span className="md:hidden text-xs text-gray-400">
                            Subtotal:
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold text-gray-900">
                            {formatRupiah(item.harga * item.qty)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Hapus ${item.nama}`}
                            className="hidden md:flex p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition cursor-pointer"
                          ></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* Sticky Bottom Bar Checkout */}
      {isCartLoaded && items.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-amber-500 z-40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-10 py-3.5 sm:py-4 flex items-center justify-between gap-4">
            <div className="min-w-0 text-white">
              <p className="text-[11px] sm:text-xs font-medium opacity-90 truncate">
                Total ({totalSelectedQty} produk terpilih)
              </p>
              <p className="text-base sm:text-xl font-extrabold leading-tight mt-0.5">
                {formatRupiah(totalPrice)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleProceedCheckout}
              disabled={selectedItems.length === 0 || isCheckingAuth}
              className="inline-flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-xs sm:text-sm px-6 sm:px-8 py-3 rounded-full transition shadow-sm cursor-pointer shrink-0"
            >
              {isCheckingAuth ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memeriksa...</span>
                </>
              ) : (
                <>
                  <span>Checkout ({selectedItems.length})</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}