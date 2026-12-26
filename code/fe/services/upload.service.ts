// Tải file thẳng lên Cloudinary bằng "giấy phép" (chữ ký) do backend cấp, có báo tiến trình.
import apiClient from "./apiClient";

export type UploadPurpose = "submission" | "assignment" | "avatar" | "leave";

export interface UploadSignature {
  uploadUrl: string;
  publicId: string;
  fields: Record<string, string>; // gửi kèm file, giữ nguyên tên
}

export interface LocalFile {
  uri: string;
  name: string;
  mimeType?: string | null;
}

export interface UploadTask {
  promise: Promise<void>;
  abort: () => void;
}

export function uploadToCloudinary(
  signature: UploadSignature,
  file: LocalFile,
  onProgress: (percent: number) => void,
): UploadTask {
  // Dùng XMLHttpRequest vì fetch không báo được tiến trình gửi
  const xhr = new XMLHttpRequest();

  const promise = new Promise<void>((resolve, reject) => {
    const form = new FormData();
    Object.entries(signature.fields).forEach(([name, value]) => form.append(name, value));
    form.append("file", {
      uri: file.uri,
      name: file.name,
      type: file.mimeType || "application/octet-stream",
    } as any);

    xhr.open("POST", signature.uploadUrl);
    xhr.timeout = 10 * 60 * 1000;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
        return;
      }
      let message = "Tải file thất bại";
      try {
        message = JSON.parse(xhr.responseText)?.error?.message || message;
      } catch {
        // giữ thông báo mặc định
      }
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error("Mất kết nối khi đang tải file"));
    xhr.ontimeout = () => reject(new Error("Tải file quá lâu, vui lòng thử lại"));
    xhr.onabort = () => reject(new Error("Đã hủy tải file"));

    xhr.send(form);
  });

  return { promise, abort: () => xhr.abort() };
}

export const uploadService = {
  /**
   * Xin chữ ký tải file
   * POST /api/uploads/signature
   */
  getSignature: async (purpose: UploadPurpose, fileName: string): Promise<UploadSignature> => {
    const response = await apiClient.post<{ success: boolean; data: UploadSignature }>("/uploads/signature", { purpose, fileName });
    return response.data.data;
  },

  /**
   * Xóa file đã tải lên nhưng không dùng
   * DELETE /api/uploads?publicId=
   */
  discard: async (publicId: string): Promise<void> => {
    await apiClient.delete("/uploads", { params: { publicId } });
  },
};
