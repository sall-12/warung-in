import ProductCard from "@/components/ProductCard";
import type { ProdukItem } from "@/lib/products";

interface ProductGridProps {
  products: ProdukItem[];
  showAddButton: boolean;
  onAdd: (product: ProdukItem) => void;
}

export default function ProductGrid({
  products,
  showAddButton,
  onAdd,
}: ProductGridProps) {
  const produkTersedia = products.filter(
    (product) => Number(product.stok) > 0
  );
  const produkHabis = products.filter(
    (product) => Number(product.stok) <= 0
  );

  return (
    <div className="space-y-8">
      {/* Bagian 1: Stok Tersedia */}
      {produkTersedia.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-3">
            <h3 className="text-sm sm:text-base font-bold text-gray-800">
              Stok Tersedia
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
              {produkTersedia.length}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {produkTersedia.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                showAddButton={showAddButton}
                onAdd={() => onAdd(product)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Bagian 2: Stok Habis */}
      {produkHabis.length > 0 && (
        <section
          className={
            produkTersedia.length > 0 ? "pt-6 border-t border-gray-200" : ""
          }
        >
          <div className="flex items-center gap-2 mb-3">
            <h3 className="text-sm sm:text-base font-bold text-gray-500">
              Stok Habis
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-600 text-[11px] font-bold">
              {produkHabis.length}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {produkHabis.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                showAddButton={showAddButton}
                onAdd={() => onAdd(product)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
