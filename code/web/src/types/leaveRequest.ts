export type LeaveRequestStatus = "Chờ duyệt" | "Đã duyệt" | "Từ chối" | "Đã hủy";

export interface LeaveRequestResponse {
  id: string;
  studentId: string;
  studentName?: string | null;
  className?: string | null;
  parentUserId: string;
  parentName?: string | null;
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD
  reason: string;
  imageUrl?: string | null;
  status: LeaveRequestStatus;
  reviewNote?: string | null;
  reviewedByName?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface GetLeaveRequestsParams {
  pageNumber?: number;
  pageSize?: number;
  status?: LeaveRequestStatus;
  studentId?: string;
}

export interface CreateLeaveRequestPayload {
  studentId: string;
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD
  reason: string;
  uploadedPublicId?: string; // ảnh đã tải thẳng lên Cloudinary
}

export interface ReviewLeaveRequestPayload {
  approve: boolean;
  note?: string;
}
