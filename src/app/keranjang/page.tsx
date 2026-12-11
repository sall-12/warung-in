"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Trash2, Plus, Minus, Check, ChevronLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface CartItem {
  id: number;
  nama: string;
  harga: number;
  qty: number;
  gambar: string;
  selected: boolean;
}

const INITIAL_CART: CartItem[] = [
  { id: 1, nama: "Indomie Goreng", harga: 3500, qty: 1, gambar: "", selected: true },
  { id: 2, nama: "Ayam 500gram", harga: 30000, qty: 1, gambar: "", selected: true },
];

export default function KeranjangPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>(INITIAL_CART);
  const [isCheckingAuth, setIsCheckingAuth] = useState(false);

  const formatRupiah = (angka: number) => "Rp " + angka.toLocaleString("id-ID");

  const isAllSelected = items.length > 0 && items.every((item) => item.selected);

  const handleSelectAll = () => {
    const nextState = !isAllSelected;
    setItems(items.map((item) => ({ ...item, selected: nextState })));
  };

  const handleSelectItem = (id: number) => {
    setItems(
      items.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item))
    );
  };

  const handleUpdateQty = (id: number, delta: number) => {
    setItems(
      items.map((item) =>
        item.id === id ? { ...item, qty: Math.max(1, item.qty + delta) } : item
      )
    );
  };

  const handleRemoveItem = (id: number) => {
    setItems(items.filter((item) => item.id !== id));
  };

  const selectedItems = items.filter((item) => item.selected);
  const totalHarga = selectedItems.reduce((total, item) => total + item.harga * item.qty, 0);

  const handleBeli = async () => {
    if (selectedItems.length === 0 || isCheckingAuth) return;

    setIsCheckingAuth(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      router.push("/login?redirect=/checkout");
      return;
    }

    router.push("/checkout");
  };

  return (
    <div className="bg-gray-100 min-h-screen py-6 md:py-10 font-sans">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Header: Tombol Kembali & Judul Keranjang Sejajar (Sama dengan Halaman Alamat) */}
        <div className="relative flex items-center justify-center md:justify-start md:gap-4 mb-5 md:mb-6 min-h-[28px]">
          <Link
            href="/"
            className="absolute left-0 md:static inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition cursor-pointer"
          >
            <span className="w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center shadow-2xs">
              <ChevronLeft className="w-4 h-4 text-gray-700" />
            </span>
          </Link>

          <span className="hidden md:block h-5 w-px bg-gray-300" />

          <h1 className="text-lg md:text-xl font-bold text-gray-900 text-center md:text-left">
            Keranjang
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Kolom Kiri */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-lg p-4 flex items-center gap-3 shadow-xs">
              <button
                type="button"
                onClick={handleSelectAll}
                aria-label="Pilih Semua"
                className={`w-5 h-5 rounded-full border flex items-center justify-center transition cursor-pointer ${
                  isAllSelected
                    ? "bg-yellow-400 border-yellow-400 text-white"
                    : "border-gray-300 bg-white hover:border-yellow-400"
                }`}
              >
                {isAllSelected && <Check className="w-3 h-3 stroke-[3]" />}
              </button>
              <span
                onClick={handleSelectAll}
                className="text-sm font-medium text-gray-800 cursor-pointer select-none"
              >
                Pilih Semua ({items.length})
              </span>
            </div>

            {items.length === 0 ? (
              <div className="bg-white rounded-lg p-12 text-center text-gray-500 text-sm">
                Keranjang belanja Anda masih kosong.
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-lg p-4 flex items-center justify-between gap-4 shadow-xs"
                >
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => handleSelectItem(item.id)}
                      aria-label={`Pilih ${item.nama}`}
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition cursor-pointer ${
                        item.selected
                          ? "bg-yellow-400 border-yellow-400 text-white"
                          : "border-gray-300 bg-white hover:border-yellow-400"
                      }`}
                    >
                      {item.selected && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>

                    <div className="w-16 h-16 border border-gray-200 rounded-md relative flex items-center justify-center shrink-0 bg-white overflow-hidden">
                      {item.gambar ? (
                        <Image
                          src={item.gambar.startsWith("/") ? item.gambar : `/${item.gambar}`}
                          alt={item.nama}
                          fill
                          className="object-contain p-1"
                        />
                      ) : (
                        <span className="text-[10px] text-gray-300">No Image</span>
                      )}
                    </div>

                    <h2 className="text-sm font-medium text-gray-800 line-clamp-2">
                      {item.nama}
                    </h2>
                  </div>

                  <div className="flex flex-col items-end gap-3 shrink-0">
                    <p className="text-sm font-bold text-gray-900">
                      {formatRupiah(item.harga)}
                    </p>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label={`Hapus ${item.nama}`}
                        className="text-red-500 hover:text-red-600 transition cursor-pointer p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      <div className="flex items-center border border-gray-200 rounded-full px-2.5 py-1 gap-3 text-xs font-medium text-gray-700">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.id, -1)}
                          disabled={item.qty <= 1}
                          aria-label="Kurangi jumlah"
                          className="hover:text-yellow-500 disabled:text-gray-300 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="min-w-[12px] text-center">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.id, 1)}
                          aria-label="Tambah jumlah"
                          className="hover:text-yellow-500 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Kolom Kanan */}
          <div className="bg-white rounded-xl p-6 shadow-xs sticky top-8">
            <h2 className="text-base font-bold text-gray-900 mb-4">Ringkasan Belanja</h2>
            <div className="flex items-center justify-between text-sm text-gray-600 mb-6">
              <span>Total</span>
              <span className="font-bold text-gray-900">{formatRupiah(totalHarga)}</span>
            </div>

            <button
              type="button"
              onClick={handleBeli}
              disabled={selectedItems.length === 0 || isCheckingAuth}
              className="w-full bg-yellow-400 hover:bg-yellow-500 disabled:bg-gray-300 text-white font-bold text-sm py-2.5 rounded-full transition shadow-xs cursor-pointer"
            >
              Beli {selectedItems.length > 0 ? `(${selectedItems.length})` : ""}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}