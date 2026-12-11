"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  ClipboardList,
  Lock,
  LogOut,
  User,
  Pencil,
  X,
  Check,
  AlertCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import LoadingPopup from "@/components/LoadingPopup";

export default function AkunPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState({
    nama: "",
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
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("nama, email")
        .eq("id", user.id)
        .single();

      if (isMounted) {
        const loadedProfile = {
          nama:
            data?.nama ||
            user.user_metadata?.nama ||
            user.email?.split("@")[0] ||
            "",
          email: data?.email || user.email || "",
        };
        setUserId(user.id);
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
    if (!userId || !formData.nama.trim()) return;

    const updatedNama = formData.nama.trim();
    setStatusMsg(null);
    setLoadingMsg({
      title: "Menyimpan Profil...",
      subtitle: "Sedang memperbarui data akun Anda.",
    });
    setIsLoading(true);

    const { error } = await supabase
      .from("profiles")
      .update({ nama: updatedNama })
      .eq("id", userId);

    await supabase.auth.updateUser({
      data: { nama: updatedNama },
    });

    setIsLoading(false);

    if (error) {
      setStatusMsg({
        type: "error",
        text: "Gagal memperbarui nama profil. Silakan coba lagi.",
      });
      return;
    }

    const updatedProfile = { ...profile, nama: updatedNama };
    setProfile(updatedProfile);
    setFormData(updatedProfile);
    setIsEditing(false);
    setStatusMsg({
      type: "success",
      text: "Profil berhasil diperbarui.",
    });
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
    await supabase.auth.signOut();
    router.replace("/login");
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
              <div className="h-24 sm:h-28 bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 relative overflow-hidden">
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
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 border-4 border-white shadow-md flex items-center justify-center text-white font-extrabold text-2xl sm:text-3xl select-none">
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
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-yellow-50 hover:bg-yellow-400 text-yellow-700 hover:text-white border border-yellow-200 hover:border-yellow-400 text-xs sm:text-sm font-bold transition cursor-pointer shadow-2xs"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Profil
                    </button>
                  )}
                </div>

                {/* Judul & Badge Status */}
                <div className="flex flex-wrap items-center gap-2.5 mb-5">
                  <h2 className="text-base md:text-lg font-bold text-gray-900">
                    Profil Saya
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#b6ddb9]/45 text-emerald-800 text-[11px] font-bold">
                    Pelanggan Warung.in
                  </span>
                </div>

                {statusMsg && (
                  <div
                    className={`mb-4 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs border ${
                      statusMsg.type === "success"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : "bg-red-50 border-red-200 text-red-700"
                    }`}
                  >
                    {statusMsg.type === "success" ? (
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    )}
                    <span>{statusMsg.text}</span>
                  </div>
                )}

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

                    <div className="pt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 items-center">
                      <span className="text-gray-500 font-medium">Email</span>
                      <div className="sm:col-span-2">
                        {isFetching ? (
                          <div className="h-4 w-52 bg-gray-200 rounded animate-pulse" />
                        ) : (
                          <span className="text-gray-900 font-semibold">
                            {profile.email || "-"}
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
                      <label className="text-gray-600 font-medium">Email</label>
                      <input
                        type="email"
                        disabled
                        value={formData.email}
                        className="sm:col-span-2 border border-gray-200 bg-gray-100 rounded-lg px-3 py-2 text-gray-500 cursor-not-allowed"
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

            {/* 2. Menu: Alamat */}
            <Link
              href="/akun/alamat"
              className={`w-full bg-white rounded-xl px-5 py-4 items-center justify-between shadow-xs border border-gray-100 hover:border-gray-300 hover:bg-gray-50/70 transition cursor-pointer group ${
                mobileShowProfile ? "hidden md:flex" : "flex"
              }`}
            >
              <div className="flex items-center gap-4">
                <MapPin className="w-5 h-5 text-gray-600 shrink-0 group-hover:scale-110 transition" />
                <div className="text-left">
                  <span className="block text-sm font-bold text-gray-900">
                    Alamat
                  </span>
                  <span className="block text-xs text-gray-500">
                    Atur alamat tujuan pengiriman belanja
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-700 group-hover:translate-x-0.5 transition" />
            </Link>

            {/* 3. Menu: Pesanan Saya */}
            <Link
              href="/akun/pesanan"
              className={`w-full bg-white rounded-xl px-5 py-4 items-center justify-between shadow-xs border border-gray-100 hover:border-gray-300 hover:bg-gray-50/70 transition cursor-pointer group ${
                mobileShowProfile ? "hidden md:flex" : "flex"
              }`}
            >
              <div className="flex items-center gap-4">
                <ClipboardList className="w-5 h-5 text-gray-600 shrink-0 group-hover:scale-110 transition" />
                <div className="text-left">
                  <span className="block text-sm font-bold text-gray-900">
                    Pesanan Saya
                  </span>
                  <span className="block text-xs text-gray-500">
                    Cek status dan riwayat transaksi Anda
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-700 group-hover:translate-x-0.5 transition" />
            </Link>

            {/* 4. Menu: Ganti Kata Sandi */}
            <Link
              href="/akun/ubah-password"
              className={`w-full bg-white rounded-xl px-5 py-4 items-center justify-between shadow-xs border border-gray-100 hover:border-gray-300 hover:bg-gray-50/70 transition cursor-pointer group ${
                mobileShowProfile ? "hidden md:flex" : "flex"
              }`}
            >
              <div className="flex items-center gap-4">
                <Lock className="w-5 h-5 text-gray-600 shrink-0 group-hover:scale-110 transition" />
                <div className="text-left">
                  <span className="block text-sm font-bold text-gray-900">
                    Ganti Kata Sandi
                  </span>
                  <span className="block text-xs text-gray-500">
                    Perbarui password untuk keamanan akun
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-700 group-hover:translate-x-0.5 transition" />
            </Link>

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
              Anda perlu masuk kembali untuk melihat keranjang dan riwayat
              pesanan.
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
        isOpen={isLoading}
        title={loadingMsg.title}
        subtitle={loadingMsg.subtitle}
      />
    </div>
  );
}