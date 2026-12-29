import {
  getActiveCartStorageKey,
  getActiveCartUserId,
  upsertCartItemsToSupabase,
} from "@/lib/cartDb";

export const CART_STORAGE_KEY = "warungin_cart";

interface StoredCartItem {
  id: string;
  nama: string;
  harga: number;
  qty: number;
  gambar: string;
  selected: boolean;
  stok?: number;
}

export interface CartMutationResult {
  ok: boolean;
  added: number;
  qty: number;
  message?: string;
}

interface AddToCartProduct {
  id: string;
  nama: string;
  harga: number;
  stok: number;
  gambar_url: string | null;
}

export function normalizeStok(value: unknown): number | undefined {
  if (value === undefined || value === null) return undefined;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.floor(numeric));
}

function readStoredCart(): StoredCartItem[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(getActiveCartStorageKey());
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredCartItem[]) : [];
  } catch {
    return [];
  }
}

/**
 * Menambahkan produk ke keranjang milik akun aktif (localStorage + Supabase).
 * Jumlah dibatasi oleh stok yang tersedia, dan produk otomatis terpilih.
 */
export function addToStoredCart(
  product: AddToCartProduct,
  qty = 1
): CartMutationResult {
  const currentCart = readStoredCart();
  const existingIndex = currentCart.findIndex(
    (item) => String(item.id) === String(product.id)
  );
  const existing = existingIndex > -1 ? currentCart[existingIndex] : undefined;
  const existingQty = Math.max(0, Math.floor(Number(existing?.qty) || 0));
  const stok = normalizeStok(product.stok) ?? 0;

  if (stok <= 0) {
    return { ok: false, added: 0, qty: existingQty, message: "Stok habis" };
  }

  const sisaStok = Math.max(0, stok - existingQty);
  if (sisaStok <= 0) {
    return {
      ok: false,
      added: 0,
      qty: existingQty,
      message: `Maksimal ${stok} item tersedia`,
    };
  }

  const requested = Number.isFinite(qty) ? Math.max(1, Math.floor(qty)) : 1;
  const added = Math.min(requested, sisaStok);
  const nextQty = existingQty + added;

  const savedItem: StoredCartItem =
    existingIndex > -1
      ? {
          ...currentCart[existingIndex],
          nama: product.nama,
          harga: product.harga,
          gambar: product.gambar_url || currentCart[existingIndex].gambar,
          qty: nextQty,
          stok,
          selected: true,
        }
      : {
          id: product.id,
          nama: product.nama,
          harga: product.harga,
          qty: added,
          gambar: product.gambar_url || "",
          selected: true,
          stok,
        };

  if (existingIndex > -1) {
    currentCart[existingIndex] = savedItem;
  } else {
    currentCart.push(savedItem);
  }

  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      getActiveCartStorageKey(),
      JSON.stringify(currentCart)
    );
    window.dispatchEvent(new Event("cartUpdated"));
  }

  const userId = getActiveCartUserId();
  if (userId) {
    void upsertCartItemsToSupabase(userId, [savedItem]);
  }

  return {
    ok: true,
    added,
    qty: nextQty,
    message:
      added < requested
        ? `Ditambahkan ${added} item. Maksimal ${stok} item tersedia.`
        : undefined,
  };
}
