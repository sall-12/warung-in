"use client";

import { useState } from "react";
import { addToStoredCart, type CartMutationResult } from "@/lib/cartStorage";
import type { ProdukItem } from "@/lib/products";

const TOAST_DURATION = 2200;

/**
 * Menambahkan produk ke keranjang sekaligus mengatur pesan toast yang tampil
 * sementara di halaman katalog/beranda.
 */
export function useAddToCartToast(isAdmin: boolean) {
  const [toastText, setToastText] = useState<string | null>(null);

  const showToast = (pesan: string) => {
    setToastText(pesan);
    setTimeout(() => {
      setToastText((prev) => (prev === pesan ? null : prev));
    }, TOAST_DURATION);
  };

  const handleAddToCart = (item: ProdukItem, qty = 1): CartMutationResult => {
    if (isAdmin) {
      return {
        ok: false,
        added: 0,
        qty: 0,
        message: "Admin tidak dapat menambahkan produk ke keranjang",
      };
    }

    try {
      const result = addToStoredCart(item, qty);

      if (!result.ok) {
        showToast(result.message || "Stok tidak tersedia");
        return result;
      }

      const addedQty = Math.max(1, result.added);
      const pesan =
        result.message ||
        (addedQty > 1
          ? `${item.nama} (${addedQty}) ditambahkan ke keranjang`
          : `${item.nama} ditambahkan ke keranjang`);
      showToast(pesan);
      return result;
    } catch {
      const fallback: CartMutationResult = {
        ok: false,
        added: 0,
        qty: 0,
        message: "Gagal menambahkan ke keranjang",
      };
      showToast("Gagal menambahkan ke keranjang");
      return fallback;
    }
  };

  return { toastText, handleAddToCart };
}
