import ProductCard from "@/components/ProductCard";
import type { CartMutationResult } from "@/lib/cartStorage";
import type { ProdukItem } from "@/lib/products";

interface ProductGridProps {
  products: ProdukItem[];
  showAddButton: boolean;
  onAdd: (product: ProdukItem, qty?: number) => CartMutationResult | void;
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

  const renderProductGrid = (items: ProdukItem[]) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
      {items.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          showAddButton={showAddButton}
          onAdd={(qty) => onAdd(product, qty)}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Bagian 1: Stok Tersedia */}
      {produkTersedia.length > 0 && (
        <section>{renderProductGrid(produkTersedia)}</section>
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
              Tidak Tersedia
            </h3>
          </div>

          {renderProductGrid(produkHabis)}
        </section>
      )}
    </div>
  );
}
