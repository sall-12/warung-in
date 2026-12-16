import { CheckCircle2 } from "lucide-react";

export default function CartToast({ text }: { text: string | null }) {
  if (!text) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-gray-900 text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-2xl shadow-lg">
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
      <span>{text}</span>
    </div>
  );
}
