"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingBag,
  Layers,
  CreditCard,
  Settings,
  LogOut,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  ImagePlus,
  ChevronDown,
  Package,
  Tag,
} from "lucide-react";
import LoadingPopup from "@/components/LoadingPopup";

interface CategoryItem {
  id: number;
  nama: string;
}

interface ProductItem {
  id: number;
  nama: string;
  kategoriId: number;
  harga: number;
  stok: number;
  gambar: string;
}

const INITIAL_CATEGORIES: CategoryItem[] = [
  { id: 1, nama: "Makanan Instan" },
  { id: 2, nama: "Sembako" },
  { id: 3, nama: "Minuman" },
  { id: 4, nama: "Sayur & Buah" },
  { id: 5, nama: "Kebutuhan Rumah" },
];

const INITIAL_PRODUCTS: ProductItem[] = [
  {
    id: 1,
    nama: "Indomie Goreng",
    kategoriId: 1,
    harga: 3000,
    stok: 100,
    gambar: "",
  },
  {
    id: 2,
    nama: "Minyak Goreng Bimoli 2L",
    kategoriId: 2,
    harga: 36000,
    stok: 45,
    gambar: "",
  },
  {
    id: 3,
    nama: "Beras Premium 5kg",
    kategoriId: 2,
    harga: 74000,
    stok: 28,
    gambar: "",
  },
  {
    id: 4,
    nama: "Teh Pucuk Harum 350ml",
    kategoriId: 3,
    harga: 4000,
    stok: 80,
    gambar: "",
  },
];

