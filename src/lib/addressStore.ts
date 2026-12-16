import { supabase } from "@/lib/supabase";

export interface UserAddress {
  id: string;
  userId?: string;
  nama: string;
  noHp: string;
  alamatLengkap: string;
  isPrimary: boolean;
}

interface AddressRow {
  id: string;
  user_id: string;
  nama: string;
  no_hp: string;
  alamat_lengkap: string;
  is_primary: boolean | null;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\$/i;

function getStorageKey(userId: string): string {
  return `warungin_addresses_v2_${userId}`;
}

function createAddressId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `addr-${Math.random().toString(36).slice(2, 11)}`;
}

const SERVER_SNAPSHOT: UserAddress[] = [];
let cachedUserId: string | null = null;
let cachedAddresses: UserAddress[] = [];

function notifyAddressesChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("addressesUpdated"));
  }
}

function readLocalAddresses(userId: string): UserAddress[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as UserAddress[]).map((item, idx) => ({
      id: String(item.id || createAddressId()),
      userId,
      nama: String(item.nama || ""),
      noHp: String(item.noHp || ""),
      alamatLengkap: String(item.alamatLengkap || ""),
      isPrimary: Boolean(item.isPrimary ?? idx === 0),
    }));
  } catch {
    return [];
  }
}

function writeLocalAddresses(userId: string, list: UserAddress[]) {
  if (typeof window === "undefined") return;
  const normalized = list.map((item, idx) => ({
    ...item,
    userId,
    isPrimary: list.some((a) => a.isPrimary) ? item.isPrimary : idx === 0,
  }));
  window.localStorage.setItem(
    getStorageKey(userId),
    JSON.stringify(normalized)
  );
  if (cachedUserId === userId) {
    cachedAddresses = normalized;
  }
  notifyAddressesChanged();
}

export function getServerAddressesSnapshot(): UserAddress[] {
  return SERVER_SNAPSHOT;
}

export function getStoredAddresses(): UserAddress[] {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  return cachedAddresses;
}

export function subscribeAddresses(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (e: StorageEvent) => {
    if (
      cachedUserId &&
      (e.key === null || e.key === getStorageKey(cachedUserId))
    ) {
      cachedAddresses = readLocalAddresses(cachedUserId);
      listener();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener("addressesUpdated", listener);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("addressesUpdated", listener);
  };
}

export async function initAddressesSync(
  userId: string,
  fallbackProfile?: { nama?: string; noHp?: string; alamat?: string }
): Promise<UserAddress[]> {
  cachedUserId = userId;

  let localList = readLocalAddresses(userId);
  if (localList.length === 0 && fallbackProfile?.alamat?.trim()) {
    localList = [
      {
        id: createAddressId(),
        userId,
        nama: fallbackProfile.nama?.trim() || "Pelanggan",
        noHp: fallbackProfile.noHp?.trim() || "",
        alamatLengkap: fallbackProfile.alamat.trim(),
        isPrimary: true,
      },
    ];
    writeLocalAddresses(userId, localList);
  } else {
    cachedAddresses = localList;
    notifyAddressesChanged();
  }

  const { data, error } = await supabase
    .from("user_addresses")
    .select("id, user_id, nama, no_hp, alamat_lengkap, is_primary")
    .eq("user_id", userId)
    .order("is_primary", { ascending: false })
    .order("created_at", { ascending: true });

  if (!error && Array.isArray(data)) {
    if (data.length > 0) {
      const remoteList: UserAddress[] = (data as AddressRow[]).map(
        (row, idx) => ({
          id: row.id,
          userId: row.user_id,
          nama: row.nama,
          noHp: row.no_hp,
          alamatLengkap: row.alamat_lengkap,
          isPrimary: Boolean(row.is_primary ?? idx === 0),
        })
      );
      writeLocalAddresses(userId, remoteList);
      return remoteList;
    }

    if (localList.length > 0) {
      await supabase.from("user_addresses").upsert(
        localList.map((item) => ({
          id: UUID_REGEX.test(item.id) ? item.id : createAddressId(),
          user_id: userId,
          nama: item.nama,
          no_hp: item.noHp,
          alamat_lengkap: item.alamatLengkap,
          is_primary: item.isPrimary,
        }))
      );
    }
  }

  return cachedAddresses;
}

export async function addUserAddress(
  userId: string,
  input: Omit<UserAddress, "id" | "userId">
): Promise<UserAddress> {
  const current = readLocalAddresses(userId);
  const shouldBePrimary = current.length === 0 || Boolean(input.isPrimary);

  const created: UserAddress = {
    id: createAddressId(),
    userId,
    nama: input.nama.trim(),
    noHp: input.noHp.trim(),
    alamatLengkap: input.alamatLengkap.trim(),
    isPrimary: shouldBePrimary,
  };

  const nextList = shouldBePrimary
    ? [created, ...current.map((a) => ({ ...a, isPrimary: false }))]
    : [...current, created];

  writeLocalAddresses(userId, nextList);

  if (shouldBePrimary) {
    await supabase
      .from("user_addresses")
      .update({ is_primary: false })
      .eq("user_id", userId);
  }

  await supabase.from("user_addresses").insert({
    id: created.id,
    user_id: userId,
    nama: created.nama,
    no_hp: created.noHp,
    alamat_lengkap: created.alamatLengkap,
    is_primary: created.isPrimary,
  });

  return created;
}

export async function updateUserAddress(
  userId: string,
  updated: UserAddress
): Promise<void> {
  const current = readLocalAddresses(userId);
  const nextList = current.map((item) => {
    if (item.id === updated.id) {
      return {
        ...updated,
        userId,
        nama: updated.nama.trim(),
        noHp: updated.noHp.trim(),
        alamatLengkap: updated.alamatLengkap.trim(),
      };
    }
    return updated.isPrimary ? { ...item, isPrimary: false } : item;
  });

  writeLocalAddresses(userId, nextList);

  if (updated.isPrimary) {
    await supabase
      .from("user_addresses")
      .update({ is_primary: false })
      .eq("user_id", userId);
  }

  if (UUID_REGEX.test(updated.id)) {
    await supabase
      .from("user_addresses")
      .update({
        nama: updated.nama.trim(),
        no_hp: updated.noHp.trim(),
        alamat_lengkap: updated.alamatLengkap.trim(),
        is_primary: updated.isPrimary,
      })
      .eq("id", updated.id)
      .eq("user_id", userId);
  }
}

export async function setPrimaryUserAddress(
  userId: string,
  addressId: string
): Promise<void> {
  const current = readLocalAddresses(userId);
  const nextList = current.map((item) => ({
    ...item,
    isPrimary: item.id === addressId,
  }));

  writeLocalAddresses(userId, nextList);

  await supabase
    .from("user_addresses")
    .update({ is_primary: false })
    .eq("user_id", userId);

  if (UUID_REGEX.test(addressId)) {
    await supabase
      .from("user_addresses")
      .update({ is_primary: true })
      .eq("id", addressId)
      .eq("user_id", userId);
  }
}

export async function deleteUserAddress(
  userId: string,
  addressId: string
): Promise<void> {
  const current = readLocalAddresses(userId);
  const filtered = current.filter((item) => item.id !== addressId);

  if (filtered.length > 0 && !filtered.some((a) => a.isPrimary)) {
    filtered[0].isPrimary = true;
  }

  writeLocalAddresses(userId, filtered);

  if (UUID_REGEX.test(addressId)) {
    await supabase
      .from("user_addresses")
      .delete()
      .eq("id", addressId)
      .eq("user_id", userId);
  }
}