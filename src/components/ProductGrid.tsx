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
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          showAddButton={showAddButton}
          onAdd={() => onAdd(product)}
        />
      ))}
    </div>
  );
}
