"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Mail, Lock, Eye, EyeOff, ChevronLeft } from "lucide-react";
import LoadingPopup from "@/components/LoadingPopup";
import OtpVerificationModal from "@/components/OtpVerificationModal";
import PasswordChangedModal from "@/components/PasswordChangedModal";
import { delay } from "@/lib/timing";

export default function LupaPasswordPage() {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"input-email" | "new-password">(
    "input-email"
  );

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [isOtpOpen, setIsOtpOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);

  const maskEmail = (raw: string) => {
    const [name, domain] = raw.split("@");
    if (!name || !domain) return raw;
    return `${name.slice(0, 4)}******@${domain}`;
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsLoading(true);
    await delay(900);
    setIsLoading(false);

    setIsOtpOpen(true);
  };

  const handleVerifyOtp = async () => {
    setIsOtpOpen(false);
    setIsLoading(true);
    await delay(800);
    setIsLoading(false);
    setStep("new-password");
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setErrorMsg("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }
    setErrorMsg("");
    setIsLoading(true);
    await delay(900);
    setIsLoading(false);
    setIsSuccessOpen(true);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-gray-100 flex flex-col py-6 md:py-10 font-sans">
      {/* Tombol Kembali di Pinggir Kiri Atas */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 md:px-12 mb-4">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-amber-600 transition group"
        >
          <span className="w-8 h-8 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-2xs transition">
            <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-amber-600" />
          </span>
          <span>Kembali ke Login</span>
        </Link>
      </div>

      {/* Kartu Utama */}
      <main className="my-auto max-w-lg w-full mx-auto px-4 sm:px-0 py-4">
        <div className="bg-white rounded-3xl border border-gray-200/80 border-t-4 border-t-yellow-400 shadow-[0_10px_35px_rgba(0,0,0,0.06)] px-6 py-9 sm:px-10 sm:py-12">
          {/* Header Logo & Judul */}
          <div className="flex flex-col items-center text-center mb-8">
            <Image
              src="/warungin.png"
              alt="Logo Warung.in"
              width={150}
              height={42}
              className="w-[135px] sm:w-[150px] h-auto object-contain mb-5"
              priority
            />

            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
              {step === "input-email"
                ? "Lupa Kata Sandi?"
                : "Buat Kata Sandi Baru"}
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-2 max-w-sm leading-relaxed">
              {step === "input-email"
                ? "Masukkan email yang terdaftar pada akun Warung.in untuk menerima kode verifikasi 6 digit."
                : `Silakan buat kata sandi baru untuk akun ${maskEmail(email)}`}
            </p>
          </div>

          {step === "input-email" ? (
            <form onSubmit={handleSendCode} className="space-y-5">
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contoh@gmail.com"
                    className="w-full bg-[#f4f7fa] focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-3.5 pl-12 pr-5 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs sm:text-sm py-3.5 rounded-full transition shadow-xs cursor-pointer"
              >
                Kirim Kode Verifikasi
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                  Kata Sandi Baru
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full bg-[#f4f7fa] focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-3.5 pl-12 pr-12 text-xs sm:text-sm text-gray-800 focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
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
                <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                  Konfirmasi Kata Sandi Baru
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                    className="w-full bg-[#f4f7fa] focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-3.5 pl-12 pr-12 text-xs sm:text-sm text-gray-800 focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <EyeOff className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs font-semibold text-red-500 text-center pt-1">
                  {errorMsg}
                </p>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs sm:text-sm py-3.5 rounded-full transition shadow-xs cursor-pointer"
                >
                  Simpan Kata Sandi
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      {isOtpOpen && (
        <OtpVerificationModal
          email={maskEmail(email)}
          onClose={() => setIsOtpOpen(false)}
          onVerified={handleVerifyOtp}
        />
      )}

      <LoadingPopup
        isOpen={isLoading}
        title="Memproses..."
        subtitle="Mohon tunggu sebentar."
      />

      {isSuccessOpen && (
        <PasswordChangedModal
          description="Silakan masuk kembali menggunakan kata sandi baru Anda."
          ctaHref="/login"
          ctaLabel="Masuk Sekarang"
        />
      )}
    </div>
  );
}