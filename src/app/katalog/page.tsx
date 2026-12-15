"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { Plus, CheckCircle2, Package } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/context/CartContext";

const TABS = ["Populer", "Terbaru", "Terlaris"];

interface ProdukItem {
  id: string;
  nama: string;
  harga: number;
  stok: number;
  gambar_url: string | null;
  category_id: string | null;
  created_at: string;
}

interface StoredCartItem {
  id: string;
  nama: string;
  harga: number;
  qty: number;
  gambar: string;
  selected: boolean;
}

function KatalogSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
      {Array.from({ length: 10 }).map((_, idx) => (
        <div
          key={idx}
          className="border border-gray-200 rounded-md p-2.5 sm:p-4 bg-white animate-pulse"
        >
          <div className="h-24 sm:h-32 mb-3 bg-gray-100 rounded" />
          <div className="h-3.5 bg-gray-200 rounded w-3/4 mb-2" />
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
          <div className="flex items-center justify-between pt-1">
            <div className="h-3 bg-gray-100 rounded w-14" />
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gray-200 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function KatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAdmin } = useCart();

  const searchKeyword = searchParams.get("search") || "";
  const categoryFilter = searchParams.get("kategori");

  const [activeTab, setActiveTab] = useState("Populer");
  const [products, setProducts] = useState<ProdukItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toastText, setToastText] = useState<string | null>(null);

  const formatRupiah = (angka: number) =>
    "Rp " + angka.toLocaleString("id-ID");

  const resolveImageSrc = (url: string | null) => {
    if (!url) return null;
    if (
      url.startsWith("http://") ||
      url.startsWith("https://") ||
      url.startsWith("/")
    ) {
      return url;
    }
    return `/${url}`;
  };

  useEffect(() => {
    let isMounted = true;

    const fetchProducts = async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, nama, harga, stok, gambar_url, category_id, created_at")
        .order("created_at", { ascending: false });

      if (!isMounted) return;

      if (!error && data) {
        setProducts(data);
      }
      setIsLoading(false);
    };

    fetchProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  const produkTampil = useMemo(() => {
    const filtered = products.filter((item) => {
      const matchSearch =
        !searchKeyword.trim() ||
        item.nama.toLowerCase().includes(searchKeyword.toLowerCase().trim());
      const matchCategory =
        !categoryFilter || item.category_id === categoryFilter;
      return matchSearch && matchCategory;
    });

    return [...filtered].sort((a, b) => {
      if (a.stok > 0 && b.stok <= 0) return -1;
      if (a.stok <= 0 && b.stok > 0) return 1;

      if (activeTab === "Terbaru") {
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      }
      if (activeTab === "Terlaris") {
        return a.stok - b.stok;
      }
      return 0;
    });
  }, [products, activeTab, searchKeyword, categoryFilter]);

  const handleAddToCart = (item: ProdukItem) => {
    if (isAdmin || item.stok <= 0) return;

    try {
      const rawCart = localStorage.getItem("warungin_cart");
      const currentCart: StoredCartItem[] = rawCart ? JSON.parse(rawCart) : [];
      const existingIndex = currentCart.findIndex((c) => c.id === item.id);

      if (existingIndex > -1) {
        const nextQty = Math.min(
          item.stok,
          currentCart[existingIndex].qty + 1
        );
        currentCart[existingIndex].qty = nextQty;
        currentCart[existingIndex].selected = true;
      } else {
        currentCart.push({
          id: item.id,
          nama: item.nama,
          harga: item.harga,
          qty: 1,
          gambar: item.gambar_url || "",
          selected: true,
        });
      }

      localStorage.setItem("warungin_cart", JSON.stringify(currentCart));
      window.dispatchEvent(new Event("cartUpdated"));

      const pesan = `${item.nama} ditambahkan ke keranjang`;
      setToastText(pesan);
      setTimeout(() => {
        setToastText((prev) => (prev === pesan ? null : prev));
      }, 2200);
    } catch {
      setToastText("Gagal menambahkan ke keranjang");
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 mt-6 sm:mt-8 pb-12">
      {/* Notifikasi Singkat Tambah ke Keranjang */}
      {toastText && !isAdmin && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-gray-900 text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-2xl shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastText}</span>
        </div>
      )}

      {/* Tab Navigasi */}
      <div className="flex items-center justify-between gap-4 mb-6 border-b border-gray-100">
        <div className="flex items-center gap-8">
          {TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`pb-3 text-sm transition cursor-pointer ${
                  isActive
                    ? "font-bold text-gray-900 border-b-2 border-yellow-400"
                    : "font-medium text-gray-500 hover:text-gray-800"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {(searchKeyword || categoryFilter) && (
          <button
            type="button"
            onClick={() => router.replace("/katalog")}
            className="pb-3 text-xs font-semibold text-amber-600 hover:underline cursor-pointer"
          >
            Reset Filter
          </button>
        )}
      </div>

      {/* Grid Produk */}
      <section>
        {isLoading ? (
          <KatalogSkeleton />
        ) : produkTampil.length === 0 ? (
          <div className="border border-gray-200 rounded-xl bg-white py-16 px-4 text-center flex flex-col items-center">
            <Package className="w-10 h-10 text-gray-300 mb-2" />
            <p className="text-sm font-semibold text-gray-700">
              Produk belum tersedia
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Belum ada produk yang sesuai atau katalog warung masih kosong.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {produkTampil.map((item) => {
              const imageSrc = resolveImageSrc(item.gambar_url);
              const isHabis = item.stok <= 0;

              return (
                <div
                  key={item.id}
                  className="border border-gray-200 rounded-md p-2.5 sm:p-4 flex flex-col justify-between bg-white transition hover:shadow-md"
                >
                  <div>
                    <div className="h-24 sm:h-32 mb-2 sm:mb-4 relative w-full bg-transparent flex items-center justify-center">
                      {imageSrc ? (
                        <Image
                          src={imageSrc}
                          alt={item.nama}
                          fill
                          unoptimized
                          sizes="(max-width: 768px) 150px, 200px"
                          className="object-contain p-1 sm:p-2"
                        />
                      ) : (
                        <span className="text-xs sm:text-sm text-gray-300">
                          No Image
                        </span>
                      )}
                    </div>

                    <h3 className="text-xs sm:text-sm font-medium line-clamp-2 min-h-[32px] sm:min-h-[40px] leading-tight mb-1 sm:mb-2 text-gray-900">
                      {item.nama}
                    </h3>
                    <p className="text-xs sm:text-sm font-bold mb-2 sm:mb-3 text-gray-900">
                      {formatRupiah(item.harga)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <p
                      className={`text-[11px] sm:text-xs ${
                        isHabis ? "text-red-500 font-semibold" : "text-gray-500"
                      }`}
                    >
                      {isHabis ? "Stok Habis" : `Stok : ${item.stok}`}
                    </p>
                    {!isAdmin && (
                      <button
                        type="button"
                        disabled={isHabis}
                        onClick={() => handleAddToCart(item)}
                        aria-label={`Tambah ${item.nama}`}
                        className="w-7 h-7 sm:w-8 sm:h-8 bg-yellow-400 disabled:bg-gray-300 text-white rounded-full flex items-center justify-center hover:bg-yellow-500 transition shadow-sm cursor-pointer disabled:cursor-not-allowed shrink-0"
                      >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default function KatalogPage() {
  return (
    <Suspense
      fallback={
        <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 mt-6 sm:mt-8 pb-12">
          <KatalogSkeleton />
        </main>
      }
    >
      <KatalogContent />
    </Suspense>
  );
}