"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowLeftRight,
  Banknote,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  QrCode,
  ZoomIn,
  X,
  Copy,
  Check,
  Home,
  ClipboardList,
  MapPin,
  Pencil,
  ImagePlus,
  Trash2,
  ShoppingBag,
  AlertCircle,
} from "lucide-react";
import LoadingPopup from "@/components/LoadingPopup";
import { supabase } from "@/lib/supabase";
import { formatRupiah, resolveImageSrc } from "@/lib/format";
import { resolveProfileContact } from "@/lib/auth";
import { uploadTransferProof } from "@/lib/storage";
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
import AddressFormFields from "@/components/AddressFormFields";

type PaymentMethodType = "COD" | "QRIS" | "Transfer Bank";
type BankCode = "BCA" | "BRI";

const ALLOWED_PROOF_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PROOF_FILE_ACCEPT = ALLOWED_PROOF_TYPES.join(",");
const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const SHIPPING_OPTIONS = [
  {
    value: "Diantar",
    label: "Diantar",
    description: "Pesanan dikirim langsung ke alamat tujuan",
    info: "",
  },
  {
    value: "Diambil",
    label: "Diambil",
    description: "Ambil langsung di lokasi Warung.in",
    info: "",
  },
] as const;

const BANK_ACCOUNTS: {
  bank: BankCode;
  name: string;
  displayNumber: string;
  rawNumber: string;
  badgeColor: string;
}[] = [
  {
    bank: "BCA",
    name: "Bank BCA",
    displayNumber: "123 456 7890",
    rawNumber: "1234567890",
    badgeColor: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    bank: "BRI",
    name: "Bank BRI",
    displayNumber: "0987 654 321",
    rawNumber: "0987654321",
    badgeColor: "bg-sky-50 text-sky-700 border-sky-200",
  },
];

interface AddressModalProps {
  title: string;
  submitLabel: string;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  children: React.ReactNode;
}

function AddressModal({
  title,
  submitLabel,
  onSubmit,
  onClose,
  children,
}: AddressModalProps) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl border-t-4 border-t-amber-400 relative"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-base font-bold text-gray-900 mb-4">{title}</h3>

        <form onSubmit={onSubmit} className="space-y-3.5 text-xs sm:text-sm">
          {children}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-gray-300 text-gray-700 font-semibold py-2.5 rounded-full hover:bg-gray-50 transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-1 bg-amber-400 hover:bg-amber-500 text-white font-bold py-2.5 rounded-full transition cursor-pointer"
            >
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface BankAccountCardProps {
  bank: BankCode;
  displayNumber: string;
  rawNumber: string;
  copiedBank: BankCode | null;
  onCopy: (rekening: string, bank: BankCode) => void;
}

