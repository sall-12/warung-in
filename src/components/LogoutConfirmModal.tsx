"use client";

import { X } from "lucide-react";

interface LogoutConfirmModalProps {
  isOpen: boolean;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function LogoutConfirmModal({
  isOpen,
  description,
  onCancel,
  onConfirm,
}: LogoutConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div
      onClick={onCancel}
      className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-lg relative text-center"
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="Tutup"
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-base font-bold text-gray-900 mb-2">
          Keluar dari Akun?
        </h3>
        <p className="text-xs sm:text-sm text-gray-500 mb-6">{description}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 border border-gray-300 text-gray-700 font-semibold text-sm py-2 rounded-full hover:bg-gray-50 transition cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold text-sm py-2 rounded-full transition flex items-center justify-center cursor-pointer"
          >
            Log Out
          </button>
        </div>
      </div>
    </div>
  );
}
