import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

const INTERNAL_EMAIL_DOMAIN = "@warungin.app";
const LEGACY_INTERNAL_EMAIL_DOMAINS = ["@warungin.local"];

interface ResolvedProfileContact {
  nama: string;
  noHp: string;
  email: string;
  alamat: string;
}

export function getSafeRedirectPath(fallback = "/"): string {
  if (typeof window === "undefined") return fallback;
  const params = new URLSearchParams(window.location.search);
  const redirect = params.get("redirect");
  if (
    redirect &&
    redirect.startsWith("/") &&
    !redirect.startsWith("//") &&
    !redirect.startsWith("/\\")
  ) {
    return redirect;
  }
  return fallback;
}

function normalizeRole(role: unknown): string {
  return typeof role === "string" ? role.trim().toLowerCase() : "";
}

export function isAdminUser(
  user?: User | null,
  profileRole?: string | null
): boolean {
  return (
    normalizeRole(profileRole) === "admin" ||
    normalizeRole(user?.app_metadata?.role) === "admin" ||
    normalizeRole(user?.user_metadata?.role) === "admin"
  );
}

export function normalizePhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("62")) {
    return "0" + digits.slice(2);
  }
  return digits;
}

export function phoneToFallbackEmail(normalizedPhone: string): string {
  const cleanPhone = normalizePhoneNumber(normalizedPhone);
  return `${cleanPhone}${INTERNAL_EMAIL_DOMAIN}`;
}

function isInternalFallbackEmail(
  email: string | null | undefined
): boolean {
  if (!email) return true;
  const lower = email.toLowerCase();
  return (
    lower.endsWith(INTERNAL_EMAIL_DOMAIN) ||
    LEGACY_INTERNAL_EMAIL_DOMAINS.some((domain) => lower.endsWith(domain))
  );
}

function readStringField(
  source: Record<string, unknown> | null | undefined,
  keys: string[]
): string {
  if (!source) return "";
  for (const key of keys) {
    const val = source[key];
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }
  return "";
}

export function resolveProfileContact(
  userOrProfile?: unknown,
  profileOrUser?: unknown,
  addressOrFallback?: unknown
): ResolvedProfileContact {
  const rawArgs = [userOrProfile, profileOrUser, addressOrFallback];

  const objectArgs = rawArgs.filter(
    (item): item is Record<string, unknown> =>
      typeof item === "object" && item !== null && !Array.isArray(item)
  );

  const userObj = objectArgs.find(
    (item) => "user_metadata" in item || "app_metadata" in item
  );
  const otherObjs = objectArgs.filter((item) => item !== userObj);

  const metadata =
    userObj &&
    typeof userObj.user_metadata === "object" &&
    userObj.user_metadata !== null
      ? (userObj.user_metadata as Record<string, unknown>)
      : undefined;

  const fallbackName = rawArgs.find(
    (item): item is string => typeof item === "string" && item.trim().length > 0
  );

  const pickField = (keys: string[]): string => {
    for (const obj of otherObjs) {
      const value = readStringField(obj, keys);
      if (value) return value;
    }
    return readStringField(metadata, keys);
  };

  const authEmail =
    typeof userObj?.email === "string" ? userObj.email.trim() : "";

  const profileRow = otherObjs.find((obj) =>
    Object.prototype.hasOwnProperty.call(obj, "email")
  );

  const rawEmail = profileRow
    ? readStringField(profileRow, ["email"])
    : pickField(["email", "email_opsional"]) || authEmail;

  const email = isInternalFallbackEmail(rawEmail) ? "" : rawEmail;

  const fallbackPhoneFromAuthEmail =
    authEmail && isInternalFallbackEmail(authEmail)
      ? authEmail.split("@")[0]
      : "";

  const rawPhone =
    pickField(["no_hp", "noHp", "phone", "telepon", "nomor_hp", "nomorHp"]) ||
    (typeof userObj?.phone === "string" ? userObj.phone.trim() : "") ||
    fallbackPhoneFromAuthEmail;

  const noHp = rawPhone ? normalizePhoneNumber(rawPhone) : "";

  const nama =
    pickField(["nama", "full_name", "name", "nama_penerima", "namaPenerima"]) ||
    (email ? email.split("@")[0] : "") ||
    fallbackName?.trim() ||
    "";

  const alamat = pickField([
    "alamat",
    "alamat_lengkap",
    "alamatLengkap",
    "detail_alamat",
    "detailAlamat",
    "address",
  ]);

  return { nama, noHp, email, alamat };
}

export async function resolveLoginEmail(identifier: string): Promise<string> {
  const trimmed = identifier.trim();

  // Jika login memakai email, wajib cocok dengan email yang masih aktif di tabel profiles
  if (trimmed.includes("@")) {
    const normalizedEmail = trimmed.toLowerCase();

    // Tolak login manual dengan domain fallback internal
    if (isInternalFallbackEmail(normalizedEmail)) {
      return "";
    }

    const { data: rpcEmail, error: rpcError } = await supabase.rpc(
      "get_auth_email_by_email",
      { p_email: normalizedEmail }
    );

    if (!rpcError && typeof rpcEmail === "string" && rpcEmail.includes("@")) {
      return rpcEmail.toLowerCase();
    }

    // Jika email sudah dihapus dari profiles atau tidak terdaftar, tolak login
    return "";
  }

  const normalizedPhone = normalizePhoneNumber(trimmed);

  // 1. Cek via RPC untuk akun dengan email opsional maupun fallback
  const { data: rpcEmail, error: rpcError } = await supabase.rpc(
    "get_auth_email_by_phone",
    { p_phone: normalizedPhone }
  );

  if (!rpcError && typeof rpcEmail === "string" && rpcEmail.includes("@")) {
    return rpcEmail.toLowerCase();
  }

  // 2. Fallback cek langsung ke tabel profiles
  const { data: profile } = await supabase
    .from("profiles")
    .select("email")
    .eq("no_hp", normalizedPhone)
    .maybeSingle();

  if (profile?.email && profile.email.includes("@")) {
    return profile.email.toLowerCase();
  }

  // 3. Default email internal berbasis nomor HP
  return phoneToFallbackEmail(normalizedPhone);
}
