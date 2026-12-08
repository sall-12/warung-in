"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, Plus, ZoomIn, X, Copy, Check } from "lucide-react";

export default function CheckoutPage() {
  const [paymentMethod, setPaymentMethod] = useState("Transfer Bank");
  const [shippingOption, setShippingOption] = useState("Diantar");
  const [buktiTransfer, setBuktiTransfer] = useState<File | null>(null);
  const [isQrisOpen, setIsQrisOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const product = {
    orderId: "OrderID #1",
    nama: "Indomie goreng",
    hargaSatuan: 3000,
    qty: 3,
    subtotal: 9000,
    gambar: "",
  };

  const formatRupiah = (angka: number) => "Rp" + angka.toLocaleString("id-ID");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setBuktiTransfer(e.target.files[0]);
    }
  };

  const handleCopyRekening = () => {
    navigator.clipboard.writeText("1234567890");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-gray-100 min-h-screen pb-24 font-sans">
      {/* Header Desktop */}
      <header className="bg-white border-b border-gray-200 py-3 px-4 md:px-12 hidden md:block">
        <div className="max-w-7xl mx-auto flex items-center gap-4">
          <Image src="/warungin.png" alt="Logo Warung.in" width={120} height={32} className="w-[120px] object-contain" />
          <div className="h-6 w-px bg-gray-300"></div>
          <h1 className="text-lg font-bold text-gray-800">Checkout</h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 pt-4 md:pt-6 space-y-4 md:space-y-6">
        {/* Tombol Kembali & Tambah Alamat */}
        <div className="flex items-center justify-between">
          <Link href="/keranjang" className="flex items-center gap-1.5 text-gray-600 hover:text-gray-900 font-medium transition cursor-pointer text-sm md:text-base">
            <ChevronLeft className="w-4 h-4" />
            Kembali
          </Link>
          <button className="bg-yellow-400 hover:bg-yellow-500 text-white px-4 py-2 rounded-full text-xs md:text-sm font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer">
            Tambah Alamat <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* 1. Kartu Alamat */}
        <div className="bg-white rounded-lg p-4 md:p-6 shadow-sm flex flex-col sm:flex-row justify-between gap-3 md:gap-4">
          <div>
            <h2 className="text-sm font-bold text-gray-800 mb-1 md:mb-2">Alamat Pengiriman</h2>
            <p className="text-xs md:text-sm font-bold text-gray-800">
              Faishal Thoriq Muhamad (+62) <span className="font-normal">890 1234 4321</span>
            </p>
            <p className="text-xs md:text-sm text-gray-600 mt-1 max-w-2xl leading-relaxed">
              Jalan Bojong Salak, RT.3/RW.22, Cilampeni, Katapang, Kab. Bandung, Jawa Barat 40921, Indonesia<br />
              KATAPANG, KAB. BANDUNG, JAWA BARAT, ID, 40355
            </p>
          </div>
          <div className="sm:text-right shrink-0">
            <button className="text-xs md:text-sm font-bold text-gray-600 hover:text-yellow-500 transition cursor-pointer">
              Ubah
            </button>
          </div>
        </div>

        {/* 2. Kartu Pesanan & Pembayaran */}
        <div className="bg-white rounded-lg p-4 md:p-6 shadow-sm">
          <div className="hidden md:grid grid-cols-12 gap-4 border-b border-gray-100 pb-4 mb-4 text-sm font-bold text-gray-800">
            <div className="col-span-6">Produk Dipesan</div>
            <div className="col-span-2 text-center">Harga Satuan</div>
            <div className="col-span-2 text-center">Jumlah</div>
            <div className="col-span-2 text-right">Subtotal</div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center border-b border-gray-200 pb-4 md:pb-6 mb-4 md:mb-6">
            <div className="col-span-1 md:col-span-6 flex items-center gap-3 md:gap-4">
              <div className="w-14 h-14 md:w-16 md:h-16 border border-gray-200 rounded flex items-center justify-center bg-gray-50 shrink-0 relative">
                {product.gambar ? (
                  <Image src={product.gambar.startsWith("/") ? product.gambar : `/${product.gambar}`} alt={product.nama} fill className="object-contain p-2" />
                ) : (
                  <span className="text-[10px] text-gray-300">No Image</span>
                )}
              </div>
              <div>
                <p className="text-[10px] md:text-xs text-gray-500 mb-0.5">{product.orderId}</p>
                <p className="text-xs md:text-sm font-medium text-gray-800 line-clamp-2">{product.nama}</p>
              </div>
            </div>

            <div className="col-span-1 md:col-span-2 flex justify-between md:block md:text-center text-xs md:text-sm">
              <span className="md:hidden text-gray-500">Harga:</span>
              <span className="font-medium text-gray-800">{formatRupiah(product.hargaSatuan)}</span>
            </div>

            <div className="col-span-1 md:col-span-2 flex justify-between md:block md:text-center text-xs md:text-sm">
              <span className="md:hidden text-gray-500">Jumlah:</span>
              <span className="font-medium text-gray-800">{product.qty}</span>
            </div>

            <div className="col-span-1 md:col-span-2 flex justify-between md:block md:text-right text-xs md:text-sm">
              <span className="md:hidden text-gray-500">Subtotal:</span>
              <span className="font-bold text-gray-900">{formatRupiah(product.subtotal)}</span>
            </div>
          </div>

          <div className="space-y-5 md:space-y-6">
            <div>
              <h3 className="text-sm md:text-base font-bold text-gray-800 mb-2 md:mb-3">Metode Pembayaran</h3>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-3 mb-4">
                {["COD", "QRIS", "Transfer Bank"].map((method) => (
                  <button
                    key={method}
                    onClick={() => {
                      setPaymentMethod(method);
                      setBuktiTransfer(null);
                    }}
                    className={`py-2 px-1 border rounded text-xs md:text-sm font-semibold transition cursor-pointer text-center ${
                      paymentMethod === method
                        ? "border-yellow-400 text-yellow-700 bg-yellow-50"
                        : "border-gray-300 text-gray-600 hover:border-gray-400"
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>

              {/* QRIS */}
              {paymentMethod === "QRIS" && (
                <div className="p-3 md:p-4 border border-gray-200 rounded-lg bg-gray-50 flex flex-col items-center">
                  <p className="text-xs md:text-sm font-bold text-gray-800 mb-2">Scan QRIS di Bawah Ini:</p>

                  <button
                    type="button"
                    onClick={() => setIsQrisOpen(true)}
                    aria-label="Perbesar gambar QRIS"
                    className="group relative w-44 h-44 md:w-52 md:h-52 bg-white border border-gray-200 hover:border-yellow-400 rounded-lg flex items-center justify-center shadow-sm overflow-hidden mb-1.5 cursor-zoom-in transition"
                  >
                    <Image src="/qris.png" alt="QRIS Warung.in" fill className="object-contain p-2" />
                    <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-2 py-1 rounded-full flex items-center gap-1 opacity-90 group-hover:bg-yellow-500 transition">
                      <ZoomIn className="w-3 h-3" />
                      Perbesar
                    </span>
                  </button>

                  <p className="text-[11px] text-yellow-700 font-medium mb-2">
                    Klik gambar QRIS untuk memperbesar
                  </p>

                  <p className="text-[10px] md:text-xs text-gray-500 text-center max-w-sm leading-relaxed mb-4">
                    Gunakan aplikasi m-Banking atau e-Wallet (Gopay, OVO, Dana, dll) untuk memindai kode QR.
                  </p>

                  <div className="w-full sm:w-auto flex flex-col items-center">
                    <label className="w-full sm:w-auto text-center bg-white border border-gray-300 rounded px-5 py-2.5 text-xs md:text-sm text-gray-700 hover:bg-gray-100 transition cursor-pointer font-semibold shadow-sm">
                      {buktiTransfer ? "Ganti Bukti Transfer" : "Upload Bukti Transfer"}
                      <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    </label>
                    {buktiTransfer && (
                      <p className="text-[11px] text-green-600 font-medium mt-2">
                        File terpilih: {buktiTransfer.name}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Transfer Bank + Tombol Salin Rekening */}
              {paymentMethod === "Transfer Bank" && (
                <div className="p-3 md:p-4 border border-gray-200 rounded-lg bg-gray-50">
                  <p className="text-xs md:text-sm font-bold text-gray-800 mb-2">Transfer ke Rekening Berikut:</p>
                  <div className="bg-white border border-gray-200 rounded-md p-3 md:p-4 mb-3 shadow-sm w-full md:min-w-[340px] md:w-fit">
                    <p className="text-[10px] md:text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Bank BCA</p>
                    <div className="flex items-center justify-between gap-4 mb-1">
                      <p className="text-lg md:text-xl font-mono text-gray-900 font-bold tracking-widest">
                        123 456 7890
                      </p>
                      <button
                        type="button"
                        onClick={handleCopyRekening}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition cursor-pointer shrink-0 ${
                          copied
                            ? "bg-green-50 border-green-300 text-green-700"
                            : "bg-yellow-50 hover:bg-yellow-100 border-yellow-300 text-yellow-800"
                        }`}
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs md:text-sm text-gray-600 font-medium">a.n. Warung In Sejahtera</p>
                  </div>
                  <p className="text-[10px] md:text-xs text-gray-500 mb-3 leading-relaxed">
                    Pastikan nominal transfer sesuai dengan total tagihan hingga 3 digit terakhir.
                  </p>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <label className="w-full sm:w-auto text-center bg-white border border-gray-300 rounded px-4 py-2.5 text-xs md:text-sm text-gray-700 hover:bg-gray-100 transition cursor-pointer font-semibold shadow-sm">
                      {buktiTransfer ? "Ganti Bukti Transfer" : "Upload Bukti Transfer"}
                      <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    </label>
                    {buktiTransfer && (
                      <p className="text-[11px] text-green-600 font-medium">
                        File terpilih: {buktiTransfer.name}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* COD */}
              {paymentMethod === "COD" && (
                <div className="p-3 md:p-4 border border-yellow-200 rounded-lg bg-yellow-50 flex items-start gap-3">
                  <span className="text-lg md:text-xl mt-0.5">🛵</span>
                  <p className="text-xs md:text-sm text-yellow-800 font-medium leading-relaxed">
                    Anda memilih Bayar di Tempat (COD). Siapkan uang pas saat kurir mengantarkan pesanan Anda ke alamat tujuan.
                  </p>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-gray-100">
              <h3 className="text-sm md:text-base font-bold text-gray-800 mb-2">Opsi Pengiriman</h3>
              <div className="flex items-center gap-4 md:gap-6 mt-1">
                {["Diantar", "Diambil"].map((opsi) => (
                  <label key={opsi} className="flex items-center gap-2 cursor-pointer text-xs md:text-sm text-gray-700">
                    <input
                      type="radio"
                      name="shippingOption"
                      value={opsi}
                      checked={shippingOption === opsi}
                      onChange={(e) => setShippingOption(e.target.value)}
                      className="w-3.5 h-3.5 md:w-4 md:h-4 text-yellow-400 focus:ring-yellow-400 border-gray-300"
                    />
                    {opsi}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-yellow-400 z-40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-[72px]">
          <div className="flex flex-col text-white justify-center pl-16 md:pl-12">
            <span className="text-[11px] md:text-sm font-medium opacity-90 leading-tight">Total Pembayaran</span>
            <span className="text-lg md:text-xl font-bold leading-tight mt-0.5">{formatRupiah(product.subtotal)}</span>
          </div>

          <div className="h-full md:h-auto md:pr-12">
            <button className="w-full h-full bg-yellow-500 hover:bg-yellow-600 text-white px-6 md:px-10 font-bold text-sm md:text-base transition cursor-pointer flex items-center justify-center min-w-[130px] md:min-w-[200px] md:py-2.5 md:rounded-full md:shadow-sm">
              Buat Pesanan
            </button>
          </div>
        </div>
      </div>

      {/* Modal Perbesar Gambar QRIS */}
      {isQrisOpen && (
        <div
          onClick={() => setIsQrisOpen(false)}
          className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl relative flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setIsQrisOpen(false)}
              aria-label="Tutup tampilan QRIS"
              
            >
               
            </button>

            <h3 className="text-base font-bold text-gray-900 mb-1">QRIS Warung.in</h3>
            <p className="text-xs text-gray-500 mb-4">
              Total Tagihan: <span className="font-bold text-gray-900">{formatRupiah(product.subtotal)}</span>
            </p>

            <div className="w-72 h-72 sm:w-80 sm:h-80 relative bg-white border border-gray-200 rounded-xl overflow-hidden mb-4">
              <Image
                src="/qris.png"
                alt="QRIS Warung.in Besar"
                fill
                className="object-contain p-3"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsQrisOpen(false)}
              className="w-full bg-yellow-400 hover:bg-yellow-500 text-white font-bold text-sm py-2.5 rounded-full transition cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}