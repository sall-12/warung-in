"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Lock,
  LogOut,
  Pencil,
  X,
  Check,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import LoadingPopup from "@/components/LoadingPopup";
import AdminSidebar from "@/components/AdminSidebar";

export default function AdminSettingPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [profileKeys, setProfileKeys] = useState<string[]>([]);
  const [profile, setProfile] = useState({
    nama: "",
    email: "",
  });

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(profile);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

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
        if (isMounted) router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!isMounted) return;

      if (error || data?.role !== "admin") {
        router.replace("/");
        return;
      }

      const loadedProfile = {
        nama:
          data?.nama ||
          data?.full_name ||
          user.user_metadata?.nama ||
          user.email?.split("@")[0] ||
          "",
        email: data?.email || user.email || "",
      };

      setUserId(user.id);
      setProfileKeys(Object.keys(data));
      setProfile(loadedProfile);
      setFormData(loadedProfile);
      setIsFetching(false);
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !formData.nama.trim()) return;

    const updatedNama = formData.nama.trim();
    setStatusMsg(null);
    setLoadingMsg({
      title: "Menyimpan Profil...",
      subtitle: "Sedang memperbarui data akun admin.",
    });
    setIsLoading(true);

    const profileUpdates: Record<string, string> = {};
    if (profileKeys.includes("nama")) profileUpdates.nama = updatedNama;
    if (profileKeys.includes("full_name"))
      profileUpdates.full_name = updatedNama;

    let updateError = null;
    if (Object.keys(profileUpdates).length > 0) {
      const { error } = await supabase
        .from("profiles")
        .update(profileUpdates)
        .eq("id", userId);
      updateError = error;
    }

    await supabase.auth.updateUser({
      data: { nama: updatedNama },
    });

    setIsLoading(false);

    if (updateError) {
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

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");

    if (newPassword.length < 6) {
      setPasswordError("Kata sandi baru minimal 6 karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setIsPasswordModalOpen(false);
    setLoadingMsg({
      title: "Memperbarui Kata Sandi...",
      subtitle: "Sedang mengamankan akun admin Anda.",
    });
    setIsLoading(true);

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    setIsLoading(false);
    setNewPassword("");
    setConfirmPassword("");

    if (error) {
      setStatusMsg({
        type: "error",
        text: "Gagal mengubah kata sandi: " + error.message,
      });
      return;
    }

    setStatusMsg({
      type: "success",
      text: "Kata sandi berhasil diperbarui.",
    });
  };

  const handleLogout = async () => {
    setIsLogoutOpen(false);
    setLoadingMsg({
      title: "Keluar dari Akun...",
      subtitle: "Sedang mengakhiri sesi admin.",
    });
    setIsLoading(true);
    await supabase.auth.signOut();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col md:flex-row font-sans">
      <AdminSidebar />

      {/* Area Konten Utama */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-4xl mx-auto w-full space-y-3.5">
        {/* 1. Kartu Profil Utama */}
        <div className="bg-white rounded-2xl overflow-hidden shadow-xs border border-gray-100">
          <div className="h-24 sm:h-28 bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 relative overflow-hidden">
            <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15 pointer-events-none" />
            <div className="absolute right-16 bottom-2 w-14 h-14 rounded-full bg-white/15 pointer-events-none" />
            <div className="absolute right-5 -bottom-8 w-20 h-20 rounded-full border-2 border-white/25 pointer-events-none" />
            <div className="absolute left-1/3 -top-10 w-24 h-24 rounded-full bg-white/10 pointer-events-none" />
            <div className="absolute left-10 top-5 w-3 h-3 rounded-full bg-white/30 pointer-events-none" />
            <div className="absolute right-36 top-5 w-2 h-2 rounded-full bg-white/35 pointer-events-none" />
          </div>

          <div className="px-6 sm:px-8 pb-6 sm:pb-8">
            <div className="flex items-end justify-between -mt-10 sm:-mt-12 mb-5 relative z-10">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 border-4 border-white shadow-md flex items-center justify-center text-white font-extrabold text-2xl sm:text-3xl select-none">
                {isFetching
                  ? ""
                  : profile.nama
                  ? profile.nama.charAt(0).toUpperCase()
                  : "A"}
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

            <div className="flex flex-wrap items-center gap-2.5 mb-5">
              <h1 className="text-base md:text-lg font-bold text-gray-900">
                Profil Saya
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[#b6ddb9]/45 text-emerald-800 text-[11px] font-bold">
                Admin Warung.in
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

        {/* 2. Menu: Ganti Kata Sandi */}
        <button
          type="button"
          onClick={() => {
            setPasswordError("");
            setNewPassword("");
            setConfirmPassword("");
            setIsPasswordModalOpen(true);
          }}
          className="w-full bg-white rounded-xl px-5 py-4 flex items-center justify-between shadow-xs border border-gray-100 hover:border-gray-300 hover:bg-gray-50/70 transition cursor-pointer group"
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
        </button>

        {/* 3. Menu: Log Out */}
        <button
          type="button"
          onClick={() => setIsLogoutOpen(true)}
          className="w-full bg-white rounded-xl px-5 py-4 flex items-center justify-between shadow-xs border border-gray-100 hover:border-red-300 hover:bg-red-50/40 transition cursor-pointer group"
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
      </main>

      {/* Modal Ganti Kata Sandi */}
      {isPasswordModalOpen && (
        <div
          onClick={() => setIsPasswordModalOpen(false)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-lg relative"
          >
            <button
              type="button"
              onClick={() => setIsPasswordModalOpen(false)}
              aria-label="Tutup"
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-gray-900 mb-1">
              Ganti Kata Sandi
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Masukkan kata sandi baru minimal 6 karakter.
            </p>

            {passwordError && (
              <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Kata Sandi Baru
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-10 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    {showNewPassword ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <EyeOff className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Konfirmasi Kata Sandi
                </label>
                <input
                  type={showNewPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="flex-1 border border-gray-300 text-gray-700 font-semibold text-sm py-2 rounded-full hover:bg-gray-50 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-sm py-2 rounded-full transition cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
        isOpen={isLoading}
        title={loadingMsg.title}
        subtitle={loadingMsg.subtitle}
      />
    </div>
  );
}