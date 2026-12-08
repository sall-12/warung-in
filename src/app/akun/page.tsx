"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  ClipboardList,
  Lock,
  LogOut,
  User,
  Pencil,
  X,
} from "lucide-react";

export default function AkunPage() {
  const [profile, setProfile] = useState({
    nama: "Faishal Thoriq Muhamad",
    noHp: "+6289212344321",
    email: "faishalthoriqm@gmail.com",
  });

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(profile);

  const [activeModal, setActiveModal] = useState<
    "alamat" | "pesanan" | "sandi" | "logout" | null
  >(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfile(formData);
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setFormData(profile);
    setIsEditing(false);
  };

  return (
    <div className="bg-gray-100 min-h-[calc(100vh-80px)] py-6 md:py-8 font-sans">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Tombol Kembali */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-yellow-600 transition cursor-pointer group"
          >
            <span className="w-7 h-7 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-xs transition">
              <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-yellow-600" />
            </span>
            Kembali
          </Link>
        </div>

        {/* Layout 2 Kolom */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
          {/* Kolom Kiri: Judul & Info Singkat */}
          <div className="md:col-span-1 pt-1">
            <h1 className="text-lg md:text-xl font-bold text-gray-900">
              Pusat Akun
            </h1>
            <p className="text-xs text-gray-500 mt-1 hidden md:block leading-relaxed">
              Kelola informasi profil, alamat pengiriman, dan keamanan akun Warung.in Anda.
            </p>
          </div>

          {/* Kolom Kanan */}
          <div className="md:col-span-3 space-y-3.5">
            {/* 1. Kartu Profil Utama dengan Banner Gradien Kuning */}
            <div className="bg-white rounded-2xl overflow-hidden shadow-xs border border-gray-100">
              {/* Banner Atas */}
              <div className="h-24 sm:h-28 bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 relative">
                <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15 pointer-events-none" />
                <div className="absolute right-16 bottom-2 w-14 h-14 rounded-full bg-white/15 pointer-events-none" />
              </div>

              <div className="px-6 sm:px-8 pb-6 sm:pb-8">
                {/* Baris Avatar & Tombol Edit */}
                <div className="flex items-end justify-between -mt-10 sm:-mt-12 mb-5 relative z-10">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 border-4 border-white shadow-md flex items-center justify-center text-white">
                    <User className="w-9 h-9 sm:w-11 sm:h-11" />
                  </div>

                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => {
                        setFormData(profile);
                        setIsEditing(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-yellow-50 hover:bg-yellow-400 text-yellow-700 hover:text-white border border-yellow-200 hover:border-yellow-400 text-xs sm:text-sm font-bold transition cursor-pointer shadow-2xs"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Profil
                    </button>
                  )}
                </div>

                {/* Judul & Badge Status */}
                <div className="flex flex-wrap items-center gap-2.5 mb-5">
                  <h2 className="text-base md:text-lg font-bold text-gray-900">
                    Profil Saya
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#b6ddb9]/45 text-emerald-800 text-[11px] font-bold">
                    Pelanggan Warung.in
                  </span>
                </div>

                {/* Tampilan Baca vs Form Edit */}
                {!isEditing ? (
                  <div className="divide-y divide-gray-100 text-xs sm:text-sm border-t border-gray-100">
                    <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                      <span className="text-gray-500 font-medium">
                        Nama Lengkap
                      </span>
                      <span className="sm:col-span-2 text-gray-900 font-semibold">
                        {profile.nama}
                      </span>
                    </div>

                    <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                      <span className="text-gray-500 font-medium">Nomor HP</span>
                      <span className="sm:col-span-2 text-gray-900 font-semibold">
                        {profile.noHp}
                      </span>
                    </div>

                    <div className="pt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                      <span className="text-gray-500 font-medium">Email</span>
                      <span className="sm:col-span-2 text-amber-700 font-semibold text-blue-400 underline-offset-4">
                        {profile.email}
                      </span>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSaveProfile}
                    className="space-y-4 text-sm pt-2 border-t border-gray-100"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                      <label className="text-gray-600 font-medium">
                        Nama Lengkap
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.nama}
                        onChange={(e) =>
                          setFormData({ ...formData, nama: e.target.value })
                        }
                        className="sm:col-span-2 border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                      <label className="text-gray-600 font-medium">
                        Nomor HP
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.noHp}
                        onChange={(e) =>
                          setFormData({ ...formData, noHp: e.target.value })
                        }
                        className="sm:col-span-2 border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                      <label className="text-gray-600 font-medium">Email</label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        className="sm:col-span-2 border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="px-4 py-2 rounded-full border border-gray-300 text-gray-700 font-semibold text-xs hover:bg-gray-50 transition cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs transition shadow-xs cursor-pointer"
                      >
                        Simpan Perubahan
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* 2. Menu: Alamat (Aksen Hijau Pastel) */}
            <button
              type="button"
              onClick={() => setActiveModal("alamat")}
              className="w-full bg-white rounded-xl px-5 py-4 flex items-center justify-between shadow-xs border border-gray-100 hover:border-emerald-300 hover:bg-emerald-50/30 transition cursor-pointer group"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#b6ddb9]/45 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <span className="block text-sm font-bold text-gray-900">
                    Alamat
                  </span>
                  <span className="block text-xs text-gray-500">
                    Atur alamat tujuan pengiriman belanja
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition" />
            </button>

            {/* 3. Menu: Pesanan Saya (Aksen Kuning Warung.in) */}
            <button
              type="button"
              onClick={() => setActiveModal("pesanan")}
              className="w-full bg-white rounded-xl px-5 py-4 flex items-center justify-between shadow-xs border border-gray-100 hover:border-yellow-400 hover:bg-yellow-50/40 transition cursor-pointer group"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-yellow-100 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <span className="block text-sm font-bold text-gray-900">
                    Pesanan Saya
                  </span>
                  <span className="block text-xs text-gray-500">
                    Cek status dan riwayat transaksi Anda
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-amber-600 group-hover:translate-x-0.5 transition" />
            </button>

            {/* 4. Menu: Ganti Kata Sandi (Aksen Biru) */}
            <button
              type="button"
              onClick={() => setActiveModal("sandi")}
              className="w-full bg-white rounded-xl px-5 py-4 flex items-center justify-between shadow-xs border border-gray-100 hover:border-blue-300 hover:bg-blue-50/30 transition cursor-pointer group"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <span className="block text-sm font-bold text-gray-900">
                    Ganti Kata Sandi
                  </span>
                  <span className="block text-xs text-gray-500">
                    Perbarui password untuk keamanan akun
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition" />
            </button>

            {/* 5. Menu: Log Out (Aksen Merah) */}
            <button
              type="button"
              onClick={() => setActiveModal("logout")}
              className="w-full bg-white rounded-xl px-5 py-4 flex items-center justify-between shadow-xs border border-gray-100 hover:border-red-300 hover:bg-red-50/40 transition cursor-pointer group"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <LogOut className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <span className="block text-sm font-bold text-red-600">
                    Log Out
                  </span>
                  <span className="block text-xs text-gray-500">
                    Keluar dari sesi akun saat ini
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-red-500 group-hover:translate-x-0.5 transition" />
            </button>
          </div>
        </div>
      </main>

      {/* Modal Interaktif untuk Sub-Menu */}
      {activeModal && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-lg relative"
          >
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Tutup"
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {activeModal === "alamat" && (
              <div>
                <h3 className="text-base font-bold text-gray-900 mb-3">
                  Alamat Tersimpan
                </h3>
                <div className="border border-emerald-300 bg-emerald-50/50 rounded-xl p-4 text-xs sm:text-sm space-y-1 mb-4">
                  <p className="font-bold text-gray-900">
                    {profile.nama} ({profile.noHp})
                  </p>
                  <p className="text-gray-600 leading-relaxed">
                    Jalan Bojong Salak, RT.3/RW.22, Cilampeni, Katapang, Kab.
                    Bandung, Jawa Barat 40921, Indonesia
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-sm py-2.5 rounded-full transition cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            )}

            {activeModal === "pesanan" && (
              <div>
                <h3 className="text-base font-bold text-gray-900 mb-3">
                  Pesanan Saya
                </h3>
                <div className="border border-yellow-200 bg-yellow-50/40 rounded-xl p-4 text-xs sm:text-sm mb-4 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-gray-800">OrderID #1</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-yellow-400/20 text-amber-800 font-bold text-xs">
                      Diproses
                    </span>
                  </div>
                  <p className="text-gray-600">Indomie goreng (3x)</p>
                  <p className="font-bold text-gray-900">Total: Rp9.000</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-sm py-2.5 rounded-full transition cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            )}

            {activeModal === "sandi" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setActiveModal(null);
                }}
                className="space-y-3"
              >
                <h3 className="text-base font-bold text-gray-900 mb-2">
                  Ganti Kata Sandi
                </h3>
                <input
                  type="password"
                  required
                  placeholder="Kata sandi lama"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-yellow-400"
                />
                <input
                  type="password"
                  required
                  placeholder="Kata sandi baru"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-yellow-400"
                />
                <button
                  type="submit"
                  className="w-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-sm py-2.5 rounded-full transition cursor-pointer mt-2"
                >
                  Simpan Kata Sandi
                </button>
              </form>
            )}

            {activeModal === "logout" && (
              <div className="text-center">
                <h3 className="text-base font-bold text-gray-900 mb-2">
                  Keluar dari Akun?
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 mb-6">
                  Anda perlu masuk kembali untuk melihat keranjang dan riwayat
                  pesanan.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="flex-1 border border-gray-300 text-gray-700 font-semibold text-sm py-2 rounded-full hover:bg-gray-50 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <Link
                    href="/"
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold text-sm py-2 rounded-full transition flex items-center justify-center"
                  >
                    Log Out
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}