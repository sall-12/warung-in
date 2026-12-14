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
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface StoredCartItem {
  qty?: number;
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [searchText, setSearchText] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const readCartCount = () => {
      try {
        const raw = localStorage.getItem("warungin_cart");
        const items: StoredCartItem[] = raw ? JSON.parse(raw) : [];
        const total = items.reduce((sum, item) => sum + (item.qty || 1), 0);
        if (isMounted) setCartCount(total);
      } catch {
        if (isMounted) setCartCount(0);
      }
    };

    const checkSessionAndRole = async () => {
      readCartCount();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted) return;

      if (!user) {
        setIsLoggedIn(false);
        setIsAdmin(false);
        return;
      }

      setIsLoggedIn(true);

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (isMounted) {
        setIsAdmin(profile?.role === "admin");
      }
    };

    checkSessionAndRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      checkSessionAndRole();
    });

    window.addEventListener("cartUpdated", readCartCount);
    window.addEventListener("storage", readCartCount);

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      window.removeEventListener("cartUpdated", readCartCount);
      window.removeEventListener("storage", readCartCount);
    };
  }, []);

  // Sembunyikan Navbar pembeli di halaman admin dan halaman autentikasi
  if (
    pathname.startsWith("/admin") ||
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 h-16 sm:h-20 flex items-center justify-between gap-3 sm:gap-6">
        {/* Logo Kiri */}
        <Link href="/" className="shrink-0 flex items-center">
          <Image
            src="/warungin.png"
            alt="Logo Warung.in"
            width={135}
            height={38}
            className="w-[105px] sm:w-[130px] h-auto object-contain"
            priority
          />
        </Link>

        {/* Search Bar Tengah */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex-1 max-w-md relative"
        >
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Cari produk..."
            className="w-full bg-gray-100/80 focus:bg-white border border-transparent focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-2 sm:py-2.5 pl-4 sm:pl-5 pr-10 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
          />
          <button
            type="submit"
            aria-label="Cari produk"
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-amber-600 transition cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        {/* Menu Kanan */}
        <nav className="flex items-center gap-4 sm:gap-7 shrink-0 text-xs sm:text-sm font-medium text-gray-800">
          {!isAdmin && (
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
                    <span className="absolute -top-2 -right-2 min-w-[17px] h-[17px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </div>
                <span className="hidden sm:inline">Keranjang</span>
              </Link>
            </>
          )}

          {isAdmin ? (
            <Link
              href="/admin"
              className="flex items-center gap-1.5 font-bold text-amber-700 hover:text-amber-600 transition"
            >
              <LayoutDashboard className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
          ) : (
            <Link
              href={isLoggedIn ? "/akun" : "/login"}
              className="flex items-center gap-1.5 hover:text-amber-600 transition"
            >
              <User className="w-4 h-4 sm:w-5 sm:h-5 text-gray-700" />
              <span className="hidden sm:inline">Akun</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}