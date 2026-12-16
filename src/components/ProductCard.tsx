import Image from "next/image";
import { Plus } from "lucide-react";
import { formatRupiah, resolveImageSrc } from "@/lib/format";

interface ProductCardProps {
  product: {
    nama: string;
    harga: number;
    stok: number;
    gambar_url: string | null;
  };
  showAddButton: boolean;
  onAdd: () => void;
}

export default function ProductCard({
  product,
  showAddButton,
  onAdd,
}: ProductCardProps) {
  const imageSrc = resolveImageSrc(product.gambar_url);
  const isHabis = product.stok <= 0;

  return (
    <div
      className={`border rounded-md p-2.5 sm:p-4 flex flex-col justify-between transition ${
        isHabis
          ? "border-gray-200/90 bg-gray-50/60"
          : "border-gray-200 bg-white hover:shadow-md"
      }`}
    >
      <div>
        <div className="h-24 sm:h-32 mb-2 sm:mb-4 relative w-full bg-transparent flex items-center justify-center overflow-hidden">
          {imageSrc ? (
            <Image
              src={imageSrc}
              alt={product.nama}
              fill
              unoptimized
              sizes="(max-width: 768px) 150px, 200px"
              className={`object-contain p-1 sm:p-2 transition ${
                isHabis ? "opacity-45 grayscale" : ""
              }`}
            />
          ) : (
            <span className="text-xs sm:text-sm text-gray-300">No Image</span>
          )}

          {isHabis && (
            <span className="absolute px-3 py-1 rounded-full bg-gray-900/80 text-white text-[10px] sm:text-xs font-bold tracking-wide shadow-2xs">
              Stok Habis
            </span>
          )}
        </div>

        <h3
          className={`text-xs sm:text-sm font-medium line-clamp-2 min-h-[32px] sm:min-h-[40px] leading-tight mb-1 sm:mb-2 ${
            isHabis ? "text-gray-500" : "text-gray-900"
          }`}
        >
          {product.nama}
        </h3>
        <p
          className={`text-xs sm:text-sm font-bold mb-2 sm:mb-3 ${
            isHabis ? "text-gray-500" : "text-gray-900"
          }`}
        >
          {formatRupiah(product.harga)}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        {isHabis ? (
          <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-600 text-[10px] sm:text-xs font-bold">
            Stok Habis
          </span>
        ) : (
          <p className="text-[11px] sm:text-xs text-gray-500">
            Stok : {product.stok}
          </p>
        )}

        {showAddButton && (
          <button
            type="button"
            disabled={isHabis}
            onClick={onAdd}
            aria-label={`Tambah ${product.nama}`}
            className="w-7 h-7 sm:w-8 sm:h-8 bg-yellow-400 disabled:bg-gray-300 text-white rounded-full flex items-center justify-center hover:bg-yellow-500 transition shadow-sm cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>
        )}
      </div>
    </div>
  );
}