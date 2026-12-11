"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import LoadingPopup from "@/components/LoadingPopup";

export default function RegisterPage() {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!nama.trim()) {
      setErrorMsg("Nama lengkap wajib diisi.");
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Kata sandi minimal 6 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setIsLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          nama: nama.trim(),
          role: "pembeli",
        },
      },
    });

    setIsLoading(false);

    if (error) {
      if (error.message.toLowerCase().includes("already registered")) {
        setErrorMsg("Email ini sudah terdaftar. Silakan langsung masuk.");
      } else {
        setErrorMsg(error.message || "Gagal mendaftar. Silakan coba lagi.");
      }
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const redirectTo = params.get("redirect");

    // Jika sesi langsung aktif (tanpa perlu konfirmasi email), langsung masuk
    if (data.session) {
      if (redirectTo && redirectTo.startsWith("/")) {
        router.replace(redirectTo);
      } else {
        router.replace("/");
      }
      router.refresh();
      return;
    }

    setSuccessMsg(
      "Pendaftaran berhasil! Silakan periksa email Anda untuk verifikasi atau masuk ke akun."
    );
    setTimeout(() => {
      router.push(
        redirectTo ? `/login?redirect=${encodeURIComponent(redirectTo)}` : "/login"
      );
    }, 1500);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-gray-100 flex flex-col py-6 md:py-10 font-sans">
      {/* Tombol Kembali */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 md:px-12 mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-amber-600 transition group"
        >
          <span className="w-8 h-8 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-2xs transition">
            <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-amber-600" />
          </span>
          <span>Kembali ke Beranda</span>
        </Link>
      </div>

      {/* Kartu Register */}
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
              Buat Akun Baru
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1.5">
              Daftar untuk mulai berbelanja di Warung.in
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm text-red-700">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm text-emerald-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            {/* Nama Lengkap */}
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                Nama Lengkap
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Masukkan nama lengkap"
                  className="w-full bg-[#f4f7fa] focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-3 pl-11 pr-4 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contoh@gmail.com"
                  className="w-full bg-[#f4f7fa] focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-3 pl-11 pr-4 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
                />
              </div>
            </div>

            {/* Kata Sandi */}
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full bg-[#f4f7fa] focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-3 pl-11 pr-11 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showPassword ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Konfirmasi Kata Sandi */}
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                Konfirmasi Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  className="w-full bg-[#f4f7fa] focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-3 pl-11 pr-11 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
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
                Daftar
              </button>
            </div>
          </form>

          <p className="text-center text-xs sm:text-sm text-gray-500 mt-6">
            Sudah punya akun?{" "}
            <Link
              href="/login"
              className="font-bold text-amber-600 hover:text-yellow-500 hover:underline"
            >
              Masuk sekarang
            </Link>
          </p>
        </div>
      </main>

      <LoadingPopup
        isOpen={isLoading}
        title="Mendaftarkan Akun..."
        subtitle="Mohon tunggu sebentar."
      />
    </div>
  );
}