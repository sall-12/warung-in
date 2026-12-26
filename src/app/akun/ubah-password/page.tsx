"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Lock, Eye, EyeOff, Check, Phone } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { resolveProfileContact } from "@/lib/auth";
import LoadingPopup from "@/components/LoadingPopup";
import PasswordChangedModal from "@/components/PasswordChangedModal";

function maskPhoneNumber(phone: string): string {
  const clean = phone.trim();
  if (clean.length <= 6) return clean;
  return `${clean.slice(0, 4)}****${clean.slice(-3)}`;
}

export default function UbahPasswordPage() {
  const router = useRouter();

  const [step, setStep] = useState<"verify-current" | "new-password">(
    "verify-current"
  );
  const [accountInfo, setAccountInfo] = useState({
    authEmail: "",
    authPhone: "",
    noHp: "",
  });
  const [isCheckingUser, setIsCheckingUser] = useState(true);

  const [currentPassword, setCurrentPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState({
    title: "Memverifikasi...",
    subtitle: "Mohon tunggu sebentar.",
  });
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadUserAccount = async () => {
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
        setAccountInfo({
          authEmail: user.email ?? "",
          authPhone: user.phone ?? "",
          noHp: contact.noHp || "",
        });
        setIsCheckingUser(false);
      }
    };

    loadUserAccount();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleCurrentPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword.trim() || isLoading) return;

    if (!accountInfo.authEmail && !accountInfo.authPhone) {
      setErrorMsg("Sesi akun tidak ditemukan. Silakan masuk ulang.");
      return;
    }

    setErrorMsg("");
    setLoadingText({
      title: "Memverifikasi Kata Sandi...",
      subtitle: "Sedang mencocokkan kata sandi dengan akun Anda.",
    });
    setIsLoading(true);

    try {
      const credentials = accountInfo.authEmail
        ? { email: accountInfo.authEmail, password: currentPassword }
        : { phone: accountInfo.authPhone, password: currentPassword };

      const { error } = await supabase.auth.signInWithPassword(credentials);

      if (error) {
        setErrorMsg("Kata sandi saat ini salah. Silakan periksa kembali.");
        return;
      }

      setStep("new-password");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    if (newPassword.length < 6) {
      setErrorMsg("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }
    if (newPassword === currentPassword) {
      setErrorMsg(
        "Kata sandi baru tidak boleh sama dengan kata sandi saat ini."
      );
      return;
    }

    setErrorMsg("");
    setLoadingText({
      title: "Menyimpan Kata Sandi...",
      subtitle: "Sedang memperbarui keamanan akun Anda di database.",
    });
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setErrorMsg(
          error.message.toLowerCase().includes("different")
            ? "Kata sandi baru harus berbeda dari kata sandi sebelumnya."
            : "Gagal memperbarui kata sandi: " + error.message
        );
        return;
      }

      setIsSuccessOpen(true);
    } finally {
      setIsLoading(false);
    }
  };

  const maskedPhone = accountInfo.noHp
    ? maskPhoneNumber(accountInfo.noHp)
    : "Nomor terdaftar";

  return (
    <div className="bg-gray-100 min-h-screen py-6 md:py-10 font-sans">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Header Sejajar: Tombol Kembali & Judul */}
        <div className="relative flex items-center justify-center md:justify-start md:gap-4 mb-5 md:mb-6 min-h-7">
          <Link
            href="/akun"
            className="absolute left-0 md:static inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-amber-600 transition cursor-pointer group"
          >
            <span className="w-7 h-7 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-2xs transition">
              <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-amber-600" />
            </span>
          </Link>

          <span className="hidden md:block h-5 w-px bg-gray-300" />

          <h1 className="text-lg md:text-xl font-bold text-gray-900 text-center md:text-left">
            Ubah Kata Sandi
          </h1>
        </div>

        {/* Kartu Utama */}
        <div className="bg-white rounded-2xl border border-gray-200/80 border-t-4 border-t-yellow-400 shadow-xs overflow-hidden">
          <div className="bg-linear-to-r from-amber-50/70 via-yellow-50/40 to-emerald-50/40 px-5 sm:px-8 py-5 border-b border-amber-100/80">
            <h2 className="text-base md:text-lg font-bold text-gray-900">
              {step === "verify-current"
                ? "Masukkan Kata Sandi Saat Ini"
                : "Buat Kata Sandi Baru"}
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              {step === "verify-current"
                ? `Verifikasi kata sandi akun untuk nomor ${maskedPhone}`
                : "Gunakan kombinasi kata sandi yang kuat dan mudah diingat"}
            </p>
          </div>

          <div className="p-5 sm:p-8">
            {isCheckingUser ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-12 bg-gray-200 rounded-xl" />
                <div className="h-4 w-32 bg-gray-100 rounded ml-auto" />
                <div className="h-10 w-36 bg-gray-200 rounded-full ml-auto mt-4" />
              </div>
            ) : step === "verify-current" ? (
              <form
                onSubmit={handleCurrentPasswordSubmit}
                className="space-y-3"
              >
                {accountInfo.noHp && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-xs font-semibold mb-1">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>Akun: {maskedPhone}</span>
                  </div>
                )}

                <div className="relative">
                  <Lock className="w-4.5 h-4.5 shrink-0 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (errorMsg) setErrorMsg("");
                    }}
                    placeholder="Kata Sandi Saat Ini"
                    className="w-full bg-gray-50/70 focus:bg-white border border-gray-300 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-xl py-3.5 pl-11 pr-11 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    aria-label="Tampilkan atau sembunyikan kata sandi"
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                  >
                    {showCurrentPassword ? (
                      <Eye className="w-4.5 h-4.5 shrink-0" />
                    ) : (
                      <EyeOff className="w-4.5 h-4.5 shrink-0" />
                    )}
                  </button>
                </div>

                {errorMsg && (
                  <p className="text-xs font-semibold text-red-500">
                    {errorMsg}
                  </p>
                )}

                {/* Link Lupa Kata Sandi -> langsung ke alur nomor HP */}
                <div className="flex justify-end">
                  <Link
                    href="/lupa-password"
                    className="text-xs sm:text-sm font-semibold text-amber-600 hover:text-yellow-500 hover:underline transition"
                  >
                    Lupa Kata Sandi?
                  </Link>
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full sm:w-auto bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 active:scale-[0.99] text-white font-bold text-xs sm:text-sm px-9 py-3 rounded-full transition shadow-xs cursor-pointer"
                  >
                    Lanjutkan
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSaveNewPassword} className="space-y-4">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#b6ddb9]/45 text-emerald-800 text-xs font-bold mb-1">
                  <Check className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
                  <span>Akun Terverifikasi ({maskedPhone})</span>
                </div>

                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <Lock className="w-4.5 h-4.5 shrink-0 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showNewPassword ? "text" : "password"}
                      required
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (errorMsg) setErrorMsg("");
                      }}
                      placeholder="Minimal 6 karakter"
                      className="w-full bg-gray-50/70 focus:bg-white border border-gray-300 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-xl py-3.5 pl-11 pr-11 text-xs sm:text-sm text-gray-900 focus:outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      aria-label="Tampilkan atau sembunyikan kata sandi baru"
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                    >
                      {showNewPassword ? (
                        <Eye className="w-4.5 h-4.5 shrink-0" />
                      ) : (
                        <EyeOff className="w-4.5 h-4.5 shrink-0" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <Lock className="w-4.5 h-4.5 shrink-0 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errorMsg) setErrorMsg("");
                      }}
                      placeholder="Ulangi kata sandi baru"
                      className="w-full bg-gray-50/70 focus:bg-white border border-gray-300 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-xl py-3.5 pl-11 pr-11 text-xs sm:text-sm text-gray-900 focus:outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      aria-label="Tampilkan atau sembunyikan konfirmasi kata sandi"
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <Eye className="w-4.5 h-4.5 shrink-0" />
                      ) : (
                        <EyeOff className="w-4.5 h-4.5 shrink-0" />
                      )}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs font-semibold text-red-500">
                    {errorMsg}
                  </p>
                )}

                <div className="pt-3 flex justify-end gap-3">
                  <Link
                    href="/akun"
                    className="px-6 py-2.5 rounded-full border border-gray-300 text-gray-700 font-semibold text-xs sm:text-sm hover:bg-gray-50 transition"
                  >
                    Batal
                  </Link>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 active:scale-[0.99] text-white font-bold text-xs sm:text-sm px-7 py-2.5 rounded-full transition shadow-xs cursor-pointer"
                  >
                    Simpan Kata Sandi
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <LoadingPopup
        isOpen={isLoading}
        title={loadingText.title}
        subtitle={loadingText.subtitle}
      />

      {isSuccessOpen && (
        <PasswordChangedModal
          description="Kata sandi akun Warung.in Anda berhasil diubah. Gunakan kata sandi baru saat masuk berikutnya."
          ctaHref="/akun"
          ctaLabel="Kembali ke Pusat Akun"
        />
      )}
    </div>
  );
}