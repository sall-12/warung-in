import { NextResponse } from "next/server";
import { supabaseAdmin, normalizePhone } from "@/lib/supabaseAdmin";

export async function POST(request: Request) {
  try {
    const { noHp } = await request.json();
    if (!noHp || typeof noHp !== "string") {
      return NextResponse.json(
        { error: "Nomor HP wajib diisi." },
        { status: 400 }
      );
    }

    const normalized = normalizePhone(noHp);
    const localFormat = normalized.startsWith("62")
      ? "0" + normalized.slice(2)
      : normalized;

    // Cari user di tabel profiles berdasarkan kolom no_hp
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id, no_hp")
      .or(`no_hp.eq.${normalized},no_hp.eq.${localFormat}`)
      .maybeSingle();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "Nomor HP tidak terdaftar di Warung.in." },
        { status: 404 }
      );
    }

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    // Hanguskan OTP lama yang belum dipakai
    await supabaseAdmin
      .from("password_resets")
      .update({ used: true })
      .eq("user_id", profile.id)
      .eq("used", false);

    // Simpan OTP baru
    const { error: insertError } = await supabaseAdmin
      .from("password_resets")
      .insert({
        user_id: profile.id,
        phone: normalized,
        otp_code: otpCode,
        expires_at: expiresAt,
      });

    if (insertError) {
      return NextResponse.json(
        { error: "Gagal menyimpan kode OTP." },
        { status: 500 }
      );
    }

    // Kirim OTP via Fonnte
    const fonnteToken = process.env.FONNTE_TOKEN;
    if (!fonnteToken) {
      return NextResponse.json(
        { error: "FONNTE_TOKEN belum diatur di server." },
        { status: 500 }
      );
    }

    const fonnteRes = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        Authorization: fonnteToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        target: normalized,
        message: `*Warung.in - Reset Kata Sandi*\n\nKode OTP Anda: *${otpCode}*\n\nBerlaku selama 5 menit. Jangan berikan kode ini kepada siapa pun.`,
      }),
    });

    const fonnteData = await fonnteRes.json();

    if (!fonnteRes.ok || fonnteData.status === false) {
      return NextResponse.json(
        {
          error:
            "Gagal mengirim OTP ke WhatsApp. Pastikan device Fonnte terhubung.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}