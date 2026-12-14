"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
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
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const INITIAL_CART: CartItem[] = [
  {
    id: 101,
    nama: "Indomie Goreng",
    harga: 3500,
    qty: 1,
    gambar: "",
    selected: true,
  },
  {
    id: 102,
    nama: "Ayam 500gram",
    harga: 30000,
    qty: 1,
    gambar: "",
    selected: true,
  },
];

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(INITIAL_CART);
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
        .single();

      if (!isMounted) return;

      const adminStatus = profile?.role === "admin";
      setIsAdmin(adminStatus);

      if (adminStatus) {
        setItems([]);
      }
    };

    checkRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      checkRole();
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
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

    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          nama: product.nama,
          harga: numericPrice,
          qty: 1,
          gambar: product.gambar || "",
          selected: true,
        },
      ];
    });
  };

  const toggleSelectAll = () => {
    if (isAdmin) return;
    const isAllSelected =
      items.length > 0 && items.every((item) => item.selected);
    setItems(items.map((item) => ({ ...item, selected: !isAllSelected })));
  };

  const toggleSelectItem = (id: number) => {
    if (isAdmin) return;
    setItems(
      items.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const updateQty = (id: number, delta: number) => {
    if (isAdmin) return;
    setItems(
      items.map((item) =>
        item.id === id ? { ...item, qty: Math.max(1, item.qty + delta) } : item
      )
    );
  };

  const removeItem = (id: number) => {
    setItems(items.filter((item) => item.id !== id));
  };

  return (
    <CartContext.Provider
      value={{
        items: activeItems,
        totalItems,
        isAdmin,
        addToCart,
        toggleSelectAll,
        toggleSelectItem,
        updateQty,
        removeItem,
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