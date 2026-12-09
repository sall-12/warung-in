"use client";

import { Loader2 } from "lucide-react";

interface LoadingPopupProps {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
}

export default function LoadingPopup({
  isOpen,
  title = "Memproses...",
  subtitle = "Mohon tunggu sebentar, jangan tutup halaman ini.",
}: LoadingPopupProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xs w-full overflow-hidden shadow-2xl border border-gray-100">
        {/* Garis Gradien Atas */}
        <div className="h-1.5 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />

        <div className="p-7 flex flex-col items-center text-center">
          {/* Lingkaran Spinner */}
          <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200/70 flex items-center justify-center mb-4 relative">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 text-white flex items-center justify-center shadow-sm">
              <Loader2 className="w-6 h-6 animate-spin stroke-[2.5]" />
            </div>
          </div>

          <h3 className="text-base font-extrabold text-gray-900 mb-1">
            {title}
          </h3>
          <p className="text-xs text-gray-500 leading-relaxed">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}