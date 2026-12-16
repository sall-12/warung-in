"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

export default function Footer() {
  const pathname = usePathname();

  const hiddenRoutes = [
    "/checkout",
    "/keranjang",
    "/akun",
    "/login",
    "/register",
    "/lupa-password",
    "/admin",
  ];
  if (hiddenRoutes.some((route) => pathname.startsWith(route))) return null;

  return (
    <footer className="bg-white border-t border-gray-200 mt-12 pt-10 pb-4">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          <div className="col-span-1 md:col-span-2">
            <Link href="/login" className="flex items-center gap-2 mb-4">
              <Image
                src="/warungin.png"
                alt="Logo Warung.in"
                width={120}
                height={40}
                className="w-[120px] h-auto object-contain"
              />
            </Link>
            <p className="text-gray-500 text-sm max-w-sm leading-relaxed">
              Warung.in adalah platform e-commerce terbaik untuk memenuhi
              segala kebutuhan belanja harian Anda dengan mudah, murah, dan
              cepat.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-gray-800 mb-4">Tautan Cepat</h3>
            <ul className="flex flex-col gap-3 text-sm text-gray-500">
              <li>
                <Link href="/" className="hover:text-yellow-500 transition">
                  Beranda
                </Link>
              </li>
              <li>
                <Link
                  href="/keranjang"
                  className="hover:text-yellow-500 transition"
                >
                  Keranjang Belanja
                </Link>
              </li>
              <li>
                <Link
                  href="/akun"
                  className="hover:text-yellow-500 transition"
                >
                  Akun Saya
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-gray-800 mb-4">Layanan</h3>
            <ul className="flex flex-col gap-3 text-sm text-gray-500">
              <li>
                <Link
                  href="https://wa.me/62895321772529"
                  className="hover:text-yellow-500 transition"
                >
                  Pusat Bantuan (FAQ)
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-yellow-500 transition">
                  Cara Pembelian
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-yellow-500 transition">
                  Syarat &amp; Ketentuan
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-6 text-center text-xs text-gray-400">
          <p>
            &copy; {new Date().getFullYear()} Warung.in. Hak Cipta Dilindungi.
          </p>
        </div>
      </div>
    </footer>
  );
}