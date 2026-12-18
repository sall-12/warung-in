"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { supabase } from "@/lib/supabase";
import { isAdminUser } from "@/lib/auth";
import {
  CART_STORAGE_KEY,
  normalizeStok,
  type CartMutationResult,
} from "@/lib/cartStorage";

interface CartItem {
  id: string | number;
  nama: string;
  harga: number;
  qty: number;
  gambar: string;
  selected: boolean;
  stok?: number;
}

interface AddToCartInput {
  id: string | number;
  nama: string;
  harga: number | string;
  gambar?: string | null;
  gambar_url?: string | null;
  stok?: number | null;
}

interface CartContextType {
  items: CartItem[];
  totalItems: number;
  isAdmin: boolean;
  isCartLoaded: boolean;
  addToCart: (product: AddToCartInput) => CartMutationResult;
  toggleSelectAll: () => void;
  toggleSelectItem: (id: string | number) => void;
  updateQty: (
    id: string | number,
    delta: number,
    maxStok?: number
  ) => CartMutationResult;
  removeItem: (id: string | number) => void;
  removeSelectedItems: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function failedCartMutation(
  qty = 0,
  message?: string
): CartMutationResult {
  return { ok: false, added: 0, qty, message };
}

const SERVER_CART_SNAPSHOT: CartItem[] = [];

let cachedCartRaw: string | null = null;
let cachedCartItems: CartItem[] = SERVER_CART_SNAPSHOT;

function getServerCartSnapshot(): CartItem[] {
  return SERVER_CART_SNAPSHOT;
}

function getStoredCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") return SERVER_CART_SNAPSHOT;

  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      if (cachedCartRaw !== null) {
        cachedCartRaw = null;
        cachedCartItems = SERVER_CART_SNAPSHOT;
      }
      return cachedCartItems;
    }

    if (raw === cachedCartRaw) {
      return cachedCartItems;
    }

    const parsed: unknown = JSON.parse(raw);
    cachedCartRaw = raw;

    if (!Array.isArray(parsed)) {
      cachedCartItems = SERVER_CART_SNAPSHOT;
      return cachedCartItems;
    }

    cachedCartItems = parsed.map((rawItem: Record<string, unknown>) => ({
      id: (rawItem.id as string | number) ?? "",
      nama: String(rawItem.nama || "Produk"),
      harga: Number(rawItem.harga) || 0,
      qty: Math.max(1, Number(rawItem.qty) || 1),
      gambar: String(rawItem.gambar || rawItem.gambar_url || ""),
      selected:
        typeof rawItem.selected === "boolean" ? rawItem.selected : true,
      stok: normalizeStok(rawItem.stok),
    }));

    return cachedCartItems;
  } catch {
    return SERVER_CART_SNAPSHOT;
  }
}

function subscribeCart(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === CART_STORAGE_KEY) {
      listener();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener("cartUpdated", listener);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("cartUpdated", listener);
  };
}

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

