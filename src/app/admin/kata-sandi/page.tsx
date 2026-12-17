"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  KeyRound,
  Mail,
  ShieldCheck,
  Eye,
  EyeOff,
  Check,
  X,
  AlertCircle,
  Lock,
  Send,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";
import LoadingPopup from "@/components/LoadingPopup";

export default function AdminKataSandiPage() {
  const router = useRouter();

  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");

  // Tahap alur: "OTP_REQUEST" -> "NEW_PASSWORD"
  const [step, setStep] = useState<"OTP_REQUEST" | "NEW_PASSWORD">(
    "OTP_REQUEST"
  );

  // State Modal Verifikasi OTP (sama seperti alur user)
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  // State Form Kata Sandi Baru
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // State Feedback & Modal Sukses
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState({
    title: "Memproses...",
    subtitle: "Mohon tunggu sebentar.",
  });

  useEffect(() => {
    let isMounted = true;

    const verifyAdmin = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted) return;

      if (!user || !user.email) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (!isMounted) return;

      if (profile?.role !== "admin") {
        router.replace("/");
        return;
      }

      setAdminEmail(user.email);
      setIsAuthChecked(true);
    };

    verifyAdmin();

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

  if (!isAuthChecked) {
    return null;
  }

  // 1. Kirim kode OTP Lupa Kata Sandi ke email admin
  const handleSendOtp = async () => {
    if (!adminEmail || isLoading) return;
    setErrorMsg(null);
    setLoadingText({
      title: "Mengirim Kode OTP...",
      subtitle: `Kode verifikasi dikirim ke ${adminEmail}.`,
    });
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(adminEmail);
      if (error) {
        throw new Error(error.message);
      }

      setOtpCode("");
      setResendCooldown(60);
      setIsOtpModalOpen(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal mengirim kode OTP ke email admin."
      );
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Verifikasi 6 digit OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedOtp = otpCode.replace(/\D/g, "").trim();
    if (cleanedOtp.length < 6) {
      setErrorMsg("Masukkan 6 digit kode OTP yang dikirim ke email.");
      return;
    }

    setErrorMsg(null);
    setIsOtpModalOpen(false);
    setLoadingText({
      title: "Memverifikasi OTP...",
      subtitle: "Sedang mencocokkan kode verifikasi.",
    });
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.verifyOtp({
        email: adminEmail,
        token: cleanedOtp,
        type: "recovery",
      });

      if (error) {
        setIsOtpModalOpen(true);
        throw new Error("Kode OTP tidak valid atau sudah kedaluwarsa.");
      }

      setNewPassword("");
      setConfirmPassword("");
      setStep("NEW_PASSWORD");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Verifikasi OTP gagal."
      );
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Langsung simpan kata sandi baru
  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword.length < 6) {
      setErrorMsg("Kata sandi baru minimal harus 6 karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    setLoadingText({
      title: "Menyimpan Kata Sandi...",
      subtitle: "Memperbarui kata sandi akun admin.",
    });
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        throw new Error(error.message);
      }

      setNewPassword("");
      setConfirmPassword("");
      setStep("OTP_REQUEST");
      setIsSuccessModalOpen(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui kata sandi admin."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden bg-gray-100 flex flex-col md:flex-row font-sans">
      <AdminSidebar />

      <div className="flex-1 min-w-0 md:h-full md:overflow-y-auto">
        <main className="p-4 sm:p-6 md:p-8 max-w-2xl mx-auto w-full">
          {/* Header Halaman */}
          <div className="mb-6">
            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">
                Lupa &amp; Ubah Kata Sandi
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-gray-500">
              Verifikasi email admin terlebih dahulu untuk mengatur ulang dan
              memasukkan kata sandi baru.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-red-400 hover:text-red-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Kartu Utama */}
          <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />

            <div className="p-6 sm:p-8">
              {step === "OTP_REQUEST" ? (
                <div className="space-y-5">
                  <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80">
                    <div className="w-10 h-10 rounded-xl bg-white border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-500">
                        Email Akun Admin Terdaftar
                      </p>
                      <p className="text-sm sm:text-base font-bold text-gray-900 truncate mt-0.5">
                        {adminEmail}
                      </p>
                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                        Kami akan mengirimkan 6 digit kode OTP ke email di atas
                        untuk membuka form kata sandi baru.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={isLoading}
                      className="flex-1 py-3 px-5 rounded-full bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 text-white font-bold text-xs sm:text-sm transition shadow-2xs inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Kirim Kode OTP ke Email</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setStep("NEW_PASSWORD");
                      }}
                      className="py-3 px-5 rounded-full border border-gray-300 hover:border-yellow-400 hover:bg-yellow-50 text-gray-700 font-semibold text-xs sm:text-sm transition cursor-pointer"
                    >
                      Langsung Ubah Sandi
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSaveNewPassword} className="space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
                    <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
                    <div>
                      <h2 className="text-sm sm:text-base font-bold text-gray-900">
                        Masukkan Kata Sandi Baru
                      </h2>
                      <p className="text-xs text-gray-500">
                        Buat kata sandi baru minimal 6 karakter untuk{" "}
                        <strong className="text-gray-700">{adminEmail}</strong>
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                      Kata Sandi Baru
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showNewPassword ? "text" : "password"}
                        required
                        minLength={6}
                        autoFocus
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full border border-gray-300 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-xl py-2.5 pl-10 pr-11 text-xs sm:text-sm text-gray-900 focus:outline-none transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label="Tampilkan kata sandi baru"
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                      Konfirmasi Kata Sandi Baru
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi kata sandi baru"
                        className="w-full border border-gray-300 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-xl py-2.5 pl-10 pr-11 text-xs sm:text-sm text-gray-900 focus:outline-none transition"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword((prev) => !prev)
                        }
                        aria-label="Tampilkan konfirmasi kata sandi"
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setStep("OTP_REQUEST");
                      }}
                      className="flex-1 py-2.5 rounded-full border border-gray-300 text-gray-700 font-semibold text-xs sm:text-sm hover:bg-gray-50 transition cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm transition shadow-2xs cursor-pointer"
                    >
                      Simpan Kata Sandi
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Modal Verifikasi Kode OTP */}
      {isOtpModalOpen && (
        <div
          onClick={() => setIsOtpModalOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-gray-100 relative"
          >
            <div className="h-1.5 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />
            <div className="p-6 text-center">
              <button
                type="button"
                onClick={() => setIsOtpModalOpen(false)}
                aria-label="Tutup"
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
                <ShieldCheck className="w-6 h-6" />
              </div>

              <h3 className="text-base sm:text-lg font-extrabold text-gray-900 mb-1">
                Verifikasi Kode OTP
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                Masukkan 6 digit kode verifikasi yang dikirim ke{" "}
                <strong className="text-gray-800">{adminEmail}</strong>
              </p>

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  autoFocus
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full text-center tracking-[0.5em] font-mono text-xl font-extrabold border border-gray-300 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-2xl py-3 px-4 text-gray-900 focus:outline-none"
                />

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm transition cursor-pointer"
                >
                  Verifikasi &amp; Lanjut
                </button>
              </form>

              <div className="mt-4 text-xs text-gray-500">
                {resendCooldown > 0 ? (
                  <span>Kirim ulang kode dalam {resendCooldown} detik</span>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    className="font-bold text-amber-600 hover:underline cursor-pointer"
                  >
                    Kirim Ulang Kode OTP
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Kata Sandi Berhasil Diubah */}
      {isSuccessModalOpen && (
        <div
          onClick={() => setIsSuccessModalOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-gray-100 text-center"
          >
            <div className="h-2 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />
            <div className="p-6 sm:p-7">
              <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm">
                  <Check className="w-7 h-7 stroke-[3]" />
                </div>
              </div>

              <h3 className="text-base sm:text-lg font-extrabold text-gray-900 mb-1.5">
                Kata Sandi Berhasil Diubah!
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 leading-relaxed mb-5">
                Kata sandi akun admin telah diperbarui. Gunakan kata sandi baru
                saat masuk kembali.
              </p>

              <button
                type="button"
                onClick={() => setIsSuccessModalOpen(false)}
                className="w-full py-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      <LoadingPopup
        isOpen={isLoading}
        title={loadingText.title}
        subtitle={loadingText.subtitle}
      />
    </div>
  );
}