import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useState } from "react";
import { uploadBlockMessage, useDirectUpload } from "../hooks/useDirectUpload";
import type { UploadPurpose } from "../services/upload.service";

/** Chọn file là tải thẳng lên Cloudinary; form chỉ gửi publicId */
export function useUploadField(purpose: UploadPurpose) {
  const upload = useDirectUpload(purpose);
  const [fileName, setFileName] = useState("");
  return {
    ...upload,
    publicId: upload.publicId ?? undefined,
    fileName,
    pick(file?: File) {
      setFileName(file?.name ?? "");
      if (file) upload.start(file);
      else upload.reset();
    },
    /** Chặn gửi form khi file còn đang tải hoặc bị lỗi */
    assertReady() {
      const message = uploadBlockMessage(upload.status);
      if (message) throw new Error(message);
    },
  };
}

export default function FileUpload({ upload, label, accept }: { upload: ReturnType<typeof useUploadField>; label: string; accept?: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <input
        type="file"
        accept={accept}
        onChange={(e) => upload.pick(e.target.files?.[0])}
        className="w-full rounded-xl border border-dashed border-slate-300 p-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:font-semibold file:text-brand-700"
      />
      {upload.status === "uploading" && (
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
          <Loader2 size={14} className="animate-spin" />
          <div className="h-2 flex-1 rounded-full bg-brand-100">
            <div className="h-2 rounded-full bg-brand-600 transition-all" style={{ width: `${upload.progress}%` }} />
          </div>
          {upload.progress}%
        </div>
      )}
      {upload.status === "done" && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-600">
          <CheckCircle2 size={14} /> Đã tải lên, bấm Lưu để hoàn tất
        </p>
      )}
      {upload.status === "error" && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-rose-600">
          <XCircle size={14} /> {upload.error}
        </p>
      )}
    </div>
  );
}
