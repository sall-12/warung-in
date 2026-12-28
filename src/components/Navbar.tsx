"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Home,
  ShoppingCart,
  User,
  LayoutDashboard,
  ClipboardList,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/context/CartContext";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAdmin, totalItems: cartCount } = useCart();

  const [searchText, setSearchText] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const checkSession = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (isMounted) {
        setIsLoggedIn(Boolean(user));
      }
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isMounted) {
        setIsLoggedIn(Boolean(session?.user));
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/checkout") ||
    pathname === "/keranjang" ||
    pathname === "/akun/ubah-password" ||
    pathname === "/akun/pesanan" ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/lupa-password"
  ) {
    return null;
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchText.trim();
    if (!trimmed) {
      router.push("/katalog");
      return;
    }
    router.push(`/katalog?search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="w-full bg-white border-b border-gray-100 sticky top-0 z-40">
      {/* Baris Utama Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 h-16 sm:h-20 flex items-center justify-between gap-2.5 sm:gap-6">
        {/* Logo Kiri */}
        <Link href="/" className="shrink-0 flex items-center">
          <Image
            src="/warungin.png"
            alt="Logo Warung.in"
            width={135}
            height={38}
            className="w-24 sm:w-32.5 h-auto object-contain"
            priority
          />
        </Link>

        {/* Search Bar Tengah (Khusus Desktop / md ke atas) */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:block flex-1 max-w-md relative min-w-0"
        >
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Cari produk..."
            className="w-full bg-gray-100/80 focus:bg-white border border-transparent focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-2 sm:py-2.5 pl-3.5 sm:pl-5 pr-9 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
          />
          <button
            type="submit"
            aria-label="Cari produk"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-amber-600 transition cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        {/* Menu Kanan */}
        <nav className="flex items-center gap-3.5 sm:gap-7 shrink-0 text-xs sm:text-sm font-medium text-gray-800">
          {isAdmin ? (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-amber-400 hover:bg-amber-500 text-white font-bold text-xs sm:text-sm shadow-2xs transition"
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Dashboard</span>
            </Link>
          ) : (
            <>
              <Link
                href="/"
                className="flex items-center gap-1.5 hover:text-amber-600 transition"
              >
                <Home className="w-4 h-4 sm:w-5 sm:h-5 text-gray-700" />
                <span className="hidden sm:inline">Beranda</span>
              </Link>

              <Link
                href="/keranjang"
                className="flex items-center gap-1.5 hover:text-amber-600 transition relative"
              >
                <div className="relative">
                  <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 text-gray-700" />
                  {cartCount > 0 && (
                    <span className="absolute -top-2 -right-2 min-w-4.25 h-4.25 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </div>
                <span className="hidden sm:inline">Keranjang</span>
              </Link>

              <Link
                href="/akun/pesanan"
                className="flex items-center gap-1.5 hover:text-amber-600 transition"
              >
                <ClipboardList className="w-4 h-4 sm:w-5 sm:h-5 text-gray-700" />
                <span className="hidden sm:inline">Pesanan</span>
              </Link>

              <Link
                href={isLoggedIn ? "/akun" : "/login"}
                className="flex items-center gap-1.5 hover:text-amber-600 transition"
              >
                <User className="w-4 h-4 sm:w-5 sm:h-5 text-gray-700" />
                <span className="hidden sm:inline">Akun</span>
              </Link>
            </>
          )}
        </nav>
      </div>

      {/* Search Bar Mobile (di bawah baris utama navbar) */}
      <div className="md:hidden px-4 sm:px-6 pb-3">
        <form onSubmit={handleSearchSubmit} className="relative w-full">
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Cari produk..."
            className="w-full bg-gray-100/80 focus:bg-white border border-transparent focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-2.5 pl-4 pr-10 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
          />
          <button
            type="submit"
            aria-label="Cari produk"
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-amber-600 transition cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>
    </header>
  );
}