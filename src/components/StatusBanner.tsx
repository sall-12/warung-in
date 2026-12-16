import { AlertCircle, Check } from "lucide-react";

export interface StatusMessage {
  type: "success" | "error";
  text: string;
}

export default function StatusBanner({
  status,
}: {
  status: StatusMessage | null;
}) {
  if (!status) return null;

  const isSuccess = status.type === "success";

  return (
    <div
      className={`mb-4 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs border ${
        isSuccess
          ? "bg-emerald-50 border-emerald-200 text-emerald-700"
          : "bg-red-50 border-red-200 text-red-700"
      }`}
    >
      {isSuccess ? (
        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
      ) : (
        <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
      )}
      <span>{status.text}</span>
    </div>
  );
}
