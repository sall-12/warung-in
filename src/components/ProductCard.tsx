"use client";

import { useState } from "react";
import Image from "next/image";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRupiah, resolveImageSrc } from "@/lib/format";

interface ProductCardProps {
  product: {
    id: string | number;
    nama: string;
    harga: number;
    stok: number;
    gambar_url: string | null;
  };
  showAddButton: boolean;
  onAdd: () => void;
}

export default function ProductCard({
  product,
  showAddButton,
  onAdd,
}: ProductCardProps) {
  const { updateQty } = useCart();
  const [qty, setQty] = useState(1);

  const imageSrc = resolveImageSrc(product.gambar_url);
  const isHabis = product.stok <= 0;

  const handleDecrease = () => {
    setQty((prev) => Math.max(1, prev - 1));
  };

  const handleIncrease = () => {
    setQty((prev) => Math.min(product.stok, prev + 1));
  };

  const handleAddWithQty = () => {
    if (isHabis) return;
    onAdd();
    if (qty > 1) {
      updateQty(product.id, qty - 1);
    }
    setQty(1);
  };

  return (
    <div
      className={`border rounded-md p-2.5 sm:p-4 flex flex-col justify-between transition ${
        isHabis
          ? "border-gray-200/90 bg-gray-50/60"
          : "border-gray-200 bg-white hover:shadow-md"
      }`}
    >
      <div>
        <div className="h-24 sm:h-32 mb-2 sm:mb-4 relative w-full bg-transparent flex items-center justify-center overflow-hidden">
          {imageSrc ? (
            <Image
              src={imageSrc}
              alt={product.nama}
              fill
              unoptimized
              sizes="(max-width: 768px) 150px, 200px"
              className={`object-contain p-1 sm:p-2 transition ${
                isHabis ? "opacity-45 grayscale" : ""
              }`}
            />
          ) : (
            <span className="text-xs sm:text-sm text-gray-300">No Image</span>
          )}

          {isHabis && (
            <span className="absolute px-3 py-1 rounded-full bg-gray-900/80 text-white text-[10px] sm:text-xs font-bold tracking-wide shadow-2xs">
              Stok Habis
            </span>
          )}
        </div>

        <h3
          className={`text-xs sm:text-sm font-medium line-clamp-2 min-h-[32px] sm:min-h-[40px] leading-tight mb-1 sm:mb-2 ${
            isHabis ? "text-gray-500" : "text-gray-900"
          }`}
        >
          {product.nama}
        </h3>
        <p
          className={`text-xs sm:text-sm font-bold mb-1.5 sm:mb-2 ${
            isHabis ? "text-gray-500" : "text-gray-900"
          }`}
        >
          {formatRupiah(product.harga)}
        </p>
      </div>

      <div className="space-y-1.5 pt-1">
        {isHabis ? (
          <span className="inline-block px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-600 text-[10px] sm:text-xs font-bold">
            Stok Habis
          </span>
        ) : (
          <p className="text-[11px] sm:text-xs text-gray-500">
            Stok : {product.stok}
          </p>
        )}

        {showAddButton && (
          <div className="flex items-center justify-between gap-1.5">
            {/* Pengatur Jumlah (- [qty] +) di sisi kiri */}
            <div
              className={`inline-flex items-center gap-1 border rounded-full p-0.5 ${
                isHabis
                  ? "border-gray-200 bg-gray-100"
                  : "border-gray-200 bg-gray-50"
              }`}
            >
              <button
                type="button"
                disabled={isHabis || qty <= 1}
                onClick={handleDecrease}
                aria-label={`Kurangi jumlah ${product.nama}`}
                className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white hover:bg-gray-100 disabled:opacity-40 text-gray-700 flex items-center justify-center transition cursor-pointer disabled:cursor-not-allowed"
              >
                <Minus className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[2.5]" />
              </button>

              <span className="min-w-[16px] sm:min-w-[20px] text-center text-[11px] sm:text-xs font-bold text-gray-900">
                {isHabis ? 0 : qty}
              </span>

              <button
                type="button"
                disabled={isHabis || qty >= product.stok}
                onClick={handleIncrease}
                aria-label={`Tambah jumlah ${product.nama}`}
                className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white hover:bg-gray-100 disabled:opacity-40 text-gray-700 flex items-center justify-center transition cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[2.5]" />
              </button>
            </div>

            {/* Tombol Tambah ke Keranjang di sisi kanan */}
            <button
              type="button"
              disabled={isHabis}
              onClick={handleAddWithQty}
              aria-label={`Tambah ${qty} ${product.nama} ke keranjang`}
              className="w-7 h-7 sm:w-8 sm:h-8 bg-amber-400 hover:bg-amber-500 disabled:bg-gray-300 text-white rounded-full flex items-center justify-center transition shadow-sm active:scale-95 cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.3]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}