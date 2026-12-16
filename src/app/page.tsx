"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Package, Tag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { resolveImageSrc } from "@/lib/format";
import {
  compareStockAvailability,
  fetchCategories,
  fetchProduk,
  type CategoryItem,
  type ProdukItem,
} from "@/lib/products";
import { useAddToCartToast } from "@/hooks/useAddToCartToast";
import ProductGrid from "@/components/ProductGrid";
import ProductGridSkeleton from "@/components/ProductGridSkeleton";
import CartToast from "@/components/CartToast";

export default function Beranda() {
  const { isAdmin } = useCart();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProdukItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toastText, handleAddToCart } = useAddToCartToast(isAdmin);

  useEffect(() => {
    let isMounted = true;

    const fetchHomeData = async () => {
      const [categoryList, productList] = await Promise.all([
        fetchCategories(),
        fetchProduk(),
      ]);

      if (!isMounted) return;

      setCategories(categoryList);
      setProducts(productList);
      setIsLoading(false);
    };

    fetchHomeData();

    return () => {
      isMounted = false;
    };
  }, []);

  const produkTampil = useMemo(
    () => [...products].sort(compareStockAvailability),
    [products]
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 mt-6 sm:mt-8 pb-12">
      {!isAdmin && <CartToast text={toastText} />}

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
              const iconSrc = resolveImageSrc(kat.gambar_url);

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
          <ProductGridSkeleton />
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
          <ProductGrid
            products={produkTampil}
            showAddButton={!isAdmin}
            onAdd={handleAddToCart}
          />
        )}
      </section>
    </main>
  );
}