function persistCart(nextItems: CartItem[]) {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(nextItems);
  window.localStorage.setItem(CART_STORAGE_KEY, serialized);
  cachedCartRaw = serialized;
  cachedCartItems = nextItems;
  window.dispatchEvent(new Event("cartUpdated"));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(
    subscribeCart,
    getStoredCartSnapshot,
    getServerCartSnapshot
  );
  const isCartLoaded = useSyncExternalStore(
    emptySubscribe,
    getClientHydrated,
    getServerHydrated
  );
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const checkRole = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted) return;

      if (!user) {
        setIsAdmin(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (!isMounted) return;

      const adminStatus = isAdminUser(user, profile?.role);
      setIsAdmin(adminStatus);

      if (adminStatus) {
        persistCart([]);
      }
    };

    checkRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      checkRole();
    });

    window.addEventListener("focus", checkRole);

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      window.removeEventListener("focus", checkRole);
    };
  }, []);

  const activeItems = isAdmin ? [] : items;
  const totalItems = activeItems.reduce((total, item) => total + item.qty, 0);

  const addToCart = (product: AddToCartInput): CartMutationResult => {
    if (isAdmin) {
      return failedCartMutation(
        0,
        "Admin tidak dapat menambahkan produk ke keranjang"
      );
    }

    const numericPrice =
      typeof product.harga === "number"
        ? product.harga
        : Number(String(product.harga).replace(/[^0-9]/g, "")) || 0;

    const imageStr = product.gambar || product.gambar_url || "";
    const currentItems = getStoredCartSnapshot();
    const existing = currentItems.find(
      (item) => String(item.id) === String(product.id)
    );
    const existingQty = existing?.qty ?? 0;
    const stok = normalizeStok(product.stok) ?? existing?.stok;

    if (stok !== undefined && stok <= 0) {
      return failedCartMutation(existingQty, "Stok habis");
    }

    if (stok !== undefined && existingQty >= stok) {
      return failedCartMutation(
        existingQty,
        `Maksimal ${stok} item tersedia`
      );
    }

    const nextQty = existingQty + 1;
    const nextItems = existing
      ? currentItems.map((item) =>
          String(item.id) === String(product.id)
            ? {
                ...item,
                qty: nextQty,
                selected: true,
                gambar: imageStr || item.gambar,
                stok: stok ?? item.stok,
              }
            : item
        )
      : [
          ...currentItems,
          {
            id: product.id,
            nama: product.nama,
            harga: numericPrice,
            qty: 1,
            gambar: imageStr,
            selected: true,
            stok,
          },
        ];

    persistCart(nextItems);
    return { ok: true, added: 1, qty: nextQty };
  };

  const toggleSelectAll = () => {
    if (isAdmin) return;
    const currentItems = getStoredCartSnapshot();
    const isAllSelected =
      currentItems.length > 0 && currentItems.every((item) => item.selected);
    persistCart(
      currentItems.map((item) => ({ ...item, selected: !isAllSelected }))
    );
  };

  const toggleSelectItem = (id: string | number) => {
    if (isAdmin) return;
    const currentItems = getStoredCartSnapshot();
    persistCart(
      currentItems.map((item) =>
        String(item.id) === String(id)
          ? { ...item, selected: !item.selected }
          : item
      )
    );
  };

  const updateQty = (
    id: string | number,
    delta: number,
    maxStok?: number
  ): CartMutationResult => {
    if (isAdmin) {
      return failedCartMutation();
    }

    const currentItems = getStoredCartSnapshot();
    const target = currentItems.find((item) => String(item.id) === String(id));
    if (!target) {
      return failedCartMutation(0, "Produk tidak ditemukan di keranjang");
    }

    const safeDelta = Math.trunc(Number(delta));
    if (!Number.isFinite(safeDelta) || safeDelta === 0) {
      return failedCartMutation(target.qty, "Jumlah tidak valid");
    }

    const limit = normalizeStok(maxStok) ?? target.stok;

    if (safeDelta > 0 && limit !== undefined && target.qty >= limit) {
      return failedCartMutation(
        target.qty,
        limit <= 0 ? "Stok habis" : `Maksimal ${limit} item tersedia`
      );
    }

    let nextQty = target.qty + safeDelta;
    let message: string | undefined;

    if (nextQty < 1) {
      nextQty = 1;
    }

    if (limit !== undefined && nextQty > limit) {
      nextQty = Math.max(1, limit);
      message = `Maksimal ${limit} item tersedia`;
    }

    if (nextQty === target.qty) {
      return failedCartMutation(
        target.qty,
        message ??
          (safeDelta > 0
            ? `Maksimal ${limit ?? target.qty} item tersedia`
            : "Jumlah minimal 1 item")
      );
    }

    persistCart(
      currentItems.map((item) =>
        String(item.id) === String(id)
          ? { ...item, qty: nextQty }
          : item
      )
    );

    return {
      ok: true,
      added: nextQty - target.qty,
      qty: nextQty,
      message,
    };
  };

  const removeItem = (id: string | number) => {
    const currentItems = getStoredCartSnapshot();
    persistCart(
      currentItems.filter((item) => String(item.id) !== String(id))
    );
  };

  const removeSelectedItems = () => {
    const currentItems = getStoredCartSnapshot();
    persistCart(currentItems.filter((item) => !item.selected));
  };

  return (
    <CartContext.Provider
      value={{
        items: activeItems,
        totalItems,
        isAdmin,
        isCartLoaded,
        addToCart,
        toggleSelectAll,
        toggleSelectItem,
        updateQty,
        removeItem,
        removeSelectedItems,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart harus digunakan di dalam CartProvider");
  }
  return context;
}