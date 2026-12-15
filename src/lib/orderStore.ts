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
  nama: string;
  qty: number;
  harga: number;
}

export interface SharedOrder {
  id: string;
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

const ORDERS_STORAGE_KEY = "warungin_orders_v2";

// Ubah ID lama (misalnya "OrderID #1") menjadi format "TRX-XXXXX" secara otomatis
export function normalizeTrxId(rawId: string): string {
  const trimmed = String(rawId || "").trim();
  if (/^TRX-\d{5}$/i.test(trimmed)) {
    return trimmed.toUpperCase();
  }

  let hash = 0;
  for (let i = 0; i < trimmed.length; i++) {
    hash = (hash * 31 + trimmed.charCodeAt(i)) % 90000;
  }
  const fiveDigits = String(10000 + Math.abs(hash)).padStart(5, "0");
  return `TRX-${fiveDigits}`;
}

export function generateRandomTrxId(existingIds: string[] = []): string {
  const normalizedExisting = new Set(existingIds.map(normalizeTrxId));
  let candidate = "";
  do {
    const randomNum = Math.floor(1 + Math.random() * 99999);
    candidate = `TRX-${String(randomNum).padStart(5, "0")}`;
  } while (normalizedExisting.has(candidate));
  return candidate;
}

const INITIAL_ORDERS: SharedOrder[] = [
  {
    id: "TRX-74819",
    customerName: "Faishal Thoriq Muhamad",
    customerPhone: "(+62) 890 1234 4321",
    alamat:
      "Jalan Bojong Salak, RT.3/RW.22, Cilampeni, Katapang, Kab. Bandung, Jawa Barat 40921",
    tanggal: "Selasa, 15 Desember 2026",
    waktu: "09.18 WIB",
    items: [
      { nama: "Indomie Kuah", qty: 1, harga: 3500 },
      { nama: "Indomie Goreng", qty: 1, harga: 3500 },
    ],
    subtotal: 7000,
    opsiPengiriman: "Diantar",
    metodePembayaran: "QRIS",
    buktiTransferUrl: "/qris.png",
    adminStatus: "Sedang Diantar",
    buyerStatus: "Sedang Diantar",
  },
  {
    id: "TRX-10482",
    customerName: "Faishal Thoriq",
    customerPhone: "(+62) 895 3217 72529",
    alamat:
      "Jl. Telekomunikasi No. 1, Sukapura, Dayeuhkolot, Kab. Bandung, Jawa Barat 40257",
    tanggal: "Kamis, 10 Desember 2026",
    waktu: "09.53 WIB",
    items: [
      { nama: "Indomie Goreng", qty: 5, harga: 3500 },
      { nama: "Minyak Goreng 1L", qty: 1, harga: 18000 },
    ],
    subtotal: 35500,
    opsiPengiriman: "Diantar",
    metodePembayaran: "Transfer Bank",
    buktiTransferUrl: "/qris.png",
    adminStatus: "Selesai",
    buyerStatus: "Selesai",
  },
  {
    id: "TRX-39205",
    customerName: "Nadia Putri",
    customerPhone: "(+62) 812 9876 5432",
    alamat:
      "Komplek Permata Buah Batu Blok C12, Bojongsoang, Kab. Bandung, Jawa Barat 40287",
    tanggal: "Kamis, 10 Desember 2026",
    waktu: "10.15 WIB",
    items: [{ nama: "Beras Premium 5kg", qty: 1, harga: 72000 }],
    subtotal: 72000,
    opsiPengiriman: "Diambil",
    metodePembayaran: "COD",
    adminStatus: "Selesai",
    buyerStatus: "Selesai",
  },
];

const SERVER_ORDERS_SNAPSHOT: SharedOrder[] = [];

let cachedOrdersRaw: string | null = null;
let cachedOrders: SharedOrder[] = INITIAL_ORDERS;

export function getServerOrdersSnapshot(): SharedOrder[] {
  return SERVER_ORDERS_SNAPSHOT;
}

export function getStoredOrders(): SharedOrder[] {
  if (typeof window === "undefined") return SERVER_ORDERS_SNAPSHOT;

  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) {
      if (cachedOrdersRaw !== null) {
        cachedOrdersRaw = null;
        cachedOrders = INITIAL_ORDERS;
      }
      return cachedOrders;
    }

