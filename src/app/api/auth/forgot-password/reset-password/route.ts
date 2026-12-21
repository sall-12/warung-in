import { NextResponse } from "next/server";
import { supabaseAdmin, normalizePhone } from "@/lib/supabaseAdmin";

export async function POST(request: Request) {
  try {
    const { noHp, resetToken, newPassword } = await request.json();

    if (!noHp || !resetToken || !newPassword) {
      return NextResponse.json(
        { error: "Data reset kata sandi tidak lengkap." },
        { status: 400 }
      );
    }

    if (String(newPassword).length < 6) {
      return NextResponse.json(
        { error: "Kata sandi baru minimal 6 karakter." },
        { status: 400 }
      );
    }

    const normalized = normalizePhone(noHp);

    const { data: resetRow, error } = await supabaseAdmin
      .from("password_resets")
      .select("id, user_id, expires_at")
      .eq("phone", normalized)
      .eq("reset_token", resetToken)
      .eq("used", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !resetRow) {
      return NextResponse.json(
        { error: "Sesi reset tidak valid. Silakan ulangi dari awal." },
        { status: 400 }
      );
    }

    if (new Date(resetRow.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Sesi reset sudah kedaluwarsa. Silakan minta kode OTP baru." },
        { status: 400 }
      );
    }

    const { error: updateAuthError } =
      await supabaseAdmin.auth.admin.updateUserById(resetRow.user_id, {
        password: newPassword,
      });

    if (updateAuthError) {
      return NextResponse.json(
        { error: "Gagal memperbarui kata sandi: " + updateAuthError.message },
        { status: 500 }
      );
    }

    await supabaseAdmin
      .from("password_resets")
      .update({ used: true })
      .eq("id", resetRow.id);

    return NextResponse.json({
      success: true,
      message: "Kata sandi berhasil diperbarui.",
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}