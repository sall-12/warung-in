"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ChevronLeft,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import LoadingPopup from "@/components/LoadingPopup";

function getSafeRedirectPath(): string {
  if (typeof window === "undefined") return "/";
  const params = new URLSearchParams(window.location.search);
  const redirectTo = params.get("redirect");
  if (
    redirectTo &&
    redirectTo.startsWith("/") &&
    !redirectTo.startsWith("//")
  ) {
    return redirectTo;
  }
  return "/";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Jika user sudah login di Supabase, langsung arahkan ke tujuan redirect
  useEffect(() => {
    let isMounted = true;

    const checkExistingSession = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || !isMounted) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (!isMounted) return;

      const roleValue = String(
        profile?.role ||
          user.user_metadata?.role ||
          user.app_metadata?.role ||
          ""
      )
        .trim()
        .toLowerCase();

      if (roleValue === "admin") {
        router.replace("/admin");
      } else {
        router.replace(getSafeRedirectPath());
      }
    };

    checkExistingSession();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setErrorMsg("");
    setIsLoading(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (authError || !authData.user) {
        setErrorMsg("Email atau kata sandi salah. Silakan periksa kembali.");
        return;
      }

      // Cek role user di tabel profiles
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .maybeSingle();

      const roleValue = String(
        profile?.role ||
          authData.user.user_metadata?.role ||
          authData.user.app_metadata?.role ||
          ""
      )
        .trim()
        .toLowerCase();

      if (roleValue === "admin") {
        router.replace("/admin");
      } else {
        router.replace(getSafeRedirectPath());
      }
    } finally {
      setIsLoading(false);
    }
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

      {/* Kartu Login */}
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
              Selamat Datang Kembali
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1.5">
              Masuk ke akun Warung.in Anda untuk melanjutkan
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm text-red-700">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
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
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs sm:text-sm font-semibold text-gray-700">
                  Kata Sandi
                </label>
                <Link
                  href="/lupa-password"
                  className="text-xs font-semibold text-amber-600 hover:text-yellow-500 hover:underline"
                >
                  Lupa password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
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

            <div className="pt-2">
              <button
                type="submit"
                className="w-full bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs sm:text-sm py-3 rounded-full transition shadow-xs cursor-pointer"
              >
                Masuk
              </button>
            </div>
          </form>

          <p className="text-center text-xs sm:text-sm text-gray-500 mt-6">
            Belum punya akun?{" "}
            <Link
              href="/register"
              className="font-bold text-amber-600 hover:text-yellow-500 hover:underline"
            >
              Daftar sekarang
            </Link>
          </p>
        </div>
      </main>

      <LoadingPopup
        isOpen={isLoading}
        title="Memverifikasi Akun..."
        subtitle="Mohon tunggu sebentar."
      />
    </div>
  );
}