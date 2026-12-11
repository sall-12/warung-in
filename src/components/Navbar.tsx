"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Search, Home, ShoppingCart, User } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function Navbar() {
  const pathname = usePathname();
  const { totalItems } = useCart();

  const hiddenRoutes = ["/checkout", "/keranjang", "/akun", "/login", "/register", "/lupa-password", "/admin"];
  if (hiddenRoutes.some((route) => pathname.startsWith(route))) return null;

  return (
    <header className="border-b border-gray-100 py-3 sticky top-0 bg-white z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 flex flex-wrap items-center justify-between gap-y-3 gap-x-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 order-1 shrink-0">
          <Image
            src="/warungin.png"
            alt="Logo Warung.in"
            width={140}
            height={36}
            className="w-[115px] md:w-[135px] h-auto object-contain"
            priority
          />
        </Link>

        {/* Navigasi Kanan */}
        <nav className="flex items-center gap-4 sm:gap-6 text-sm font-semibold order-2 md:order-3 shrink-0">
          <Link href="/" className="flex items-center gap-2 hover:text-yellow-500 transition">
            <Home className="w-5 h-5" />
            <span className="hidden sm:inline">Beranda</span>
          </Link>

          <Link href="/keranjang" className="flex items-center gap-2 hover:text-yellow-500 transition">
            <div className="relative">
              <ShoppingCart className="w-5 h-5" />
              {totalItems > 0 && (
                <span className="absolute -top-2 -right-2.5 bg-red-500 text-white text-[10px] font-bold min-w-[17px] h-[17px] px-1 rounded-full flex items-center justify-center leading-none shadow-xs">
                  {totalItems}
                </span>
              )}
            </div>
            <span className="hidden sm:inline">Keranjang</span>
          </Link>

          <Link href="/akun" className="flex items-center gap-2 hover:text-yellow-500 transition">
            <User className="w-5 h-5" />
            <span className="hidden sm:inline">Akun</span>
          </Link>
        </nav>

        {/* Search Bar (Proporsional & Ramping) */}
        <div className="w-full md:flex-1 md:max-w-md order-3 md:order-2">
          <div className="relative">
            <input
              type="text"
              placeholder="Cari produk..."
              className="w-full bg-gray-50 focus:bg-white border border-gray-200 rounded-full py-1.5 pl-4 pr-10 focus:outline-none focus:border-yellow-400 text-xs sm:text-sm transition"
            />
            <button
              type="button"
              aria-label="Cari"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-yellow-500 transition cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}