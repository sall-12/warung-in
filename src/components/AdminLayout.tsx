"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ShoppingBag,
  Tag,
  Wallet,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface AdminLayoutProps {
  children: React.ReactNode;
}

const MENU_UTAMA = [
  { label: "Pesanan", href: "/admin/pesanan", icon: ShoppingBag },
  { label: "Kategori", href: "/admin/kategori", icon: Tag },
  { label: "Pencatatan", href: "/admin/pencatatan", icon: Wallet },
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const verifyAdmin = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (isMounted) router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (isMounted && profile?.role !== "admin") {
        router.replace("/");
      }
    };

    verifyAdmin();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleLogout = async () => {
    setIsLogoutOpen(false);
    await supabase.auth.signOut();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans">
      {/* Top Navbar Admin */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            aria-label="Buka menu admin"
            className="md:hidden p-2 rounded-xl text-gray-600 hover:bg-gray-100 transition cursor-pointer"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link href="/admin/pesanan" className="flex items-center gap-2.5">
            <Image
              src="/warungin.png"
              alt="Logo Warung.in"
              width={125}
              height={36}
              className="w-[115px] sm:w-[125px] h-auto object-contain"
              priority
            />
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-yellow-100 text-amber-800 text-[11px] font-bold">
              Admin
            </span>
          </Link>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {isSidebarOpen && (
          <div
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 top-16 z-20 bg-black/40 md:hidden"
          />
        )}

        {/* Sidebar Kiri */}
        <aside
          className={`fixed md:sticky top-16 left-0 z-20 h-[calc(100vh-4rem)] w-60 bg-white border-r border-gray-200 flex flex-col justify-between p-4 transition-transform duration-200 ${
            isSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}
        >
          <nav className="space-y-1.5">
            {MENU_UTAMA.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                    isActive
                      ? "bg-yellow-50 text-amber-700 border border-yellow-300 shadow-2xs"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-amber-500" : "text-gray-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="space-y-1.5 pt-4 border-t border-gray-100">
            <Link
              href="/admin/setting"
              onClick={() => setIsSidebarOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                pathname === "/admin/setting"
                  ? "bg-yellow-50 text-amber-700 border border-yellow-300"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <Settings
                className={`w-4 h-4 shrink-0 ${
                  pathname === "/admin/setting" ? "text-amber-500" : "text-gray-400"
                }`}
              />
              <span>Setting</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsLogoutOpen(true)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Log Out</span>
            </button>
          </div>
        </aside>

        {/* Konten Utama */}
        <main className="flex-1 min-w-0">{children}</main>
      </div>

      {/* Modal Konfirmasi Log Out */}
      {isLogoutOpen && (
        <div
          onClick={() => setIsLogoutOpen(false)}
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl text-center relative"
          >
            <h3 className="text-base font-bold text-gray-900 mb-1.5">
              Keluar dari Dashboard Admin?
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 mb-6">
              Sesi admin Anda akan diakhiri dan diarahkan ke halaman login.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsLogoutOpen(false)}
                className="flex-1 py-2.5 rounded-full border border-gray-300 text-gray-700 font-semibold text-xs sm:text-sm hover:bg-gray-50 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 py-2.5 rounded-full bg-red-500 hover:bg-red-600 text-white font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}