"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    router.push("/");
  };

  return (
    <div className="min-h-[100dvh] bg-white flex flex-col px-5 py-8 font-sans">
      <main className="my-auto max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-12 items-center">
        {/* Header Ringkas Khusus Tampilan HP (Anti Terpotong) */}
        <div className="flex flex-col items-center text-center md:hidden">
          <Link href="/" className="mb-2.5">
            <Image
              src="/warungin.png"
              alt="Logo Warung.in"
              width={145}
              height={40}
              className="w-[135px] h-auto object-contain"
              priority
            />
          </Link>
          <p className="text-xs text-gray-500 max-w-[260px] leading-relaxed">
            Belanja kebutuhan harian jadi lebih hemat dan praktis.
          </p>
        </div>

        {/* Kolom Kiri Khusus Desktop: Ilustrasi Keranjang & Teks Sapaan */}
        <div className="hidden md:flex md:col-span-6 flex-col items-start text-left">
          <div className="w-52 h-40 mb-5 flex items-center justify-center">
            <svg
              viewBox="0 0 220 170"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-full drop-shadow-xs"
            >
              {/* Karung Beras / Tepung */}
              <rect x="44" y="28" width="46" height="68" rx="8" fill="#E8DCC4" />
              <rect x="52" y="42" width="30" height="32" rx="15" fill="#F8F5EE" />
              <path d="M56 58C61 52 71 52 76 58" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" />

              {/* Sayuran Hijau */}
              <ellipse cx="105" cy="45" rx="16" ry="28" transform="rotate(-12 105 45)" fill="#4ADE80" />
              <ellipse cx="118" cy="48" rx="14" ry="26" transform="rotate(10 118 48)" fill="#22C55E" />

              {/* Wortel */}
              <path d="M134 32L122 86L136 86L144 35C145 31 135 29 134 32Z" fill="#FB923C" />
              <path d="M138 30C136 22 132 19 130 18M140 30C143 22 147 20 149 19" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" />

              {/* Roti Baguette */}
              <rect x="148" y="22" width="24" height="82" rx="12" transform="rotate(18 148 22)" fill="#D99B52" />
              <path d="M148 40L158 44M143 56L153 60M138 72L148 76" stroke="#B47832" strokeWidth="2.5" strokeLinecap="round" />

              {/* Tomat / Paprika Merah */}
              <circle cx="114" cy="84" r="18" fill="#EF4444" />
              <path d="M114 66L110 61M114 66L118 61M114 66V60" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />

              {/* Kubis / Selada Bawah */}
              <circle cx="78" cy="94" r="20" fill="#86EFAC" />

              {/* Badan Keranjang Kawat */}
              <path d="M36 74H184L172 136H48L36 74Z" fill="#9CA3AF" fillOpacity="0.18" stroke="#6B7280" strokeWidth="3" strokeLinejoin="round" />
              <path d="M40 94H180M44 115H176" stroke="#6B7280" strokeWidth="2" />
              <path d="M64 74L70 136M92 74L95 136M120 74L120 136M148 74L145 136" stroke="#6B7280" strokeWidth="2" />
              <rect x="32" y="70" width="156" height="6" rx="3" fill="#4B5563" />

              {/* Gagang Keranjang */}
              <path d="M74 72L96 34M146 72L124 34" stroke="#4B5563" strokeWidth="3.5" strokeLinecap="round" />

              {/* Wadah Telur di Depan Kanan */}
              <rect x="116" y="114" width="66" height="24" rx="5" fill="#D6B899" stroke="#B59472" strokeWidth="1.5" />
              <circle cx="129" cy="112" r="7" fill="#F3D2B3" />
              <circle cx="143" cy="112" r="7" fill="#E8B88A" />
              <circle cx="157" cy="112" r="7" fill="#F3D2B3" />
              <circle cx="170" cy="112" r="7" fill="#E8B88A" />
            </svg>
          </div>

          <h1 className="text-3xl font-bold text-yellow-400 mb-3 tracking-tight">
            Hallo, Sobat Belanja!
          </h1>

          <p className="text-base font-semibold text-gray-700 mb-3 max-w-md leading-snug">
            Belanja kebutuhan harian jadi lebih hemat dan praktis.
          </p>
           
          <p className="text-sm text-gray-500 max-w-md leading-relaxed">
            Masuk untuk cek stok sembako terbaru, atur alamat pengiriman, dan pantau status{" "}
            <span className="text-gray-600 font-medium">pesananmu</span> dengan mudah.
          </p>
        </div>

        {/* Kolom Kanan: Kartu Form Login */}
        <div className="md:col-span-6 flex justify-center md:justify-end">
          <div className="w-full max-w-[390px] bg-white rounded-3xl border border-gray-100 shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-6 sm:p-9">
            <h2 className="text-lg sm:text-xl font-bold text-yellow-400 text-center mb-6">
              Masuk ke Akun
            </h2>

            <form onSubmit={handleLogin} className="space-y-3.5">
              {/* Input Email / Username */}
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Email / Username"
                  className="w-full bg-[#f4f7fa] focus:bg-white border border-transparent focus:border-yellow-400 rounded-full py-3 pl-11 pr-5 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
                />
              </div>

              {/* Input Password */}
              <div>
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

                {/* Link Lupa Password */}
                <div className="text-right mt-2">
                  <Link
                    href="/lupa-password"
                    className="text-[11px] sm:text-xs font-medium text-yellow-400 hover:text-yellow-500 transition"
                  >
                    Lupa password?
                  </Link>
                </div>
              </div>

              {/* Tombol Log In */}
              <div className="pt-1">
                <button
                  type="submit"
                  className="w-full bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs sm:text-sm py-3 rounded-full transition shadow-xs cursor-pointer"
                >
                  Log In
                </button>
              </div>
            </form>

            {/* Link Daftar */}
            <p className="text-center text-[11px] sm:text-xs text-gray-500 mt-5">
              Belum punya akun?{" "}
              <Link
                href="/register"
                className="text-yellow-400 hover:text-yellow-500 font-semibold transition"
              >
                Daftar
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}