"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

interface LoadingPopupProps {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
}

const emptySubscribe = () => () => {};

export default function LoadingPopup({
  isOpen,
  title = "Memproses...",
  subtitle = "Mohon tunggu sebentar.",
}: LoadingPopupProps) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isOpen || !isMounted) return null;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[9999] w-screen h-[100dvh] bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 m-0"
    >
      <div className="bg-white rounded-3xl border border-gray-100 shadow-2xl px-7 py-7 max-w-xs w-full flex flex-col items-center text-center">
        {/* Lingkaran Berputar Standar */}
        <div className="w-11 h-11 rounded-full border-4 border-yellow-100 border-t-yellow-400 animate-spin mb-4" />

        <h3 className="text-sm sm:text-base font-bold text-gray-900">
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            {subtitle}
          </p>
        )} 
      </div>
    </div>,
    document.body
  );
}    