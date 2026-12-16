"use client";

import { useState } from "react";
import { addToStoredCart } from "@/lib/cartStorage";
import type { ProdukItem } from "@/lib/products";

const TOAST_DURATION = 2200;

/**
 * Menambahkan produk ke keranjang sekaligus mengatur pesan toast yang tampil
 * sementara di halaman katalog/beranda.
 */
export function useAddToCartToast(isAdmin: boolean) {
  const [toastText, setToastText] = useState<string | null>(null);

  const handleAddToCart = (item: ProdukItem) => {
    if (isAdmin || item.stok <= 0) return;

    try {
      addToStoredCart(item);

      const pesan = `${item.nama} ditambahkan ke keranjang`;
      setToastText(pesan);
      setTimeout(() => {
        setToastText((prev) => (prev === pesan ? null : prev));
      }, TOAST_DURATION);
    } catch {
      setToastText("Gagal menambahkan ke keranjang");
    }
  };

  return { toastText, handleAddToCart };
}
