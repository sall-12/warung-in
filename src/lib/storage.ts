import { supabase } from "@/lib/supabase";

const STORAGE_BUCKET = "produk";

interface UploadProofOptions {
  suffix?: string;
  errorLabel?: string;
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
