"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Mail, Lock, Eye, EyeOff } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Password dan Konfirmasi Password tidak sama.");
      return;
    }

    // Sementara langsung arahkan ke halaman Login setelah berhasil daftar
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4 py-10 font-sans">
      {/* Logo Warung.in di Atas Kartu */}
      <Link href="/" className="mb-6">
        <Image
          src="/warungin.png"
          alt="Logo Warung.in"
          width={160}
          height={45}
          className="w-[140px] sm:w-[160px] h-auto object-contain"
          priority
        />
      </Link>

      {/* Kartu Form Buat Akun */}
      <div className="w-full max-w-[390px] bg-white rounded-3xl border border-gray-100 shadow-[0_10px_35px_rgba(0,0,0,0.06)] p-7 sm:p-10">
        <h1 className="text-lg sm:text-xl font-bold text-yellow-400 text-center mb-7">
          Buat Akun
        </h1>

        <form onSubmit={handleRegister} className="space-y-4">
          {/* Input Username */}
          <div className="relative">
            <User className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Nama Pengguna"
              className="w-full bg-[#f4f7fa] focus:bg-white border border-transparent focus:border-yellow-400 rounded-full py-3 pl-11 pr-5 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
            />
          </div>

          {/* Input Email */}
          <div className="relative">
            <Mail className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              required
              value={emailOrPhone}
              onChange={(e) => setEmailOrPhone(e.target.value)}
              placeholder="Email"
              className="w-full bg-[#f4f7fa] focus:bg-white border border-transparent focus:border-yellow-400 rounded-full py-3 pl-11 pr-5 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
            />
          </div>

          {/* Input Password */}
          <div className="relative">
            <Lock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full bg-[#f4f7fa] focus:bg-white border border-transparent focus:border-yellow-400 rounded-full py-3 pl-11 pr-11 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition cursor-pointer"
            >
              {showPassword ? (
                <Eye className="w-4 h-4" />
              ) : (
                <EyeOff className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Input Konfirmasi Password */}
          <div className="relative">
            <Lock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={showConfirmPassword ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Konfirmasi Password"
              className="w-full bg-[#f4f7fa] focus:bg-white border border-transparent focus:border-yellow-400 rounded-full py-3 pl-11 pr-11 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={
                showConfirmPassword
                  ? "Sembunyikan konfirmasi password"
                  : "Lihat konfirmasi password"
              }
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition cursor-pointer"
            >
              {showConfirmPassword ? (
                <Eye className="w-4 h-4" />
              ) : (
                <EyeOff className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Pesan Error Validasi */}
          {error && (
            <p className="text-xs text-red-500 text-center font-medium">
              {error}
            </p>
          )}

          {/* Tombol Buat */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs sm:text-sm py-3 rounded-full transition shadow-xs cursor-pointer"
            >
              Buat
            </button>
          </div>
        </form>

        {/* Link Kembali ke Login */}
        <p className="text-center text-[11px] sm:text-xs text-gray-500 mt-5">
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="text-yellow-400 hover:text-yellow-500 font-semibold transition"
          >
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}