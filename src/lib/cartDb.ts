import { supabase } from "@/lib/supabase";
import { CART_STORAGE_KEY, normalizeStok } from "@/lib/cartStorage";

export interface CartItemRecord {
  id: string | number;
  nama: string;
  harga: number;
  qty: number;
  gambar: string;
  selected: boolean;
  stok?: number;
}

interface CartItemRow {
  product_id: string;
  nama: string;
  harga: number;
  qty: number;
  gambar: string | null;
  selected: boolean;
  stok: number | null;
}

let activeCartUserId: string | null = null;

export function getActiveCartUserId(): string | null {
  return activeCartUserId;
}

export function getActiveCartStorageKey(): string {
  return activeCartUserId
    ? `${CART_STORAGE_KEY}_${activeCartUserId}`
    : `${CART_STORAGE_KEY}_guest`;
}

export function setActiveCartUserId(userId: string | null) {
  const nextUserId = userId || null;
  if (activeCartUserId === nextUserId) return;
  activeCartUserId = nextUserId;

  if (typeof window !== "undefined") {
    // Hapus key global lama agar tidak bocor antar akun
    window.localStorage.removeItem(CART_STORAGE_KEY);
    window.dispatchEvent(new Event("cartUpdated"));
  }
}

export async function fetchCartFromSupabase(
  userId: string
): Promise<CartItemRecord[] | null> {
  const { data, error } = await supabase
    .from("cart_items")
    .select("product_id, nama, harga, qty, gambar, selected, stok")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error || !Array.isArray(data)) {
    return null;
  }

  return (data as CartItemRow[]).map((row) => ({
    id: row.product_id,
    nama: row.nama || "Produk",
    harga: Number(row.harga) || 0,
    qty: Math.max(1, Number(row.qty) || 1),
    gambar: row.gambar || "",
    selected: typeof row.selected === "boolean" ? row.selected : true,
    stok: normalizeStok(row.stok),
  }));
}

export async function upsertCartItemsToSupabase(
  userId: string,
  items: CartItemRecord[]
): Promise<boolean> {
  if (items.length === 0) return true;

  const now = new Date().toISOString();
  const payload = items.map((item) => ({
    user_id: userId,
    product_id: String(item.id),
    nama: item.nama,
    harga: Math.max(0, Math.round(Number(item.harga) || 0)),
    qty: Math.max(1, Math.trunc(Number(item.qty) || 1)),
    gambar: item.gambar || "",
    selected: item.selected,
    stok: item.stok ?? null,
    updated_at: now,
  }));

  const { error } = await supabase
    .from("cart_items")
    .upsert(payload, { onConflict: "user_id,product_id" });

  return !error;
}

export async function deleteCartItemsFromSupabase(
  userId: string,
  productIds: Array<string | number>
): Promise<boolean> {
  if (productIds.length === 0) return true;

  const { error } = await supabase
    .from("cart_items")
    .delete()
    .eq("user_id", userId)
    .in(
      "product_id",
      productIds.map((id) => String(id))
    );

  return !error;
}

export async function clearUserCartInSupabase(userId: string): Promise<boolean> {
  const { error } = await supabase
    .from("cart_items")
    .delete()
    .eq("user_id", userId);

  return !error;
}