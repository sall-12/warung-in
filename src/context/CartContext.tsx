"use client";

import { createContext, useContext, useState, ReactNode } from "react";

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
  addToCart: (product: { id: number; nama: string; harga: number | string; gambar?: string }) => void;
  toggleSelectAll: () => void;
  toggleSelectItem: (id: number) => void;
  updateQty: (id: number, delta: number) => void;
  removeItem: (id: number) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const INITIAL_CART: CartItem[] = [
  { id: 101, nama: "Indomie Goreng", harga: 3500, qty: 1, gambar: "", selected: true },
  { id: 102, nama: "Ayam 500gram", harga: 30000, qty: 1, gambar: "", selected: true },
];

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(INITIAL_CART);

  const totalItems = items.reduce((total, item) => total + item.qty, 0);

  const addToCart = (product: { id: number; nama: string; harga: number | string; gambar?: string }) => {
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
    const isAllSelected = items.length > 0 && items.every((item) => item.selected);
    setItems(items.map((item) => ({ ...item, selected: !isAllSelected })));
  };

  const toggleSelectItem = (id: number) => {
    setItems(
      items.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item))
    );
  };

  const updateQty = (id: number, delta: number) => {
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
        items,
        totalItems,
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