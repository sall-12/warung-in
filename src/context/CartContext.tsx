"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  ReactNode,
} from "react";
import { supabase } from "@/lib/supabase";

export interface CartItem {
  id: number;
  nama: string;
  harga: number;
  qty: number;
  gambar: string;
  selected: boolean;
}

interface CartContextType {
  items: CartItem[];
  totalItems: number;
  isAdmin: boolean;
  isCartLoaded: boolean;
  addToCart: (product: {
    id: number;
    nama: string;
    harga: number | string;
    gambar?: string;
  }) => void;
  toggleSelectAll: () => void;
  toggleSelectItem: (id: number) => void;
  updateQty: (id: number, delta: number) => void;
  removeItem: (id: number) => void;
  removeSelectedItems: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = "warungin_cart";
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

    const parsed = JSON.parse(raw) as CartItem[];
    cachedCartRaw = raw;
    cachedCartItems = Array.isArray(parsed) ? parsed : SERVER_CART_SNAPSHOT;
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

      const roleValue = String(
        profile?.role ||
          user.user_metadata?.role ||
          user.app_metadata?.role ||
          ""
      )
        .trim()
        .toLowerCase();

      const adminStatus = roleValue === "admin";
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

  const addToCart = (product: {
    id: number;
    nama: string;
    harga: number | string;
    gambar?: string;
  }) => {
    if (isAdmin) return;

    const numericPrice =
      typeof product.harga === "number"
        ? product.harga
        : Number(String(product.harga).replace(/[^0-9]/g, "")) || 0;

    const currentItems = getStoredCartSnapshot();
    const existing = currentItems.find((item) => item.id === product.id);
    const nextItems = existing
      ? currentItems.map((item) =>
          item.id === product.id
            ? { ...item, qty: item.qty + 1, selected: true }
            : item
        )
      : [
          ...currentItems,
          {
            id: product.id,
            nama: product.nama,
            harga: numericPrice,
            qty: 1,
            gambar: product.gambar || "",
            selected: true,
          },
        ];

    persistCart(nextItems);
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

  const toggleSelectItem = (id: number) => {
    if (isAdmin) return;
    const currentItems = getStoredCartSnapshot();
    persistCart(
      currentItems.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const updateQty = (id: number, delta: number) => {
    if (isAdmin) return;
    const currentItems = getStoredCartSnapshot();
    persistCart(
      currentItems.map((item) =>
        item.id === id ? { ...item, qty: Math.max(1, item.qty + delta) } : item
      )
    );
  };

  const removeItem = (id: number) => {
    const currentItems = getStoredCartSnapshot();
    persistCart(currentItems.filter((item) => item.id !== id));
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