import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { supabaseAdmin, normalizePhone } from "@/lib/supabaseAdmin";

export async function POST(request: Request) {
  try {
    const { noHp, otp } = await request.json();

    if (!noHp || !otp) {
      return NextResponse.json(
        { error: "Nomor HP dan kode OTP wajib diisi." },
        { status: 400 }
      );
    }

    const normalized = normalizePhone(noHp);

    const { data: resetRow, error } = await supabaseAdmin
      .from("password_resets")
      .select("id, expires_at")
      .eq("phone", normalized)
      .eq("otp_code", String(otp).trim())
      .eq("used", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !resetRow) {
      return NextResponse.json(
        { error: "Kode OTP salah atau sudah tidak berlaku." },
        { status: 400 }
      );
    }

    if (new Date(resetRow.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Kode OTP sudah kedaluwarsa. Silakan kirim ulang." },
        { status: 400 }
      );
    }

    // Buat resetToken dan perpanjang masa berlaku 10 menit untuk mengisi password baru
    const resetToken = randomUUID();
    const nextExpiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const { error: updateError } = await supabaseAdmin
      .from("password_resets")
      .update({
        reset_token: resetToken,
        expires_at: nextExpiresAt,
      })
      .eq("id", resetRow.id);

    if (updateError) {
      return NextResponse.json(
        { error: "Gagal memproses verifikasi OTP." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      resetToken,
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}