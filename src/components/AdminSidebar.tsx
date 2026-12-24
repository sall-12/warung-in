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
  type LucideIcon,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import LoadingPopup from "@/components/LoadingPopup";
import LogoutConfirmModal from "@/components/LogoutConfirmModal";

const MAIN_MENUS = [
  { label: "Beranda", href: "/", icon: Home },
  { label: "Pesanan", href: "/admin", icon: ShoppingBag },
  { label: "Kategori", href: "/admin/kategori", icon: Layers },
  { label: "Pencatatan", href: "/admin/pencatatan", icon: CreditCard },
];

interface SidebarLinkProps {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  onClick?: () => void;
}

function SidebarLink({
  href,
  label,
  icon: Icon,
  active,
  onClick,
}: SidebarLinkProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs sm:text-sm transition ${
        active
          ? "bg-yellow-50 border border-yellow-300 text-amber-800 font-bold"
          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium"
      }`}
    >
      <Icon
        className={`w-4 h-4 ${active ? "text-amber-500" : "text-gray-400"}`}
      />
      <span>{label}</span>
    </Link>
  );
}

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLogoutOpen(false);
    setIsMobileMenuOpen(false);
    setIsLoggingOut(true);
    await supabase.auth.signOut();
    router.replace("/login");
  };

  const openLogoutModal = () => {
    setIsMobileMenuOpen(false);
    setIsLogoutOpen(true);
  };

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  return (
    <>
      {/* Backdrop Gelap Khusus Mobile (klik area luar untuk menutup menu) */}
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-gray-200 flex flex-col justify-between shrink-0 sticky top-0 md:min-h-screen z-40 md:z-30">
        <div>
          {/* Header Logo & Tombol Menu Mobile */}
          <div className="px-4 sm:px-6 py-3.5 sm:py-5 border-b border-gray-100 flex items-center justify-between gap-2 bg-white">
            <div className="flex items-center gap-2">
              <Link
                href="/admin"
                onClick={closeMobileMenu}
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

          {/* Dropdown Navigasi Overlay Khusus Mobile */}
          {isMobileMenuOpen && (
            <nav className="md:hidden absolute top-full left-0 right-0 bg-white border-b border-gray-200 shadow-lg px-4 py-3 space-y-1.5 max-h-[calc(100vh-4rem)] overflow-y-auto">
              {MAIN_MENUS.map((item) => (
                <SidebarLink
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  icon={item.icon}
                  active={pathname === item.href}
                  onClick={closeMobileMenu}
                />
              ))}

              <div className="my-2 border-t border-gray-100" />

              <SidebarLink
                href="/admin/setting"
                label="Setting"
                icon={Settings}
                active={pathname === "/admin/setting"}
                onClick={closeMobileMenu}
              />

              <button
                type="button"
                onClick={openLogoutModal}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-red-600 hover:bg-red-50 font-semibold text-xs sm:text-sm transition cursor-pointer text-left"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            </nav>
          )}

          {/* Menu Utama Desktop */}
          <nav className="hidden md:flex flex-col gap-2 p-4">
            {MAIN_MENUS.map((item) => (
              <SidebarLink
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
                active={pathname === item.href}
              />
            ))}
          </nav>
        </div>

        {/* Menu Bawah Sidebar Desktop */}
        <div className="hidden md:flex flex-col gap-1.5 p-4 border-t border-gray-100">
          <SidebarLink
            href="/admin/setting"
            label="Setting"
            icon={Settings}
            active={pathname === "/admin/setting"}
          />

          <button
            type="button"
            onClick={openLogoutModal}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-red-600 hover:bg-red-50 font-semibold text-xs sm:text-sm transition cursor-pointer text-left"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      <LogoutConfirmModal
        isOpen={isLogoutOpen}
        description="Anda perlu masuk kembali untuk mengakses halaman admin Warung.in."
        onCancel={() => setIsLogoutOpen(false)}
        onConfirm={handleLogout}
      />

      <LoadingPopup
        isOpen={isLoggingOut}
        title="Keluar dari Akun..."
        subtitle="Sedang mengakhiri sesi admin."
      />
    </>
  );
}
