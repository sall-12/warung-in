"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Plus,
  MapPin,
  Pencil,
  Trash2,
  X,
  Check,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import LoadingPopup from "@/components/LoadingPopup";
import {
  UserAddress,
  getStoredAddresses,
  getServerAddressesSnapshot,
  subscribeAddresses,
  initAddressesSync,
  addUserAddress,
  updateUserAddress,
  setPrimaryUserAddress,
  deleteUserAddress,
} from "@/lib/addressStore";

export default function AkunAlamatPage() {
  const router = useRouter();
  const addresses = useSyncExternalStore(
    subscribeAddresses,
    getStoredAddresses,
    getServerAddressesSnapshot
  );

  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [defaultName, setDefaultName] = useState("");
  const [defaultPhone, setDefaultPhone] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<UserAddress | null>(
    null
  );
  const [formData, setFormData] = useState({
    nama: "",
    noHp: "",
    alamatLengkap: "",
    isPrimary: false,
  });

  const [deleteTarget, setDeleteTarget] = useState<UserAddress | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadUserAddresses = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted) return;

      if (!user) {
        router.replace("/login?redirect=/akun/alamat");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!isMounted) return;

      const resolvedName =
        profile?.nama ||
        profile?.full_name ||
        user.user_metadata?.nama ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "";

      const resolvedPhone =
        profile?.no_hp ||
        profile?.phone ||
        profile?.telepon ||
        user.user_metadata?.no_hp ||
        "";

      const resolvedAlamat =
        profile?.alamat || profile?.alamat_lengkap || "";

      setUserId(user.id);
      setDefaultName(resolvedName);
      setDefaultPhone(resolvedPhone);

      await initAddressesSync(user.id, {
        nama: resolvedName,
        noHp: resolvedPhone,
        alamat: resolvedAlamat,
      });

      if (isMounted) {
        setIsAuthChecked(true);
      }
    };

    loadUserAddresses();

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (!isAuthChecked) {
    return null;
  }

  const openAddModal = () => {
    setEditingAddress(null);
    setFormData({
      nama: defaultName,
      noHp: defaultPhone,
      alamatLengkap: "",
      isPrimary: addresses.length === 0,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (address: UserAddress) => {
    setEditingAddress(address);
    setFormData({
      nama: address.nama,
      noHp: address.noHp,
      alamatLengkap: address.alamatLengkap,
      isPrimary: address.isPrimary,
    });
    setIsModalOpen(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !formData.alamatLengkap.trim()) return;

    setIsModalOpen(false);
    setIsSaving(true);

    try {
      if (editingAddress) {
        await updateUserAddress(userId, {
          ...editingAddress,
          nama: formData.nama || defaultName,
          noHp: formData.noHp,
          alamatLengkap: formData.alamatLengkap,
          isPrimary: formData.isPrimary,
        });
      } else {
        await addUserAddress(userId, {
          nama: formData.nama || defaultName,
          noHp: formData.noHp,
          alamatLengkap: formData.alamatLengkap,
          isPrimary: formData.isPrimary,
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSetPrimary = async (addressId: string) => {
    if (!userId) return;
    await setPrimaryUserAddress(userId, addressId);
  };

  const handleConfirmDelete = async () => {
    if (!userId || !deleteTarget) return;
    const targetId = deleteTarget.id;
    setDeleteTarget(null);
    await deleteUserAddress(userId, targetId);
  };

  return (
    <div className="bg-gray-100 min-h-[calc(100vh-64px)] pb-24 font-sans">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 md:px-10 pt-4 sm:pt-6">
        {/* Tombol Kembali */}
        <div className="mb-3.5">
          <Link
            href="/akun"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-600 hover:text-amber-600 transition group"
          >
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-2xs transition">
              <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-amber-600" />
            </span>
            <span>Kembali ke Akun</span>
          </Link>
        </div>

        {/* Header Halaman */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-amber-500" />
            <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 tracking-tight">
              Alamat Saya
            </h1>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-full shadow-2xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Tambah Alamat</span>
          </button>
        </div>

        {/* Daftar Alamat */}
        {addresses.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200/80 p-10 sm:p-14 text-center flex flex-col items-center shadow-2xs">
            <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mb-3">
              <MapPin className="w-7 h-7" />
            </div>
            <h2 className="text-base font-bold text-gray-900 mb-1">
              Belum Ada Alamat Tersimpan
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 max-w-xs mb-5 leading-relaxed">
              Tambahkan alamat pengirimanmu agar otomatis muncul saat checkout
              pesanan.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="px-6 py-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm transition cursor-pointer"
            >
              Tambah Alamat Sekarang
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {addresses.map((item) => (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-2xs transition ${
                  item.isPrimary
                    ? "border-yellow-400 ring-1 ring-yellow-200/60"
                    : "border-gray-200/80"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 text-xs sm:text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-gray-900">
                        {item.nama}
                      </span>
                      {item.noHp && (
                        <>
                          <span className="text-gray-300">|</span>
                          <span className="text-gray-600">{item.noHp}</span>
                        </>
                      )}
                      {item.isPrimary && (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold">
                          Alamat Utama
                        </span>
                      )}
                    </div>

                    <p className="text-gray-600 leading-relaxed pt-0.5">
                      {item.alamatLengkap}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-start">
                    {!item.isPrimary && (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(item.id)}
                        className="px-3 py-1.5 rounded-full border border-gray-300 hover:border-yellow-400 hover:bg-yellow-50 text-gray-700 font-semibold text-xs transition cursor-pointer"
                      >
                        Jadikan Utama
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 font-bold text-xs transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Ubah</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Hapus alamat ${item.nama}`}
                      className="p-2 rounded-full border border-red-200 bg-red-50 hover:bg-red-500 text-red-500 hover:text-white transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal Tambah / Ubah Alamat */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl border-t-4 border-t-yellow-400 relative"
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
              {editingAddress
                ? "Ubah Alamat Pengiriman"
                : "Tambah Alamat Baru"}
            </h3>

            <form
              onSubmit={handleSaveAddress}
              className="space-y-3.5 text-xs sm:text-sm"
            >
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
                  placeholder="Nama penerima"
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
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
                  placeholder="Contoh: 089512345678"
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Alamat Lengkap (Jalan, Nomor Rumah, RT/RW, Patokan)
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.alamatLengkap}
                  onChange={(e) =>
                    setFormData({ ...formData, alamatLengkap: e.target.value })
                  }
                  placeholder="Contoh: Jl. Bojong Salak No. 12, RT 03/RW 22, dekat Masjid Al-Ikhlas"
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.isPrimary}
                  onChange={(e) =>
                    setFormData({ ...formData, isPrimary: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-gray-300 text-yellow-400 focus:ring-yellow-400"
                />
                <span className="text-xs font-semibold text-gray-700">
                  Jadikan sebagai alamat utama
                </span>
              </label>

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
                  className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-white font-bold py-2.5 rounded-full transition cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Simpan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Alamat */}
      {deleteTarget && (
        <div
          onClick={() => setDeleteTarget(null)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl border border-gray-100 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900 mb-1">
              Hapus Alamat?
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 mb-5 leading-relaxed">
              Alamat atas nama{" "}
              <strong className="text-gray-800">{deleteTarget.nama}</strong>{" "}
              akan dihapus dari daftar alamatmu.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 rounded-full border border-gray-300 text-gray-700 font-semibold text-xs sm:text-sm hover:bg-gray-50 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 rounded-full bg-red-500 hover:bg-red-600 text-white font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      <LoadingPopup
        isOpen={isSaving}
        title="Menyimpan Alamat..."
        subtitle="Sedang memperbarui daftar alamat pengiriman."
      />
    </div>
  );
}