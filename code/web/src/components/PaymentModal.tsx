import { HubConnectionBuilder, LogLevel } from "@microsoft/signalr";
import { CheckCircle2, Copy, Loader2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { API_URL } from "../lib/api";
import { money } from "../lib/format";
import { useAuth } from "../store/auth";
import type { PaymentResponse } from "../types/payment";
import { Button, Modal, toast } from "./kit";

interface Status {
  status: "Success" | "Error";
  message: string;
}

/** Hiện mã QR SePay và chờ server báo kết quả qua SignalR */
export default function PaymentModal({ payment, onClose }: { payment: PaymentResponse; onClose: (paid: boolean) => void }) {
  const [result, setResult] = useState<Status>();

  useEffect(() => {
    const connection = new HubConnectionBuilder()
      .withUrl(`${API_URL.replace(/\/api$/, "")}/paymentHub`, { accessTokenFactory: () => useAuth.getState().accessToken! })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Error)
      .build();
    connection.on("ReceivePaymentStatus", (data: Status) => setResult(data));
    connection.start().catch(() => {});
    return () => {
      connection.stop();
    };
  }, []);

  const copy = (text: string) => navigator.clipboard.writeText(text).then(() => toast("Đã sao chép"));
  const rows: [string, string][] = [
    ["Ngân hàng", payment.bankName],
    ["Số tài khoản", payment.accountNumber],
    ["Chủ tài khoản", payment.accountName],
    ["Nội dung", payment.description],
  ];

  return (
    <Modal title="Thanh toán bằng mã QR" onClose={() => onClose(result?.status === "Success")}>
      {result ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          {result.status === "Success" ? <CheckCircle2 size={64} className="text-emerald-500" /> : <XCircle size={64} className="text-rose-500" />}
          <p className="font-semibold">{result.message}</p>
          <Button onClick={() => onClose(result.status === "Success")}>Đóng</Button>
        </div>
      ) : (
        <div className="space-y-4">
          <img src={payment.qrCodeUrl} alt="Mã QR thanh toán" className="mx-auto h-56 w-56 object-contain" />
          <p className="text-center text-2xl font-bold text-brand-600">{money(payment.amount)}</p>
          <dl className="space-y-1 rounded-xl bg-slate-50 p-3 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-center gap-3">
                <dt className="w-28 shrink-0 text-slate-400">{label}</dt>
                <dd className="min-w-0 flex-1 font-semibold break-all">{value}</dd>
                <button onClick={() => copy(value)} aria-label={`Sao chép ${label}`} className="p-1 text-slate-400 hover:text-brand-600">
                  <Copy size={15} />
                </button>
              </div>
            ))}
          </dl>
          <p className="flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin" /> Đang chờ ngân hàng xác nhận...
          </p>
        </div>
      )}
    </Modal>
  );
}
