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
  | "Selesai"
  | "Gagal";

export interface OrderItem {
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
  items: OrderItem[];
  subtotal: number;
  opsiPengiriman: "Diantar" | "Diambil";
  metodePembayaran: "COD" | "QRIS" | "Transfer Bank";
  buktiTransferUrl?: string;
  alasanPenolakan?: string;
  alasanGagal?: string;
  adminStatus: AdminOrderStatus;
  buyerStatus: BuyerOrderStatus;
}

const STORAGE_KEY = "warungin_shared_orders";

const INITIAL_ORDERS: SharedOrder[] = [
  {
    id: "OrderID #1",
    customerName: "Faishal Thoriq",
    customerPhone: "081234567890",
    alamat: "Jl. Melati No. 12, Katapang, Kab. Bandung",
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
    adminStatus: "Pesanan Masuk",
    buyerStatus: "Menunggu Konfirmasi",
  },
  {
    id: "OrderID #2",
    customerName: "Nadia Putri",
    customerPhone: "089876543210",
    alamat: "Komplek Permata Blok B4, Bandung",
    tanggal: "Kamis, 10 Desember 2026",
    waktu: "10.15 WIB",
    items: [{ nama: "Beras Premium 5kg", qty: 1, harga: 72000 }],
    subtotal: 72000,
    opsiPengiriman: "Diambil",
    metodePembayaran: "COD",
    adminStatus: "Pesanan Masuk",
    buyerStatus: "Menunggu Konfirmasi",
  },
];

const SERVER_SNAPSHOT: SharedOrder[] = INITIAL_ORDERS;
let cachedRaw: string | null = null;
let cachedOrders: SharedOrder[] = INITIAL_ORDERS;

const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

export function mapAdminToBuyerStatus(
  status: AdminOrderStatus
): BuyerOrderStatus {
  switch (status) {
    case "Pesanan Masuk":
      return "Menunggu Konfirmasi";
    case "Bukti Ditolak":
      return "Bukti Ditolak";
    case "Dikonfirmasi":
    case "Diproses":
      return "Sedang Diproses";
    case "Sedang Diantar":
      return "Sedang Diantar";
    case "Selesai":
      return "Selesai";
    case "Gagal":
      return "Gagal";
  }
}

export function getServerOrdersSnapshot(): SharedOrder[] {
  return SERVER_SNAPSHOT;
}

export function getStoredOrders(): SharedOrder[] {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      if (cachedRaw !== null) {
        cachedRaw = null;
        cachedOrders = INITIAL_ORDERS;
      }
      return cachedOrders;
    }

    if (raw === cachedRaw) {
      return cachedOrders;
    }

    const parsed = JSON.parse(raw) as SharedOrder[];
    cachedRaw = raw;
    cachedOrders = Array.isArray(parsed) ? parsed : INITIAL_ORDERS;
    return cachedOrders;
  } catch {
    return INITIAL_ORDERS;
  }
}

function saveOrders(orders: SharedOrder[]) {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(orders);
  window.localStorage.setItem(STORAGE_KEY, serialized);
  cachedRaw = serialized;
  cachedOrders = orders;
  emitChange();
}

export function subscribeOrders(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      listener();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export function addOrder(newOrder: SharedOrder) {
  const current = getStoredOrders();
  saveOrders([newOrder, ...current]);
}

export function updateOrderAdminStatus(
  orderId: string,
  nextStatus: AdminOrderStatus
) {
  const current = getStoredOrders();
  const updated = current.map((order) =>
    order.id === orderId
      ? {
          ...order,
          adminStatus: nextStatus,
          buyerStatus: mapAdminToBuyerStatus(nextStatus),
          alasanPenolakan:
            nextStatus === "Bukti Ditolak" ? order.alasanPenolakan : undefined,
        }
      : order
  );
  saveOrders(updated);
}

export function rejectOrderPayment(orderId: string, alasan: string) {
  const current = getStoredOrders();
  const updated = current.map((order) =>
    order.id === orderId
      ? {
          ...order,
          adminStatus: "Bukti Ditolak" as AdminOrderStatus,
          buyerStatus: "Bukti Ditolak" as BuyerOrderStatus,
          alasanPenolakan: alasan,
        }
      : order
  );
  saveOrders(updated);
}

export function reuploadOrderProof(orderId: string, newBuktiUrl: string) {
  const current = getStoredOrders();
  const updated = current.map((order) =>
    order.id === orderId
      ? {
          ...order,
          buktiTransferUrl: newBuktiUrl,
          adminStatus: "Pesanan Masuk" as AdminOrderStatus,
          buyerStatus: "Menunggu Konfirmasi" as BuyerOrderStatus,
          alasanPenolakan: undefined,
        }
      : order
  );
  saveOrders(updated);
}

export function markOrderAsFailed(orderId: string, alasan: string) {
  const current = getStoredOrders();
  const updated = current.map((order) =>
    order.id === orderId
      ? {
          ...order,
          adminStatus: "Gagal" as AdminOrderStatus,
          buyerStatus: "Gagal" as BuyerOrderStatus,
          alasanGagal: alasan,
        }
      : order
  );
  saveOrders(updated);
}