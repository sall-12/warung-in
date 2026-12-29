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
  normalizeStok,
  type CartMutationResult,
} from "@/lib/cartStorage";
import {
  clearUserCartInSupabase,
  deleteCartItemsFromSupabase,
  fetchCartFromSupabase,
  getActiveCartStorageKey,
  getActiveCartUserId,
  setActiveCartUserId,
  upsertCartItemsToSupabase,
  type CartItemRecord,
} from "@/lib/cartDb";

type CartItem = CartItemRecord;

interface CartContextType {
  items: CartItem[];
  totalItems: number;
  isAdmin: boolean;
  isCartLoaded: boolean;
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

let cachedCartKey: string | null = null;
let cachedCartRaw: string | null = null;
let cachedCartItems: CartItem[] = SERVER_CART_SNAPSHOT;

function getServerCartSnapshot(): CartItem[] {
  return SERVER_CART_SNAPSHOT;
}

function getStoredCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") return SERVER_CART_SNAPSHOT;

  const storageKey = getActiveCartStorageKey();

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      if (cachedCartKey !== storageKey || cachedCartRaw !== null) {
        cachedCartKey = storageKey;
        cachedCartRaw = null;
        cachedCartItems = SERVER_CART_SNAPSHOT;
      }
      return cachedCartItems;
    }

    if (storageKey === cachedCartKey && raw === cachedCartRaw) {
      return cachedCartItems;
    }

    const parsed: unknown = JSON.parse(raw);
    cachedCartKey = storageKey;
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
    if (e.key === null || e.key === getActiveCartStorageKey()) {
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
  const storageKey = getActiveCartStorageKey();
  const serialized = JSON.stringify(nextItems);
  window.localStorage.setItem(storageKey, serialized);
  cachedCartKey = storageKey;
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
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    getClientHydrated,
    getServerHydrated
  );
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAuthChecked, setIsAuthChecked] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const syncUserCartAndRole = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted) return;

      if (!user) {
        setActiveCartUserId(null);
        setIsAdmin(false);
        setIsAuthChecked(true);
        return;
      }

      setActiveCartUserId(user.id);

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
        void clearUserCartInSupabase(user.id);
        setIsAuthChecked(true);
        return;
      }

      // Tarik keranjang resmi milik akun ini dari Supabase
      const remoteCart = await fetchCartFromSupabase(user.id);
      if (!isMounted) return;

      if (remoteCart !== null && getActiveCartUserId() === user.id) {
        persistCart(remoteCart);
      }

      setIsAuthChecked(true);
    };

    syncUserCartAndRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setActiveCartUserId(null);
        persistCart([]);
        setIsAdmin(false);
        setIsAuthChecked(true);
        return;
      }

      if (session?.user?.id) {
        setActiveCartUserId(session.user.id);
      }
      void syncUserCartAndRole();
    });

    const handleFocus = () => {
      void syncUserCartAndRole();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const isCartLoaded = isHydrated && isAuthChecked;
  const activeItems = !isAuthChecked || isAdmin ? [] : items;
  const totalItems = activeItems.reduce((total, item) => total + item.qty, 0);

  const toggleSelectAll = () => {
    if (isAdmin) return;
    const currentItems = getStoredCartSnapshot();
    const isAllSelected =
      currentItems.length > 0 && currentItems.every((item) => item.selected);
    const nextItems = currentItems.map((item) => ({
      ...item,
      selected: !isAllSelected,
    }));

    persistCart(nextItems);

    const userId = getActiveCartUserId();
    if (userId) {
      void upsertCartItemsToSupabase(userId, nextItems);
    }
  };

  const toggleSelectItem = (id: string | number) => {
    if (isAdmin) return;
    const currentItems = getStoredCartSnapshot();
    let changedItem: CartItem | null = null;

    const nextItems = currentItems.map((item) => {
      if (String(item.id) === String(id)) {
        changedItem = { ...item, selected: !item.selected };
        return changedItem;
      }
      return item;
    });

    persistCart(nextItems);

    const userId = getActiveCartUserId();
    if (userId && changedItem) {
      void upsertCartItemsToSupabase(userId, [changedItem]);
    }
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

    const updatedItem: CartItem = {
      ...target,
      qty: nextQty,
      stok: limit ?? target.stok,
    };

    persistCart(
      currentItems.map((item) =>
        String(item.id) === String(id) ? updatedItem : item
      )
    );

    const userId = getActiveCartUserId();
    if (userId) {
      void upsertCartItemsToSupabase(userId, [updatedItem]);
    }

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

    const userId = getActiveCartUserId();
    if (userId) {
      void deleteCartItemsFromSupabase(userId, [id]);
    }
  };

  const removeSelectedItems = () => {
    const currentItems = getStoredCartSnapshot();
    const removedIds = currentItems
      .filter((item) => item.selected)
      .map((item) => item.id);

    persistCart(currentItems.filter((item) => !item.selected));

    const userId = getActiveCartUserId();
    if (userId && removedIds.length > 0) {
      void deleteCartItemsFromSupabase(userId, removedIds);
    }
  };

  return (
    <CartContext.Provider
      value={{
        items: activeItems,
        totalItems,
        isAdmin,
        isCartLoaded,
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