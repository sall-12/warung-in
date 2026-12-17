"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Phone,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ChevronLeft,
  X,
  Check,
} from "lucide-react";
import { normalizePhoneNumber } from "@/lib/auth";
import LoadingPopup from "@/components/LoadingPopup";

function maskPhoneNumber(phone: string): string {
  const normalized = normalizePhoneNumber(phone);
  if (normalized.length <= 6) return normalized;
  const prefix = normalized.slice(0, 4);
  const suffix = normalized.slice(-2);
  return `${prefix}******${suffix}`;
}

export default function LupaPasswordPage() {
  const router = useRouter();
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [step, setStep] = useState<"INPUT_PHONE" | "NEW_PASSWORD">(
    "INPUT_PHONE"
  );
  const [noHp, setNoHp] = useState("");
  const [resetToken, setResetToken] = useState("");

  // State Modal OTP 6 Kotak
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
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
  const [otpErrorMsg, setOtpErrorMsg] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  // State Form Kata Sandi Baru
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState({
    title: "Memproses...",
    subtitle: "Mohon tunggu sebentar.",
  });

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(
      () => setResendCooldown((prev) => Math.max(0, prev - 1)),
      1000
    );
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const resetOtpBoxes = () => {
    setOtpDigits(["", "", "", "", "", ""]);
    setFocusedOtpIndex(0);
  };

  // Handler 6 Kotak OTP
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

  // 1. Kirim Kode OTP ke Nomor HP
  const requestOtpToPhone = async () => {
    const normalizedPhone = normalizePhoneNumber(noHp);
    if (normalizedPhone.length < 9) {
      setErrorMsg("Masukkan nomor HP yang valid (minimal 9 digit).");
      return;
    }

    setErrorMsg("");
    setOtpErrorMsg("");
    setIsOtpModalOpen(false);
    setLoadingText({
      title: "Mengirim Kode OTP...",
      subtitle: `Kode verifikasi sedang dikirim ke ${normalizedPhone}.`,
    });
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noHp: normalizedPhone }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Gagal mengirim kode OTP ke nomor HP.");
        return;
      }

      setDevOtpHint(
        process.env.NODE_ENV !== "production" && typeof data.devOtp === "string"
          ? data.devOtp
          : null
      );
      resetOtpBoxes();
      setResendCooldown(60);
      setIsOtpModalOpen(true);

      window.setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 60);
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    await requestOtpToPhone();
  };

  // 2. Verifikasi 6 Digit Kode OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpErrorMsg("");

    const cleanedOtp = otpDigits.join("").replace(/\D/g, "").trim();
    if (cleanedOtp.length < 6) {
      setOtpErrorMsg("Masukkan 6 digit kode yang dikirim ke nomor HP.");
      return;
    }

    const normalizedPhone = normalizePhoneNumber(noHp);

    setIsOtpModalOpen(false);
    setLoadingText({
      title: "Memverifikasi Kode...",
      subtitle: "Sedang mencocokkan kode verifikasi.",
    });
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          noHp: normalizedPhone,
          otp: cleanedOtp,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.resetToken) {
        setOtpErrorMsg(data.error || "Kode OTP tidak valid.");
        setIsOtpModalOpen(true);
        return;
      }

      setResetToken(data.resetToken);
      setDevOtpHint(null);
      resetOtpBoxes();
      setNewPassword("");
      setConfirmPassword("");
      setStep("NEW_PASSWORD");
    } catch {
      setOtpErrorMsg("Gagal memverifikasi kode OTP. Silakan coba lagi.");
      setIsOtpModalOpen(true);
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Simpan Kata Sandi Baru
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (newPassword.length < 6) {
      setErrorMsg("Kata sandi baru minimal 6 karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    const normalizedPhone = normalizePhoneNumber(noHp);

    setLoadingText({
      title: "Menyimpan Kata Sandi...",
      subtitle: "Memperbarui kata sandi akun Anda.",
    });
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          noHp: normalizedPhone,
          resetToken,
          newPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Gagal memperbarui kata sandi.");
        return;
      }

      setNewPassword("");
      setConfirmPassword("");
      setResetToken("");
      setIsSuccessModalOpen(true);
    } catch {
      setErrorMsg("Terjadi kesalahan saat menyimpan kata sandi baru.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-gray-100 flex flex-col py-6 md:py-10 font-sans">
      {/* Tombol Kembali */}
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
      <main className="my-auto max-w-md w-full mx-auto px-4 sm:px-0 py-4">
        <div className="bg-white rounded-3xl border border-gray-200/80 border-t-4 border-t-yellow-400 shadow-[0_10px_35px_rgba(0,0,0,0.06)] px-6 py-8 sm:px-8 sm:py-10">
          {/* Header Logo */}
          <div className="flex flex-col items-center text-center mb-7">
            <Image
              src="/warungin.png"
              alt="Logo Warung.in"
              width={145}
              height={40}
              className="w-[130px] sm:w-[140px] h-auto object-contain mb-4"
              priority
            />
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
              {step === "INPUT_PHONE"
                ? "Lupa Kata Sandi"
                : "Buat Kata Sandi Baru"}
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1.5">
              {step === "INPUT_PHONE"
                ? "Masukkan nomor HP terdaftar untuk menerima kode verifikasi OTP"
                : `Buat kata sandi baru untuk nomor ${maskPhoneNumber(noHp)}`}
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm text-red-700">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === "INPUT_PHONE" ? (
            <form onSubmit={handleSendOtpSubmit} className="space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                  Nomor HP
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    required
                    autoFocus
                    value={noHp}
                    onChange={(e) => setNoHp(e.target.value)}
                    placeholder="081234567890"
                    className="w-full bg-[#f4f7fa] focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-3 pl-11 pr-4 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs sm:text-sm py-3 rounded-full transition shadow-xs cursor-pointer"
                >
                  Kirim Kode OTP
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              {/* Kata Sandi Baru */}
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                  Kata Sandi Baru
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoFocus
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full bg-[#f4f7fa] focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-3 pl-11 pr-11 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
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

              {/* Konfirmasi Kata Sandi Baru */}
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                  Konfirmasi Kata Sandi Baru
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                    className="w-full bg-[#f4f7fa] focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-3 pl-11 pr-11 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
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

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs sm:text-sm py-3 rounded-full transition shadow-xs cursor-pointer"
                >
                  Simpan Kata Sandi
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      {/* Modal "Masukan Kode" 6 Kotak */}
      {isOtpModalOpen && (
        <div
          onClick={() => setIsOtpModalOpen(false)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl relative"
          >
            {/* Bar gradien atas */}
            <div className="h-2.5 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />

            <div className="px-6 sm:px-8 pt-6 pb-8">
              <button
                type="button"
                onClick={() => setIsOtpModalOpen(false)}
                aria-label="Tutup"
                className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 mb-1.5">
                Masukan Kode
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 mb-5">
                Masukkan kode 6 digit yang dikirim ke nomor{" "}
                <strong className="font-bold text-gray-800">
                  {maskPhoneNumber(noHp)}
                </strong>
              </p>

              {devOtpHint && (
                <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-800">
                  Kode OTP (Mode Dev):{" "}
                  <strong className="font-mono font-extrabold tracking-widest">
                    {devOtpHint}
                  </strong>
                </div>
              )}

              {otpErrorMsg && (
                <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{otpErrorMsg}</span>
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
                      onClick={requestOtpToPhone}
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
        </div>
      )}

      {/* Modal Kata Sandi Berhasil Diubah */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-gray-100 text-center">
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
                Kata sandi akun kamu telah diperbarui. Silakan masuk kembali
                menggunakan kata sandi baru.
              </p>

              <button
                type="button"
                onClick={() => router.replace("/login")}
                className="w-full py-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                Masuk Sekarang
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