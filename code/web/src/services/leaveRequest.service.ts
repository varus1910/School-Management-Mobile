import { ApiResponse, PagedResponse } from "../types/common";
import {
  CreateLeaveRequestPayload,
  GetLeaveRequestsParams,
  LeaveRequestResponse,
  ReviewLeaveRequestPayload,
} from "../types/leaveRequest";
import apiClient from "./apiClient";

export const leaveRequestService = {
  // ─── PARENT ───────────────────────────────────────────────────────────────────
  /**
   * Phụ huynh gửi đơn xin nghỉ phép cho con (kèm ảnh giấy tờ nếu có)
   * POST /leave-requests (multipart)
   * AuthN(login) + AuthZ(Parent)
   * 400: sai ngày / quá dài / quá khứ; 403: không phải con của mình; 409: trùng ngày với đơn khác
   */
  createLeaveRequest: async (payload: CreateLeaveRequestPayload): Promise<LeaveRequestResponse> => {
    const formData = new FormData();
    formData.append("StudentId", payload.studentId);
    formData.append("FromDate", payload.fromDate);
    formData.append("ToDate", payload.toDate);
    formData.append("Reason", payload.reason.trim());
    if (payload.uploadedPublicId) {
      formData.append("UploadedPublicId", payload.uploadedPublicId);
    }

    const response = await apiClient.post<ApiResponse<LeaveRequestResponse>>("/leave-requests", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data.data;
  },

  /**
   * Phụ huynh xem các đơn mình đã gửi
   * GET /leave-requests/my?StudentId=&Status=&PageNumber=&PageSize=
   * AuthN(login) + AuthZ(Parent)
   */
  getMyLeaveRequests: async (params?: GetLeaveRequestsParams): Promise<PagedResponse<LeaveRequestResponse>> => {
    const response = await apiClient.get<PagedResponse<LeaveRequestResponse>>("/leave-requests/my", { params });
    return response.data;
  },

  /**
   * Phụ huynh hủy đơn đang chờ duyệt
   * PATCH /leave-requests/{id}/cancel
   * AuthN(login) + AuthZ(Parent)
   * 409: đơn không còn ở trạng thái chờ duyệt
   */
  cancelLeaveRequest: async (leaveRequestId: string): Promise<LeaveRequestResponse> => {
    const response = await apiClient.patch<LeaveRequestResponse>(`/leave-requests/${leaveRequestId}/cancel`);
    return response.data;
  },

  // ─── TEACHER (GIÁO VIÊN CHỦ NHIỆM) ────────────────────────────────────────────
  /**
   * Giáo viên chủ nhiệm xem đơn của các lớp mình chủ nhiệm (đơn chờ duyệt lên đầu)
   * GET /leave-requests/homeroom?Status=&PageNumber=&PageSize=
   * AuthN(login) + AuthZ(Teacher)
   */
  getHomeroomLeaveRequests: async (params?: GetLeaveRequestsParams): Promise<PagedResponse<LeaveRequestResponse>> => {
    const response = await apiClient.get<PagedResponse<LeaveRequestResponse>>("/leave-requests/homeroom", { params });
    return response.data;
  },

  /**
   * Giáo viên chủ nhiệm duyệt hoặc từ chối đơn
   * PATCH /leave-requests/{id}/review
   * AuthN(login) + AuthZ(Teacher)
   * 403: không phải GVCN của lớp; 409: đơn đã được xử lý
   */
  reviewLeaveRequest: async (
    leaveRequestId: string,
    payload: ReviewLeaveRequestPayload,
  ): Promise<LeaveRequestResponse> => {
    const response = await apiClient.patch<LeaveRequestResponse>(`/leave-requests/${leaveRequestId}/review`, payload);
    return response.data;
  },
};
