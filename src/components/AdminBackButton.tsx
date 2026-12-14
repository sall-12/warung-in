"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function AdminBackButton() {
  const pathname = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const checkAdminRole = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (isMounted) setIsAdmin(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (isMounted) {
        setIsAdmin(profile?.role === "admin");
      }
    };

    checkAdminRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      checkAdminRole();
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Sembunyikan jika bukan admin atau sedang berada di halaman /admin, /login, /register
  if (
    !isAdmin ||
    pathname.startsWith("/admin") ||
    pathname === "/login" ||
    pathname === "/register"
  ) {
    return null;
  }

  return (
    <Link
      href="/admin"
      className="fixed bottom-5 left-5 z-50 inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white border border-yellow-400/60 px-4 py-2.5 rounded-full shadow-lg text-xs sm:text-sm font-bold transition active:scale-[0.98]"
    >
      <ArrowLeft className="w-4 h-4 text-yellow-400 stroke-[2.5]" />
      <ShieldCheck className="w-4 h-4 text-yellow-400" />
      <span>Kembali ke Admin</span>
    </Link>
  );
}