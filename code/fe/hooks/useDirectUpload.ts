import { useCallback, useEffect, useRef, useState } from "react";
import { LocalFile, UploadPurpose, UploadTask, uploadService, uploadToCloudinary } from "../services/upload.service";
import { getErrorMessage } from "../utils/error";

export type UploadStatus = "idle" | "uploading" | "done" | "error";

interface Ticket {
  publicId?: string;
  task?: UploadTask;
  done: boolean;
}

/**
 * Tải file lên Cloudinary ngay khi người dùng chọn.
 * - start(file): tải file mới (bỏ file cũ nếu có)
 * - reset(): người dùng bỏ file, xóa file đã tải mà chưa dùng
 * - consume(): file đã được lưu vào hệ thống, giữ lại
 */
export function useDirectUpload(purpose: UploadPurpose) {
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [publicId, setPublicId] = useState<string | null>(null);
  const ticketRef = useRef<Ticket>({ done: false });

  const release = useCallback(() => {
    const current = ticketRef.current;
    ticketRef.current = { done: false };
    current.task?.abort();
    if (current.done && current.publicId) {
      uploadService.discard(current.publicId).catch((err) => console.log("Discard file error:", err));
    }
  }, []);

  // Rời màn hình thì dọn file chưa dùng
  useEffect(() => release, [release]);

  const clearState = useCallback(() => {
    setStatus("idle");
    setProgress(0);
    setError("");
    setPublicId(null);
  }, []);

  const reset = useCallback(() => {
    release();
    clearState();
  }, [release, clearState]);

  const consume = useCallback(() => {
    ticketRef.current = { done: false };
    clearState();
  }, [clearState]);

  const start = useCallback(
    async (file: LocalFile) => {
      release();
      clearState();
      const ticket: Ticket = { done: false };
      ticketRef.current = ticket;
      setStatus("uploading");

      try {
        const signature = await uploadService.getSignature(purpose, file.name);
        if (ticketRef.current !== ticket) return; // đã chọn file khác

        ticket.publicId = signature.publicId;
        ticket.task = uploadToCloudinary(signature, file, (percent) => {
          if (ticketRef.current === ticket) setProgress(percent);
        });
        await ticket.task.promise;
        if (ticketRef.current !== ticket) return;

        ticket.done = true;
        setPublicId(signature.publicId);
        setStatus("done");
      } catch (err: any) {
        if (ticketRef.current !== ticket) return;
        console.log("Upload error:", err);
        setError(getErrorMessage(err));
        setStatus("error");
      }
    },
    [purpose, release, clearState],
  );

  return {
    status,
    progress,
    error,
    publicId,
    isUploading: status === "uploading",
    start,
    reset,
    consume,
  };
}

// Có chọn file nhưng chưa tải xong (hoặc lỗi) thì chưa được gửi
export function uploadBlockMessage(status: UploadStatus): string | null {
  if (status === "uploading") return "Vui lòng chờ file tải lên xong.";
  if (status === "error") return "File chưa tải lên được, vui lòng chọn lại.";
  return null;
}
