"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus } from "lucide-react";

const TABS = ["Populer", "Terbaru", "Terlaris"];

const PRODUK_KATALOG = [
  { id: 1, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Populer" },
  { id: 2, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Populer" },
  { id: 3, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Terbaru" },
  { id: 4, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Terlaris" },
  { id: 5, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Populer" },
  { id: 6, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Terbaru" },
  { id: 7, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Terlaris" },
  { id: 8, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Populer" },
  { id: 9, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Terbaru" },
  { id: 10, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Terlaris" },
  { id: 11, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Populer" },
  { id: 12, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Terbaru" },
  { id: 13, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Terlaris" },
  { id: 14, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Populer" },
  { id: 15, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "", tag: "Terbaru" },
];

export default function KatalogPage() {
  const [activeTab, setActiveTab] = useState("Populer");

  const produkTampil = [...PRODUK_KATALOG].sort((a, b) => {
    if (a.tag === activeTab && b.tag !== activeTab) return -1;
    if (a.tag !== activeTab && b.tag === activeTab) return 1;
    return 0;
  });

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 mt-6 sm:mt-8 pb-12">
      <div className="flex items-center gap-8 mb-6 border-b border-gray-100">
        {TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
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

      <section>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
          {produkTampil.map((item) => (
            <div
              key={item.id}
              className="border border-gray-200 rounded-md p-2.5 sm:p-4 flex flex-col justify-between bg-white transition hover:shadow-md"
            >
              <div>
                <div className="h-24 sm:h-32 mb-2 sm:mb-4 relative w-full bg-transparent flex items-center justify-center">
                  {item.gambar ? (
                    <Image
                      src={item.gambar.startsWith("/") ? item.gambar : `/${item.gambar}`}
                      alt={item.nama}
                      fill
                      sizes="(max-width: 768px) 150px, 200px"
                      className="object-contain p-1 sm:p-2"
                    />
                  ) : (
                    <span className="text-xs sm:text-sm text-gray-300">No Image</span>
                  )}
                </div>

                <h3 className="text-xs sm:text-sm font-medium line-clamp-2 min-h-[32px] sm:min-h-[40px] leading-tight mb-1 sm:mb-2">
                  {item.nama}
                </h3>
                <p className="text-xs sm:text-sm font-bold mb-2 sm:mb-3">{item.harga}</p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <p className="text-[11px] sm:text-xs text-gray-500">Stok : {item.stok}</p>
                <button
                  aria-label={`Tambah ${item.nama}`}
                  className="w-7 h-7 sm:w-8 sm:h-8 bg-yellow-400 text-white rounded-full flex items-center justify-center hover:bg-yellow-500 transition shadow-sm cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}