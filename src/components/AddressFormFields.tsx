"use client";

export interface AddressFormValues {
  nama: string;
  noHp: string;
  alamatLengkap: string;
}

interface AddressFormFieldsProps {
  value: AddressFormValues;
  onChange: (next: AddressFormValues) => void;
  autoFocusField?: "nama" | "alamatLengkap";
}

const inputClass =
  "w-full border border-gray-300 rounded-lg px-3.5 py-2 text-gray-900 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 transition";

export default function AddressFormFields({
  value,
  onChange,
  autoFocusField,
}: AddressFormFieldsProps) {
  return (
    <>
      <div>
        <label className="block text-gray-700 font-medium mb-1">
          Nama Lengkap Penerima
        </label>
        <input
          type="text"
          required
          autoFocus={autoFocusField === "nama"}
          value={value.nama}
          onChange={(e) => onChange({ ...value, nama: e.target.value })}
          placeholder="Nama lengkap penerima"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-gray-700 font-medium mb-1">
          Nomor HP
        </label>
        <input
          type="text"
          required
          value={value.noHp}
          onChange={(e) => onChange({ ...value, noHp: e.target.value })}
          placeholder="Contoh: 089512345678"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-gray-700 font-medium mb-1">
          Alamat Lengkap (Jalan, Nomor Rumah, RT/RW, Patokan)
        </label>
        <textarea
          required
          rows={3}
          autoFocus={autoFocusField === "alamatLengkap"}
          value={value.alamatLengkap}
          onChange={(e) =>
            onChange({ ...value, alamatLengkap: e.target.value })
          }
          placeholder="Contoh: Jl. Bojong Salak No. 12, RT 03/RW 22, dekat Masjid Al-Ikhlas"
          className={inputClass}
        />
      </div>
    </>
  );
}