    if (raw === cachedOrdersRaw) {
      return cachedOrders;
    }

    const parsed: unknown = JSON.parse(raw);
    cachedOrdersRaw = raw;

    if (!Array.isArray(parsed)) {
      cachedOrders = INITIAL_ORDERS;
      return cachedOrders;
    }

    cachedOrders = (parsed as SharedOrder[]).map((order) => ({
      ...order,
      id: normalizeTrxId(order.id),
    }));

    return cachedOrders;
  } catch {
    return INITIAL_ORDERS;
  }
}

function persistOrders(nextOrders: SharedOrder[]) {
  if (typeof window === "undefined") return;
  const normalizedList = nextOrders.map((order) => ({
    ...order,
    id: normalizeTrxId(order.id),
  }));
  const serialized = JSON.stringify(normalizedList);
  window.localStorage.setItem(ORDERS_STORAGE_KEY, serialized);
  cachedOrdersRaw = serialized;
  cachedOrders = normalizedList;
  window.dispatchEvent(new Event("ordersUpdated"));
}

export function subscribeOrders(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === ORDERS_STORAGE_KEY) {
      listener();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener("ordersUpdated", listener);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("ordersUpdated", listener);
  };
}

export function addOrder(newOrder: SharedOrder) {
  const current = getStoredOrders();
  const normalizedOrder: SharedOrder = {
    ...newOrder,
    id: normalizeTrxId(newOrder.id),
  };
  persistOrders([normalizedOrder, ...current]);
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

export function updateOrderAdminStatus(
  orderId: string,
  nextStatus: AdminOrderStatus
) {
  const targetId = normalizeTrxId(orderId);
  const current = getStoredOrders();
  const next = current.map((order) => {
    if (normalizeTrxId(order.id) !== targetId) return order;
    return {
      ...order,
      id: targetId,
      adminStatus: nextStatus,
      buyerStatus: mapAdminToBuyerStatus(nextStatus, order.opsiPengiriman),
      alasanPenolakan:
        nextStatus === "Dikonfirmasi" ? undefined : order.alasanPenolakan,
    };
  });
  persistOrders(next);
}

export function rejectOrderPayment(orderId: string, reason: string) {
  const targetId = normalizeTrxId(orderId);
  const current = getStoredOrders();
  const next = current.map((order) =>
    normalizeTrxId(order.id) === targetId
      ? {
          ...order,
          id: targetId,
          adminStatus: "Bukti Ditolak" as AdminOrderStatus,
          buyerStatus: "Bukti Ditolak" as BuyerOrderStatus,
          alasanPenolakan: reason,
        }
      : order
  );
  persistOrders(next);
}

export function reuploadOrderProof(orderId: string, newProofUrl: string) {
  const targetId = normalizeTrxId(orderId);
  const current = getStoredOrders();
  const next = current.map((order) =>
    normalizeTrxId(order.id) === targetId
      ? {
          ...order,
          id: targetId,
          buktiTransferUrl: newProofUrl,
          adminStatus: "Pesanan Masuk" as AdminOrderStatus,
          buyerStatus: "Menunggu Konfirmasi" as BuyerOrderStatus,
          alasanPenolakan: undefined,
        }
      : order
  );
  persistOrders(next);
}

export function confirmOrderReceived(orderId: string) {
  updateOrderAdminStatus(orderId, "Selesai");
}

export function markOrderAsFailed(orderId: string, reason: string) {
  const targetId = normalizeTrxId(orderId);
  const current = getStoredOrders();
  const next = current.map((order) =>
    normalizeTrxId(order.id) === targetId
      ? {
          ...order,
          id: targetId,
          adminStatus: "Gagal" as AdminOrderStatus,
          buyerStatus: "Gagal" as BuyerOrderStatus,
          alasanGagal: reason,
        }
      : order
  );
  persistOrders(next);
}