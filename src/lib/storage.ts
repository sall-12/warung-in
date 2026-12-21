import { supabase } from "@/lib/supabase";

const STORAGE_BUCKET = "produk";

interface UploadProofOptions {
  suffix?: string;
  errorLabel?: string;
}

/**
 * Mengunggah gambar produk atau kategori ke bucket publik dan mengembalikan
 * URL-nya. Nama file dibuat unik agar tidak menimpa unggahan lain.
 */
export async function uploadProductImage(
  file: File,
  folderPrefix = ""
): Promise<string> {
  const fileExt = file.name.split(".").pop() || "jpg";
  const randomName = `${Date.now()}-${Math.random()
    .toString(36)
    .substring(2, 8)}.${fileExt}`;
  const filePath = folderPrefix ? `${folderPrefix}/${randomName}` : randomName;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw new Error("Gagal upload gambar: " + error.message);
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}

/**
 * Mengunggah foto bukti transfer ke bucket publik dan mengembalikan URL-nya.
 * Nama file mengikuti ID transaksi agar unggahan ulang menimpa file lama.
 */
export async function uploadTransferProof(
  file: File,
  orderId: string,
  {
    suffix = "",
    errorLabel = "Gagal mengunggah bukti transfer",
  }: UploadProofOptions = {}
): Promise<string> {
  const ext = file.name.split(".").pop() || "jpg";
  const filePath = `bukti-tf/${orderId.toLowerCase()}${suffix}.${ext}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, file, { upsert: true });

  if (error) {
    throw new Error(`${errorLabel}: ${error.message}`);
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}
