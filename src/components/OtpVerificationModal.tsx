"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;
const LAST_INDEX = OTP_LENGTH - 1;

const createEmptyOtp = () =>
  Array.from({ length: OTP_LENGTH }, () => "" as string);

interface OtpVerificationModalProps {
  email: string;
  onClose: () => void;
  onVerified: () => void;
}

export default function OtpVerificationModal({
  email,
  onClose,
  onVerified,
}: OtpVerificationModalProps) {
  const [digits, setDigits] = useState<string[]>(createEmptyOtp);
  const [resendTimer, setResendTimer] = useState(RESEND_SECONDS);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const isComplete = digits.every((digit) => digit !== "");

  useEffect(() => {
    const focusTimer = setTimeout(() => inputRefs.current[0]?.focus(), 100);
    return () => clearTimeout(focusTimer);
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    setDigits((prev) => prev.map((item, i) => (i === index ? digit : item)));
    if (digit && index < LAST_INDEX) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < LAST_INDEX) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;

    const updated = createEmptyOtp();
    pasted.split("").forEach((char, idx) => {
      updated[idx] = char;
    });
    setDigits(updated);
    inputRefs.current[Math.min(pasted.length, LAST_INDEX)]?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isComplete) return;
    onVerified();
  };

  return (
    <div
      onClick={onClose}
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
            onClick={onClose}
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
            <span className="font-semibold text-gray-700">{email}</span>
          </p>

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-6 gap-2.5 sm:gap-3.5 mb-6">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  aria-label={`Digit ke-${index + 1}`}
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
                  onClick={() => setResendTimer(RESEND_SECONDS)}
                  className="font-bold text-amber-600 hover:text-yellow-500 hover:underline cursor-pointer"
                >
                  Kirim Ulang Kode
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={!isComplete}
              className="w-full bg-yellow-400 hover:bg-yellow-500 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed text-white font-bold text-xs sm:text-sm py-3.5 rounded-full transition cursor-pointer"
            >
              Verifikasi Kode
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
