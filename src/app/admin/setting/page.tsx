"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Lock,
  Pencil,
  X,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import LoadingPopup from "@/components/LoadingPopup";
import AdminSidebar from "@/components/AdminSidebar";
import StatusBanner, { type StatusMessage } from "@/components/StatusBanner";

type PasswordModalStep = "VERIFY_CURRENT" | "VERIFY_OTP" | "NEW_PASSWORD";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  return `${local.slice(0, 4)}******@${domain}`;
}

export default function AdminSettingPage() {
  const router = useRouter();
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [userId, setUserId] = useState<string | null>(null);
  const [profileKeys, setProfileKeys] = useState<string[]>([]);
  const [authEmail, setAuthEmail] = useState("");
  const [profile, setProfile] = useState({
    nama: "",
    email: "",
  });

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(profile);

  // State Modal Ganti & Lupa Kata Sandi
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordStep, setPasswordStep] =
    useState<PasswordModalStep>("VERIFY_CURRENT");

  const [currentPassword, setCurrentPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);

  const [otpDigits, setOtpDigits] = useState<string[]>([
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
  const [focusedOtpIndex, setFocusedOtpIndex] = useState<number | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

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
      setAuthEmail(user.email ?? "");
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

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(
      () => setResendCooldown((prev) => Math.max(0, prev - 1)),
      1000
    );
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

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

  const resetOtpBoxes = () => {
    setOtpDigits(["", "", "", "", "", ""]);
    setFocusedOtpIndex(0);
  };

  const openPasswordModal = () => {
    setPasswordError("");
    setCurrentPassword("");
    setShowCurrentPassword(false);
    resetOtpBoxes();
    setNewPassword("");
    setConfirmPassword("");
    setShowNewPassword(false);
    setResendCooldown(0);
    setPasswordStep("VERIFY_CURRENT");
    setIsPasswordModalOpen(true);
  };

  const closePasswordModal = () => {
    setIsPasswordModalOpen(false);
    setPasswordError("");
    setCurrentPassword("");
    resetOtpBoxes();
    setNewPassword("");
    setConfirmPassword("");
    setResendCooldown(0);
    setPasswordStep("VERIFY_CURRENT");
  };

  // Handler 6 kotak OTP
  const handleOtpDigitChange = (index: number, rawValue: string) => {
    const digit = rawValue.replace(/\D/g, "").slice(-1);
    const nextDigits = [...otpDigits];
    nextDigits[index] = digit;
    setOtpDigits(nextDigits);

    if (digit && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace") {
      if (otpDigits[index]) {
        const nextDigits = [...otpDigits];
        nextDigits[index] = "";
        setOtpDigits(nextDigits);
      } else if (index > 0) {
        const nextDigits = [...otpDigits];
        nextDigits[index - 1] = "";
        setOtpDigits(nextDigits);
        otpInputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;

    const nextDigits = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i++) {
      nextDigits[i] = pasted[i];
    }
    setOtpDigits(nextDigits);

    const targetIndex = Math.min(pasted.length, 5);
    otpInputRefs.current[targetIndex]?.focus();
  };

  // Tahap 1A: Verifikasi kata sandi saat ini terlebih dahulu
  const handleVerifyCurrentPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");

    if (!currentPassword) {
      setPasswordError("Masukkan kata sandi saat ini terlebih dahulu.");
      return;
    }

    setIsPasswordModalOpen(false);
    setLoadingMsg({
      title: "Memverifikasi Kata Sandi...",
      subtitle: "Sedang memeriksa kata sandi akun admin.",
    });
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: authEmail || profile.email,
        password: currentPassword,
      });

      if (error) {
        setPasswordError("Kata sandi saat ini tidak sesuai.");
        setIsPasswordModalOpen(true);
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStep("NEW_PASSWORD");
      setIsPasswordModalOpen(true);
    } catch {
      setPasswordError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsPasswordModalOpen(true);
    } finally {
      setIsLoading(false);
    }
  };

  // Tahap 1B (Lupa Kata Sandi): Kirim kode OTP ke email admin
  const handleSendForgotOtp = async () => {
    const targetEmail = authEmail || profile.email;
    if (!targetEmail || isLoading) return;
    setPasswordError("");
    setIsPasswordModalOpen(false);
    setLoadingMsg({
      title: "Mengirim Kode OTP...",
      subtitle: `Kode verifikasi sedang dikirim ke ${targetEmail}.`,
    });
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail);

      if (error) {
        setPasswordError("Gagal mengirim kode OTP: " + error.message);
        setIsPasswordModalOpen(true);
        return;
      }

      resetOtpBoxes();
      setResendCooldown(60);
      setPasswordStep("VERIFY_OTP");
      setIsPasswordModalOpen(true);

      window.setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 50);
    } catch {
      setPasswordError("Gagal mengirim kode OTP. Silakan coba lagi.");
      setIsPasswordModalOpen(true);
    } finally {
      setIsLoading(false);
    }
  };

  // Tahap 2: Verifikasi kode OTP 6 digit dari email
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");

    const cleanedOtp = otpDigits.join("").replace(/\D/g, "").trim();
    if (cleanedOtp.length < 6) {
      setPasswordError("Masukkan 6 digit kode yang dikirim ke email.");
      return;
    }

    setIsPasswordModalOpen(false);
    setLoadingMsg({
      title: "Memverifikasi Kode...",
      subtitle: "Sedang mencocokkan kode verifikasi.",
    });
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.verifyOtp({
        email: authEmail || profile.email,
        token: cleanedOtp,
        type: "recovery",
      });

      if (error) {
        setPasswordError(
          "Kode verifikasi tidak valid atau sudah kedaluwarsa."
        );
        setIsPasswordModalOpen(true);
        return;
      }

      resetOtpBoxes();
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStep("NEW_PASSWORD");
      setIsPasswordModalOpen(true);
    } catch {
      setPasswordError("Gagal memverifikasi kode. Silakan coba lagi.");
      setIsPasswordModalOpen(true);
    } finally {
      setIsLoading(false);
    }
  };

  // Tahap 3: Simpan kata sandi baru setelah terverifikasi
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

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      setNewPassword("");
      setConfirmPassword("");
      setPasswordStep("VERIFY_CURRENT");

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
    } catch {
      setStatusMsg({
        type: "error",
        text: "Terjadi kesalahan saat mengubah kata sandi.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden bg-gray-100 flex flex-col md:flex-row font-sans">
      <AdminSidebar />

      {/* Area Konten Utama */}
      <div className="flex-1 min-w-0 md:h-full md:overflow-y-auto">
        <main className="p-4 sm:p-6 md:p-8 max-w-4xl mx-auto w-full space-y-3.5">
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

              <StatusBanner status={statusMsg} />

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
            onClick={openPasswordModal}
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
        </main>
      </div>

      {/* Modal Ganti & Lupa Kata Sandi */}
      {isPasswordModalOpen && (
        <div
          onClick={closePasswordModal}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          {/* TAHAP 1: Verifikasi Kata Sandi Saat Ini atau Lupa Kata Sandi */}
          {passwordStep === "VERIFY_CURRENT" && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-lg relative"
            >
              <button
                type="button"
                onClick={closePasswordModal}
                aria-label="Tutup"
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-base font-bold text-gray-900 mb-1">
                Verifikasi Kata Sandi
              </h3>
              <p className="text-xs text-gray-500 mb-4">
                Masukkan kata sandi saat ini terlebih dahulu sebelum membuat
                kata sandi baru.
              </p>

              {passwordError && (
                <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              <form
                onSubmit={handleVerifyCurrentPassword}
                className="space-y-3.5 text-sm"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-gray-700">
                      Kata Sandi Saat Ini
                    </label>
                    <button
                      type="button"
                      onClick={handleSendForgotOtp}
                      className="text-xs font-bold text-amber-600 hover:text-amber-700 hover:underline cursor-pointer"
                    >
                      Lupa Kata Sandi?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showCurrentPassword ? "text" : "password"}
                      required
                      autoFocus
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Masukkan kata sandi lama"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-10 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowCurrentPassword(!showCurrentPassword)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      {showCurrentPassword ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closePasswordModal}
                    className="flex-1 border border-gray-300 text-gray-700 font-semibold text-sm py-2 rounded-full hover:bg-gray-50 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-sm py-2 rounded-full transition cursor-pointer"
                  >
                    Verifikasi
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAHAP 2: Modal "Masukan Kode" 6 Kotak (Konsisten dengan Halaman Lupa Password) */}
          {passwordStep === "VERIFY_OTP" && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl relative"
            >
              {/* Bar gradien atas */}
              <div className="h-2.5 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />

              <div className="px-6 sm:px-8 pt-6 pb-8">
                <button
                  type="button"
                  onClick={closePasswordModal}
                  aria-label="Tutup"
                  className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>

                <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 mb-1.5">
                  Masukan Kode
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 mb-6">
                  Masukkan kode 6 digit yang dikirim di email{" "}
                  <strong className="font-bold text-gray-800">
                    {maskEmail(authEmail || profile.email)}
                  </strong>
                </p>

                {passwordError && (
                  <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    <span>{passwordError}</span>
                  </div>
                )}

                <form onSubmit={handleVerifyOtp}>
                  {/* 6 Kotak Digit OTP */}
                  <div className="flex items-center justify-center gap-2 sm:gap-3 mb-5">
                    {otpDigits.map((digit, index) => {
                      const isFocused = focusedOtpIndex === index;
                      return (
                        <input
                          key={index}
                          ref={(el) => {
                            otpInputRefs.current[index] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={1}
                          aria-label={`Digit OTP ke-${index + 1}`}
                          value={digit}
                          onFocus={() => setFocusedOtpIndex(index)}
                          onBlur={() => setFocusedOtpIndex(null)}
                          onChange={(e) =>
                            handleOtpDigitChange(index, e.target.value)
                          }
                          onKeyDown={(e) => handleOtpKeyDown(index, e)}
                          onPaste={handleOtpPaste}
                          className={`w-11 h-12 sm:w-12 sm:h-14 rounded-2xl text-center text-lg sm:text-xl font-extrabold text-gray-900 transition focus:outline-none ${
                            isFocused
                              ? "bg-white border-2 border-yellow-400 ring-2 ring-yellow-100"
                              : "bg-slate-100 border-2 border-transparent hover:border-gray-200"
                          }`}
                        />
                      );
                    })}
                  </div>

                  {/* Hitung Mundur Kirim Ulang Kode */}
                  <div className="text-center text-xs sm:text-sm text-gray-500 mb-6">
                    {resendCooldown > 0 ? (
                      <span>
                        Kirim ulang kode dalam{" "}
                        <strong className="font-bold text-amber-500">
                          {resendCooldown}d
                        </strong>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSendForgotOtp}
                        className="font-bold text-amber-500 hover:text-amber-600 hover:underline cursor-pointer"
                      >
                        Kirim ulang kode
                      </button>
                    )}
                  </div>

                  {/* Tombol Verifikasi Kode */}
                  <button
                    type="submit"
                    className="w-full py-3 rounded-full bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-sm transition shadow-2xs cursor-pointer"
                  >
                    Verifikasi Kode
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAHAP 3: Buat Kata Sandi Baru */}
          {passwordStep === "NEW_PASSWORD" && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-lg relative"
            >
              <button
                type="button"
                onClick={closePasswordModal}
                aria-label="Tutup"
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <h3 className="text-base font-bold text-gray-900">
                  Ganti Kata Sandi
                </h3>
              </div>
              <p className="text-xs text-gray-500 mb-4">
                Verifikasi berhasil. Masukkan kata sandi baru minimal 6
                karakter.
              </p>

              {passwordError && (
                <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              <form
                onSubmit={handleChangePassword}
                className="space-y-3.5 text-sm"
              >
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      required
                      autoFocus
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
                    onClick={closePasswordModal}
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
          )}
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