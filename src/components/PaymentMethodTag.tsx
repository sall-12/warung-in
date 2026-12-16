import { Banknote, Building2, QrCode } from "lucide-react";
import type { SharedOrder } from "@/lib/orderStore";

const ICONS = {
  COD: Banknote,
  QRIS: QrCode,
  "Transfer Bank": Building2,
} as const;

export default function PaymentMethodTag({
  method,
}: {
  method: SharedOrder["metodePembayaran"];
}) {
  const Icon = ICONS[method];

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-700 border border-gray-200/80 text-[11px] font-semibold">
      <Icon className="w-3 h-3 text-gray-500" />
      <span>{method}</span>
    </span>
  );
}
