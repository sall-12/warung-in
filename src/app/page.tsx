"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, CheckCircle2, Package, Tag } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/context/CartContext";

interface CategoryItem {
  id: string;
  nama: string;
  gambar_url: string | null;
}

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

export default function Beranda() {
  const { isAdmin } = useCart();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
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

  const getFallbackCategoryIcon = (nama: string) => {
    const lower = nama.toLowerCase();
    if (lower.includes("snack") || lower.includes("makanan")) {
      return "/snack.png";
    }
    if (lower.includes("buah")) {
      return "/k-buah.png";
    }
    return null;
  };

  useEffect(() => {
    let isMounted = true;

    const fetchHomeData = async () => {
      const [catRes, prodRes] = await Promise.all([
        supabase
          .from("categories")
          .select("id, nama, gambar_url")
          .order("created_at", { ascending: true }),
        supabase
          .from("products")
          .select("id, nama, harga, stok, gambar_url, category_id, created_at")
          .order("created_at", { ascending: false }),
      ]);

      if (!isMounted) return;

      if (!catRes.error && catRes.data) {
        setCategories(catRes.data);
      }

      if (!prodRes.error && prodRes.data) {
        setProducts(prodRes.data);
      }

      setIsLoading(false);
    };

    fetchHomeData();

    return () => {
      isMounted = false;
    };
  }, []);

  const produkTampil = useMemo(() => {
    return [...products].sort((a, b) => {
      if (a.stok > 0 && b.stok <= 0) return -1;
      if (a.stok <= 0 && b.stok > 0) return 1;
      return 0;
    });
  }, [products]);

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

      {/* Kategori */}
      <section className="mb-10 sm:mb-12">
        <h2 className="text-lg sm:text-xl font-bold mb-4 sm:mb-6">Kategori</h2>
        {isLoading ? (
          <div className="flex gap-6 sm:gap-10 overflow-x-auto pb-4 px-2 scrollbar-hide lg:justify-center">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center gap-2.5 shrink-0 animate-pulse"
              >
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gray-200" />
                <div className="h-3.5 w-16 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <p className="text-xs sm:text-sm text-gray-400">
            Belum ada kategori yang ditambahkan.
          </p>
        ) : (
          <div className="flex gap-6 sm:gap-10 overflow-x-auto pb-4 px-2 scrollbar-hide lg:justify-center">
            {categories.map((kat) => {
              const iconSrc =
                resolveImageSrc(kat.gambar_url) ||
                getFallbackCategoryIcon(kat.nama);

              return (
                <Link
                  href={`/katalog?kategori=${kat.id}`}
                  key={kat.id}
                  className="flex flex-col items-center gap-2.5 shrink-0 group cursor-pointer"
                >
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white group-hover:bg-yellow-200 flex items-center justify-center relative overflow-hidden transition-all duration-200 group-hover:scale-105 shadow-xs">
                    {iconSrc ? (
                      <div className="relative w-14 h-14 sm:w-16 sm:h-16">
                        <Image
                          src={iconSrc}
                          alt={kat.nama}
                          fill
                          unoptimized
                          sizes="80px"
                          className="object-contain"
                        />
                      </div>
                    ) : (
                      <Tag className="w-7 h-7 sm:w-8 sm:h-8 text-amber-500" />
                    )}
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-gray-800 text-center max-w-[96px] leading-tight">
                    {kat.nama}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Semua Produk */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg sm:text-xl font-bold">Semua Produk</h2>
          <Link
            href="/katalog"
            className="text-xs sm:text-sm font-semibold text-amber-600 hover:text-yellow-500 hover:underline"
          >
            Lihat Semua →
          </Link>
        </div>

        {isLoading ? (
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
        ) : produkTampil.length === 0 ? (
          <div className="border border-gray-200 rounded-xl bg-white py-14 px-4 text-center flex flex-col items-center">
            <Package className="w-10 h-10 text-gray-300 mb-2" />
            <p className="text-sm font-semibold text-gray-700">
              Belum ada produk tersedia
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Produk yang ditambahkan admin akan langsung tampil di sini.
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