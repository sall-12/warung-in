"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  ShoppingBag,
  Layers,
  CreditCard,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import LoadingPopup from "@/components/LoadingPopup";

const MAIN_MENUS = [
  { label: "Beranda", href: "/", icon: Home },
  { label: "Pesanan", href: "/admin", icon: ShoppingBag },
  { label: "Kategori", href: "/admin/kategori", icon: Layers },
  { label: "Pencatatan", href: "/admin/pencatatan", icon: CreditCard },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isActiveRoute = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href;
  };

  const handleLogout = async () => {
    setIsLogoutOpen(false);
    setIsMobileMenuOpen(false);
    setIsLoggingOut(true);
    await supabase.auth.signOut();
    router.replace("/login");
  };

  return (
    <>
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-gray-200 flex flex-col justify-between shrink-0 md:min-h-screen md:sticky md:top-0 z-30">
        <div>
          {/* Header Logo & Tombol Menu Mobile */}
          <div className="px-4 sm:px-6 py-3.5 sm:py-5 border-b border-gray-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Link
                href="/admin"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center"
              >
                <Image
                  src="/warungin.png"
                  alt="Logo Warung.in"
                  width={130}
                  height={36}
                  className="w-[115px] sm:w-[125px] h-auto object-contain"
                  priority
                />
              </Link>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                Admin
              </span>
            </div>

            {/* Tombol Hamburger Mobile */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label="Buka menu admin"
              aria-expanded={isMobileMenuOpen}
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 bg-gray-50/70 hover:bg-yellow-50 hover:border-yellow-300 text-gray-700 font-semibold text-xs transition cursor-pointer"
            >
              {isMobileMenuOpen ? (
                <>
                  <X className="w-4 h-4 text-gray-700" />
                  <span>Tutup</span>
                </>
              ) : (
                <>
                  <Menu className="w-4 h-4 text-gray-700" />
                  <span>Menu</span>
                </>
              )}
            </button>
          </div>

          {/* Dropdown Navigasi Lengkap Khusus Mobile */}
          {isMobileMenuOpen && (
            <nav className="md:hidden px-4 py-3 bg-white border-b border-gray-100 space-y-1.5">
              {MAIN_MENUS.map((item) => {
                const Icon = item.icon;
                const active = isActiveRoute(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs sm:text-sm transition ${
                      active
                        ? "bg-yellow-50 border border-yellow-300 text-amber-800 font-bold"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${
                        active ? "text-amber-500" : "text-gray-400"
                      }`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="my-2 border-t border-gray-100" />

              <Link
                href="/admin/setting"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs sm:text-sm transition ${
                  pathname === "/admin/setting"
                    ? "bg-yellow-50 border border-yellow-300 text-amber-800 font-bold"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium"
                }`}
              >
                <Settings
                  className={`w-4 h-4 ${
                    pathname === "/admin/setting"
                      ? "text-amber-500"
                      : "text-gray-400"
                  }`}
                />
                <span>Setting</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsLogoutOpen(true);
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-red-600 hover:bg-red-50 font-semibold text-xs sm:text-sm transition cursor-pointer text-left"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            </nav>
          )}

          {/* Menu Utama Desktop */}
          <nav className="hidden md:flex flex-col gap-2 p-4">
            {MAIN_MENUS.map((item) => {
              const Icon = item.icon;
              const active = isActiveRoute(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition ${
                    active
                      ? "bg-yellow-50 border border-yellow-300 text-amber-800 font-bold"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      active ? "text-amber-500" : "text-gray-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Menu Bawah Sidebar Desktop */}
        <div className="hidden md:flex flex-col gap-1.5 p-4 border-t border-gray-100">
          <Link
            href="/admin/setting"
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition ${
              pathname === "/admin/setting"
                ? "bg-yellow-50 border border-yellow-300 text-amber-800 font-bold"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium"
            }`}
          >
            <Settings
              className={`w-4 h-4 ${
                pathname === "/admin/setting"
                  ? "text-amber-500"
                  : "text-gray-400"
              }`}
            />
            <span>Setting</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsLogoutOpen(true)}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-red-600 hover:bg-red-50 font-semibold text-sm transition cursor-pointer text-left"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Modal Konfirmasi Log Out */}
      {isLogoutOpen && (
        <div
          onClick={() => setIsLogoutOpen(false)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-lg relative text-center"
          >
            <button
              type="button"
              onClick={() => setIsLogoutOpen(false)}
              aria-label="Tutup"
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-gray-900 mb-2">
              Keluar dari Akun?
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 mb-6">
              Anda perlu masuk kembali untuk mengakses halaman admin Warung.in.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsLogoutOpen(false)}
                className="flex-1 border border-gray-300 text-gray-700 font-semibold text-sm py-2 rounded-full hover:bg-gray-50 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold text-sm py-2 rounded-full transition flex items-center justify-center cursor-pointer"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}

      <LoadingPopup
        isOpen={isLoggingOut}
        title="Keluar dari Akun..."
        subtitle="Sedang mengakhiri sesi admin."
      />
    </>
  );
}