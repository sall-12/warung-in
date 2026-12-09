"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, Plus, X } from "lucide-react";

interface AddressItem {
  id: number;
  nama: string;
  noHp: string;
  alamatLengkap: string;
  wilayah: string;
}

const INITIAL_ADDRESSES: AddressItem[] = [
  {
    id: 1,
    nama: "Faishal Thoriq Muhamad",
    noHp: "(+62) 895 3217 72529",
    alamatLengkap:
      "Jalan Bojong Salak, RT.3/RW.22, Cilampeni, Katapang, Kab. Bandung, Jawa Barat 40921, Indonesia",
    wilayah: "KATAPANG, KAB. BANDUNG, JAWA BARAT, ID, 40355",
  },
];

export default function AlamatPage() {
  const [addresses, setAddresses] = useState<AddressItem[]>(INITIAL_ADDRESSES);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    nama: "",
    noHp: "",
    alamatLengkap: "",
    wilayah: "",
  });

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      nama: "",
      noHp: "",
      alamatLengkap: "",
      wilayah: "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: AddressItem) => {
    setEditingId(item.id);
    setFormData({
      nama: item.nama,
      noHp: item.noHp,
      alamatLengkap: item.alamatLengkap,
      wilayah: item.wilayah,
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId !== null) {
      setAddresses((prev) =>
        prev.map((addr) =>
          addr.id === editingId ? { ...addr, ...formData } : addr
        )
      );
    } else {
      setAddresses((prev) => [
        ...prev,
        {
          id: Date.now(),
          ...formData,
        },
      ]);
    }
    setIsModalOpen(false);
  };

  const handleDelete = (id: number) => {
    setAddresses((prev) => prev.filter((addr) => addr.id !== id));
  };

  return (
    <div className="bg-gray-100 min-h-screen py-6 md:py-10 font-sans">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Header: Tombol Kembali & Judul Alamat Sejajar */}
        <div className="relative flex items-center justify-center md:justify-start md:gap-4 mb-5 md:mb-6 min-h-[28px]">
          <Link
            href="/akun"
            className="absolute left-0 md:static inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition cursor-pointer"
          >
            <span className="w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center shadow-2xs">
              <ChevronLeft className="w-4 h-4 text-gray-700" />
            </span>
            <span>Kembali</span>
          </Link>

          <span className="hidden md:block h-5 w-px bg-gray-300" />

          <h1 className="text-lg md:text-xl font-bold text-gray-900 text-center md:text-left">
            Alamat
          </h1>
        </div>

        {/* Kartu Utama Lebar Penuh */}
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs p-5 sm:p-8 min-h-[400px]">
          {/* Header Kartu: Alamat Saya & Tombol Tambah Alamat + */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-gray-200">
            <h2 className="text-base md:text-lg font-bold text-gray-900">
              Alamat Saya
            </h2>

            <button
              type="button"
              onClick={openAddModal}
              className="bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full inline-flex items-center gap-1.5 transition shadow-2xs cursor-pointer"
            >
              <span>Tambah Alamat</span>
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>

          {/* Daftar Alamat */}
          <div className="pt-6">
            <h3 className="text-sm md:text-base font-bold text-gray-900 mb-4">
              Alamat
            </h3>

            {addresses.length === 0 ? (
              <div className="border border-dashed border-gray-200 rounded-lg py-12 px-4 text-center">
                <p className="text-xs sm:text-sm text-gray-500">
                  Belum ada alamat tersimpan. Klik &quot;Tambah Alamat +&quot; untuk menambahkan.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200 border-b border-gray-200">
                {addresses.map((item) => (
                  <div
                    key={item.id}
                    className="py-5 first:pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    {/* Detail Penerima & Alamat */}
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
                        <span className="font-bold text-gray-900">
                          {item.nama}
                        </span>
                        <span className="text-gray-300">|</span>
                        <span className="text-gray-600">{item.noHp}</span>
                      </div>

                      <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                        {item.alamatLengkap}
                      </p>
                      <p className="text-[11px] sm:text-xs text-gray-500 uppercase">
                        {item.wilayah}
                      </p>
                    </div>

                    {/* Aksi Ubah | Hapus */}
                    <div className="flex items-center gap-3 text-xs sm:text-sm font-medium shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="text-gray-700 hover:text-yellow-600 hover:underline transition cursor-pointer"
                      >
                        Ubah
                      </button>
                      <span className="text-gray-300">|</span>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="text-gray-500 hover:text-red-600 hover:underline transition cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Modal Tambah / Ubah Alamat */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-lg relative"
          >
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              aria-label="Tutup"
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-gray-900 mb-4">
              {editingId !== null ? "Ubah Alamat" : "Tambah Alamat Baru"}
            </h3>

            <form onSubmit={handleSave} className="space-y-3.5 text-xs sm:text-sm">
              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Nama Lengkap Penerima
                </label>
                <input
                  type="text"
                  required
                  value={formData.nama}
                  onChange={(e) =>
                    setFormData({ ...formData, nama: e.target.value })
                  }
                  placeholder="Contoh: Faishal Thoriq Muhamad"
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 transition"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Nomor HP
                </label>
                <input
                  type="text"
                  required
                  value={formData.noHp}
                  onChange={(e) =>
                    setFormData({ ...formData, noHp: e.target.value })
                  }
                  placeholder="Contoh: (+62) 895 3217 72529"
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 transition"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Alamat Lengkap (Jalan, RT/RW, Desa/Kelurahan)
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.alamatLengkap}
                  onChange={(e) =>
                    setFormData({ ...formData, alamatLengkap: e.target.value })
                  }
                  placeholder="Jalan Bojong Salak, RT.3/RW.22, Cilampeni..."
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 transition"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 border border-gray-300 text-gray-700 font-semibold py-2.5 rounded-full hover:bg-gray-50 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-white font-bold py-2.5 rounded-full transition cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}