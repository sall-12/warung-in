export interface AuthUserLike {
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
  app_metadata?: Record<string, unknown> | null;
}

export interface ProfileLike {
  nama?: string | null;
  full_name?: string | null;
  email?: string | null;
  no_hp?: string | null;
  phone?: string | null;
  telepon?: string | null;
  alamat?: string | null;
  alamat_lengkap?: string | null;
}

export interface ProfileContact {
  nama: string;
  email: string;
  noHp: string;
  alamat: string;
}

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function resolveUserRole(
  user: AuthUserLike,
  profileRole?: string | null
): string {
  return String(
    profileRole ||
      user.user_metadata?.role ||
      user.app_metadata?.role ||
      ""
  )
    .trim()
    .toLowerCase();
}

export function isAdminUser(
  user: AuthUserLike,
  profileRole?: string | null
): boolean {
  return resolveUserRole(user, profileRole) === "admin";
}

/**
 * Hanya menerima tujuan redirect internal (`/path`) untuk mencegah open redirect.
 */
export function getSafeRedirectPath(fallback = "/"): string {
  if (typeof window === "undefined") return fallback;

  const redirectTo = new URLSearchParams(window.location.search).get("redirect");
  if (redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
    return redirectTo;
  }
  return fallback;
}

/**
 * Menyatukan sumber data profil dari tabel `profiles` dan metadata auth
 * sehingga nama, email, nomor HP, dan alamat tetap terisi walau kolomnya berbeda.
 */
export function resolveProfileContact(
  profile: ProfileLike | null | undefined,
  user: AuthUserLike,
  fallbackName = ""
): ProfileContact {
  const metadata = user.user_metadata ?? {};
  const emailPrefix = user.email?.split("@")[0] || "";

  return {
    nama:
      profile?.nama ||
      profile?.full_name ||
      asText(metadata.nama) ||
      asText(metadata.full_name) ||
      emailPrefix ||
      fallbackName,
    email: profile?.email || user.email || "",
    noHp:
      profile?.no_hp ||
      profile?.phone ||
      profile?.telepon ||
      asText(metadata.no_hp),
    alamat: profile?.alamat || profile?.alamat_lengkap || "",
  };
}
