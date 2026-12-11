export type AdminOrderStatus =
  | "Pesanan Masuk"
  | "Dikonfirmasi"
  | "Diproses"
  | "Sedang Diantar"
  | "Selesai";

export type BuyerOrderStatus =
  | "Menunggu Konfirmasi"
  | "Sedang Diproses"
  | "Pesanan Siap"
  | "Selesai";

export type PaymentMethodType = "Transfer Bank" | "QRIS" | "COD";

export interface OrderItemProduct {
  nama: string;
  qty: number;
  harga: number;
  gambar?: string;
}

export interface SharedOrder {
  id: string;
  customerName: string;
  customerPhone: string;
  adminStatus: AdminOrderStatus;
  tanggal: string;
  waktu: string;
  metodePembayaran: PaymentMethodType;
  opsiPengiriman: "Diantar" | "Diambil";
  alamat: string;
  buktiTransferUrl?: string;
  items: OrderItemProduct[];
  subtotal: number;
}

const STORAGE_KEY = "warungin_shared_orders_v1";
const UPDATE_EVENT = "warungin-orders-updated";

export const INITIAL_SHARED_ORDERS: SharedOrder[] = [
  {
    id: "OrderID #1",
    customerName: "Faishal Thoriq",
    customerPhone: "(+62) 890 1234 4321",
    adminStatus: "Pesanan Masuk",
    tanggal: "Kamis, 10 Desember 2026",
    waktu: "09.53 WIB",
    metodePembayaran: "Transfer Bank",
    opsiPengiriman: "Diantar",
    alamat:
      "Jalan Bojong Salak, RT.3/RW.22, Cilampeni, Katapang, Kab. Bandung, Jawa Barat 40921",
    buktiTransferUrl: "/qris.png",
    items: [
      { nama: "Indomie Goreng", qty: 3, harga: 3000 },
      { nama: "Minyak Goreng 2L", qty: 2, harga: 22000 },
      { nama: "Beras Premium 5kg", qty: 1, harga: 100000 },
      { nama: "Ubi Belanda", qty: 3, harga: 10000 },
    ],
    subtotal: 183000,
  },
  {
    id: "OrderID #2",
    customerName: "Siti Nurhaliza",
    customerPhone: "(+62) 812 9876 5432",
    adminStatus: "Pesanan Masuk",
    tanggal: "Kamis, 10 Desember 2026",
    waktu: "10.15 WIB",
    metodePembayaran: "COD",
    opsiPengiriman: "Diantar",
    alamat:
      "Jl. Telekomunikasi No. 1, Sukapura, Dayeuhkolot, Kab. Bandung, Jawa Barat 40257",
    items: [
      { nama: "Telur Ayam 1kg", qty: 1, harga: 28000 },
      { nama: "Gula Pasir 1kg", qty: 2, harga: 17500 },
    ],
    subtotal: 63000,
  },
  {
    id: "OrderID #3",
    customerName: "Rizky Pratama",
    customerPhone: "(+62) 857 1122 3344",
    adminStatus: "Dikonfirmasi",
    tanggal: "Kamis, 10 Desember 2026",
    waktu: "08.40 WIB",
    metodePembayaran: "QRIS",
    opsiPengiriman: "Diambil",
    alamat: "Diambil langsung di toko Warung.in Katapang",
    buktiTransferUrl: "/qris.png",
    items: [
      { nama: "Kopi Kapal Api", qty: 2, harga: 15000 },
      { nama: "Teh Celup Sosro", qty: 1, harga: 9000 },
    ],
    subtotal: 39000,
  },
];

let cachedRaw: string | null = null;
let cachedOrders: SharedOrder[] = INITIAL_SHARED_ORDERS;

export function mapAdminToBuyerStatus(
  adminStatus: AdminOrderStatus
): BuyerOrderStatus {
  switch (adminStatus) {
    case "Pesanan Masuk":
      return "Menunggu Konfirmasi";
    case "Dikonfirmasi":
    case "Diproses":
      return "Sedang Diproses";
    case "Sedang Diantar":
      return "Pesanan Siap";
    case "Selesai":
      return "Selesai";
  }
}

export function getServerOrdersSnapshot(): SharedOrder[] {
  return INITIAL_SHARED_ORDERS;
}

export function getStoredOrders(): SharedOrder[] {
  if (typeof window === "undefined") return INITIAL_SHARED_ORDERS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initialRaw = JSON.stringify(INITIAL_SHARED_ORDERS);
      window.localStorage.setItem(STORAGE_KEY, initialRaw);
      cachedRaw = initialRaw;
      cachedOrders = INITIAL_SHARED_ORDERS;
      return cachedOrders;
    }
    if (raw === cachedRaw) {
      return cachedOrders;
    }
    cachedRaw = raw;
    cachedOrders = JSON.parse(raw) as SharedOrder[];
    return cachedOrders;
  } catch {
    return INITIAL_SHARED_ORDERS;
  }
}

export function saveStoredOrders(orders: SharedOrder[]) {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(orders);
  cachedRaw = serialized;
  cachedOrders = orders;
  window.localStorage.setItem(STORAGE_KEY, serialized);
  window.dispatchEvent(new Event(UPDATE_EVENT));
}

export function updateOrderAdminStatus(
  orderId: string,
  nextStatus: AdminOrderStatus
): SharedOrder[] {
  const current = getStoredOrders();
  const updated = current.map((order) =>
    order.id === orderId ? { ...order, adminStatus: nextStatus } : order
  );
  saveStoredOrders(updated);
  return updated;
}

export function subscribeOrders(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(UPDATE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(UPDATE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}