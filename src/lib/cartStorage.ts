export const CART_STORAGE_KEY = "warungin_cart";

export interface StoredCartItem {
  id: string;
  nama: string;
  harga: number;
  qty: number;
  gambar: string;
  selected: boolean;
}

interface AddToCartProduct {
  id: string;
  nama: string;
  harga: number;
  stok: number;
  gambar_url: string | null;
}

export function readStoredCart(): StoredCartItem[] {
  const raw = localStorage.getItem(CART_STORAGE_KEY);
  return raw ? (JSON.parse(raw) as StoredCartItem[]) : [];
}

/**
 * Menambahkan satu produk ke keranjang di localStorage. Jumlah dibatasi oleh
 * stok yang tersedia, dan produk otomatis terpilih setelah ditambahkan.
 */
export function addToStoredCart(product: AddToCartProduct): void {
  const currentCart = readStoredCart();
  const existingIndex = currentCart.findIndex((item) => item.id === product.id);

  if (existingIndex > -1) {
    const existing = currentCart[existingIndex];
    currentCart[existingIndex] = {
      ...existing,
      qty: Math.min(product.stok, existing.qty + 1),
      selected: true,
    };
  } else {
    currentCart.push({
      id: product.id,
      nama: product.nama,
      harga: product.harga,
      qty: 1,
      gambar: product.gambar_url || "",
      selected: true,
    });
  }

  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(currentCart));
  window.dispatchEvent(new Event("cartUpdated"));
}
