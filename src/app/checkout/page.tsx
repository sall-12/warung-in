"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Plus,
  ZoomIn,
  X,
  Copy,
  Check,
  Home,
  ClipboardList,
  MapPin,
  Pencil,
  ImagePlus,
  Receipt,
  Trash2,
  ShoppingBag,
  AlertCircle,
} from "lucide-react";
import LoadingPopup from "@/components/LoadingPopup";
import { supabase } from "@/lib/supabase";
import {
  addOrder,
  generateRandomTrxId,
  getStoredOrders,
} from "@/lib/orderStore";
import {
  UserAddress,
  getStoredAddresses,
  getServerAddressesSnapshot,
  subscribeAddresses,
  initAddressesSync,
  addUserAddress,
  updateUserAddress,
} from "@/lib/addressStore";
import { useCart } from "@/context/CartContext";

async function uploadBuktiTransferFile(
  file: File,
  trxId: string
): Promise<string> {
  const ext = file.name.split(".").pop() || "jpg";
  const filePath = `bukti-tf/${trxId.toLowerCase()}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from("produk")
    .upload(filePath, file, { upsert: true });

  if (uploadErr) {
    throw new Error("Gagal mengunggah bukti transfer: " + uploadErr.message);
  }

  const { data } = supabase.storage.from("produk").getPublicUrl(filePath);
  return data.publicUrl;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, isAdmin, isCartLoaded, removeSelectedItems } = useCart();

  const addresses = useSyncExternalStore(
    subscribeAddresses,
    getStoredAddresses,
    getServerAddressesSnapshot
  );

  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [accountProfile, setAccountProfile] = useState({
    nama: "",
    noHp: "",
  });

  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [isSelectAddressOpen, setIsSelectAddressOpen] = useState(false);
  const [isAddAddressOpen, setIsAddAddressOpen] = useState(false);
  const [isEditAddressOpen, setIsEditAddressOpen] = useState(false);

  const [newAddress, setNewAddress] = useState({
    nama: "",
    noHp: "",
    alamatLengkap: "",
  });

  const [editAddressForm, setEditAddressForm] = useState<UserAddress>({
    id: "",
    nama: "",
    noHp: "",
    alamatLengkap: "",
    isPrimary: false,
  });

  const [paymentMethod, setPaymentMethod] = useState<
    "COD" | "QRIS" | "Transfer Bank"
  >("Transfer Bank");
  const [shippingOption, setShippingOption] = useState<"Diantar" | "Diambil">(
    "Diantar"
  );
  const [buktiTransfer, setBuktiTransfer] = useState<File | null>(null);
  const [buktiPreview, setBuktiPreview] = useState<string | null>(null);
  const [isQrisOpen, setIsQrisOpen] = useState(false);
  const [copiedBank, setCopiedBank] = useState<"BCA" | "BRI" | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isOrderSuccessOpen, setIsOrderSuccessOpen] = useState(false);
  const [createdTrx, setCreatedTrx] = useState("TRX-00001");
  const [finalPaidTotal, setFinalPaidTotal] = useState(0);

  // Wajib login & sinkronkan alamat milik akun langsung di halaman checkout
  useEffect(() => {
    let isMounted = true;

    const verifyAuth = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted) return;

      if (!user) {
        router.replace("/login?redirect=/checkout");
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
        "Pelanggan";

      const resolvedPhone =
        profile?.no_hp ||
        profile?.phone ||
        profile?.telepon ||
        user.user_metadata?.no_hp ||
        "";

      const resolvedAlamat =
        profile?.alamat || profile?.alamat_lengkap || "";

      setCurrentUserId(user.id);
      setAccountProfile({
        nama: resolvedName,
        noHp: resolvedPhone,
      });

      const synced = await initAddressesSync(user.id, {
        nama: resolvedName,
        noHp: resolvedPhone,
        alamat: resolvedAlamat,
      });

      if (!isMounted) return;

      const primary = synced.find((a) => a.isPrimary) || synced[0];
      if (primary) {
        setSelectedAddressId(primary.id);
      } else {
        // Jika belum punya alamat, buka form tambah alamat langsung di halaman checkout
        setNewAddress({
          nama: resolvedName,
          noHp: resolvedPhone,
          alamatLengkap: "",
        });
        setIsAddAddressOpen(true);
      }

      setIsAuthChecked(true);
    };

    verifyAuth();

    return () => {
      isMounted = false;
    };
  }, [router]);

  // Alihkan akun admin ke dashboard jika membuka /checkout
  useEffect(() => {
    if (isAdmin) {
      router.replace("/admin");
    }
  }, [isAdmin, router]);

  if (!isAuthChecked || isAdmin) {
    return null;
  }

  const selectedAddress =
    addresses.find((item) => item.id === selectedAddressId) ||
    addresses.find((item) => item.isPrimary) ||
    addresses[0] ||
    null;

  const checkoutItems = items.filter((item) => item.selected);
  const totalSubtotal = checkoutItems.reduce(
    (sum, item) => sum + item.harga * item.qty,
    0
  );

  const formatRupiah = (angka: number) => "Rp" + angka.toLocaleString("id-ID");

  const resolveImageSrc = (gambar: string) => {
    if (!gambar) return "";
    if (gambar.startsWith("http") || gambar.startsWith("/")) return gambar;
    return `/${gambar}`;
  };

  const openAddAddressModal = () => {
    setNewAddress({
      nama: accountProfile.nama,
      noHp: accountProfile.noHp,
      alamatLengkap: "",
    });
    setIsSelectAddressOpen(false);
    setIsAddAddressOpen(true);
  };

  const openEditAddressModal = (address: UserAddress) => {
    setEditAddressForm({ ...address });
    setIsSelectAddressOpen(false);
    setIsEditAddressOpen(true);
  };

  const handleSaveNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId || !newAddress.alamatLengkap.trim()) return;

    const created = await addUserAddress(currentUserId, {
      nama: newAddress.nama.trim() || accountProfile.nama,
      noHp: newAddress.noHp.trim(),
      alamatLengkap: newAddress.alamatLengkap.trim(),
      isPrimary: addresses.length === 0,
    });

    setSelectedAddressId(created.id);
    setSubmitError(null);
    setIsAddAddressOpen(false);
  };

  const handleSaveEditedAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId || !editAddressForm.alamatLengkap.trim()) return;

    await updateUserAddress(currentUserId, {
      ...editAddressForm,
      nama: editAddressForm.nama.trim() || accountProfile.nama,
      noHp: editAddressForm.noHp.trim(),
      alamatLengkap: editAddressForm.alamatLengkap.trim(),
    });

    setSelectedAddressId(editAddressForm.id);
    setIsEditAddressOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (buktiPreview) {
      URL.revokeObjectURL(buktiPreview);
    }
    setBuktiTransfer(file);
    setBuktiPreview(URL.createObjectURL(file));
    e.target.value = "";
  };

  const handleRemoveBukti = () => {
    if (buktiPreview) {
      URL.revokeObjectURL(buktiPreview);
    }
    setBuktiTransfer(null);
    setBuktiPreview(null);
  };

  const handleCopyRekening = (rekening: string, bank: "BCA" | "BRI") => {
    navigator.clipboard.writeText(rekening);
    setCopiedBank(bank);
    setTimeout(() => setCopiedBank(null), 2000);
  };

  const handleCreateOrder = async () => {
    if (isSubmitting || checkoutItems.length === 0) return;

    if (!selectedAddress || !selectedAddress.alamatLengkap.trim()) {
      setSubmitError("Silakan isi alamat pengiriman terlebih dahulu.");
      openAddAddressModal();
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const existingOrders = getStoredOrders();
      const nextTrx = generateRandomTrxId(existingOrders.map((o) => o.id));
      let buktiUrl: string | undefined = undefined;

      if (paymentMethod !== "COD") {
        if (buktiTransfer) {
          buktiUrl = await uploadBuktiTransferFile(buktiTransfer, nextTrx);
        } else {
          buktiUrl = "/qris.png";
        }
      }

      const now = new Date();
      const tanggalFormatted = now.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const waktuFormatted = `${String(now.getHours()).padStart(
        2,
        "0"
      )}.${String(now.getMinutes()).padStart(2, "0")} WIB`;

      const snapshotTotal = totalSubtotal;

      await addOrder({
        id: nextTrx,
        userId: currentUserId || undefined,
        customerName:
          selectedAddress.nama || accountProfile.nama || "Pelanggan",
        customerPhone: selectedAddress.noHp || accountProfile.noHp || "-",
        alamat: selectedAddress.alamatLengkap,
        tanggal: tanggalFormatted,
        waktu: waktuFormatted,
        items: checkoutItems.map((item) => ({
          productId: String(item.id),
          nama: item.nama,
          qty: item.qty,
          harga: item.harga,
        })),
        subtotal: snapshotTotal,
        opsiPengiriman: shippingOption,
        metodePembayaran: paymentMethod,
        buktiTransferUrl: buktiUrl,
        adminStatus: "Pesanan Masuk",
        buyerStatus: "Menunggu Konfirmasi",
      });

      removeSelectedItems();

      setFinalPaidTotal(snapshotTotal);
      setCreatedTrx(nextTrx);
      setIsOrderSuccessOpen(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan pesanan ke database."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCartLoaded && checkoutItems.length === 0 && !isOrderSuccessOpen) {
    return (
      <div className="bg-gray-100 min-h-screen flex flex-col items-center justify-center p-4 font-sans">
        <div className="bg-white rounded-3xl border border-gray-200/80 p-8 max-w-md w-full text-center shadow-sm">
          <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mx-auto mb-3">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-1">
            Belum Ada Produk Dipilih
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mb-6 leading-relaxed">
            Silakan pilih produk di keranjang belanja terlebih dahulu sebelum
            melanjutkan ke checkout.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link
              href="/keranjang"
              className="flex-1 py-2.5 px-4 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm transition"
            >
              Ke Keranjang
            </Link>
            <Link
              href="/"
              className="flex-1 py-2.5 px-4 rounded-full border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-xs sm:text-sm transition"
            >
              Belanja Dulu
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 min-h-screen pb-24 font-sans">
      {/* Header Desktop */}
      <header className="bg-white border-b border-gray-200 py-3 px-4 md:px-12 hidden md:block">
        <div className="max-w-7xl mx-auto flex items-center gap-4">
          <Image
            src="/warungin.png"
            alt="Logo Warung.in"
            width={120}
            height={32}
            className="w-[120px] object-contain"
          />
          <div className="h-6 w-px bg-gray-300"></div>
          <h1 className="text-lg font-bold text-gray-800">Checkout</h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 pt-4 md:pt-6 space-y-4 md:space-y-6">
        {/* Banner Error */}
        {submitError && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{submitError}</span>
            </div>
            <button
              type="button"
              onClick={() => setSubmitError(null)}
              className="text-red-400 hover:text-red-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Tombol Kembali & Tambah Alamat */}
        <div className="flex items-center justify-between">
          <Link
            href="/keranjang"
            className="flex items-center gap-1.5 text-gray-600 hover:text-gray-900 font-medium transition cursor-pointer text-sm md:text-base group"
          >
            <span className="w-7 h-7 rounded-full bg-white border border-gray-200 group-hover:border-yellow-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-2xs transition">
              <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-amber-600" />
            </span>
            Kembali
          </Link>

          <button
            type="button"
            onClick={openAddAddressModal}
            className="bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white px-4 py-2 rounded-full text-xs md:text-sm font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            Tambah Alamat <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* 1. Kartu Alamat Pengiriman */}
        <div className="bg-white rounded-lg p-4 md:p-6 shadow-sm flex flex-col sm:flex-row justify-between gap-3 md:gap-4">
          <div>
            <div className="flex items-center gap-1.5 mb-1.5 md:mb-2">
              <MapPin className="w-4 h-4 text-yellow-500 shrink-0" />
              <h2 className="text-sm font-bold text-gray-800">
                Alamat Pengiriman
              </h2>
            </div>

            {selectedAddress ? (
              <>
                <p className="text-xs md:text-sm font-bold text-gray-800">
                  {selectedAddress.nama}{" "}
                  {selectedAddress.noHp && (
                    <span className="font-normal text-gray-600">
                      {selectedAddress.noHp}
                    </span>
                  )}
                </p>
                <p className="text-xs md:text-sm text-gray-600 mt-1 max-w-2xl leading-relaxed">
                  {selectedAddress.alamatLengkap}
                </p>
              </>
            ) : (
              <div className="text-xs md:text-sm text-gray-500 mt-1">
                <p className="font-semibold text-gray-800">
                  {accountProfile.nama}
                </p>
                <p className="mt-0.5">
                  Belum ada alamat pengiriman. Klik{" "}
                  <button
                    type="button"
                    onClick={openAddAddressModal}
                    className="font-bold text-amber-600 underline cursor-pointer"
                  >
                    Isi Alamat
                  </button>{" "}
                  untuk menambahkan langsung di sini.
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
            {selectedAddress ? (
              <>
                <button
                  type="button"
                  onClick={() => openEditAddressModal(selectedAddress)}
                  className="inline-flex items-center gap-1 text-xs md:text-sm font-bold text-gray-700 hover:text-amber-700 bg-gray-100 hover:bg-yellow-50 border border-gray-200 hover:border-yellow-300 px-3.5 py-1.5 rounded-full transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Ubah</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsSelectAddressOpen(true)}
                  className="text-xs md:text-sm font-bold text-amber-600 hover:text-yellow-500 bg-yellow-50 hover:bg-yellow-100/80 border border-yellow-200 px-3.5 py-1.5 rounded-full transition cursor-pointer"
                >
                  Pilih Alamat
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={openAddAddressModal}
                className="text-xs md:text-sm font-bold text-amber-600 hover:text-yellow-500 bg-yellow-50 hover:bg-yellow-100/80 border border-yellow-200 px-3.5 py-1.5 rounded-full transition cursor-pointer"
              >
                Isi Alamat
              </button>
            )}
          </div>
        </div>

        {/* 2. Kartu Produk Dipesan, Metode Pembayaran, Upload Bukti Transfer & Opsi Pengiriman */}
        <div className="bg-white rounded-lg p-4 md:p-6 shadow-sm">
          <div className="hidden md:grid grid-cols-12 gap-4 border-b border-gray-100 pb-4 mb-4 text-sm font-bold text-gray-800">
            <div className="col-span-6">
              Produk Dipesan ({checkoutItems.length} item)
            </div>
            <div className="col-span-2 text-center">Harga Satuan</div>
            <div className="col-span-2 text-center">Jumlah</div>
            <div className="col-span-2 text-right">Subtotal</div>
          </div>

          <div className="divide-y divide-gray-100 border-b border-gray-200 pb-4 md:pb-6 mb-4 md:mb-6">
            {checkoutItems.map((item) => {
              const imgSrc = resolveImageSrc(item.gambar);
              return (
                <div
                  key={item.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center py-3 first:pt-0 last:pb-0"
                >
                  <div className="col-span-1 md:col-span-6 flex items-center gap-3 md:gap-4">
                    <div className="w-14 h-14 md:w-16 md:h-16 border border-gray-200 rounded flex items-center justify-center bg-gray-50 shrink-0 relative overflow-hidden">
                      {imgSrc ? (
                        <Image
                          src={imgSrc}
                          alt={item.nama}
                          fill
                          unoptimized
                          className="object-contain p-2"
                        />
                      ) : (
                        <span className="text-[10px] text-gray-300">
                          No Image
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-xs md:text-sm font-semibold text-gray-800 line-clamp-2">
                        {item.nama}
                      </p>
                    </div>
                  </div>

                  <div className="col-span-1 md:col-span-2 flex justify-between md:block md:text-center text-xs md:text-sm">
                    <span className="md:hidden text-gray-500">Harga:</span>
                    <span className="font-medium text-gray-800">
                      {formatRupiah(item.harga)}
                    </span>
                  </div>

                  <div className="col-span-1 md:col-span-2 flex justify-between md:block md:text-center text-xs md:text-sm">
                    <span className="md:hidden text-gray-500">Jumlah:</span>
                    <span className="font-medium text-gray-800">
                      {item.qty}
                    </span>
                  </div>

                  <div className="col-span-1 md:col-span-2 flex justify-between md:block md:text-right text-xs md:text-sm">
                    <span className="md:hidden text-gray-500">Subtotal:</span>
                    <span className="font-bold text-gray-900">
                      {formatRupiah(item.harga * item.qty)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-5 md:space-y-6">
            {/* Metode Pembayaran */}
            <div>
              <h3 className="text-sm md:text-base font-bold text-gray-800 mb-2 md:mb-3">
                Metode Pembayaran
              </h3>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-3 mb-4">
                {(["COD", "QRIS", "Transfer Bank"] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(method);
                      if (method === "COD") {
                        handleRemoveBukti();
                      }
                    }}
                    className={`py-2 px-1 border rounded text-xs md:text-sm font-semibold transition cursor-pointer text-center ${
                      paymentMethod === method
                        ? "border-yellow-400 text-yellow-700 bg-yellow-50"
                        : "border-gray-300 text-gray-600 hover:border-gray-400"
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>

              {paymentMethod === "QRIS" && (
                <div className="p-3 md:p-4 border border-gray-200 rounded-lg bg-gray-50 flex flex-col items-center">
                  <p className="text-xs md:text-sm font-bold text-gray-800 mb-2">
                    Scan QRIS di Bawah Ini:
                  </p>

                  <button
                    type="button"
                    onClick={() => setIsQrisOpen(true)}
                    aria-label="Perbesar gambar QRIS"
                    className="group relative w-44 h-44 md:w-52 md:h-52 bg-white border border-gray-200 hover:border-yellow-400 rounded-lg flex items-center justify-center shadow-sm overflow-hidden mb-1.5 cursor-zoom-in transition"
                  >
                    <Image
                      src="/qris.png"
                      alt="QRIS Warung.in"
                      fill
                      className="object-contain p-2"
                    />
                    <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-2 py-1 rounded-full flex items-center gap-1 opacity-90 group-hover:bg-yellow-500 transition">
                      <ZoomIn className="w-3 h-3" />
                      Perbesar
                    </span>
                  </button>

                  <p className="text-[11px] text-yellow-700 font-medium mb-1">
                    Klik gambar QRIS untuk memperbesar
                  </p>

                  <p className="text-[10px] md:text-xs text-gray-500 text-center max-w-sm leading-relaxed">
                    Gunakan aplikasi m-Banking atau e-Wallet (Gopay, OVO, Dana,
                    dll) untuk memindai kode QR.
                  </p>
                </div>
              )}

              {paymentMethod === "Transfer Bank" && (
                <div className="p-3 md:p-4 border border-gray-200 rounded-lg bg-gray-50">
                  <p className="text-xs md:text-sm font-bold text-gray-800 mb-2">
                    Transfer ke Rekening Berikut:
                  </p>
                  <div className="bg-white border border-gray-200 rounded-md p-3 md:p-4 mb-2.5 shadow-sm w-full md:min-w-[340px] md:w-fit">
                    <p className="text-[10px] md:text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                      Bank BCA
                    </p>
                    <div className="flex items-center justify-between gap-4 mb-1">
                      <p className="text-lg md:text-xl font-mono text-gray-900 font-bold tracking-widest">
                        123 456 7890
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopyRekening("1234567890", "BCA")}
                        aria-label="Salin nomor rekening BCA"
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition cursor-pointer shrink-0 ${
                          copiedBank === "BCA"
                            ? "bg-green-50 border-green-300 text-green-700"
                            : "bg-yellow-50 hover:bg-yellow-100 border-yellow-300 text-yellow-800"
                        }`}
                      >
                        {copiedBank === "BCA" ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <p className="text-xs md:text-sm text-gray-600 font-medium">
                      a.n. Warung In Sejahtera
                    </p>
                  </div>
                  <div className="bg-white border border-gray-200 rounded-md p-3 md:p-4 mb-2.5 shadow-sm w-full md:min-w-[340px] md:w-fit">
                    <p className="text-[10px] md:text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                      Bank BRI
                    </p>
                    <div className="flex items-center justify-between gap-4 mb-1">
                      <p className="text-lg md:text-xl font-mono text-gray-900 font-bold tracking-widest">
                        0987 654 3210
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyRekening("09876543210", "BRI")
                        }
                        aria-label="Salin nomor rekening BRI"
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition cursor-pointer shrink-0 ${
                          copiedBank === "BRI"
                            ? "bg-green-50 border-green-300 text-green-700"
                            : "bg-yellow-50 hover:bg-yellow-100 border-yellow-300 text-yellow-800"
                        }`}
                      >
                        {copiedBank === "BRI" ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <p className="text-xs md:text-sm text-gray-600 font-medium">
                      a.n. Warung In Sejahtera
                    </p>
                  </div>
                  <p className="text-[10px] md:text-xs text-gray-500 leading-relaxed">
                    Pastikan nominal transfer sesuai dengan total tagihan.
                  </p>
                </div>
              )}

              {paymentMethod === "COD" && (
                <div className="p-3 md:p-4 border border-yellow-200 rounded-lg bg-yellow-50 flex items-start gap-3">
                  <span className="text-lg md:text-xl mt-0.5">🛵</span>
                  <p className="text-xs md:text-sm text-yellow-800 font-medium leading-relaxed">
                    Anda memilih Bayar di Tempat (COD). Siapkan uang pas saat
                    kurir mengantarkan pesanan Anda ke alamat tujuan.
                  </p>
                </div>
              )}
            </div>

            {/* Upload Bukti Transfer */}
            {paymentMethod !== "COD" && (
              <div className="pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-amber-500 shrink-0" />
                    <div>
                      <h3 className="text-sm md:text-base font-bold text-gray-800">
                        Upload Bukti Transfer
                      </h3>
                      <p className="text-[11px] md:text-xs text-gray-500">
                        Unggah foto atau tangkapan layar bukti pembayaran{" "}
                        <span className="font-semibold text-gray-700">
                          {paymentMethod}
                        </span>
                      </p>
                    </div>
                  </div>

                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10px] md:text-xs font-bold shrink-0">
                    {paymentMethod}
                  </span>
                </div>

                {!buktiTransfer ? (
                  <label className="flex flex-col items-center justify-center gap-2 p-4 md:p-5 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/30 hover:bg-amber-50/70 transition cursor-pointer text-center">
                    <div className="w-10 h-10 rounded-full bg-white border border-amber-200 flex items-center justify-center text-amber-500 shadow-2xs">
                      <ImagePlus className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs md:text-sm font-bold text-amber-700">
                        Pilih Foto Bukti Transfer
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Format PNG, JPG, atau WEBP
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 md:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {buktiPreview && (
                        <div className="relative w-16 h-16 md:w-20 md:h-20 rounded-lg bg-white border border-gray-200 overflow-hidden shrink-0">
                          <Image
                            src={buktiPreview}
                            alt="Pratinjau Bukti Transfer"
                            fill
                            unoptimized
                            className="object-contain p-1"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold mb-1">
                          Bukti Siap Dikirim
                        </span>
                        <p className="text-xs md:text-sm font-semibold text-gray-800 truncate">
                          {buktiTransfer.name}
                        </p>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          {(buktiTransfer.size / 1024).toFixed(0)} KB
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <label className="px-3.5 py-2 rounded-full bg-white border border-gray-300 hover:border-yellow-400 hover:bg-yellow-50 text-gray-700 font-semibold text-xs transition cursor-pointer">
                        Ganti Foto
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={handleRemoveBukti}
                        aria-label="Hapus bukti transfer"
                        className="p-2 rounded-full border border-red-200 bg-red-50 hover:bg-red-500 text-red-500 hover:text-white transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Opsi Pengiriman */}
            <div className="pt-4 border-t border-gray-100">
              <h3 className="text-sm md:text-base font-bold text-gray-800 mb-2">
                Opsi Pengiriman
              </h3>
              <div className="flex items-center gap-4 md:gap-6 mt-1">
                {(["Diantar", "Diambil"] as const).map((opsi) => (
                  <label
                    key={opsi}
                    className="flex items-center gap-2 cursor-pointer text-xs md:text-sm text-gray-700"
                  >
                    <input
                      type="radio"
                      name="shippingOption"
                      value={opsi}
                      checked={shippingOption === opsi}
                      onChange={() => setShippingOption(opsi)}
                      className="w-3.5 h-3.5 md:w-4 md:h-4 text-yellow-400 focus:ring-yellow-400 border-gray-300"
                    />
                    {opsi}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-yellow-400 z-40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-[72px]">
          <div className="flex flex-col text-white justify-center pl-6 sm:pl-16 md:pl-12">
            <span className="text-[11px] md:text-sm font-medium opacity-90 leading-tight">
              Total Pembayaran
            </span>
            <span className="text-lg md:text-xl font-bold leading-tight mt-0.5">
              {formatRupiah(totalSubtotal)}
            </span>
          </div>

          <div className="h-full md:h-auto md:pr-12">
            <button
              type="button"
              onClick={handleCreateOrder}
              disabled={isSubmitting || checkoutItems.length === 0}
              className="w-full h-full bg-yellow-500 hover:bg-yellow-600 disabled:opacity-70 text-white px-6 md:px-10 font-bold text-sm md:text-base transition cursor-pointer flex items-center justify-center min-w-[130px] md:min-w-[200px] md:py-2.5 md:rounded-full md:shadow-sm"
            >
              Buat Pesanan
            </button>
          </div>
        </div>
      </div>

      {/* Pop-Up Loading */}
      <LoadingPopup
        isOpen={isSubmitting}
        title="Membuat Pesanan..."
        subtitle="Mohon tunggu sebentar, pesananmu sedang kami proses."
      />

      {/* Modal 1: Pilih Alamat */}
      {isSelectAddressOpen && (
        <div
          onClick={() => setIsSelectAddressOpen(false)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border-t-4 border-t-yellow-400 relative max-h-[85vh] flex flex-col"
          >
            <button
              type="button"
              onClick={() => setIsSelectAddressOpen(false)}
              aria-label="Tutup"
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4">
              <h3 className="text-base font-bold text-gray-900">
                Pilih Alamat Pengiriman
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Pilih alamat tujuan, ubah detail alamat, atau tambahkan alamat
                baru
              </p>
            </div>

            <div className="space-y-3 overflow-y-auto pr-1 mb-5">
              {addresses.map((item) => {
                const isSelected = selectedAddress?.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`w-full rounded-xl border p-4 transition flex items-start justify-between gap-3 ${
                      isSelected
                        ? "border-yellow-400 bg-amber-50/40"
                        : "border-gray-200 hover:border-yellow-300 bg-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAddressId(item.id);
                        setIsSelectAddressOpen(false);
                      }}
                      className="flex-1 text-left flex items-start gap-3 cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition ${
                          isSelected
                            ? "bg-yellow-400 border-yellow-400 text-white"
                            : "border-gray-300 bg-white"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>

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
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-bold">
                              Utama
                            </span>
                          )}
                        </div>
                        <p className="text-gray-600 leading-relaxed">
                          {item.alamatLengkap}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditAddressModal(item)}
                      aria-label={`Ubah alamat ${item.nama}`}
                      title="Ubah Alamat"
                      className="p-2 rounded-lg text-amber-600 hover:bg-amber-100/70 transition cursor-pointer shrink-0"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={openAddAddressModal}
              className="w-full py-2.5 px-4 rounded-full border border-dashed border-yellow-400 bg-yellow-50/60 hover:bg-yellow-100/70 text-amber-700 font-bold text-xs sm:text-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Tambah Alamat Baru</span>
            </button>
          </div>
        </div>
      )}

      {/* Modal 2: Form Tambah Alamat Baru Langsung di Checkout */}
      {isAddAddressOpen && (
        <div
          onClick={() => setIsAddAddressOpen(false)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl border-t-4 border-t-yellow-400 relative"
          >
            <button
              type="button"
              onClick={() => setIsAddAddressOpen(false)}
              aria-label="Tutup"
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-gray-900 mb-4">
              Tambah Alamat Baru
            </h3>

            <form
              onSubmit={handleSaveNewAddress}
              className="space-y-3.5 text-xs sm:text-sm"
            >
              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Nama Lengkap Penerima
                </label>
                <input
                  type="text"
                  required
                  value={newAddress.nama}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, nama: e.target.value })
                  }
                  placeholder="Nama lengkap penerima"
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
                  value={newAddress.noHp}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, noHp: e.target.value })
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
                  autoFocus
                  value={newAddress.alamatLengkap}
                  onChange={(e) =>
                    setNewAddress({
                      ...newAddress,
                      alamatLengkap: e.target.value,
                    })
                  }
                  placeholder="Contoh: Jl. Bojong Salak No. 12, RT 03/RW 22, dekat Masjid Al-Ikhlas"
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddAddressOpen(false)}
                  className="flex-1 border border-gray-300 text-gray-700 font-semibold py-2.5 rounded-full hover:bg-gray-50 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-white font-bold py-2.5 rounded-full transition cursor-pointer"
                >
                  Simpan &amp; Gunakan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Form Ubah / Edit Alamat */}
      {isEditAddressOpen && (
        <div
          onClick={() => setIsEditAddressOpen(false)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl border-t-4 border-t-yellow-400 relative"
          >
            <button
              type="button"
              onClick={() => setIsEditAddressOpen(false)}
              aria-label="Tutup"
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-gray-900 mb-4">
              Ubah Alamat Pengiriman
            </h3>

            <form
              onSubmit={handleSaveEditedAddress}
              className="space-y-3.5 text-xs sm:text-sm"
            >
              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Nama Lengkap Penerima
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={editAddressForm.nama}
                  onChange={(e) =>
                    setEditAddressForm({
                      ...editAddressForm,
                      nama: e.target.value,
                    })
                  }
                  placeholder="Nama lengkap penerima"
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
                  value={editAddressForm.noHp}
                  onChange={(e) =>
                    setEditAddressForm({
                      ...editAddressForm,
                      noHp: e.target.value,
                    })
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
                  value={editAddressForm.alamatLengkap}
                  onChange={(e) =>
                    setEditAddressForm({
                      ...editAddressForm,
                      alamatLengkap: e.target.value,
                    })
                  }
                  placeholder="Contoh: Jl. Bojong Salak No. 12, RT 03/RW 22, dekat Masjid Al-Ikhlas"
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditAddressOpen(false)}
                  className="flex-1 border border-gray-300 text-gray-700 font-semibold py-2.5 rounded-full hover:bg-gray-50 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-white font-bold py-2.5 rounded-full transition cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pop-Up Pesanan Berhasil Dibuat */}
      {isOrderSuccessOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-100 relative">
            <div className="h-2 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />

            <div className="p-6 sm:p-8 flex flex-col items-center text-center">
              <div className="relative mb-5">
                <span className="w-3 h-3 rounded-full bg-yellow-400 absolute -top-1 -left-3 animate-pulse" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#b6ddb9] absolute top-1 -right-3" />
                <span className="w-2 h-2 rounded-full bg-amber-300 absolute -bottom-1 left-0" />

                <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center shadow-md">
                    <Check className="w-8 h-8 stroke-[3]" />
                  </div>
                </div>
              </div>

              <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 mb-1.5">
                Pesanan Berhasil Dibuat!
              </h2>

              <p className="text-xs sm:text-sm text-gray-500 max-w-xs leading-relaxed mb-5">
                Terima kasih sudah berbelanja di{" "}
                <span className="font-bold text-amber-600">Warung.in</span>.
                Pesananmu sedang kami siapkan.
              </p>

              <div className="w-full rounded-2xl bg-amber-50/50 border border-amber-200/70 p-4 mb-6 text-xs sm:text-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Nomor Pesanan</span>
                  <span className="font-bold text-gray-900">{createdTrx}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Metode Pembayaran</span>
                  <span className="font-semibold text-gray-800">
                    {paymentMethod}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Opsi Pengiriman</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#b6ddb9]/45 text-emerald-800 text-xs font-bold">
                    {shippingOption}
                  </span>
                </div>
                <div className="pt-2.5 border-t border-amber-200/60 flex items-center justify-between">
                  <span className="font-semibold text-gray-700">
                    Total Pembayaran
                  </span>
                  <span className="font-extrabold text-amber-600 text-sm sm:text-base">
                    {formatRupiah(finalPaidTotal)}
                  </span>
                </div>
              </div>
              <div className="flex flex-col-reverse sm:flex-row items-center gap-3 w-full">
                <Link
                  href="/"
                  className="w-full sm:flex-1 py-2.5 px-4 rounded-full border border-gray-200 hover:border-yellow-400 bg-white hover:bg-yellow-50 text-gray-700 hover:text-amber-700 font-bold text-xs sm:text-sm transition inline-flex items-center justify-center gap-1.5"
                >
                  <Home className="w-4 h-4" />
                  <span>Beranda</span>
                </Link>
                <Link
                  href="/akun/pesanan"
                  className="w-full sm:flex-1 py-2.5 px-4 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-500 hover:to-amber-600 text-white font-bold text-xs sm:text-sm transition shadow-sm inline-flex items-center justify-center gap-1.5"
                >
                  <ClipboardList className="w-4 h-4" />
                  <span>Lihat Pesanan</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Perbesar Gambar QRIS */}
      {isQrisOpen && (
        <div
          onClick={() => setIsQrisOpen(false)}
          className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl relative flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setIsQrisOpen(false)}
              aria-label="Tutup tampilan QRIS"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-base font-bold text-gray-900 mb-1">
              QRIS Warung.in
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Total Tagihan:{" "}
              <span className="font-bold text-gray-900">
                {formatRupiah(totalSubtotal)}
              </span>
            </p>
            <div className="w-72 h-72 sm:w-80 sm:h-80 relative bg-white border border-gray-200 rounded-xl overflow-hidden mb-4">
              <Image
                src="/qris.png"
                alt="QRIS Warung.in Besar"
                fill
                className="object-contain p-3"
              />
            </div>
            <button
              type="button"
              onClick={() => setIsQrisOpen(false)}
              className="w-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-sm py-2.5 rounded-full transition cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}