function BankAccountCard({
  bank,
  displayNumber,
  rawNumber,
  copiedBank,
  onCopy,
}: BankAccountCardProps) {
  const isCopied = copiedBank === bank;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3.5 md:p-4 shadow-2xs w-full md:min-w-85 md:w-fit">
      <p className="text-[10px] md:text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
        Bank {bank}
      </p>
      <div className="flex items-center justify-between gap-4 mb-1">
        <p className="text-lg md:text-xl font-mono text-gray-900 font-bold tracking-widest">
          {displayNumber}
        </p>
        <button
          type="button"
          onClick={() => onCopy(rawNumber, bank)}
          aria-label={`Salin nomor rekening ${bank}`}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer shrink-0 ${
            isCopied
              ? "bg-emerald-50 border-emerald-300 text-emerald-700"
              : "bg-yellow-50 hover:bg-yellow-100 border-amber-300 text-amber-800"
          }`}
        >
          {isCopied ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Tersalin</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Salin</span>
            </>
          )}
        </button>
      </div>
      <p className="text-xs md:text-sm text-gray-600 font-medium">
        a.n. Warung In Sejahtera
      </p>
    </div>
  );
}

function RadioIndicator({ checked }: { checked: boolean }) {
  return (
    <span
      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition ${
        checked
          ? "bg-amber-500 text-white"
          : "border-2 border-gray-300 bg-white"
      }`}
    >
      {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
    </span>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, isAdmin, isCartLoaded, removeSelectedItems } = useCart();

  const addresses = useSyncExternalStore(
    subscribeAddresses,
    getStoredAddresses,
    getServerAddressesSnapshot
  );

  const buktiSectionRef = useRef<HTMLDivElement | null>(null);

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

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodType>("Transfer Bank");
  const [selectedBank, setSelectedBank] = useState<BankCode>("BCA");

  // State Modal Pilihan Metode Pembayaran
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [draftPaymentMethod, setDraftPaymentMethod] =
    useState<PaymentMethodType>("Transfer Bank");
  const [draftBank, setDraftBank] = useState<BankCode>("BCA");
  const [isBankExpanded, setIsBankExpanded] = useState(true);

  const [shippingOption, setShippingOption] = useState<"Diantar" | "Diambil">(
    "Diantar"
  );
  const [buktiTransfer, setBuktiTransfer] = useState<File | null>(null);
  const [buktiPreview, setBuktiPreview] = useState<string | null>(null);
  const [buktiError, setBuktiError] = useState<string | null>(null);
  const [isQrisOpen, setIsQrisOpen] = useState(false);
  const [copiedBank, setCopiedBank] = useState<BankCode | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isOrderSuccessOpen, setIsOrderSuccessOpen] = useState(false);
  const [createdTrx, setCreatedTrx] = useState("TRX-00001");
  const [finalPaidTotal, setFinalPaidTotal] = useState(0);

  // Bersihkan Object URL pratinjau saat berubah atau komponen ditutup
  useEffect(() => {
    return () => {
      if (buktiPreview) {
        URL.revokeObjectURL(buktiPreview);
      }
    };
  }, [buktiPreview]);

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

      const {
        nama: resolvedName,
        noHp: resolvedPhone,
        alamat: resolvedAlamat,
      } = resolveProfileContact(profile, user, "Pelanggan");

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

  const activeBankAccount =
    BANK_ACCOUNTS.find((acc) => acc.bank === selectedBank) || BANK_ACCOUNTS[0];

  const requiresTransferProof = paymentMethod !== "COD";

  const paymentSummaryLabel =
    paymentMethod === "Transfer Bank"
      ? `Transfer Bank - ${selectedBank}`
      : paymentMethod === "COD"
      ? "COD (Bayar di Tempat)"
      : "QRIS";

  const checkoutItems = items.filter((item) => item.selected);
  const totalSubtotal = checkoutItems.reduce(
    (sum, item) => sum + item.harga * item.qty,
    0
  );

  const openPaymentModal = () => {
    setDraftPaymentMethod(paymentMethod);
    setDraftBank(selectedBank);
    setIsBankExpanded(paymentMethod === "Transfer Bank");
    setIsPaymentModalOpen(true);
  };

  const handleConfirmPaymentMethod = () => {
    setPaymentMethod(draftPaymentMethod);
    setSelectedBank(draftBank);
    setBuktiError(null);
    setSubmitError(null);
    if (draftPaymentMethod === "COD") {
      handleRemoveBukti();
    }
    setIsPaymentModalOpen(false);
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

    if (!ALLOWED_PROOF_TYPES.includes(file.type)) {
      setBuktiError("Format bukti pembayaran harus JPG, PNG, atau WEBP.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_PROOF_SIZE_BYTES) {
      setBuktiError("Ukuran foto bukti pembayaran maksimal 5 MB.");
      e.target.value = "";
      return;
    }

    setBuktiError(null);
    setSubmitError(null);
    setBuktiTransfer(file);
    setBuktiPreview(URL.createObjectURL(file));
    e.target.value = "";
  };

  const handleRemoveBukti = () => {
    setBuktiTransfer(null);
    setBuktiPreview(null);
    setBuktiError(null);
  };

  const handleCopyRekening = (rekening: string, bank: BankCode) => {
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

    if (requiresTransferProof && !buktiTransfer) {
      const msg = `Wajib mengunggah bukti pembayaran (${paymentSummaryLabel}) sebelum membuat pesanan.`;
      setBuktiError(msg);
      setSubmitError(msg);
      buktiSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    setBuktiError(null);
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const existingOrders = getStoredOrders();
      const nextTrx = generateRandomTrxId(existingOrders.map((o) => o.id));
      let buktiUrl: string | undefined;

      if (requiresTransferProof) {
        if (!buktiTransfer) {
          throw new Error("Bukti pembayaran wajib diunggah.");
        }

        const uploadedUrl = await uploadTransferProof(buktiTransfer, nextTrx);
        if (!uploadedUrl || !uploadedUrl.trim()) {
          throw new Error(
            "Gagal mengunggah bukti pembayaran. Silakan coba lagi."
          );
        }
        buktiUrl = uploadedUrl;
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
              className="flex-1 py-2.5 px-4 rounded-full bg-amber-400 hover:bg-amber-500 text-white font-bold text-xs sm:text-sm transition"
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
            className="w-30 object-contain"
          />
          <div className="h-6 w-px bg-gray-300" />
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
            <span className="w-7 h-7 rounded-full bg-white border border-gray-200 group-hover:border-amber-400 group-hover:bg-yellow-50 flex items-center justify-center shadow-2xs transition">
              <ChevronLeft className="w-4 h-4 text-gray-700 group-hover:text-amber-600" />
            </span>
            Kembali
          </Link>

          <button
            type="button"
            onClick={openAddAddressModal}
            className="bg-amber-400 hover:bg-amber-500 active:scale-[0.99] text-white px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            Tambah Alamat <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* 1. Kartu Alamat Pengiriman */}
        <div className="bg-white rounded-lg p-4 md:p-6 shadow-sm flex flex-col sm:flex-row justify-between gap-3 md:gap-4">
          <div>
            <div className="flex items-center gap-1.5 mb-1.5 md:mb-2">
              <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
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
              <button
                type="button"
                onClick={() => setIsSelectAddressOpen(true)}
                className="text-xs md:text-sm font-bold text-amber-600 hover:text-yellow-500 bg-yellow-50 hover:bg-yellow-100/80 border border-yellow-200 px-3.5 py-1.5 rounded-sm transition cursor-pointer"
              >
                Pilih Alamat
              </button>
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

            {/* Opsi Pengiriman */}
            <div className="pt-4 border-t border-gray-100">
              <h3 className="text-sm md:text-base font-bold text-gray-800 mb-2">
                Opsi Pengiriman
              </h3>

              <div className="divide-y divide-gray-200 border-b border-gray-200">
                {SHIPPING_OPTIONS.map((opsi) => {
                  const isSelected = shippingOption === opsi.value;

                  return (
                    <label
                      key={opsi.value}
                      className="flex items-start justify-between gap-4 py-3.5 px-1 cursor-pointer group hover:bg-gray-50/80 focus-within:bg-gray-50 transition"
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="shippingOption"
                          value={opsi.value}
                          checked={isSelected}
                          onChange={() => setShippingOption(opsi.value)}
                          className="sr-only"
                        />

                        {/* Radio Cincin + Titik Tengah */}
                        <span
                          className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition ${
                            isSelected
                              ? "border-amber-500"
                              : "border-gray-400 group-hover:border-gray-600"
                          }`}
                        >
                          {isSelected && (
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                          )}
                        </span>

                        <div>
                          <span className="block text-xs md:text-sm font-semibold text-gray-900 leading-snug">
                            {opsi.label}
                          </span>
                          <span className="block text-[11px] md:text-xs text-gray-500 mt-0.5">
                            {opsi.description}
                          </span>
                        </div>
                      </div>

                      <span className="text-xs md:text-sm font-medium text-gray-800 shrink-0">
                        {opsi.info}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-5 md:space-y-6">
            {/* Metode Pembayaran — Baris Pilih + Instruksi Aktif */}
            <div>
              <button
                type="button"
                onClick={openPaymentModal}
                className="w-full flex items-center justify-between gap-3 py-3 px-3.5 rounded-sm border border-gray-200 hover:border-amber-400 bg-gray-50/70 hover:bg-amber-50/30 transition cursor-pointer mb-3.5 group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                    {paymentMethod === "COD" ? (
                      <Banknote className="w-4 h-4" />
                    ) : paymentMethod === "QRIS" ? (
                      <QrCode className="w-4 h-4" />
                    ) : (
                      <ArrowLeftRight className="w-4 h-4" />
                    )}
                  </span>
                  <div className="text-left min-w-0">
                    <p className="text-[11px] text-gray-500 font-medium leading-tight">
                      Metode Pembayaran
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-gray-900 truncate mt-0.5">
                      {paymentSummaryLabel}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 group-hover:text-amber-700 shrink-0">
                  <span>Ubah</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
                </span>
              </button>

              {paymentMethod === "QRIS" && (
                <div className="p-3.5 md:p-4 border border-gray-200 rounded-sm bg-gray-50 flex flex-col items-center">
                  <p className="text-xs md:text-sm font-bold text-gray-800 mb-2">
                    Scan QRIS di Bawah Ini:
                  </p>

                  <button
                    type="button"
                    onClick={() => setIsQrisOpen(true)}
                    aria-label="Perbesar gambar QRIS"
                    className="group relative w-44 h-44 md:w-52 md:h-52 bg-white border border-gray-200 hover:border-amber-400 rounded-xl flex items-center justify-center shadow-sm overflow-hidden mb-1.5 cursor-zoom-in transition"
                  >
                    <Image
                      src="/qris.png"
                      alt="QRIS Warung.in"
                      fill
                      className="object-contain p-2"
                    />
                    <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-2 py-1 rounded-full flex items-center gap-1 opacity-90 group-hover:bg-amber-500 transition">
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
                <div className="p-3.5 md:p-4 border border-gray-200 rounded-xl bg-gray-50 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs md:text-sm font-bold text-gray-800">
                      Transfer ke Rekening Berikut:
                    </p>
                  </div>

                  <BankAccountCard
                    bank={activeBankAccount.bank}
                    displayNumber={activeBankAccount.displayNumber}
                    rawNumber={activeBankAccount.rawNumber}
                    copiedBank={copiedBank}
                    onCopy={handleCopyRekening}
                  />

                  <p className="text-[10px] md:text-xs text-gray-500 leading-relaxed">
                    Pastikan nominal transfer sesuai dengan total tagihan.
                  </p>
                </div>
              )}
            </div>

            {/* Upload Bukti Transfer (Wajib untuk Transfer Bank & QRIS) */}
            {requiresTransferProof && (
              <div
                ref={buktiSectionRef}
                className="pt-4 border-t border-gray-100"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm md:text-base font-bold text-gray-800">
                        Upload Bukti Pembayaran
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold">
                        Wajib
                      </span>
                    </div>
                    <p className="text-[11px] md:text-xs text-gray-500 mt-0.5">
                      Unggah foto atau tangkapan layar bukti pembayaran{" "}
                      <span className="font-semibold text-gray-700">
                        {paymentSummaryLabel}
                      </span>
                    </p>
                  </div>
                </div>

                {!buktiTransfer ? (
                  <label
                    className={`flex flex-col items-center justify-center gap-2 p-4 md:p-5 rounded-xl border-2 border-dashed transition cursor-pointer text-center ${
                      buktiError
                        ? "border-red-400 bg-red-50/50 hover:bg-red-50"
                        : "border-amber-500 hover:bg-amber-50/70"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full bg-white border flex items-center justify-center shadow-2xs ${
                        buktiError
                          ? "border-red-200 text-red-500"
                          : "border-amber-200 text-amber-500"
                      }`}
                    >
                      <ImagePlus className="w-5 h-5" />
                    </div>
                    <div>
                      <p
                        className={`text-xs md:text-sm font-bold ${
                          buktiError ? "text-red-700" : "text-amber-800"
                        }`}
                      >
                        Pilih Foto Bukti Pembayaran
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Format PNG, JPG, atau WEBP (maks. 5 MB)
                      </p>
                    </div>
                    <input
                      type="file"
                      accept={PROOF_FILE_ACCEPT}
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
                          accept={PROOF_FILE_ACCEPT}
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

                {buktiError && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{buktiError}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-amber-500 z-40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-18">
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
              className="w-full h-full bg-yellow-400 hover:bg-yellow-500 disabled:opacity-70 text-white px-6 md:px-10 font-bold text-sm md:text-base transition cursor-pointer flex items-center justify-center min-w-32.5 md:min-w-50 md:py-2.5 md:rounded-full md:shadow-sm"
            >
              Buat Pesanan
            </button>
          </div>
        </div>
      </div>

      {/* Modal / Layar Metode Pembayaran (Daftar Vertikal + Accordion + Konfirmasi) */}
      {isPaymentModalOpen && (
        <div
          onClick={() => setIsPaymentModalOpen(false)}
          className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-gray-100 w-full h-full sm:h-auto sm:max-h-[85vh] sm:max-w-lg sm:rounded-2xl overflow-hidden shadow-2xl flex flex-col"
          >
            {/* Header Atas */}
            <div className="bg-white border-b border-gray-200 px-4 py-3.5 flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                aria-label="Kembali"
                className="p-1.5 -ml-1.5 rounded-full text-amber-600 hover:bg-amber-50 transition cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h3 className="text-base sm:text-lg font-bold text-gray-900">
                Metode Pembayaran
              </h3>
            </div>

            {/* Daftar Metode Pembayaran Vertikal */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4">
              <div className="bg-white rounded-2xl border border-gray-200/80 divide-y divide-gray-100 overflow-hidden shadow-2xs">
                {/* 1. COD */}
                <button
                  type="button"
                  onClick={() => setDraftPaymentMethod("COD")}
                  className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-gray-50/80 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-full bg-amber-500 border border-amber-200 text-white flex items-center justify-center shrink-0">
                      <Banknote className="w-4.5 h-4.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900">COD</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Bayar tunai langsung saat pesanan sampai
                      </p>
                    </div>
                  </div>
                  <RadioIndicator checked={draftPaymentMethod === "COD"} />
                </button>

                {/* 2. Transfer Bank (Dropdown / Accordion) */}
                <div>
                  <button
                    type="button"
                    onClick={() => setIsBankExpanded((prev) => !prev)}
                    className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-gray-50/80 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-amber-500 border border-amber-200 text-white flex items-center justify-center shrink-0">
                        <ArrowLeftRight className="w-4.5 h-4.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-gray-900">
                            Transfer Bank
                          </p>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Pilih rekening bank tujuan (BCA / BRI)
                        </p>
                      </div>
                    </div>

                    <ChevronDown
                      className={`w-5 h-5 text-gray-400 shrink-0 transition-transform duration-200 ${
                        isBankExpanded ? "rotate-180 text-amber-600" : ""
                      }`}
                    />
                  </button>

                  {isBankExpanded && (
                    <div className="bg-gray-50/70 border-t border-gray-100 divide-y divide-gray-100">
                      {BANK_ACCOUNTS.map((account) => {
                        const isSelectedBank =
                          draftPaymentMethod === "Transfer Bank" &&
                          draftBank === account.bank;

                        return (
                          <button
                            key={account.bank}
                            type="button"
                            onClick={() => {
                              setDraftPaymentMethod("Transfer Bank");
                              setDraftBank(account.bank);
                            }}
                            className="w-full pl-16 pr-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-amber-50/40 transition cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`px-2 py-1 rounded-md border text-[11px] font-extrabold tracking-wide shrink-0 ${account.badgeColor}`}
                              >
                                {account.bank}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-bold text-gray-800">
                                  {account.name}
                                </p>
                                <p className="text-[11px] font-mono text-gray-500">
                                  {account.displayNumber}
                                </p>
                              </div>
                            </div>
                            <RadioIndicator checked={isSelectedBank} />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. QRIS */}
                <button
                  type="button"
                  onClick={() => setDraftPaymentMethod("QRIS")}
                  className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-gray-50/80 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-full bg-amber-500 border border-amber-200 text-white flex items-center justify-center shrink-0">
                      <QrCode className="w-4.5 h-4.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900">QRIS</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Scan via m-Banking, GoPay, OVO, DANA, ShopeePay
                      </p>
                    </div>
                  </div>
                  <RadioIndicator checked={draftPaymentMethod === "QRIS"} />
                </button>
              </div>
            </div>

            {/* Footer Sticky Tombol Konfirmasi */}
            <div className="bg-white border-t border-gray-200 p-3.5 sm:p-4 shrink-0">
              <button
                type="button"
                onClick={handleConfirmPaymentMethod}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-[0.99] text-white font-bold text-sm transition shadow-sm cursor-pointer"
              >
                Konfirmasi
              </button>
            </div>
          </div>
        </div>
      )}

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
                            <span className="px-2 py-0.5 text-amber-700 text-[10px] font-bold">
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
              className="w-full py-2.5 px-4 rounded-full border border-dashed border-amber-400 bg-amber-50/60 hover:bg-amber-100/70 text-amber-700 font-bold text-xs sm:text-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Tambah Alamat Baru</span>
            </button>
          </div>
        </div>
      )}

      {/* Modal 2: Form Tambah Alamat Baru Langsung di Checkout */}
      {isAddAddressOpen && (
        <AddressModal
          title="Tambah Alamat Baru"
          submitLabel="Simpan & Gunakan"
          onSubmit={handleSaveNewAddress}
          onClose={() => setIsAddAddressOpen(false)}
        >
          <AddressFormFields
            value={newAddress}
            onChange={setNewAddress}
            autoFocusField="alamatLengkap"
          />
        </AddressModal>
      )}

      {/* Modal 3: Form Ubah / Edit Alamat */}
      {isEditAddressOpen && (
        <AddressModal
          title="Ubah Alamat Pengiriman"
          submitLabel="Simpan Perubahan"
          onSubmit={handleSaveEditedAddress}
          onClose={() => setIsEditAddressOpen(false)}
        >
          <AddressFormFields
            value={editAddressForm}
            onChange={(next) =>
              setEditAddressForm({ ...editAddressForm, ...next })
            }
            autoFocusField="nama"
          />
        </AddressModal>
      )}

      {/* Pop-Up Pesanan Berhasil Dibuat */}
      {isOrderSuccessOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-100 relative">
            <div className="h-2 bg-linear-to-r from-yellow-400 via-amber-400 to-emerald-400" />

            <div className="p-6 sm:p-8 flex flex-col items-center text-center">
              <div className="relative mb-5">
                <span className="w-3 h-3 rounded-full bg-yellow-400 absolute -top-1 -left-3 animate-pulse" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#b6ddb9] absolute top-1 -right-3" />
                <span className="w-2 h-2 rounded-full bg-amber-300 absolute -bottom-1 left-0" />

                <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-linear-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center shadow-md">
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

              <div className="w-full rounded-2xl bg-amber-50/50 border border-amber-100 p-4 mb-6 text-xs sm:text-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-gray-700">Nomor Pesanan</span>
                  <span className="font-bold text-gray-900">{createdTrx}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-700">Metode Pembayaran</span>
                  <span className="font-semibold text-gray-800">
                    {paymentSummaryLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-700">Opsi Pengiriman</span>
                  <span className="px-2.5 py-0.5 rounded-sm text-emerald-700 text-xs font-bold">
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
                  className="w-full sm:flex-1 py-2.5 px-4 rounded-full bg-linear-to-r from-yellow-400 to-amber-500 hover:from-yellow-500 hover:to-amber-600 text-white font-bold text-xs sm:text-sm transition shadow-sm inline-flex items-center justify-center gap-1.5"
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