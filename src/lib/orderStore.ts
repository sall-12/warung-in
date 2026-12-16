import { supabase } from "@/lib/supabase";

export type AdminOrderStatus =
  | "Pesanan Masuk"
  | "Bukti Ditolak"
  | "Dikonfirmasi"
  | "Diproses"
  | "Sedang Diantar"
  | "Selesai"
  | "Gagal";

export type BuyerOrderStatus =
  | "Menunggu Konfirmasi"
  | "Bukti Ditolak"
  | "Sedang Diproses"
  | "Sedang Diantar"
  | "Siap Diambil"
  | "Selesai"
  | "Gagal";

export interface OrderItemDetail {
  productId?: string | null;
  nama: string;
  qty: number;
  harga: number;
}

export interface SharedOrder {
  id: string;
  userId?: string;
  customerName: string;
  customerPhone: string;
  alamat: string;
  tanggal: string;
  waktu: string;
  items: OrderItemDetail[];
  subtotal: number;
  opsiPengiriman: "Diantar" | "Diambil";
  metodePembayaran: "COD" | "QRIS" | "Transfer Bank";
  buktiTransferUrl?: string;
  adminStatus: AdminOrderStatus;
  buyerStatus: BuyerOrderStatus;
  alasanPenolakan?: string;
  alasanGagal?: string;
}

interface OrderItemRow {
  product_id: string | null;
  nama: string;
  qty: number;
  harga: number;
}

interface OrderRow {
  id: string;
  user_id: string;
  customer_name: string;
  customer_phone: string;
  alamat: string;
  tanggal: string;
  waktu: string;
  subtotal: number;
  opsi_pengiriman: "Diantar" | "Diambil";
  metode_pembayaran: "COD" | "QRIS" | "Transfer Bank";
  bukti_transfer_url: string | null;
  admin_status: AdminOrderStatus;
  buyer_status: BuyerOrderStatus;
  alasan_penolakan: string | null;
  alasan_gagal: string | null;
  order_items?: OrderItemRow[];
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function generateRandomTrxId(existingIds: string[] = []): string {
  const existingSet = new Set(existingIds.map((id) => id.toUpperCase()));
  let candidate = "";
  do {
    const randomNum = Math.floor(1 + Math.random() * 99999);
    candidate = `TRX-${String(randomNum).padStart(5, "0")}`;
  } while (existingSet.has(candidate));
  return candidate;
}

const SERVER_ORDERS_SNAPSHOT: SharedOrder[] = [];
let cachedOrders: SharedOrder[] = [];
let activeScope: "all" | "user" | null = null;
let realtimeSubscribed = false;

function mapRowToSharedOrder(row: OrderRow): SharedOrder {
  return {
    id: row.id,
    userId: row.user_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    alamat: row.alamat,
    tanggal: row.tanggal,
    waktu: row.waktu,
    items: (row.order_items || []).map((item) => ({
      productId: item.product_id,
      nama: item.nama,
      qty: Number(item.qty) || 1,
      harga: Number(item.harga) || 0,
    })),
    subtotal: Number(row.subtotal) || 0,
    opsiPengiriman: row.opsi_pengiriman,
    metodePembayaran: row.metode_pembayaran,
    buktiTransferUrl: row.bukti_transfer_url || undefined,
    adminStatus: row.admin_status,
    buyerStatus: row.buyer_status,
    alasanPenolakan: row.alasan_penolakan || undefined,
    alasanGagal: row.alasan_gagal || undefined,
  };
}

function notifyOrdersChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("ordersUpdated"));
  }
}

export function getServerOrdersSnapshot(): SharedOrder[] {
  return SERVER_ORDERS_SNAPSHOT;
}

export function getStoredOrders(): SharedOrder[] {
  if (typeof window === "undefined") return SERVER_ORDERS_SNAPSHOT;
  return cachedOrders;
}

export function subscribeOrders(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("ordersUpdated", listener);
  return () => {
    window.removeEventListener("ordersUpdated", listener);
  };
}

export async function refreshOrders(scope?: "all" | "user") {
  const targetScope = scope || activeScope || "user";
  activeScope = targetScope;

  let query = supabase
    .from("orders")
    .select(
      `
      id,
      user_id,
      customer_name,
      customer_phone,
      alamat,
      tanggal,
      waktu,
      subtotal,
      opsi_pengiriman,
      metode_pembayaran,
      bukti_transfer_url,
      admin_status,
      buyer_status,
      alasan_penolakan,
      alasan_gagal,
      order_items (
        product_id,
        nama,
        qty,
        harga
      )
    `
    )
    .order("created_at", { ascending: false });

  if (targetScope === "user") {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      cachedOrders = [];
      notifyOrdersChanged();
      return;
    }
    query = query.eq("user_id", user.id);
  }

  const { data, error } = await query;
  if (!error && data) {
    cachedOrders = (data as unknown as OrderRow[]).map(mapRowToSharedOrder);
    notifyOrdersChanged();
  }
}

