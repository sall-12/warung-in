import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center bg-gray-50/60 px-4">
      <div className="w-12 h-12 rounded-2xl bg-yellow-50 border border-yellow-200 flex items-center justify-center mb-3 shadow-2xs">
        <Loader2 className="w-6 h-6 text-yellow-500 animate-spin" />
      </div>
      <p className="text-xs sm:text-sm font-semibold text-gray-600">
        Memuat halaman...
      </p>
    </div>
  );
}