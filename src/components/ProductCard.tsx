"use client";

import { useState } from "react";
import Image from "next/image";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { normalizeStok, type CartMutationResult } from "@/lib/cartStorage";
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
  onAdd: (qty?: number) => CartMutationResult | void;
}

export default function ProductCard({
  product,
  showAddButton,
  onAdd,
}: ProductCardProps) {
  const { items } = useCart();
  const [qty, setQty] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);

  const imageSrc = resolveImageSrc(product.gambar_url);
  const stok = normalizeStok(product.stok) ?? 0;
  const isHabis = stok <= 0;
  const qtyInCart =
    items.find((item) => String(item.id) === String(product.id))?.qty ?? 0;
  const sisaStok = Math.max(0, stok - qtyInCart);
  const canAdd = !isHabis && sisaStok > 0;
  const isCartFull = !isHabis && sisaStok <= 0;
  const maxAddQty = Math.max(1, sisaStok);
  const effectiveQty = Math.min(Math.max(1, qty), maxAddQty);
  const displayQty = canAdd ? effectiveQty : 0;
  const stockLimitNotice = `Maksimal ${stok} item tersedia`;
  const noticeText = isCartFull && !notice ? stockLimitNotice : notice;
  const isErrorNotice = isCartFull || !canAdd;

  const handleDecrease = () => {
    setNotice(null);
    setQty(Math.max(1, effectiveQty - 1));
  };

  const handleIncrease = () => {
    setNotice(null);
    setQty(Math.min(maxAddQty, effectiveQty + 1));
  };

  const handleAddWithQty = () => {
    if (!canAdd) {
      setNotice(isHabis ? "Stok habis" : stockLimitNotice);
      return;
    }

    const result = onAdd(effectiveQty);
    if (result && !result.ok) {
      setNotice(result.message ?? stockLimitNotice);
      return;
    }

    const nextQtyInCart = qtyInCart + effectiveQty;
    setNotice(
      result?.message ?? (nextQtyInCart >= stok ? stockLimitNotice : null)
    );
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
            Stok : {stok}
          </p>
        )}

        {showAddButton && noticeText && (
          <p
            className={`text-[10px] sm:text-[11px] font-semibold ${
              isErrorNotice ? "text-red-500" : "text-amber-600"
            }`}
          >
            {noticeText}
          </p>
        )}

        {showAddButton && (
          <div className="flex items-center justify-between gap-1.5">
            {/* Pengatur Jumlah (- [qty] +) di sisi kiri */}
            <div
              className={`inline-flex items-center gap-1 border rounded-full p-0.5 ${
                canAdd
                  ? "border-gray-200 bg-gray-50"
                  : "border-gray-200 bg-gray-100"
              }`}
            >
              <button
                type="button"
                disabled={!canAdd || effectiveQty <= 1}
                onClick={handleDecrease}
                aria-label={`Kurangi jumlah ${product.nama}`}
                className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white hover:bg-gray-100 disabled:opacity-40 text-gray-700 flex items-center justify-center transition cursor-pointer disabled:cursor-not-allowed"
              >
                <Minus className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[2.5]" />
              </button>

              <span className="min-w-[16px] sm:min-w-[20px] text-center text-[11px] sm:text-xs font-bold text-gray-900">
                {displayQty}
              </span>

              <button
                type="button"
                disabled={!canAdd || effectiveQty >= sisaStok}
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
              disabled={!canAdd}
              onClick={handleAddWithQty}
              aria-label={`Tambah ${effectiveQty} ${product.nama} ke keranjang`}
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