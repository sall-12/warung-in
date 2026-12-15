"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingCart, User, LayoutDashboard } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function BottomNav() {
  const pathname = usePathname();
  const { isAdmin } = useCart();
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const readCartCount = () => {
      try {
        const raw = localStorage.getItem("warungin_cart");
        const items: { qty?: number }[] = raw ? JSON.parse(raw) : [];
        const total = items.reduce((sum, item) => sum + (item.qty || 1), 0);
        setCartCount(total);
      } catch {
        setCartCount(0);
      }
    };

    readCartCount();
    window.addEventListener("cartUpdated", readCartCount);
    window.addEventListener("storage", readCartCount);

    return () => {
      window.removeEventListener("cartUpdated", readCartCount);
      window.removeEventListener("storage", readCartCount);
    };
  }, []);

  // Sembunyikan di halaman admin, checkout, dan autentikasi
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/checkout") ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/lupa-password"
  ) {
    return null;
  }

  // Jika yang login adalah Admin, sembunyikan Beranda & Keranjang
  if (isAdmin) {
    return (
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40 px-4 py-2.5">
        <Link
          href="/admin"
          className="w-full py-2 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Kembali ke Dashboard Admin</span>
        </Link>
      </nav>
    );
  }

  return (
    <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40 flex items-center justify-around py-2 text-[11px] font-medium text-gray-700">
      <Link href="/" className="flex flex-col items-center gap-1">
        <Home className="w-5 h-5" />
        <span>Beranda</span>
      </Link>

      <Link
        href="/keranjang"
        className="flex flex-col items-center gap-1 relative"
      >
        <ShoppingCart className="w-5 h-5" />
        {cartCount > 0 && (
          <span className="absolute -top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {cartCount}
          </span>
        )}
        <span>Keranjang</span>
      </Link>

      <Link href="/akun" className="flex flex-col items-center gap-1">
        <User className="w-5 h-5" />
        <span>Akun</span>
      </Link>
    </nav>
  );
}