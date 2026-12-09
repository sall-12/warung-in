"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  X,
  Check,
  ChevronLeft,
} from "lucide-react";
import LoadingPopup from "@/components/LoadingPopup";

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

  // Pop-Up Kode 6 Digit
  const [isOtpOpen, setIsOtpOpen] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>([
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
  const [resendTimer, setResendTimer] = useState(30);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);

  useEffect(() => {
    if (!isOtpOpen || resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOtpOpen, resendTimer]);

  const maskEmail = (raw: string) => {
    const [name, domain] = raw.split("@");
    if (!name || !domain) return raw;
    return `${name.slice(0, 4)}******@${domain}`;
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 900));
    setIsLoading(false);

    setOtpDigits(["", "", "", "", "", ""]);
    setResendTimer(30);
    setIsOtpOpen(true);

    setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 100);
  };

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const updated = [...otpDigits];
    updated[index] = digit;
    setOtpDigits(updated);
    if (digit && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    const updated = ["", "", "", "", "", ""];
    pasted.split("").forEach((char, idx) => {
      updated[idx] = char;
    });
    setOtpDigits(updated);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const isOtpComplete = otpDigits.every((d) => d !== "");

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOtpComplete) return;
    setIsOtpOpen(false);
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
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
    await new Promise((resolve) => setTimeout(resolve, 900));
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

      {/* Pop-Up Masukan Kode 6 Digit */}
      {isOtpOpen && (
        <div
          onClick={() => setIsOtpOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-gray-100 relative"
          >
            <div className="h-1.5 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />
            <div className="p-7 sm:p-9">
              <button
                type="button"
                onClick={() => setIsOtpOpen(false)}
                aria-label="Tutup"
                className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-1.5">
                Masukan Kode
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 leading-relaxed mb-7">
                Masukkan kode 6 digit yang dikirim di email{" "}
                <span className="font-semibold text-gray-700">
                  {maskEmail(email)}
                </span>
              </p>

              <form onSubmit={handleVerifyOtp}>
                <div className="grid grid-cols-6 gap-2.5 sm:gap-3.5 mb-6">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      onPaste={handleOtpPaste}
                      className="w-full h-14 sm:h-16 text-center text-xl sm:text-2xl font-extrabold text-gray-900 bg-[#dce1e7]/70 focus:bg-white border-2 border-transparent focus:border-yellow-400 rounded-2xl focus:outline-none transition"
                    />
                  ))}
                </div>

                <div className="text-center text-xs sm:text-sm text-gray-500 mb-6">
                  {resendTimer > 0 ? (
                    <span>
                      Kirim ulang kode dalam{" "}
                      <strong className="text-amber-600">{resendTimer}d</strong>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setResendTimer(30)}
                      className="font-bold text-amber-600 hover:text-yellow-500 hover:underline cursor-pointer"
                    >
                      Kirim Ulang Kode
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!isOtpComplete}
                  className="w-full bg-yellow-400 hover:bg-yellow-500 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed text-white font-bold text-xs sm:text-sm py-3.5 rounded-full transition cursor-pointer"
                >
                  Verifikasi Kode
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      <LoadingPopup
        isOpen={isLoading}
        title="Memproses..."
        subtitle="Mohon tunggu sebentar."
      />

      {isSuccessOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-gray-100">
            <div className="h-2 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />
            <div className="p-8 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center shadow-md">
                  <Check className="w-7 h-7 stroke-[3]" />
                </div>
              </div>

              <h3 className="text-base sm:text-lg font-extrabold text-gray-900 mb-1.5">
                Kata Sandi Berhasil Diubah!
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 leading-relaxed mb-6">
                Silakan masuk kembali menggunakan kata sandi baru Anda.
              </p>

              <Link
                href="/login"
                className="w-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm py-3 rounded-full transition text-center"
              >
                Masuk Sekarang
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}