"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Lock,
  LogOut,
  User,
  Pencil,
  type LucideIcon,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { normalizePhoneNumber, resolveProfileContact } from "@/lib/auth";
import LoadingPopup from "@/components/LoadingPopup";
import LogoutConfirmModal from "@/components/LogoutConfirmModal";
import StatusBanner, { type StatusMessage } from "@/components/StatusBanner";

interface AccountMenu {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

const ACCOUNT_MENUS: AccountMenu[] = [
  {
    href: "/akun/alamat",
    label: "Alamat",
    description: "Atur alamat tujuan pengiriman belanja",
    icon: MapPin,
  },
  {
    href: "/akun/ubah-password",
    label: "Ganti Kata Sandi",
    description: "Perbarui password untuk keamanan akun",
    icon: Lock,
  },
];

export default function AkunPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [profileKeys, setProfileKeys] = useState<string[]>([]);
  const [profile, setProfile] = useState({
    nama: "",
    noHp: "",
    email: "",
  });

  // Kontrol tampilan mobile (false = daftar menu Pusat Akun, true = kartu Profil Saya)
  const [mobileShowProfile, setMobileShowProfile] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(profile);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  const [isFetching, setIsFetching] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState({
    title: "Memproses...",
    subtitle: "Mohon tunggu sebentar.",
  });
  const [statusMsg, setStatusMsg] = useState<StatusMessage | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (isMounted) router.replace("/login");
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (isMounted) {
        const contact = resolveProfileContact(user, data);
        const loadedProfile = {
          nama: contact.nama || "Pelanggan",
          noHp: contact.noHp,
          email: contact.email,
        };
        setUserId(user.id);
        setAuthEmail((user.email || "").trim().toLowerCase());
        setProfileKeys(data ? Object.keys(data) : ["nama", "no_hp", "email"]);
        setProfile(loadedProfile);
        setFormData(loadedProfile);
        if (window.location.hash === "#profil") {
          setMobileShowProfile(true);
        }
        setIsFetching(false);
      }
    };

    loadProfile();

    const handlePopState = () => {
      if (window.location.hash === "#profil") {
        setMobileShowProfile(true);
      } else {
        setIsEditing(false);
        setStatusMsg(null);
        setMobileShowProfile(false);
      }
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      isMounted = false;
      window.removeEventListener("popstate", handlePopState);
    };
  }, [router]);

  const handleOpenMobileProfile = () => {
    setStatusMsg(null);
    setIsEditing(false);
    if (window.location.hash !== "#profil") {
      window.history.pushState({ mobileProfile: true }, "", "#profil");
    }
    setMobileShowProfile(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToMobileMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsEditing(false);
    setStatusMsg(null);
    if (window.location.hash === "#profil") {
      window.history.back();
    } else {
      setMobileShowProfile(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !formData.nama.trim() || !formData.noHp.trim() || isLoading) {
      return;
    }

    const updatedNama = formData.nama.trim();
    const updatedNoHp = normalizePhoneNumber(formData.noHp);
    const updatedEmail = formData.email.trim().toLowerCase();

    if (updatedNoHp.length < 9) {
      setStatusMsg({
        type: "error",
        text: "Masukkan nomor HP yang valid (minimal 9 digit).",
      });
      return;
    }

    if (updatedEmail && !updatedEmail.includes("@")) {
      setStatusMsg({
        type: "error",
        text: "Format email opsional tidak valid.",
      });
      return;
    }

    setStatusMsg(null);
    setLoadingMsg({
      title: "Menyimpan Profil...",
      subtitle: "Sedang memperbarui data akun Anda.",
    });
    setIsLoading(true);

    try {
      // Pastikan nomor HP baru tidak sedang dipakai oleh akun lain
      if (updatedNoHp !== profile.noHp) {
        const { data: phoneExists, error: phoneCheckError } =
          await supabase.rpc("is_phone_registered", {
            p_phone: updatedNoHp,
            p_exclude_user_id: userId,
          });

        if (!phoneCheckError && phoneExists === true) {
          setStatusMsg({
            type: "error",
            text: "Nomor HP sudah digunakan oleh akun lain.",
          });
          return;
        }

        if (phoneCheckError) {
          const { data: existingAuthEmail } = await supabase.rpc(
            "get_auth_email_by_phone",
            { p_phone: updatedNoHp }
          );

          if (
            typeof existingAuthEmail === "string" &&
            existingAuthEmail.includes("@") &&
            existingAuthEmail.trim().toLowerCase() !== authEmail
          ) {
            setStatusMsg({
              type: "error",
              text: "Nomor HP sudah digunakan oleh akun lain.",
            });
            return;
          }
        }
      }

      const profileUpdates: Record<string, string | null> = {};
      if (profileKeys.includes("nama")) profileUpdates.nama = updatedNama;
      if (profileKeys.includes("full_name"))
        profileUpdates.full_name = updatedNama;
      if (profileKeys.includes("no_hp")) profileUpdates.no_hp = updatedNoHp;
      if (profileKeys.includes("phone")) profileUpdates.phone = updatedNoHp;
      if (profileKeys.includes("email"))
        profileUpdates.email = updatedEmail || null;

      if (Object.keys(profileUpdates).length > 0) {
        const { error } = await supabase
          .from("profiles")
          .update(profileUpdates)
          .eq("id", userId);

        if (error) {
          const isDuplicate =
            error.code === "23505" ||
            error.message.toLowerCase().includes("duplicate") ||
            error.message.toLowerCase().includes("unique");
          setStatusMsg({
            type: "error",
            text: isDuplicate
              ? "Nomor HP atau email sudah digunakan oleh akun lain."
              : "Gagal memperbarui profil. Silakan coba lagi.",
          });
          return;
        }
      }

      const { error: authError } = await supabase.auth.updateUser({
        data: {
          nama: updatedNama,
          no_hp: updatedNoHp,
          email_opsional: updatedEmail || null,
        },
      });

      if (authError) {
        setStatusMsg({
          type: "error",
          text: "Profil tersimpan, namun metadata akun gagal diperbarui.",
        });
        return;
      }

      const updatedProfile = {
        nama: updatedNama,
        noHp: updatedNoHp,
        email: updatedEmail,
      };
      setProfile(updatedProfile);
      setFormData(updatedProfile);
      setIsEditing(false);
      setStatusMsg({
        type: "success",
        text: "Profil berhasil diperbarui.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setFormData(profile);
    setStatusMsg(null);
    setIsEditing(false);
  };

  const handleLogout = async () => {
    setIsLogoutOpen(false);
    setLoadingMsg({
      title: "Keluar dari Akun...",
      subtitle: "Sedang mengakhiri sesi Anda.",
    });
    setIsLoading(true);
    try {
      await supabase.auth.signOut();
      router.replace("/login");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gray-100 min-h-[calc(100vh-80px)] py-6 md:py-8 font-sans">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Tombol Kembali */}
        <div className="mb-6">
          {mobileShowProfile ? (
            <>
              {/* Mobile: Kembali ke daftar menu Pusat Akun */}
              <button
                type="button"
                onClick={handleBackToMobileMenu}
                className="md:hidden inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-yellow-600 transition cursor-pointer group"
              >
                <span className="w-7 h-7 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-xs transition">
                  <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-yellow-600" />
                </span>
                Kembali ke Akun
              </button>

              {/* Desktop: Kembali ke Beranda */}
              <Link
                href="/"
                className="hidden md:inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-yellow-600 transition cursor-pointer group"
              >
                <span className="w-7 h-7 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-xs transition">
                  <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-yellow-600" />
                </span>
                Kembali
              </Link>
            </>
          ) : (
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-yellow-600 transition cursor-pointer group"
            >
              <span className="w-7 h-7 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-xs transition">
                <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-yellow-600" />
              </span>
              Kembali
            </Link>
          )}
        </div>

        {/* Layout 2 Kolom */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
          {/* Kolom Kiri: Pusat Akun Biasa Tanpa Background */}
          <div
            className={`md:col-span-1 pt-1 ${
              mobileShowProfile ? "hidden md:block" : "block"
            }`}
          >
            <h1 className="text-lg md:text-xl font-bold text-gray-900">
              Pusat Akun
            </h1>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              Kelola informasi profil, alamat pengiriman, dan keamanan akun
              Warung.in Anda.
            </p>
          </div>

          {/* Kolom Kanan */}
          <div className="md:col-span-3 space-y-3.5">
            {/* 1. Kartu Profil Utama dengan Banner Gradien Kuning & Dekorasi */}
            <div
              className={`bg-white rounded-2xl overflow-hidden shadow-xs border border-gray-100 ${
                mobileShowProfile ? "block" : "hidden md:block"
              }`}
            >
              {/* Banner Atas Kuning + Dekorasi */}
              <div className="h-24 sm:h-28 bg-linear-to-r from-yellow-400 via-amber-400 to-yellow-500 relative overflow-hidden">
                <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15 pointer-events-none" />
                <div className="absolute right-16 bottom-2 w-14 h-14 rounded-full bg-white/15 pointer-events-none" />
                <div className="absolute right-5 -bottom-8 w-20 h-20 rounded-full border-2 border-white/25 pointer-events-none" />
                <div className="absolute left-1/3 -top-10 w-24 h-24 rounded-full bg-white/10 pointer-events-none" />
                <div className="absolute left-10 top-5 w-3 h-3 rounded-full bg-white/30 pointer-events-none" />
                <div className="absolute right-36 top-5 w-2 h-2 rounded-full bg-white/35 pointer-events-none" />
              </div>

              <div className="px-6 sm:px-8 pb-6 sm:pb-8">
                {/* Baris Avatar Huruf Inisial & Tombol Edit */}
                <div className="flex items-end justify-between -mt-10 sm:-mt-12 mb-5 relative z-10">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-linear-to-br from-yellow-400 to-amber-500 border-4 border-white shadow-md flex items-center justify-center text-white font-extrabold text-2xl sm:text-3xl select-none">
                    {isFetching
                      ? ""
                      : profile.nama
                      ? profile.nama.charAt(0).toUpperCase()
                      : "U"}
                  </div>

                  {!isEditing && !isFetching && (
                    <button
                      type="button"
                      onClick={() => {
                        setFormData(profile);
                        setStatusMsg(null);
                        setIsEditing(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-sm bg-amber-50 hover:bg-amber-400 text-amber-700 hover:text-white border border-amber-200 hover:border-amber-400 text-xs sm:text-sm font-bold transition cursor-pointer shadow-2xs"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Judul & Badge Status */}
                <div className="flex flex-wrap items-center gap-2.5 mb-5 justify-between">
                  <h2 className="text-base md:text-lg font-bold text-gray-900">
                    Profil Saya
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#b6ddb9]/45 text-emerald-800 text-[11px] font-bold">
                    Pelanggan Warung.in
                  </span>
                </div>

                <StatusBanner status={statusMsg} />

                {/* Tampilan Baca vs Form Edit */}
                {!isEditing ? (
                  <div className="divide-y divide-gray-100 text-xs sm:text-sm border-t border-gray-100">
                    <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 items-center">
                      <span className="text-gray-500 font-medium">
                        Nama Lengkap
                      </span>
                      <div className="sm:col-span-2">
                        {isFetching ? (
                          <div className="h-4 w-40 bg-gray-200 rounded animate-pulse" />
                        ) : (
                          <span className="text-gray-900 font-semibold">
                            {profile.nama || "-"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 items-center">
                      <span className="text-gray-500 font-medium">
                        Nomor HP
                      </span>
                      <div className="sm:col-span-2">
                        {isFetching ? (
                          <div className="h-4 w-36 bg-gray-200 rounded animate-pulse" />
                        ) : (
                          <span className="text-gray-900 font-semibold">
                            {profile.noHp || "-"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 items-center">
                      <span className="text-gray-500 font-medium">
                        Email <span className="text-gray-400">(Opsional)</span>
                      </span>
                      <div className="sm:col-span-2">
                        {isFetching ? (
                          <div className="h-4 w-52 bg-gray-200 rounded animate-pulse" />
                        ) : profile.email ? (
                          <span className="text-gray-900 font-semibold">
                            {profile.email}
                          </span>
                        ) : (
                          <span className="text-gray-400 font-normal">
                            Email (Opsional)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSaveProfile}
                    className="space-y-4 text-sm pt-3 border-t border-gray-100"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                      <label className="text-gray-600 font-medium">
                        Nama Lengkap
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={formData.nama}
                        onChange={(e) =>
                          setFormData({ ...formData, nama: e.target.value })
                        }
                        className="sm:col-span-2 border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                      <label className="text-gray-600 font-medium">
                        Nomor HP
                      </label>
                      <input
                        type="tel"
                        required
                        value={formData.noHp}
                        onChange={(e) =>
                          setFormData({ ...formData, noHp: e.target.value })
                        }
                        placeholder="Contoh: 081234567890"
                        className="sm:col-span-2 border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                      <label className="text-gray-600 font-medium">
                        Email <span className="text-gray-400">(Opsional)</span>
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        placeholder="nama@email.com (boleh dikosongkan)"
                        className="sm:col-span-2 border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="px-4 py-2 rounded-full border border-gray-300 text-gray-700 font-semibold text-xs hover:bg-gray-50 transition cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs transition shadow-xs cursor-pointer"
                      >
                        Simpan Perubahan
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Menu Khusus Mobile: Profil Saya */}
            <button
              type="button"
              onClick={handleOpenMobileProfile}
              className={`md:hidden w-full bg-white rounded-xl px-5 py-4 items-center justify-between shadow-xs border border-gray-100 hover:border-gray-300 hover:bg-gray-50/70 transition cursor-pointer group ${
                mobileShowProfile ? "hidden" : "flex"
              }`}
            >
              <div className="flex items-center gap-4">
                <User className="w-5 h-5 text-gray-600 shrink-0 group-hover:scale-110 transition" />
                <div className="text-left">
                  <span className="block text-sm font-bold text-gray-900">
                    Profil Saya
                  </span>
                  <span className="block text-xs text-gray-500">
                    Lihat dan ubah informasi profil Anda
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-700 group-hover:translate-x-0.5 transition" />
            </button>

            {/* Menu: Alamat, Ganti Kata Sandi */}
            {ACCOUNT_MENUS.map((menu) => {
              const Icon = menu.icon;
              return (
                <Link
                  key={menu.href}
                  href={menu.href}
                  className={`w-full bg-white rounded-xl px-5 py-4 items-center justify-between shadow-xs border border-gray-100 hover:border-gray-300 hover:bg-gray-50/70 transition cursor-pointer group ${
                    mobileShowProfile ? "hidden md:flex" : "flex"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <Icon className="w-5 h-5 text-gray-600 shrink-0 group-hover:scale-110 transition" />
                    <div className="text-left">
                      <span className="block text-sm font-bold text-gray-900">
                        {menu.label}
                      </span>
                      <span className="block text-xs text-gray-500">
                        {menu.description}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-700 group-hover:translate-x-0.5 transition" />
                </Link>
              );
            })}

            {/* 5. Menu: Log Out */}
            <button
              type="button"
              onClick={() => setIsLogoutOpen(true)}
              className={`w-full bg-white rounded-xl px-5 py-4 items-center justify-between shadow-xs border border-gray-100 hover:border-red-300 hover:bg-red-50/40 transition cursor-pointer group ${
                mobileShowProfile ? "hidden md:flex" : "flex"
              }`}
            >
              <div className="flex items-center gap-4">
                <LogOut className="w-5 h-5 text-red-600 shrink-0 group-hover:scale-110 transition" />
                <div className="text-left">
                  <span className="block text-sm font-bold text-red-600">
                    Log Out
                  </span>
                  <span className="block text-xs text-gray-500">
                    Keluar dari sesi akun saat ini
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-red-500 group-hover:translate-x-0.5 transition" />
            </button>
          </div>
        </div>
      </main>

      <LogoutConfirmModal
        isOpen={isLogoutOpen}
        description="Anda perlu masuk kembali untuk melihat keranjang dan riwayat pesanan."
        onCancel={() => setIsLogoutOpen(false)}
        onConfirm={handleLogout}
      />

      <LoadingPopup
        isOpen={isLoading}
        title={loadingMsg.title}
        subtitle={loadingMsg.subtitle}
      />
    </div>
  );
}