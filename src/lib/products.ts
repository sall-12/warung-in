import { supabase } from "@/lib/supabase";

export interface CategoryItem {
  id: string;
  nama: string;
  gambar_url: string | null;
}

export interface ProdukItem {
  id: string;
  nama: string;
  harga: number;
  stok: number;
  gambar_url: string | null;
  category_id: string | null;
  created_at: string;
}

const PRODUK_COLUMNS =
  "id, nama, harga, stok, gambar_url, category_id, created_at";

export async function fetchCategories(): Promise<CategoryItem[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id, nama, gambar_url")
    .order("created_at", { ascending: true });

  return error || !data ? [] : data;
}

export async function fetchProduk(): Promise<ProdukItem[]> {
  const { data, error } = await supabase
    .from("products")
    .select(PRODUK_COLUMNS)
    .order("created_at", { ascending: false });

  return error || !data ? [] : data;
}

/**
 * Produk yang masih tersedia ditampilkan lebih dulu tanpa mengubah urutan
 * relatif antar produk di masing-masing kelompok stok.
 */
export function compareStockAvailability(
  a: ProdukItem,
  b: ProdukItem
): number {
  if (a.stok > 0 && b.stok <= 0) return -1;
  if (a.stok <= 0 && b.stok > 0) return 1;
  return 0;
}
