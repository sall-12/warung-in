import Link from "next/link";
import { Check } from "lucide-react";

interface PasswordChangedModalProps {
  description: string;
  ctaHref: string;
  ctaLabel: string;
}

export default function PasswordChangedModal({
  description,
  ctaHref,
  ctaLabel,
}: PasswordChangedModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-gray-100">
        <div className="h-2 bg-gradient-to-r from-yellow-400 via-amber-400 to-emerald-400" />
        <div className="p-8 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center shadow-md">
              <Check className="w-7 h-7 stroke-[3]" />
            </div>
          </div>

          <h3 className="text-base sm:text-lg font-extrabold text-gray-900 mb-1.5">
            Kata Sandi Berhasil Diubah!
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 leading-relaxed mb-6">
            {description}
          </p>

          <Link
            href={ctaHref}
            className="w-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-xs sm:text-sm py-3 rounded-full transition text-center"
          >
            {ctaLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