export function initOrdersSync(scope: "all" | "user") {
  activeScope = scope;
  void refreshOrders(scope);

  if (typeof window !== "undefined" && !realtimeSubscribed) {
    realtimeSubscribed = true;
    supabase
      .channel("warungin-orders-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          void refreshOrders(activeScope || scope);
        }
      )
      .subscribe();
  }
}

export async function addOrder(newOrder: SharedOrder): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const ownerId = newOrder.userId || user?.id;
  if (!ownerId) {
    throw new Error("Sesi login tidak ditemukan. Silakan masuk kembali.");
  }

  const { error: orderError } = await supabase.from("orders").insert({
    id: newOrder.id,
    user_id: ownerId,
    customer_name: newOrder.customerName,
    customer_phone: newOrder.customerPhone,
    alamat: newOrder.alamat,
    tanggal: newOrder.tanggal,
    waktu: newOrder.waktu,
    subtotal: newOrder.subtotal,
    opsi_pengiriman: newOrder.opsiPengiriman,
    metode_pembayaran: newOrder.metodePembayaran,
    bukti_transfer_url: newOrder.buktiTransferUrl || null,
    admin_status: newOrder.adminStatus,
    buyer_status: newOrder.buyerStatus,
  });

  if (orderError) {
    throw new Error("Gagal menyimpan pesanan: " + orderError.message);
  }

  if (newOrder.items.length > 0) {
    const itemRows = newOrder.items.map((item) => ({
      order_id: newOrder.id,
      product_id:
        item.productId && UUID_REGEX.test(item.productId)
          ? item.productId
          : null,
      nama: item.nama,
      qty: item.qty,
      harga: item.harga,
    }));

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(itemRows);

    if (itemsError) {
      throw new Error("Gagal menyimpan detail item: " + itemsError.message);
    }

    await Promise.all(
      itemRows
        .filter((row) => row.product_id)
        .map((row) =>
          supabase.rpc("adjust_product_stock", {
            p_product_id: row.product_id,
            p_delta: -row.qty,
          })
        )
    );
  }

  await refreshOrders(activeScope || "user");
}

function mapAdminToBuyerStatus(
  adminStatus: AdminOrderStatus,
  opsiPengiriman: "Diantar" | "Diambil"
): BuyerOrderStatus {
  switch (adminStatus) {
    case "Pesanan Masuk":
      return "Menunggu Konfirmasi";
    case "Bukti Ditolak":
      return "Bukti Ditolak";
    case "Dikonfirmasi":
    case "Diproses":
      return "Sedang Diproses";
    case "Sedang Diantar":
      return opsiPengiriman === "Diambil" ? "Siap Diambil" : "Sedang Diantar";
    case "Selesai":
      return "Selesai";
    case "Gagal":
      return "Gagal";
  }
}

export async function updateOrderAdminStatus(
  orderId: string,
  nextStatus: AdminOrderStatus,
  scope: "all" | "user" = "all"
): Promise<void> {
  const target = cachedOrders.find((o) => o.id === orderId);
  const pengiriman = target?.opsiPengiriman || "Diantar";
  const nextBuyerStatus = mapAdminToBuyerStatus(nextStatus, pengiriman);

  const updates: Record<string, unknown> = {
    admin_status: nextStatus,
    buyer_status: nextBuyerStatus,
  };

  if (nextStatus === "Dikonfirmasi") {
    updates.alasan_penolakan = null;
  }

  const { error } = await supabase
    .from("orders")
    .update(updates)
    .eq("id", orderId);

  if (error) {
    throw new Error("Gagal memperbarui status pesanan: " + error.message);
  }

  cachedOrders = cachedOrders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          adminStatus: nextStatus,
          buyerStatus: nextBuyerStatus,
          alasanPenolakan:
            nextStatus === "Dikonfirmasi" ? undefined : o.alasanPenolakan,
        }
      : o
  );
  notifyOrdersChanged();

  await refreshOrders(scope);
}

