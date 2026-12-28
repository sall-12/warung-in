"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Check,
  ImagePlus,
  ImageOff,
  ChevronDown,
  Package,
  PackageCheck,
  PackageX,
  Tag,
  AlertCircle,
  Camera,
  Loader2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { uploadProductImage } from "@/lib/storage";
import { formatRupiah } from "@/lib/format";
import type { CategoryItem } from "@/lib/products";
import LoadingPopup from "@/components/LoadingPopup";
import AdminSidebar from "@/components/AdminSidebar";

interface ProductItem {
  id: string;
  nama: string;
  category_id: string | null;
  harga: number;
  harga_modal: number;
  stok: number;
  gambar_url: string | null;
}

const revokeBlobUrl = (url: string) => {
  if (url.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
};

export default function AdminKategoriProdukPage() {
  const router = useRouter();
  const productFileInputRef = useRef<HTMLInputElement | null>(null);
  const categoryFileInputRef = useRef<HTMLInputElement | null>(null);

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [selectedCategoryFilter, setSelectedCategoryFilter] =
    useState<string>("ALL");
  const [stockTableFilter, setStockTableFilter] = useState<
    "TERSEDIA" | "HABIS"
  >("TERSEDIA");
  const stockTabRefs = useRef<
    Record<"TERSEDIA" | "HABIS", HTMLButtonElement | null>
  >({
    TERSEDIA: null,
    HABIS: null,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(
    null
  );
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [productFormError, setProductFormError] = useState<string | null>(null);
  const [productForm, setProductForm] = useState({
    nama: "",
    category_id: "",
    harga: "",
    harga_modal: "",
    stok: "",
    gambar_url: "",
  });

  // State Modal Tambah & Kelola Kategori
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [categoryNameInput, setCategoryNameInput] = useState("");
  const [categoryImageFile, setCategoryImageFile] = useState<File | null>(null);
  const [categoryImagePreview, setCategoryImagePreview] = useState("");

  // State Inline Edit Nama & Direct Upload Foto Kategori
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [inlineEditingName, setInlineEditingName] = useState("");
  const [savingInlineId, setSavingInlineId] = useState<string | null>(null);
  const [uploadingPhotoId, setUploadingPhotoId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<
    { type: "single"; product: ProductItem } | { type: "bulk" } | null
  >(null);

  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState({
    title: "Menyimpan...",
    subtitle: "Mohon tunggu sebentar.",
  });

  const handleStockTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>
  ) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;

    event.preventDefault();
    const nextFilter =
      event.key === "Home"
        ? "TERSEDIA"
        : event.key === "End"
        ? "HABIS"
        : stockTableFilter === "TERSEDIA"
        ? "HABIS"
        : "TERSEDIA";
    setStockTableFilter(nextFilter);
    stockTabRefs.current[nextFilter]?.focus();
  };

  const getCategoryName = (categoryId: string | null) =>
    categories.find((c) => c.id === categoryId)?.nama || "Umum";

  useEffect(() => {
    let isMounted = true;

    const initData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (isMounted) router.replace("/login");
        return;
      }

      const [catRes, prodRes] = await Promise.all([
        supabase
          .from("categories")
          .select("id, nama, gambar_url")
          .order("created_at", { ascending: true }),
        supabase
          .from("products")
          .select("id, nama, category_id, harga, harga_modal, stok, gambar_url")
          .order("created_at", { ascending: false }),
      ]);

      if (!isMounted) return;

      if (catRes.error) {
        setErrorBanner("Gagal memuat kategori: " + catRes.error.message);
      } else {
        setCategories(catRes.data || []);
      }

      if (prodRes.error) {
        setErrorBanner("Gagal memuat produk: " + prodRes.error.message);
      } else {
        setProducts(prodRes.data || []);
      }

      setIsInitialLoading(false);
    };

    initData();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const scopedProducts = products.filter((item) => {
    const matchCategory =
      selectedCategoryFilter === "ALL" ||
      item.category_id === selectedCategoryFilter;
    const matchSearch = item.nama
      .toLowerCase()
      .includes(searchQuery.toLowerCase().trim());
    return matchCategory && matchSearch;
  });

  const availableProducts = scopedProducts.filter((item) => item.stok > 0);
  const outOfStockProducts = scopedProducts.filter((item) => item.stok <= 0);

  const isAllAvailableSelected =
    availableProducts.length > 0 &&
    availableProducts.every((p) => selectedProductIds.includes(p.id));

  const isAllOutOfStockSelected =
    outOfStockProducts.length > 0 &&
    outOfStockProducts.every((p) => selectedProductIds.includes(p.id));

  const toggleSelectGroup = (
    groupItems: ProductItem[],
    isAllChecked: boolean
  ) => {
    const groupIds = groupItems.map((p) => p.id);
    if (isAllChecked) {
      setSelectedProductIds((prev) =>
        prev.filter((id) => !groupIds.includes(id))
      );
    } else {
      setSelectedProductIds((prev) =>
        Array.from(new Set([...prev, ...groupIds]))
      );
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const closeProductModal = () => {
    revokeBlobUrl(productForm.gambar_url);
    setIsProductModalOpen(false);
    setProductFormError(null);
    setSelectedImageFile(null);
    if (productFileInputRef.current) {
      productFileInputRef.current.value = "";
    }
  };

  const openAddProductModal = () => {
    setErrorBanner(null);
    setProductFormError(null);
    setEditingProduct(null);
    setSelectedImageFile(null);
    if (productFileInputRef.current) {
      productFileInputRef.current.value = "";
    }
    setProductForm({
      nama: "",
      category_id:
        selectedCategoryFilter !== "ALL"
          ? selectedCategoryFilter
          : categories[0]?.id || "",
      harga: "",
      harga_modal: "",
      stok: "",
      gambar_url: "",
    });
    setIsProductModalOpen(true);
  };

  const openEditProductModal = (product: ProductItem) => {
    setErrorBanner(null);
    setProductFormError(null);
    setEditingProduct(product);
    setSelectedImageFile(null);
    if (productFileInputRef.current) {
      productFileInputRef.current.value = "";
    }
    setProductForm({
      nama: product.nama,
      category_id: product.category_id || categories[0]?.id || "",
      harga: String(product.harga),
      harga_modal: String(product.harga_modal || 0),
      stok: product.stok > 0 ? String(product.stok) : "",
      gambar_url: product.gambar_url || "",
    });
    setIsProductModalOpen(true);
  };

  const handleProductImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    revokeBlobUrl(productForm.gambar_url);
    setSelectedImageFile(file);
    const previewUrl = URL.createObjectURL(file);
    setProductForm((prev) => ({ ...prev, gambar_url: previewUrl }));
  };

  const handleRemoveProductImage = () => {
    revokeBlobUrl(productForm.gambar_url);
    setSelectedImageFile(null);
    setProductForm((prev) => ({ ...prev, gambar_url: "" }));
    if (productFileInputRef.current) {
      productFileInputRef.current.value = "";
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNama = productForm.nama.trim();
    const rawStok = productForm.stok.trim();
    const rawHarga = productForm.harga.trim();
    const rawHargaModal = productForm.harga_modal.trim();

    const parsedStok = Number(rawStok);
    const parsedHarga = Number(rawHarga);
    const parsedHargaModal = rawHargaModal === "" ? 0 : Number(rawHargaModal);

    if (!trimmedNama) {
      setProductFormError("Nama produk wajib diisi.");
      return;
    }

    if (!rawStok || !Number.isInteger(parsedStok) || parsedStok < 1) {
      setProductFormError("Stok harus berupa angka minimal 1 (tidak boleh 0).");
      return;
    }

    if (!rawHarga || !Number.isFinite(parsedHarga) || parsedHarga <= 500) {
      setProductFormError("Harga jual harus lebih dari Rp 500.");
      return;
    }

    if (!Number.isFinite(parsedHargaModal) || parsedHargaModal < 500) {
      setProductFormError("Harga modal minimal Rp 500.");
      return;
    }

    if (parsedHarga <= parsedHargaModal) {
      setProductFormError(
        "Harga jual harus lebih besar dari harga modal (tidak boleh sama atau lebih rendah)."
      );
      return;
    }

    setProductFormError(null);
    setErrorBanner(null);
    setIsProductModalOpen(false);
    setLoadingMsg({
      title: editingProduct ? "Memperbarui Produk..." : "Menambah Produk...",
      subtitle: "Data produk sedang disimpan ke katalog Warung.in.",
    });
    setIsLoading(true);

    try {
      let finalGambarUrl: string | null = null;

      if (selectedImageFile) {
        finalGambarUrl = await uploadProductImage(selectedImageFile);
      } else if (productForm.gambar_url.trim()) {
        finalGambarUrl = editingProduct ? editingProduct.gambar_url : null;
      }

      const payload = {
        nama: trimmedNama,
        category_id: productForm.category_id || null,
        harga: parsedHarga,
        harga_modal: parsedHargaModal,
        stok: parsedStok,
        gambar_url: finalGambarUrl,
      };

      if (editingProduct) {
        const { data, error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", editingProduct.id)
          .select("id, nama, category_id, harga, harga_modal, stok, gambar_url")
          .single();

        if (error) throw new Error(error.message);

        if (data) {
          setProducts((prev) =>
            prev.map((item) => (item.id === editingProduct.id ? data : item))
          );
        }
      } else {
        const { data, error } = await supabase
          .from("products")
          .insert(payload)
          .select("id, nama, category_id, harga, harga_modal, stok, gambar_url")
          .single();

        if (error) throw new Error(error.message);

        if (data) {
          setProducts((prev) => [data, ...prev]);
        }
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan.";
      setErrorBanner(message);
    } finally {
      revokeBlobUrl(productForm.gambar_url);
      setSelectedImageFile(null);
      if (productFileInputRef.current) {
        productFileInputRef.current.value = "";
      }
      setIsLoading(false);
    }
  };

  const resetCategoryForm = () => {
    revokeBlobUrl(categoryImagePreview);
    setCategoryNameInput("");
    setCategoryImageFile(null);
    setCategoryImagePreview("");
    setInlineEditingId(null);
    setInlineEditingName("");
    if (categoryFileInputRef.current) {
      categoryFileInputRef.current.value = "";
    }
  };

  const openCategoryModal = () => {
    setErrorBanner(null);
    resetCategoryForm();
    setIsCategoryModalOpen(true);
  };

  const closeCategoryModal = () => {
    setIsCategoryModalOpen(false);
    resetCategoryForm();
  };

  const handleCategoryImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    revokeBlobUrl(categoryImagePreview);
    setCategoryImageFile(file);
    setCategoryImagePreview(URL.createObjectURL(file));
  };

  const handleRemoveNewCategoryImage = () => {
    revokeBlobUrl(categoryImagePreview);
    setCategoryImageFile(null);
    setCategoryImagePreview("");
    if (categoryFileInputRef.current) {
      categoryFileInputRef.current.value = "";
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = categoryNameInput.trim();
    if (!trimmed) return;

    setErrorBanner(null);
    setLoadingMsg({
      title: "Menambah Kategori...",
      subtitle: `Kategori "${trimmed}" sedang disimpan.`,
    });
    setIsLoading(true);

    try {
      let finalGambarUrl: string | null = null;

      if (categoryImageFile) {
        finalGambarUrl = await uploadProductImage(
          categoryImageFile,
          "kategori"
        );
      }

      const { data, error } = await supabase
        .from("categories")
        .insert({
          nama: trimmed,
          gambar_url: finalGambarUrl,
        })
        .select("id, nama, gambar_url")
        .single();

      if (error) {
        throw new Error(
          error.code === "23505"
            ? `Kategori "${trimmed}" sudah ada.`
            : "Gagal menambah kategori: " + error.message
        );
      }

      if (data) {
        setCategories((prev) => [...prev, data]);
      }

      resetCategoryForm();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menambah kategori.";
      setErrorBanner(message);
    } finally {
      setIsLoading(false);
    }
  };

  const startInlineEdit = (cat: CategoryItem) => {
    setErrorBanner(null);
    setInlineEditingId(cat.id);
    setInlineEditingName(cat.nama);
  };

  const cancelInlineEdit = () => {
    setInlineEditingId(null);
    setInlineEditingName("");
  };

  const handleSaveInlineEdit = async (categoryId: string) => {
    const trimmed = inlineEditingName.trim();
    const currentCat = categories.find((c) => c.id === categoryId);

    if (!trimmed) return;
    if (currentCat && currentCat.nama === trimmed) {
      cancelInlineEdit();
      return;
    }

    setErrorBanner(null);
    setSavingInlineId(categoryId);

    try {
      const { data, error } = await supabase
        .from("categories")
        .update({ nama: trimmed })
        .eq("id", categoryId)
        .select("id, nama, gambar_url")
        .single();

      if (error) {
        throw new Error(
          error.code === "23505"
            ? `Kategori "${trimmed}" sudah ada.`
            : "Gagal memperbarui nama kategori: " + error.message
        );
      }

      if (data) {
        setCategories((prev) =>
          prev.map((c) => (c.id === categoryId ? data : c))
        );
      }

      cancelInlineEdit();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memperbarui nama kategori.";
      setErrorBanner(message);
    } finally {
      setSavingInlineId(null);
    }
  };

  const handleDirectCategoryPhotoUpload = async (
    categoryId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setErrorBanner(null);
    setUploadingPhotoId(categoryId);

    try {
      const finalGambarUrl = await uploadProductImage(file, "kategori");

      const { data, error } = await supabase
        .from("categories")
        .update({ gambar_url: finalGambarUrl })
        .eq("id", categoryId)
        .select("id, nama, gambar_url")
        .single();

      if (error) {
        throw new Error("Gagal memperbarui foto kategori: " + error.message);
      }

      if (data) {
        setCategories((prev) =>
          prev.map((c) => (c.id === categoryId ? data : c))
        );
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengunggah foto kategori.";
      setErrorBanner(message);
    } finally {
      setUploadingPhotoId(null);
    }
  };

  const handleRemoveCategoryPhoto = async (categoryId: string) => {
    setErrorBanner(null);
    setUploadingPhotoId(categoryId);

    try {
      const { data, error } = await supabase
        .from("categories")
        .update({ gambar_url: null })
        .eq("id", categoryId)
        .select("id, nama, gambar_url")
        .single();

      if (error) {
        throw new Error("Gagal menghapus foto kategori: " + error.message);
      }

      if (data) {
        setCategories((prev) =>
          prev.map((c) => (c.id === categoryId ? data : c))
        );
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menghapus foto kategori.";
      setErrorBanner(message);
    } finally {
      setUploadingPhotoId(null);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    setErrorBanner(null);
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", categoryId);

    if (error) {
      setErrorBanner("Gagal menghapus kategori: " + error.message);
      return;
    }

    if (inlineEditingId === categoryId) {
      cancelInlineEdit();
    }

    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    setProducts((prev) =>
      prev.map((p) =>
        p.category_id === categoryId ? { ...p, category_id: null } : p
      )
    );
    if (selectedCategoryFilter === categoryId) {
      setSelectedCategoryFilter("ALL");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    setErrorBanner(null);

    setLoadingMsg({
      title: "Menghapus Produk...",
      subtitle: "Sedang menghapus data dari database.",
    });
    setIsLoading(true);

    if (target.type === "single") {
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", target.product.id);

      setIsLoading(false);

      if (error) {
        setErrorBanner("Gagal menghapus produk: " + error.message);
        return;
      }

      setProducts((prev) => prev.filter((p) => p.id !== target.product.id));
      setSelectedProductIds((prev) =>
        prev.filter((id) => id !== target.product.id)
      );
    } else {
      const { error } = await supabase
        .from("products")
        .delete()
        .in("id", selectedProductIds);

      setIsLoading(false);

      if (error) {
        setErrorBanner("Gagal menghapus produk terpilih: " + error.message);
        return;
      }

      setProducts((prev) =>
        prev.filter((p) => !selectedProductIds.includes(p.id))
      );
      setSelectedProductIds([]);
    }
  };

  const previewHargaJual = Number(productForm.harga) || 0;
  const previewHargaModal = Number(productForm.harga_modal) || 0;
  const isPriceInvalid =
    productForm.harga.trim() !== "" &&
    (previewHargaJual <= 500 || previewHargaJual <= previewHargaModal);

  const renderProductRow = (product: ProductItem) => {
    const isChecked = selectedProductIds.includes(product.id);
    const isHabis = product.stok <= 0;

    return (
      <div
        key={product.id}
        className={`rounded-2xl border p-4 sm:px-5 sm:py-4 shadow-2xs transition grid grid-cols-1 md:grid-cols-12 items-center gap-3 md:gap-2 ${
          isChecked
            ? "border-yellow-400 bg-amber-50/20"
            : isHabis
            ? "border-red-200 bg-white hover:border-red-300"
            : "bg-white border-gray-200/80 hover:border-yellow-300"
        }`}
      >
        <div className="md:col-span-6 flex items-center gap-3.5 sm:gap-4">
          <input
            type="checkbox"
            checked={isChecked}
            onChange={() => toggleSelectOne(product.id)}
            aria-label={`Pilih ${product.nama}`}
            className="w-4 h-4 rounded border-gray-300 text-yellow-400 focus:ring-yellow-400 cursor-pointer shrink-0"
          />

          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-center relative overflow-hidden shrink-0">
            {product.gambar_url ? (
              <Image
                src={product.gambar_url}
                alt={product.nama}
                fill
                unoptimized
                className={`object-contain p-1.5 transition ${
                  isHabis ? "opacity-45 grayscale" : ""
                }`}
              />
            ) : (
              <span className="text-[10px] text-gray-300">No Image</span>
            )}

            {isHabis && (
              <span className="absolute inset-x-0 bottom-0 bg-red-600/90 text-white text-[9px] font-extrabold text-center py-0.5 tracking-wide uppercase">
                Habis
              </span>
            )}
          </div>

          <div className="min-w-0">
            <p
              className={`text-xs sm:text-sm font-bold truncate ${
                isHabis ? "text-gray-600" : "text-gray-900"
              }`}
            >
              {product.nama}
            </p>
            <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 bg-amber-50 rounded-sm text-amber-700 text-[10px] font-semibold">
              <Tag className="w-2.5 h-2.5" />
              {getCategoryName(product.category_id)}
            </span>
          </div>
        </div>

        <div className="md:col-span-2 flex justify-between md:justify-center items-center text-xs sm:text-sm pl-8 md:pl-0">
          <span className="md:hidden text-gray-400">Harga:</span>
          <div className="text-right md:text-center">
            <span className="block font-semibold text-gray-800">
              {formatRupiah(product.harga)}
            </span>
            {product.harga_modal > 0 && (
              <span className="block text-[10px] text-gray-400">
                Modal: {formatRupiah(product.harga_modal)}
              </span>
            )}
          </div>
        </div>

        <div className="md:col-span-2 flex justify-between md:justify-center items-center text-xs sm:text-sm pl-8 md:pl-0">
          <span className="md:hidden text-gray-400">Stok:</span>
          {isHabis ? (
            <span className="inline-flex items-center px-2.5 py-0.5 text-red-700 text-xs font-extrabold">
              (0)
            </span>
          ) : product.stok <= 7 ? (
            <span className="inline-flex items-center px-2.5 py-0.5 text-amber-700 text-xs font-bold">
              Menipis ({product.stok})
            </span>
          ) : (
            <span className="px-2.5 py-0.5 text-xs font-bold text-emerald-800">
              {product.stok}
            </span>
          )}
        </div>

        <div className="md:col-span-2 flex items-center justify-end md:justify-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100">
          <button
            type="button"
            onClick={() => openEditProductModal(product)}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-sm text-white font-bold text-xs transition cursor-pointer shadow-2xs ${
              isHabis
                ? "bg-red-500 hover:bg-red-600"
                : "bg-yellow-400 hover:bg-yellow-500"
            }`}
          >
            <Pencil className="w-3 h-3" />
            <span>{isHabis ? "Restock" : "Edit"}</span>
          </button>

          <button
            type="button"
            onClick={() => setDeleteTarget({ type: "single", product })}
            aria-label={`Hapus ${product.nama}`}
            className="w-8 h-8 rounded-sm border border-red-200 bg-red-50/60 hover:bg-red-500 text-red-500 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden bg-gray-100 flex flex-col md:flex-row font-sans">
      <AdminSidebar />

      {/* Area Konten Utama */}
      <div className="flex-1 min-w-0 md:h-full md:overflow-y-auto">
        <main className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full space-y-5">
          {errorBanner && !isCategoryModalOpen && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{errorBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="text-red-400 hover:text-red-700 cursor-pointer"
              ></button>
            </div>
          )}

          {/* 1. Ringkasan Kategori dan Tab Stok (3 kartu sejajar ke samping di mobile & desktop) */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            <button
              type="button"
              onClick={openCategoryModal}
              className="bg-white rounded-2xl border border-gray-200/80 hover:border-yellow-400 p-3 sm:p-6 text-left transition shadow-2xs cursor-pointer group flex flex-col justify-between min-w-0"
            >
              <div className="flex items-start justify-between gap-1 mb-1.5 sm:mb-2">
                <span className="text-[11px] sm:text-base font-bold text-gray-800 leading-tight">
                  Kategori
                </span>
                <span className="hidden sm:inline text-[11px] font-semibold text-amber-600 opacity-0 group-hover:opacity-100 transition shrink-0">
                  Kelola →
                </span>
              </div>
              <p className="text-xl sm:text-3xl font-extrabold text-amber-500">
                {isInitialLoading ? "-" : categories.length}
              </p>
            </button>

            <div
              role="tablist"
              aria-label="Filter stok produk"
              className="col-span-2 grid grid-cols-2 gap-2 sm:gap-4"
            >
              <button
                type="button"
                role="tab"
                id="tab-produk-tersedia"
                aria-selected={stockTableFilter === "TERSEDIA"}
                aria-controls="panel-produk-tersedia"
                tabIndex={stockTableFilter === "TERSEDIA" ? 0 : -1}
                ref={(element) => {
                  stockTabRefs.current.TERSEDIA = element;
                }}
                onKeyDown={handleStockTabKeyDown}
                onClick={() => setStockTableFilter("TERSEDIA")}
                className={`bg-white rounded-2xl border p-3 sm:p-6 text-left transition shadow-2xs cursor-pointer flex flex-col justify-between min-w-0 ${
                  stockTableFilter === "TERSEDIA"
                    ? "border-emerald-400 ring-2 ring-emerald-100"
                    : "border-gray-200/80 hover:border-emerald-400"
                }`}
              >
                <div className="flex items-start justify-between gap-1 mb-1.5 sm:mb-2">
                  <p className="text-[11px] sm:text-base font-bold text-gray-800 leading-tight">
                    Produk Tersedia
                  </p>
                  <PackageCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0 mt-0.5" />
                </div>
                <p className="text-xl sm:text-3xl font-extrabold text-emerald-600">
                  {isInitialLoading ? "-" : availableProducts.length}
                </p>
              </button>

              <button
                type="button"
                role="tab"
                id="tab-stok-habis"
                aria-selected={stockTableFilter === "HABIS"}
                aria-controls="panel-stok-habis"
                tabIndex={stockTableFilter === "HABIS" ? 0 : -1}
                ref={(element) => {
                  stockTabRefs.current.HABIS = element;
                }}
                onKeyDown={handleStockTabKeyDown}
                onClick={() => setStockTableFilter("HABIS")}
                className={`bg-white rounded-2xl border p-3 sm:p-6 text-left transition shadow-2xs cursor-pointer flex flex-col justify-between min-w-0 ${
                  stockTableFilter === "HABIS"
                    ? "border-red-400 ring-2 ring-red-100"
                    : "border-gray-200/80 hover:border-red-400"
                }`}
              >
                <div className="flex items-start justify-between gap-1 mb-1.5 sm:mb-2">
                  <p className="text-[11px] sm:text-base font-bold text-gray-800 leading-tight">
                    Stok Habis
                  </p>
                  <PackageX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-500 shrink-0 mt-0.5" />
                </div>
                <p className="text-xl sm:text-3xl font-extrabold text-red-600">
                  {isInitialLoading ? "-" : outOfStockProducts.length}
                </p>
              </button>
            </div>
          </div>

          {/* 2. Toolbar */}
          <div className="bg-white rounded-2xl border border-gray-200/80 p-3.5 sm:px-5 sm:py-4 shadow-2xs flex flex-wrap lg:flex-nowrap items-center gap-2 sm:gap-3">
            {/* 1. Semua Kategori */}
            <div className="relative flex-1 min-w-0 lg:flex-initial lg:w-48 order-1">
              <select
                aria-label="Filter Kategori"
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="w-full appearance-none bg-gray-50/70 focus:bg-white border border-gray-200 hover:border-yellow-400 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-xl py-2 pl-3 pr-7 sm:pl-3.5 sm:pr-9 text-xs sm:text-sm font-medium text-gray-700 focus:outline-none transition cursor-pointer"
              >
                <option value="ALL">Semua Kategori</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nama}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* 2. Search */}
            <div className="relative w-full lg:flex-1 lg:max-w-md lg:mr-auto order-3 lg:order-2">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari produk..."
                className="w-full bg-gray-50/70 focus:bg-white border border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 rounded-xl py-2 pl-10 pr-4 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none transition"
              />
            </div>

            {/* 3. Tambah Produk */}
            <button
              type="button"
              onClick={openAddProductModal}
              className="w-full lg:w-auto inline-flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-yellow-500 active:scale-[0.99] text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl whitespace-nowrap transition shadow-2xs cursor-pointer shrink-0 order-4 lg:order-3"
            >
              <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
              <span>Tambah Produk</span>
            </button>

            {/* 4. Tambah Kategori */}
            <button
              type="button"
              onClick={openCategoryModal}
              className="inline-flex items-center justify-center gap-1 sm:gap-1.5 border border-amber-400 hover:bg-amber-50 active:scale-[0.99] text-amber-600 font-bold text-xs sm:text-sm px-2.5 sm:px-4 py-2 rounded-xl whitespace-nowrap transition shadow-2xs cursor-pointer shrink-0 order-2 lg:order-4"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5] shrink-0" />
              <span>Tambah Kategori</span>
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

          {isInitialLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl border border-gray-200/80 p-5 animate-pulse flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gray-200" />
                    <div className="space-y-2">
                      <div className="h-4 w-40 bg-gray-200 rounded" />
                      <div className="h-3 w-24 bg-gray-100 rounded" />
                    </div>
                  </div>
                  <div className="h-7 w-20 bg-gray-200 rounded-lg" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-7">
              {/* TABEL 1: PRODUK TERSEDIA */}
              {stockTableFilter === "TERSEDIA" && (
                <section
                  id="panel-produk-tersedia"
                  role="tabpanel"
                  aria-labelledby="tab-produk-tersedia"
                  className="space-y-3"
                >
                  <div className="hidden md:grid grid-cols-12 items-center bg-white rounded-2xl border border-gray-200/80 px-5 py-3.5 text-xs sm:text-sm font-bold text-gray-800 shadow-2xs">
                    <div className="col-span-1 flex items-center">
                      <input
                        type="checkbox"
                        checked={isAllAvailableSelected}
                        onChange={() =>
                          toggleSelectGroup(
                            availableProducts,
                            isAllAvailableSelected
                          )
                        }
                        aria-label="Pilih semua produk tersedia"
                        className="w-4 h-4 rounded border-gray-300 text-yellow-400 focus:ring-yellow-400 cursor-pointer"
                      />
                    </div>
                    <div className="col-span-5">Nama Produk</div>
                    <div className="col-span-2 text-center">Harga</div>
                    <div className="col-span-2 text-center">Stok</div>
                    <div className="col-span-2 text-center">Aksi</div>
                  </div>

                  {availableProducts.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-gray-200/80 p-10 flex flex-col items-center justify-center text-center">
                      <Package className="w-9 h-9 text-gray-300 mb-2" />
                      <p className="text-sm font-semibold text-gray-600">
                        Tidak ada produk tersedia
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Semua produk pada filter ini sedang habis atau belum
                        ditambahkan.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {availableProducts.map(renderProductRow)}
                    </div>
                  )}
                </section>
              )}

              {/* TABEL 2 (TERPISAH): STOK HABIS */}
              {stockTableFilter === "HABIS" && (
                <section
                  id="panel-stok-habis"
                  role="tabpanel"
                  aria-labelledby="tab-stok-habis"
                  className="space-y-3"
                >
                  <div className="hidden md:grid grid-cols-12 items-center bg-red-50/70 rounded-2xl border border-red-200/80 px-5 py-3.5 text-xs sm:text-sm font-bold text-red-900 shadow-2xs">
                    <div className="col-span-1 flex items-center">
                      <input
                        type="checkbox"
                        checked={isAllOutOfStockSelected}
                        onChange={() =>
                          toggleSelectGroup(
                            outOfStockProducts,
                            isAllOutOfStockSelected
                          )
                        }
                        aria-label="Pilih semua produk stok habis"
                        className="w-4 h-4 rounded border-red-300 text-red-500 focus:ring-red-400 cursor-pointer"
                      />
                    </div>
                    <div className="col-span-5">Nama Produk</div>
                    <div className="col-span-2 text-center">Harga</div>
                    <div className="col-span-2 text-center">Stok</div>
                    <div className="col-span-2 text-center">Aksi</div>
                  </div>

                  {outOfStockProducts.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-gray-200/80 p-8 flex flex-col items-center justify-center text-center">
                      <PackageCheck className="w-8 h-8 text-emerald-400 mb-1.5" />
                      <p className="text-xs sm:text-sm font-semibold text-gray-600">
                        Tidak ada produk yang stoknya habis
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {outOfStockProducts.map(renderProductRow)}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </main>
      </div>

      {/* POP-UP 1: Tambah / Edit Produk */}
      {isProductModalOpen && (
        <div
          onClick={closeProductModal}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100 relative"
          >
            <div className="h-1.5 bg-linear-to-r from-yellow-400 via-amber-400 to-emerald-400" />

            <div className="p-5 sm:p-7">
              <button
                type="button"
                onClick={closeProductModal}
                aria-label="Tutup"
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              ></button>

              <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-1">
                {editingProduct
                  ? editingProduct.stok <= 0
                    ? "Restock Produk"
                    : "Edit Produk"
                  : "Tambah Produk Baru"}
              </h3>
              <p className="text-xs text-gray-500 mb-5">
                Lengkapi detail produk untuk ditampilkan di katalog Warung.in
              </p>

              <form
                onSubmit={handleSaveProduct}
                className="space-y-3.5 text-xs sm:text-sm"
              >
                <div>
                  <label className="block font-semibold text-gray-700 mb-1.5">
                    Foto Produk
                  </label>
                  <div className="flex items-center gap-3.5 p-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/30 hover:bg-amber-50/60 transition">
                    {/* Kotak Foto dengan Tombol Trash di Dalamnya */}
                    <div className="w-16 h-16 rounded-lg bg-white border border-gray-200 flex items-center justify-center relative overflow-hidden shrink-0">
                      <button
                        type="button"
                        onClick={() => productFileInputRef.current?.click()}
                        aria-label={
                          productForm.gambar_url
                            ? "Ganti foto produk"
                            : "Pilih foto produk"
                        }
                        className="w-full h-full flex items-center justify-center cursor-pointer"
                      >
                        {productForm.gambar_url ? (
                          <Image
                            src={productForm.gambar_url}
                            alt="Preview"
                            fill
                            unoptimized
                            className="object-contain p-1"
                          />
                        ) : (
                          <ImagePlus className="w-5 h-5 text-amber-500" />
                        )}
                      </button>

                      {productForm.gambar_url && (
                        <button
                          type="button"
                          onClick={handleRemoveProductImage}
                          aria-label="Hapus foto produk"
                          title="Hapus foto produk"
                          className="absolute top-1 right-1 z-10 w-5 h-5 rounded-md bg-red-500/90 hover:bg-red-600 text-white flex items-center justify-center shadow-xs transition cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => productFileInputRef.current?.click()}
                      className="flex-1 text-left cursor-pointer"
                    >
                      <span className="block font-bold text-amber-700 text-xs">
                        {productForm.gambar_url
                          ? "Ganti Foto Produk"
                          : "Pilih Foto Produk"}
                      </span>
                      <span className="block text-[11px] text-gray-400 mt-0.5">
                        Format PNG, JPG, atau WEBP
                      </span>
                    </button>

                    <input
                      ref={productFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleProductImageUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Nama Produk
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.nama}
                    onChange={(e) => {
                      setProductForm({ ...productForm, nama: e.target.value });
                      if (productFormError) setProductFormError(null);
                    }}
                    placeholder="Contoh: Indomie Goreng"
                    className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      Kategori
                    </label>
                    <select
                      value={productForm.category_id}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          category_id: e.target.value,
                        })
                      }
                      className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-gray-900 bg-white focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                    >
                      <option value="">Umum</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.nama}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      Stok
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      required
                      value={productForm.stok}
                      onChange={(e) => {
                        setProductForm({
                          ...productForm,
                          stok: e.target.value,
                        });
                        if (productFormError) setProductFormError(null);
                      }}
                      placeholder="Minimal 1"
                      className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      Harga Modal (Rp)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={productForm.harga_modal}
                      onChange={(e) => {
                        const digitsOnly = e.target.value.replace(/\D/g, "");
                        setProductForm({
                          ...productForm,
                          harga_modal: digitsOnly,
                        });
                        if (productFormError) setProductFormError(null);
                      }}
                      placeholder="2800"
                      className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      Harga Jual (Rp)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={productForm.harga}
                      onChange={(e) => {
                        const digitsOnly = e.target.value.replace(/\D/g, "");
                        setProductForm({
                          ...productForm,
                          harga: digitsOnly,
                        });
                        if (productFormError) setProductFormError(null);
                      }}
                      placeholder="3500"
                      className={`w-full border rounded-xl px-3.5 py-2.5 text-gray-900 focus:outline-none focus:ring-2 transition ${
                        isPriceInvalid
                          ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                          : "border-gray-300 focus:border-yellow-400 focus:ring-yellow-100"
                      }`}
                    />
                  </div>
                </div>

                {productFormError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    <span>{productFormError}</span>
                  </div>
                )}

                <div className="flex gap-3 pt-3">
                  <button
                    type="button"
                    onClick={closeProductModal}
                    className="flex-1 py-2.5 rounded-lg border border-amber-300 text-amber-700 font-semibold hover:bg-amber-50 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-white font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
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
          onClick={closeCategoryModal}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100 relative"
          >
            <div className="h-1.5 bg-linear-to-r from-yellow-400 via-amber-400 to-emerald-400" />

            <div className="p-5 sm:p-7">
              <button
                type="button"
                onClick={closeCategoryModal}
                aria-label="Tutup"
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              ></button>

              <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-1">
                Tambah Kategori
              </h3>
              <p className="text-xs text-gray-500 mb-4">
                Buat kategori baru beserta foto ikon untuk ditampilkan di beranda
              </p>

              {errorBanner && (
                <div className="mb-3 bg-red-50 border border-red-200 text-red-700 rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                    <span>{errorBanner}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErrorBanner(null)}
                    className="text-red-400 hover:text-red-700 cursor-pointer"
                  ></button>
                </div>
              )}

              <form onSubmit={handleAddCategory} className="space-y-3 mb-5">
                <div className="flex items-center gap-3.5 p-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/30 hover:bg-amber-50/60 transition">
                  <div className="w-16 h-16 rounded-full bg-white border border-gray-200 flex items-center justify-center relative overflow-hidden shrink-0">
                    <button
                      type="button"
                      onClick={() => categoryFileInputRef.current?.click()}
                      aria-label={
                        categoryImagePreview
                          ? "Ganti foto kategori"
                          : "Pilih foto kategori"
                      }
                      className="w-full h-full flex items-center justify-center cursor-pointer"
                    >
                      {categoryImagePreview ? (
                        <Image
                          src={categoryImagePreview}
                          alt="Preview Kategori"
                          fill
                          unoptimized
                          className="object-contain p-1.5"
                        />
                      ) : (
                        <ImagePlus className="w-5 h-5 text-amber-500" />
                      )}
                    </button>

                    {categoryImagePreview && (
                      <button
                        type="button"
                        onClick={handleRemoveNewCategoryImage}
                        aria-label="Hapus foto kategori"
                        title="Hapus foto kategori"
                        className="absolute top-1 right-1 z-10 w-5 h-5 rounded-full bg-red-500/90 hover:bg-red-600 text-white flex items-center justify-center shadow-xs transition cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => categoryFileInputRef.current?.click()}
                    className="flex-1 text-left cursor-pointer"
                  >
                    <span className="block font-bold text-amber-700 text-xs">
                      {categoryImagePreview
                        ? "Ganti Foto Kategori"
                        : "Pilih Foto Kategori"}
                    </span>
                    <span className="block text-[11px] text-gray-400 mt-0.5">
                      Format PNG, JPG, atau WEBP
                    </span>
                  </button>

                  <input
                    ref={categoryFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCategoryImageUpload}
                    className="hidden"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    value={categoryNameInput}
                    onChange={(e) => setCategoryNameInput(e.target.value)}
                    placeholder="Nama kategori..."
                    className="w-full min-w-0 flex-1 border border-gray-300 rounded-xl px-4 py-2 text-xs sm:text-sm text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition"
                  />
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm transition cursor-pointer shrink-0"
                  >
                    Tambah
                  </button>
                </div>
              </form>

              <div>
                <p className="text-xs font-bold text-gray-700 mb-2">
                  Daftar Kategori ({categories.length})
                </p>
                {categories.length === 0 ? (
                  <p className="text-xs text-gray-400 py-4 text-center">
                    Belum ada kategori. Tambahkan kategori pertama di atas.
                  </p>
                ) : (
                  <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                    {categories.map((cat) => {
                      const isInlineEditing = inlineEditingId === cat.id;
                      const isSavingThisRow = savingInlineId === cat.id;
                      const isUploadingThisRow = uploadingPhotoId === cat.id;

                      return (
                        <div
                          key={cat.id}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs sm:text-sm transition ${
                            isInlineEditing
                              ? "bg-yellow-50 border-yellow-400"
                              : "bg-amber-50/50 border-amber-100"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="w-9 h-9 rounded-full bg-white border border-amber-200/80 flex items-center justify-center relative overflow-hidden shrink-0">
                              {isUploadingThisRow ? (
                                <Loader2 className="w-4 h-4 text-amber-500 animate-spin" />
                              ) : cat.gambar_url ? (
                                <Image
                                  src={cat.gambar_url}
                                  alt={cat.nama}
                                  fill
                                  unoptimized
                                  className="object-contain p-1"
                                />
                              ) : (
                                <Tag className="w-3.5 h-3.5 text-amber-400" />
                              )}
                            </div>

                            {isInlineEditing ? (
                              <input
                                type="text"
                                autoFocus
                                value={inlineEditingName}
                                disabled={isSavingThisRow}
                                onChange={(e) =>
                                  setInlineEditingName(e.target.value)
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleSaveInlineEdit(cat.id);
                                  } else if (e.key === "Escape") {
                                    cancelInlineEdit();
                                  }
                                }}
                                placeholder="Nama kategori..."
                                className="w-full min-w-0 flex-1 bg-white border border-yellow-400 rounded-lg px-2.5 py-1 text-xs sm:text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-yellow-200"
                              />
                            ) : (
                              <span className="font-semibold text-gray-800 truncate">
                                {cat.nama}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {isInlineEditing ? (
                              <>
                                {cat.gambar_url && (
                                  <button
                                    type="button"
                                    disabled={
                                      isSavingThisRow || isUploadingThisRow
                                    }
                                    onClick={() =>
                                      handleRemoveCategoryPhoto(cat.id)
                                    }
                                    aria-label={`Hapus foto kategori ${cat.nama}`}
                                    title="Hapus foto kategori"
                                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition cursor-pointer disabled:opacity-50"
                                  >
                                    <ImageOff className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={isSavingThisRow}
                                  onClick={() => handleSaveInlineEdit(cat.id)}
                                  aria-label={`Simpan nama kategori ${cat.nama}`}
                                  title="Simpan"
                                  className="p-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white transition cursor-pointer disabled:opacity-50"
                                >
                                  {isSavingThisRow ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={isSavingThisRow}
                                  onClick={cancelInlineEdit}
                                  aria-label="Batal edit nama"
                                  title="Batal"
                                  className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-200/80 transition cursor-pointer disabled:opacity-50"
                                ></button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startInlineEdit(cat)}
                                  aria-label={`Edit nama kategori ${cat.nama}`}
                                  title="Edit nama kategori"
                                  className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-100 transition cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>

                                <label
                                  aria-label={`Ubah foto kategori ${cat.nama}`}
                                  title="Upload foto kategori"
                                  className={`p-1.5 rounded-lg text-amber-600 hover:bg-amber-100 transition cursor-pointer ${
                                    isUploadingThisRow
                                      ? "pointer-events-none opacity-50"
                                      : ""
                                  }`}
                                >
                                  <Camera className="w-3.5 h-3.5" />
                                  <input
                                    type="file"
                                    accept="image/*"
                                    disabled={isUploadingThisRow}
                                    onChange={(e) =>
                                      handleDirectCategoryPhotoUpload(cat.id, e)
                                    }
                                    className="hidden"
                                  />
                                </label>

                                {cat.gambar_url && (
                                  <button
                                    type="button"
                                    disabled={isUploadingThisRow}
                                    onClick={() =>
                                      handleRemoveCategoryPhoto(cat.id)
                                    }
                                    aria-label={`Hapus foto kategori ${cat.nama}`}
                                    title="Hapus foto kategori"
                                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition cursor-pointer disabled:opacity-50"
                                  >
                                    <ImageOff className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleDeleteCategory(cat.id)}
                                  aria-label={`Hapus kategori ${cat.nama}`}
                                  title="Hapus kategori"
                                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={closeCategoryModal}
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