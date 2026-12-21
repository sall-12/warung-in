"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Package } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/context/CartContext";
import {
  compareStockAvailability,
  fetchProduk,
  type ProdukItem,
} from "@/lib/products";
import { useAddToCartToast } from "@/hooks/useAddToCartToast";
import ProductGrid from "@/components/ProductGrid";
import ProductGridSkeleton from "@/components/ProductGridSkeleton";
import CartToast from "@/components/CartToast";

const TABS = ["Populer", "Terbaru", "Terlaris"] as const;
type Tab = (typeof TABS)[number];

interface ProductSalesRow {
  product_id: string | null;
  nama: string;
  total_terjual: number;
}

function KatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAdmin } = useCart();

  const searchKeyword = searchParams.get("search") || "";
  const categoryFilter = searchParams.get("kategori");

  const [activeTab, setActiveTab] = useState<Tab>("Populer");
  const [products, setProducts] = useState<ProdukItem[]>([]);
  const [soldById, setSoldById] = useState<Record<string, number>>({});
  const [soldByName, setSoldByName] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const { toastText, handleAddToCart } = useAddToCartToast(isAdmin);

  useEffect(() => {
    let isMounted = true;

    const loadProducts = async () => {
      const [productList, salesRes] = await Promise.all([
        fetchProduk(),
        supabase.rpc("get_product_sales_summary"),
      ]);

      if (!isMounted) return;

      const byId: Record<string, number> = {};
      const byName: Record<string, number> = {};

      if (!salesRes.error && Array.isArray(salesRes.data)) {
        for (const row of salesRes.data as ProductSalesRow[]) {
          const qty = Number(row.total_terjual) || 0;
          if (row.product_id) {
            const idKey = String(row.product_id);
            byId[idKey] = (byId[idKey] || 0) + qty;
          }
          if (row.nama) {
            const nameKey = row.nama.trim().toLowerCase();
            byName[nameKey] = (byName[nameKey] || 0) + qty;
          }
        }
      }

      setProducts(productList);
      setSoldById(byId);
      setSoldByName(byName);
      setIsLoading(false);
    };

    loadProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  const produkTampil = useMemo(() => {
    const keyword = searchKeyword.toLowerCase().trim();

    const filtered = products.filter((item) => {
      const matchSearch =
        !keyword || item.nama.toLowerCase().includes(keyword);
      const matchCategory =
        !categoryFilter || item.category_id === categoryFilter;
      return matchSearch && matchCategory;
    });

    const getTotalTerjual = (item: ProdukItem) =>
      soldById[String(item.id)] ??
      soldByName[item.nama.trim().toLowerCase()] ??
      0;

    return [...filtered].sort((a, b) => {
      const stockOrder = compareStockAvailability(a, b);
      if (stockOrder !== 0) return stockOrder;

      if (activeTab === "Terbaru") {
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      }
      if (activeTab === "Terlaris") {
        return getTotalTerjual(b) - getTotalTerjual(a);
      }
      return 0;
    });
  }, [products, soldById, soldByName, activeTab, searchKeyword, categoryFilter]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 mt-6 sm:mt-8 pb-12">
      {!isAdmin && <CartToast text={toastText} />}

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
          <ProductGridSkeleton />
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

export default function KatalogPage() {
  return (
    <Suspense
      fallback={
        <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 mt-6 sm:mt-8 pb-12">
          <ProductGridSkeleton />
        </main>
      }
    >
      <KatalogContent />
    </Suspense>
  );
}