export async function rejectOrderPayment(
  orderId: string,
  reason: string
): Promise<void> {
  const { error } = await supabase
    .from("orders")
    .update({
      admin_status: "Bukti Ditolak",
      buyer_status: "Bukti Ditolak",
      alasan_penolakan: reason,
    })
    .eq("id", orderId);

  if (error) {
    throw new Error("Gagal menolak bukti pembayaran: " + error.message);
  }

  cachedOrders = cachedOrders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          adminStatus: "Bukti Ditolak",
          buyerStatus: "Bukti Ditolak",
          alasanPenolakan: reason,
        }
      : o
  );
  notifyOrdersChanged();

  await refreshOrders("all");
}

export async function reuploadOrderProof(
  orderId: string,
  newProofUrl: string
): Promise<void> {
  const { error } = await supabase
    .from("orders")
    .update({
      bukti_transfer_url: newProofUrl,
      admin_status: "Pesanan Masuk",
      buyer_status: "Menunggu Konfirmasi",
      alasan_penolakan: null,
    })
    .eq("id", orderId);

  if (error) {
    throw new Error("Gagal mengunggah ulang bukti: " + error.message);
  }

  cachedOrders = cachedOrders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          buktiTransferUrl: newProofUrl,
          adminStatus: "Pesanan Masuk",
          buyerStatus: "Menunggu Konfirmasi",
          alasanPenolakan: undefined,
        }
      : o
  );
  notifyOrdersChanged();

  await refreshOrders("user");
}

export async function confirmOrderReceived(orderId: string): Promise<void> {
  await updateOrderAdminStatus(orderId, "Selesai", "user");
}

export async function markOrderAsFailed(
  orderId: string,
  reason: string
): Promise<void> {
  const target = cachedOrders.find((o) => o.id === orderId);

  const { error } = await supabase
    .from("orders")
    .update({
      admin_status: "Gagal",
      buyer_status: "Gagal",
      alasan_gagal: reason,
    })
    .eq("id", orderId);

  if (error) {
    throw new Error("Gagal membatalkan pesanan: " + error.message);
  }

  if (target && target.adminStatus !== "Gagal") {
    await Promise.all(
      target.items
        .filter((item) => item.productId && UUID_REGEX.test(item.productId))
        .map((item) =>
          supabase.rpc("adjust_product_stock", {
            p_product_id: item.productId,
            p_delta: item.qty,
          })
        )
    );
  }

  cachedOrders = cachedOrders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          adminStatus: "Gagal",
          buyerStatus: "Gagal",
          alasanGagal: reason,
        }
      : o
  );
  notifyOrdersChanged();

  await refreshOrders("all");
}

export async function cancelOrderByBuyer(
  orderId: string,
  reason: string
): Promise<void> {
  // Pastikan status terbaru di database masih boleh dibatalkan pembeli
  const { data: latestRow, error: fetchError } = await supabase
    .from("orders")
    .select(
      `
      id,
      admin_status,
      order_items (
        product_id,
        qty
      )
    `
    )
    .eq("id", orderId)
    .single();

  if (fetchError || !latestRow) {
    throw new Error("Data pesanan tidak ditemukan.");
  }

  if (!["Pesanan Masuk", "Bukti Ditolak"].includes(latestRow.admin_status)) {
    await refreshOrders("user");
    throw new Error(
      "Pesanan sudah dikonfirmasi/diproses oleh admin sehingga tidak dapat dibatalkan."
    );
  }

  const trimmedReason = reason.trim();
  const formattedReason = trimmedReason
    ? `Dibatalkan oleh pembeli (${trimmedReason})`
    : "Dibatalkan oleh pembeli";

  const { error: updateError } = await supabase
    .from("orders")
    .update({
      admin_status: "Gagal",
      buyer_status: "Gagal",
      alasan_gagal: formattedReason,
    })
    .eq("id", orderId);

  if (updateError) {
    throw new Error("Gagal membatalkan pesanan: " + updateError.message);
  }

  // Kembalikan stok produk yang sebelumnya terpotong saat checkout
  const itemsToRestore = Array.isArray(latestRow.order_items)
    ? latestRow.order_items
    : [];

  await Promise.all(
    itemsToRestore
      .filter((item) => item.product_id && UUID_REGEX.test(item.product_id))
      .map((item) =>
        supabase.rpc("adjust_product_stock", {
          p_product_id: item.product_id,
          p_delta: Number(item.qty) || 0,
        })
      )
  );

  cachedOrders = cachedOrders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          adminStatus: "Gagal",
          buyerStatus: "Gagal",
          alasanGagal: formattedReason,
        }
      : o
  );
  notifyOrdersChanged();

  await refreshOrders("user");
}