export default function AdminKategoriProdukPage() {
  const [categories, setCategories] =
    useState<CategoryItem[]>(INITIAL_CATEGORIES);
  const [products, setProducts] = useState<ProductItem[]>(INITIAL_PRODUCTS);

  // Filter & Search
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<
    number | "ALL"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);

  // Modal Tambah / Edit Produk
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(
    null
  );
  const [productForm, setProductForm] = useState({
    nama: "",
    kategoriId: INITIAL_CATEGORIES[0]?.id || 1,
    harga: "",
    stok: "",
    gambar: "",
  });

  // Modal Tambah & Kelola Kategori
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  // Modal Konfirmasi Hapus
  const [deleteTarget, setDeleteTarget] = useState<
    { type: "single"; product: ProductItem } | { type: "bulk" } | null
  >(null);

  // Loading Popup
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState({
    title: "Menyimpan...",
    subtitle: "Mohon tunggu sebentar.",
  });

  const formatRupiah = (angka: number) =>
    "Rp" + angka.toLocaleString("id-ID");

  const getCategoryName = (kategoriId: number) =>
    categories.find((c) => c.id === kategoriId)?.nama || "Umum";

  // Hasil Filter Produk
  const filteredProducts = products.filter((item) => {
    const matchCategory =
      selectedCategoryFilter === "ALL" ||
      item.kategoriId === selectedCategoryFilter;
    const matchSearch = item.nama
      .toLowerCase()
      .includes(searchQuery.toLowerCase().trim());
    return matchCategory && matchSearch;
  });

  // Checkbox Handlers
  const isAllSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedProductIds.includes(p.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedProductIds([]);
    } else {
      setSelectedProductIds(filteredProducts.map((p) => p.id));
    }
  };

  const toggleSelectOne = (id: number) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Buka Modal Tambah Produk
  const openAddProductModal = () => {
    setEditingProduct(null);
    setProductForm({
      nama: "",
      kategoriId: categories[0]?.id || 1,
      harga: "",
      stok: "",
      gambar: "",
    });
    setIsProductModalOpen(true);
  };

  // Buka Modal Edit Produk
  const openEditProductModal = (product: ProductItem) => {
    setEditingProduct(product);
    setProductForm({
      nama: product.nama,
      kategoriId: product.kategoriId,
      harga: String(product.harga),
      stok: String(product.stok),
      gambar: product.gambar,
    });
    setIsProductModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setProductForm((prev) => ({ ...prev, gambar: previewUrl }));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedHarga = Number(productForm.harga) || 0;
    const parsedStok = Number(productForm.stok) || 0;

    setIsProductModalOpen(false);
    setLoadingMsg({
      title: editingProduct ? "Memperbarui Produk..." : "Menambah Produk...",
      subtitle: "Data produk sedang disimpan ke katalog Warung.in.",
    });
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 750));

    if (editingProduct) {
      setProducts((prev) =>
        prev.map((item) =>
          item.id === editingProduct.id
            ? {
                ...item,
                nama: productForm.nama.trim(),
                kategoriId: Number(productForm.kategoriId),
                harga: parsedHarga,
                stok: parsedStok,
                gambar: productForm.gambar,
              }
            : item
        )
      );
    } else {
      const created: ProductItem = {
        id: Date.now(),
        nama: productForm.nama.trim(),
        kategoriId: Number(productForm.kategoriId),
        harga: parsedHarga,
        stok: parsedStok,
        gambar: productForm.gambar,
      };
      setProducts((prev) => [created, ...prev]);
    }

    setIsLoading(false);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    setLoadingMsg({
      title: "Menambah Kategori...",
      subtitle: `Kategori "${trimmed}" sedang ditambahkan.`,
    });
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 650));

    const created: CategoryItem = {
      id: Date.now(),
      nama: trimmed,
    };
    setCategories((prev) => [...prev, created]);
    setNewCategoryName("");
    setIsLoading(false);
  };

  const handleDeleteCategory = (categoryId: number) => {
    if (categories.length <= 1) return;
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    if (selectedCategoryFilter === categoryId) {
      setSelectedCategoryFilter("ALL");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);

    setLoadingMsg({
      title: "Menghapus Produk...",
      subtitle: "Sedang menghapus data dari daftar.",
    });
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 650));

    if (target.type === "single") {
      setProducts((prev) => prev.filter((p) => p.id !== target.product.id));
      setSelectedProductIds((prev) =>
        prev.filter((id) => id !== target.product.id)
      );
    } else {
      setProducts((prev) =>
        prev.filter((p) => !selectedProductIds.includes(p.id))
      );
      setSelectedProductIds([]);
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col md:flex-row font-sans">
      {/* Sidebar Kiri Desktop */}
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-gray-200 flex flex-col justify-between shrink-0 md:min-h-screen md:sticky md:top-0">
        <div>
          {/* Logo */}
          <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
            <Link href="/admin" className="flex items-center gap-2">
              <Image
                src="/warungin.png"
                alt="Logo Warung.in"
                width={130}
                height={36}
                className="w-[125px] h-auto object-contain"
                priority
              />
            </Link>
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
              Admin
            </span>
          </div>

          {/* Menu Utama */}
          <nav className="p-4 flex md:flex-col gap-2 overflow-x-auto">
            <Link
              href="/admin"
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium text-xs sm:text-sm transition shrink-0"
            >
              <ShoppingBag className="w-4 h-4 text-gray-400" />
              <span>Pesanan</span>
            </Link>

            <Link
              href="/admin/kategori"
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-yellow-50 border border-yellow-300 text-amber-800 font-bold text-xs sm:text-sm shrink-0"
            >
              <Layers className="w-4 h-4 text-amber-500" />
              <span>Kategori</span>
            </Link>

            <Link
              href="/admin/pencatatan"
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium text-xs sm:text-sm transition shrink-0"
            >
              <CreditCard className="w-4 h-4 text-gray-400" />
              <span>Pencatatan</span>
            </Link>
          </nav>
        </div>

        {/* Menu Bawah Sidebar */}
        <div className="hidden md:flex flex-col gap-1.5 p-4 border-t border-gray-100">
          <Link
            href="/admin/setting"
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium text-sm transition"
          >
            <Settings className="w-4 h-4 text-gray-400" />
            <span>Setting</span>
          </Link>

          <Link
            href="/login"
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-red-600 hover:bg-red-50 font-semibold text-sm transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </Link>
        </div>
      </aside>

      {/* Area Konten Utama */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full space-y-5">
        {/* 1. Bar Atas: Dropdown Kategori, Search Bar & Tombol Tambah */}
        <div className="bg-white rounded-2xl border border-gray-200/80 p-3.5 sm:px-5 sm:py-4 shadow-2xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Kiri: Dropdown Filter Kategori */}
          <div className="relative shrink-0">
            <select
              aria-label="Filter Kategori"
              value={selectedCategoryFilter}
              onChange={(e) =>
                setSelectedCategoryFilter(
                  e.target.value === "ALL" ? "ALL" : Number(e.target.value)
                )
              }
              className="w-full lg:w-44 appearance-none bg-white border border-gray-300 hover:border-yellow-400 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-2 pl-4 pr-9 text-xs sm:text-sm font-medium text-gray-700 focus:outline-none transition cursor-pointer"
            >
              <option value="ALL">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nama}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Tengah: Search Input */}
          <div className="relative flex-1 lg:max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-full bg-gray-50/70 focus:bg-white border border-gray-300 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-full py-2 pl-10 pr-4 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
            />
          </div>

          {/* Kanan: Tombol Tambah Produk & Tambah Kategori */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openAddProductModal}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-yellow-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs sm:text-sm px-5 py-2 rounded-full transition shadow-2xs cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Tambah Produk</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCategoryModalOpen(true)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-600 active:scale-[0.99] text-white font-bold text-xs sm:text-sm px-5 py-2 rounded-full transition shadow-2xs cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Tambah Kategori</span>
            </button>
          </div>
        </div>

        {/* 2. Dua Kartu Ringkasan: Kategori & Produk */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className="bg-white rounded-2xl border border-gray-200/80 hover:border-yellow-400 p-5 sm:p-6 text-left transition shadow-2xs cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm sm:text-base font-bold text-gray-800">
                Kategori
              </span>
              <span className="text-[11px] font-semibold text-amber-600 opacity-0 group-hover:opacity-100 transition">
                Kelola Kategori →
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-amber-500">
              {categories.length}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedCategoryFilter("ALL");
              setSearchQuery("");
            }}
            className="bg-white rounded-2xl border border-gray-200/80 hover:border-emerald-400 p-5 sm:p-6 text-left transition shadow-2xs cursor-pointer"
          >
            <p className="text-sm sm:text-base font-bold text-gray-800 mb-2">
              Produk
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              {products.length}
            </p>
          </button>
        </div>

        {/* Bar Hapus Massal Jika Ada Produk Dicentang */}
        {selectedProductIds.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3 flex items-center justify-between text-xs sm:text-sm">
            <span className="font-semibold text-amber-900">
              {selectedProductIds.length} produk dipilih
            </span>
            <button
              type="button"
              onClick={() => setDeleteTarget({ type: "bulk" })}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-red-500 hover:bg-red-600 text-white font-bold text-xs transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Terpilih</span>
            </button>
          </div>
        )}

        {/* 3. Header Tabel Produk */}
        <div className="hidden md:grid grid-cols-12 items-center bg-white rounded-2xl border border-gray-200/80 px-5 py-3.5 text-xs sm:text-sm font-bold text-gray-800 shadow-2xs">
          <div className="col-span-1 flex items-center">
            <input
              type="checkbox"
              checked={isAllSelected}
              onChange={toggleSelectAll}
              aria-label="Pilih semua produk"
              className="w-4 h-4 rounded border-gray-300 text-yellow-400 focus:ring-yellow-400 cursor-pointer"
            />
          </div>
          <div className="col-span-5">Nama Produk</div>
          <div className="col-span-2 text-center">Harga</div>
          <div className="col-span-2 text-center">Stok</div>
          <div className="col-span-2 text-center">Aksi</div>
        </div>

        {/* 4. Daftar Baris Produk */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200/80 p-12 flex flex-col items-center justify-center text-center">
            <Package className="w-10 h-10 text-gray-300 mb-2" />
            <p className="text-sm font-semibold text-gray-600">
              Produk tidak ditemukan
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Coba ubah kata kunci pencarian atau tambahkan produk baru.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredProducts.map((product) => {
              const isChecked = selectedProductIds.includes(product.id);
              return (
                <div
                  key={product.id}
                  className={`bg-white rounded-2xl border p-4 sm:px-5 sm:py-4 shadow-2xs transition grid grid-cols-1 md:grid-cols-12 items-center gap-3 md:gap-2 ${
                    isChecked
                      ? "border-yellow-400 bg-amber-50/20"
                      : "border-gray-200/80 hover:border-yellow-300"
                  }`}
                >
                  {/* Checkbox + Gambar + Nama Produk */}
                  <div className="md:col-span-6 flex items-center gap-3.5 sm:gap-4">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSelectOne(product.id)}
                      aria-label={`Pilih ${product.nama}`}
                      className="w-4 h-4 rounded border-gray-300 text-yellow-400 focus:ring-yellow-400 cursor-pointer shrink-0"
                    />

                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-center relative overflow-hidden shrink-0">
                      {product.gambar ? (
                        <Image
                          src={product.gambar}
                          alt={product.nama}
                          fill
                          unoptimized
                          className="object-contain p-1.5"
                        />
                      ) : (
                        <span className="text-[10px] text-gray-300">
                          No Image
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                        {product.nama}
                      </p>
                      <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200/70 text-amber-700 text-[10px] font-semibold">
                        <Tag className="w-2.5 h-2.5" />
                        {getCategoryName(product.kategoriId)}
                      </span>
                    </div>
                  </div>

                  {/* Harga */}
                  <div className="md:col-span-2 flex justify-between md:justify-center items-center text-xs sm:text-sm pl-8 md:pl-0">
                    <span className="md:hidden text-gray-400">Harga:</span>
                    <span className="font-semibold text-gray-800">
                      {formatRupiah(product.harga)}
                    </span>
                  </div>

                  {/* Stok */}
                  <div className="md:col-span-2 flex justify-between md:justify-center items-center text-xs sm:text-sm pl-8 md:pl-0">
                    <span className="md:hidden text-gray-400">Stok:</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        product.stok > 10
                          ? "bg-[#b6ddb9]/45 text-emerald-800"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {product.stok}
                    </span>
                  </div>

                  {/* Aksi: Edit & Hapus */}
                  <div className="md:col-span-2 flex items-center justify-end md:justify-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100">
                    <button
                      type="button"
                      onClick={() => openEditProductModal(product)}
                      className="inline-flex items-center gap-1.5 px-5 py-1.5 rounded-lg bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs transition cursor-pointer shadow-2xs"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({ type: "single", product })
                      }
                      aria-label={`Hapus ${product.nama}`}
                      className="w-8 h-8 rounded-lg border border-red-200 bg-red-50/60 hover:bg-red-500 text-red-500 hover:text-white flex items-center justify-center transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* POP-UP 1: Tambah / Edit Produk */}
      {isProductModalOpen && (
        <div
          onClick={() => setIsProductModalOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-100 relative"
          >
            <div className="h-1.5 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />

            <div className="p-6 sm:p-7">
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                aria-label="Tutup"
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-1">
                {editingProduct ? "Edit Produk" : "Tambah Produk Baru"}
              </h3>
              <p className="text-xs text-gray-500 mb-5">
                Lengkapi detail produk untuk ditampilkan di katalog Warung.in
              </p>

              <form
                onSubmit={handleSaveProduct}
                className="space-y-3.5 text-xs sm:text-sm"
              >
                {/* Upload Gambar */}
                <div>
                  <label className="block font-semibold text-gray-700 mb-1.5">
                    Foto Produk
                  </label>
                  <label className="flex items-center gap-3.5 p-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/30 hover:bg-amber-50/60 cursor-pointer transition">
                    <div className="w-14 h-14 rounded-lg bg-white border border-gray-200 flex items-center justify-center relative overflow-hidden shrink-0">
                      {productForm.gambar ? (
                        <Image
                          src={productForm.gambar}
                          alt="Preview"
                          fill
                          unoptimized
                          className="object-contain p-1"
                        />
                      ) : (
                        <ImagePlus className="w-5 h-5 text-amber-500" />
                      )}
                    </div>
                    <div>
                      <span className="block font-bold text-amber-700 text-xs">
                        {productForm.gambar
                          ? "Ganti Foto Produk"
                          : "Pilih Foto Produk"}
                      </span>
                      <span className="block text-[11px] text-gray-400 mt-0.5">
                        Format PNG, JPG, atau WEBP
                      </span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Nama Produk */}
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Nama Produk
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.nama}
                    onChange={(e) =>
                      setProductForm({ ...productForm, nama: e.target.value })
                    }
                    placeholder="Contoh: Indomie Goreng"
                    className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                  />
                </div>

                {/* Kategori */}
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={productForm.kategoriId}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        kategoriId: Number(e.target.value),
                      })
                    }
                    className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-gray-900 bg-white focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nama}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Harga & Stok */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      Harga (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={productForm.harga}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          harga: e.target.value,
                        })
                      }
                      placeholder="3000"
                      className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      Stok
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={productForm.stok}
                      onChange={(e) =>
                        setProductForm({ ...productForm, stok: e.target.value })
                      }
                      placeholder="100"
                      className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                    />
                  </div>
                </div>

                {/* Tombol Simpan */}
                <div className="flex gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setIsProductModalOpen(false)}
                    className="flex-1 py-2.5 rounded-full border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4 stroke-[2.5]" />
                    <span>{editingProduct ? "Simpan Perubahan" : "Simpan"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* POP-UP 2: Tambah & Kelola Kategori */}
      {isCategoryModalOpen && (
        <div
          onClick={() => setIsCategoryModalOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-100 relative"
          >
            <div className="h-1.5 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />

            <div className="p-6 sm:p-7">
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                aria-label="Tutup"
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-1">
                Tambah Kategori
              </h3>
              <p className="text-xs text-gray-500 mb-5">
                Buat kategori baru untuk mengelompokkan produk warung
              </p>

              <form onSubmit={handleAddCategory} className="flex gap-2 mb-5">
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nama kategori baru..."
                  className="flex-1 border border-gray-300 rounded-full px-4 py-2 text-xs sm:text-sm text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                />
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm transition cursor-pointer shrink-0"
                >
                  Tambah
                </button>
              </form>

              {/* Daftar Kategori yang Sudah Ada */}
              <div>
                <p className="text-xs font-bold text-gray-700 mb-2">
                  Daftar Kategori ({categories.length})
                </p>
                <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-amber-50/50 border border-amber-100 text-xs sm:text-sm"
                    >
                      <span className="font-semibold text-gray-800">
                        {cat.nama}
                      </span>
                      {categories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          aria-label={`Hapus kategori ${cat.nama}`}
                          className="text-gray-400 hover:text-red-500 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="w-full mt-5 py-2.5 rounded-full border border-gray-300 text-gray-700 font-semibold text-xs sm:text-sm hover:bg-gray-50 transition cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POP-UP 3: Konfirmasi Hapus Produk */}
      {deleteTarget && (
        <div
          onClick={() => setDeleteTarget(null)}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>

            <h3 className="text-base font-bold text-gray-900 mb-1.5">
              Hapus Produk?
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 mb-6 leading-relaxed">
              {deleteTarget.type === "single" ? (
                <>
                  Produk{" "}
                  <strong className="text-gray-800">
                    {deleteTarget.product.nama}
                  </strong>{" "}
                  akan dihapus dari daftar katalog.
                </>
              ) : (
                <>
                  Sebanyak{" "}
                  <strong className="text-gray-800">
                    {selectedProductIds.length} produk
                  </strong>{" "}
                  yang dipilih akan dihapus dari katalog.
                </>
              )}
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
        isOpen={isLoading}
        title={loadingMsg.title}
        subtitle={loadingMsg.subtitle}
      />
    </div>
  );
}