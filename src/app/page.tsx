import Link from "next/link";
import Image from "next/image";
import { Plus } from "lucide-react";

const KATEGORI = [
  { id: 1, nama: "Snack", gambar: "snack.png" },
  { id: 2, nama: "Buah Buahan", gambar: "k-buah.png" },
  { id: 3, nama: "Sayuran", gambar: "" },
  { id: 4, nama: "Daging", gambar: "" },
  { id: 5, nama: "Minuman", gambar: "" },
  { id: 6, nama: "Bumbu", gambar: "" },
  { id: 7, nama: "Susu", gambar: "" },
  { id: 8, nama: "Telur", gambar: "" },
];

const PRODUK = [
  { id: 1, nama: "Coklat SilverQueen", harga: "Rp 12.000", stok: 10, gambar: "/coklat.png" },
  { id: 2, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "/ayam.png" },
  { id: 3, nama: "Buah Alpukat 1Kilo Gram", harga: "Rp 30.000", stok: 10, gambar: "" },
  { id: 4, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "" },
  { id: 5, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "" },
  { id: 6, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "" },
  { id: 7, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "" },
  { id: 8, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "" },
  { id: 9, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "" },
  { id: 10, nama: "Daging Ayam 500gram", harga: "Rp 30.000", stok: 10, gambar: "" },
];

export default function Beranda() {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 mt-6 sm:mt-8 pb-12">
      {/* Kategori */}
      <section className="mb-10 sm:mb-12">
        <h2 className="text-lg sm:text-xl font-bold mb-4 sm:mb-6">Kategori</h2>
        <div className="flex gap-6 sm:gap-10 overflow-x-auto pb-4 px-2 scrollbar-hide lg:justify-center">
          {KATEGORI.map((kat) => (
            <Link
              href="/katalog"
              key={kat.id}
              className="flex flex-col items-center gap-2.5 shrink-0 group cursor-pointer"
            >
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white group-hover:bg-yellow-200 flex items-center justify-center relative overflow-hidden transition-all duration-200 group-hover:scale-105 shadow-xs">
                {kat.gambar ? (
                  <div className="relative w-14 h-14 sm:w-16 sm:h-16">
                    <Image
                      src={kat.gambar.startsWith("/") ? kat.gambar : `/${kat.gambar}`}
                      alt={kat.nama}
                      fill
                      sizes="80px"
                      className="object-contain mix-blend-multiply"
                    />
                  </div>
                ) : (
                  <span className="text-3xl sm:text-4xl"></span>
                )}
              </div>
              <span className="text-xs sm:text-sm font-bold text-gray-800 text-center max-w-[96px] leading-tight">
                {kat.nama}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Semua Produk */}
      <section>
        <h2 className="text-lg sm:text-xl font-bold mb-4">Semua Produk</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
          {PRODUK.map((item) => (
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